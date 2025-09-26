import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { db } from '../../../src/server/db/connection'
import { items, systems, prices } from '../../../src/server/db/schema'
import { validateNewPrice } from '../../../src/server/db/validation'
import { eq } from 'drizzle-orm'

describe('Prices Database Operations', () => {
  let testItem: { id: number }
  let testSystem: { id: number }

  beforeEach(async () => {
    // Clean up
    await db.delete(prices)
    await db.delete(items)
    await db.delete(systems)

    // Create test item
    const [item] = await db
      .insert(items)
      .values({
        name: 'Test Item',
        baseValue: 10000,
        category: 'Trade Commodities',
        rarityTier: 2,
        stackSize: 9999,
      })
      .returning()
    testItem = item

    // Create test system
    const [system] = await db
      .insert(systems)
      .values({
        name: 'Test System',
        economyType: 'Trading',
        economyStrength: 3,
        economyBuyModifier: -0.2,
        economySellModifier: 0.6,
      })
      .returning()
    testSystem = system
  })

  afterEach(async () => {
    await db.delete(prices)
    await db.delete(items)
    await db.delete(systems)
  })

  describe('Price Creation', () => {
    it('should create a new price entry with valid data', async () => {
      const priceData = {
        itemId: testItem.id,
        systemId: testSystem.id,
        buyPrice: 8000,
        sellPrice: 12000,
        stationType: 'trading_post' as const,
        priceModifierUsed: -0.2,
        tierEffectApplied: 0.4,
        supplyLevel: 'high' as const,
        demandLevel: 'medium' as const,
        quantityAvailable: 500,
        dataSource: 'manual_entry' as const,
        reliability: 95,
        reportedBy: 'TestUser',
        observedAt: new Date(),
        profitMargin: 50.0,
        profitPerUnit: 4000,
      }

      const validatedData = validateNewPrice(priceData)
      const [result] = await db.insert(prices).values(validatedData).returning()

      expect(result).toBeDefined()
      expect(result.itemId).toBe(testItem.id)
      expect(result.systemId).toBe(testSystem.id)
      expect(result.buyPrice).toBe(8000)
      expect(result.sellPrice).toBe(12000)
      expect(result.stationType).toBe('trading_post')
      expect(result.profitMargin).toBe(50.0)
      expect(result.isActive).toBe(true)
    })

    it('should create price with only buy price', async () => {
      const priceData = {
        itemId: testItem.id,
        systemId: testSystem.id,
        buyPrice: 8000,
        stationType: 'space_station' as const,
        dataSource: 'manual_entry' as const,
        observedAt: new Date(),
      }

      const [result] = await db
        .insert(prices)
        .values(validateNewPrice(priceData))
        .returning()

      expect(result.buyPrice).toBe(8000)
      expect(result.sellPrice).toBeNull()
    })

    it('should create price with only sell price', async () => {
      const priceData = {
        itemId: testItem.id,
        systemId: testSystem.id,
        sellPrice: 12000,
        stationType: 'outpost' as const,
        dataSource: 'manual_entry' as const,
        observedAt: new Date(),
      }

      const [result] = await db
        .insert(prices)
        .values(validateNewPrice(priceData))
        .returning()

      expect(result.sellPrice).toBe(12000)
      expect(result.buyPrice).toBeNull()
    })

    it('should set default values correctly', async () => {
      const minimalPrice = {
        itemId: testItem.id,
        systemId: testSystem.id,
        buyPrice: 5000,
        stationType: 'trading_post' as const,
        dataSource: 'manual_entry' as const,
        observedAt: new Date(),
      }

      const [result] = await db
        .insert(prices)
        .values(validateNewPrice(minimalPrice))
        .returning()

      expect(result.reliability).toBe(100) // Default value
      expect(result.isActive).toBe(true) // Default value
      expect(result.createdAt).toBeDefined()
      expect(result.updatedAt).toBeDefined()
    })
  })

  describe('Price Validation', () => {
    it('should validate correct price data', () => {
      const validPrice = {
        itemId: testItem.id,
        systemId: testSystem.id,
        buyPrice: 5000,
        sellPrice: 8000,
        stationType: 'trading_post' as const,
        dataSource: 'manual_entry' as const,
        observedAt: new Date(),
      }

      expect(() => validateNewPrice(validPrice)).not.toThrow()
    })

    it('should reject price without buy or sell price', () => {
      const invalidPrice = {
        itemId: testItem.id,
        systemId: testSystem.id,
        stationType: 'trading_post' as const,
        dataSource: 'manual_entry' as const,
        observedAt: new Date(),
        // Missing both buyPrice and sellPrice
      }

      expect(() => validateNewPrice(invalidPrice)).toThrow()
    })

    it('should reject invalid station type', () => {
      const invalidPrice = {
        itemId: testItem.id,
        systemId: testSystem.id,
        buyPrice: 5000,
        stationType: 'invalid_station' as any,
        dataSource: 'manual_entry' as const,
        observedAt: new Date(),
      }

      expect(() => validateNewPrice(invalidPrice)).toThrow()
    })

    it('should reject invalid data source', () => {
      const invalidPrice = {
        itemId: testItem.id,
        systemId: testSystem.id,
        buyPrice: 5000,
        stationType: 'trading_post' as const,
        dataSource: 'invalid_source' as any,
        observedAt: new Date(),
      }

      expect(() => validateNewPrice(invalidPrice)).toThrow()
    })

    it('should reject negative prices', () => {
      const invalidPrice = {
        itemId: testItem.id,
        systemId: testSystem.id,
        buyPrice: -100,
        stationType: 'trading_post' as const,
        dataSource: 'manual_entry' as const,
        observedAt: new Date(),
      }

      expect(() => validateNewPrice(invalidPrice)).toThrow()
    })

    it('should reject invalid reliability range', () => {
      const invalidPrice = {
        itemId: testItem.id,
        systemId: testSystem.id,
        buyPrice: 5000,
        stationType: 'trading_post' as const,
        dataSource: 'manual_entry' as const,
        reliability: 150, // Invalid: must be 0-100
        observedAt: new Date(),
      }

      expect(() => validateNewPrice(invalidPrice)).toThrow()
    })

    it('should accept fractional reliability values by normalizing to percentages', () => {
      const priceWithFractionalReliability = {
        itemId: testItem.id,
        systemId: testSystem.id,
        buyPrice: 5000,
        stationType: 'trading_post' as const,
        dataSource: 'manual_entry' as const,
        reliability: 0.82,
        observedAt: new Date(),
      }

      const normalized = validateNewPrice(priceWithFractionalReliability)

      expect(normalized.reliability).toBe(82)
    })

    it('should reject invalid price modifier range', () => {
      const invalidPrice = {
        itemId: testItem.id,
        systemId: testSystem.id,
        buyPrice: 5000,
        stationType: 'trading_post' as const,
        dataSource: 'manual_entry' as const,
        priceModifierUsed: -1.5, // Invalid: must be -1.0 to 1.0
        observedAt: new Date(),
      }

      expect(() => validateNewPrice(invalidPrice)).toThrow()
    })

    it('should reject invalid tier effect range', () => {
      const invalidPrice = {
        itemId: testItem.id,
        systemId: testSystem.id,
        buyPrice: 5000,
        stationType: 'trading_post' as const,
        dataSource: 'manual_entry' as const,
        tierEffectApplied: 1.5, // Invalid: must be 0.2 to 1.0
        observedAt: new Date(),
      }

      expect(() => validateNewPrice(invalidPrice)).toThrow()
    })
  })

  describe('Price Queries with Joins', () => {
    beforeEach(async () => {
      // Create additional test data
      const [item2] = await db
        .insert(items)
        .values({
          name: 'Second Item',
          baseValue: 5000,
          category: 'Raw Materials',
          rarityTier: 4,
          stackSize: 9999,
        })
        .returning()

      const [system2] = await db
        .insert(systems)
        .values({
          name: 'Second System',
          economyType: 'Mining',
          economyStrength: 2,
        })
        .returning()

      // Insert test prices
      const testPrices = [
        {
          itemId: testItem.id,
          systemId: testSystem.id,
          buyPrice: 8000,
          sellPrice: 12000,
          stationType: 'trading_post' as const,
          dataSource: 'manual_entry' as const,
          observedAt: new Date(),
          profitMargin: 50.0,
        },
        {
          itemId: item2.id,
          systemId: testSystem.id,
          buyPrice: 4000,
          sellPrice: 6000,
          stationType: 'space_station' as const,
          dataSource: 'save_file' as const,
          observedAt: new Date(),
          profitMargin: 50.0,
        },
        {
          itemId: testItem.id,
          systemId: system2.id,
          buyPrice: 9000,
          sellPrice: 11000,
          stationType: 'trading_post' as const,
          dataSource: 'manual_entry' as const,
          observedAt: new Date(),
          profitMargin: 22.2,
        },
      ]

      for (const price of testPrices) {
        await db.insert(prices).values(validateNewPrice(price))
      }
    })

    it('should query prices with item and system details', async () => {
      const priceData = await db
        .select({
          itemName: items.name,
          systemName: systems.name,
          buyPrice: prices.buyPrice,
          sellPrice: prices.sellPrice,
          stationType: prices.stationType,
          economyType: systems.economyType,
        })
        .from(prices)
        .innerJoin(items, eq(items.id, prices.itemId))
        .innerJoin(systems, eq(systems.id, prices.systemId))

      expect(priceData).toHaveLength(3)
      expect(priceData[0].itemName).toBeDefined()
      expect(priceData[0].systemName).toBeDefined()
      expect(priceData[0].economyType).toBeDefined()
    })

    it('should find best buy prices for an item', async () => {
      const bestBuyPrices = await db
        .select({
          itemName: items.name,
          systemName: systems.name,
          buyPrice: prices.buyPrice,
          stationType: prices.stationType,
        })
        .from(prices)
        .innerJoin(items, eq(items.id, prices.itemId))
        .innerJoin(systems, eq(systems.id, prices.systemId))
        .where(eq(items.id, testItem.id))
        .orderBy(prices.buyPrice)

      expect(bestBuyPrices).toHaveLength(2)
      expect(bestBuyPrices[0].buyPrice).toBeLessThan(bestBuyPrices[1].buyPrice)
    })

    it('should find prices by station type', async () => {
      const tradingPostPrices = await db
        .select()
        .from(prices)
        .where(eq(prices.stationType, 'trading_post'))

      expect(tradingPostPrices).toHaveLength(2)
      expect(
        tradingPostPrices.every(p => p.stationType === 'trading_post')
      ).toBe(true)
    })
  })

  describe('Foreign Key Constraints', () => {
    it('should cascade delete prices when item is deleted', async () => {
      // Create price
      await db.insert(prices).values(
        validateNewPrice({
          itemId: testItem.id,
          systemId: testSystem.id,
          buyPrice: 5000,
          stationType: 'trading_post' as const,
          dataSource: 'manual_entry' as const,
          observedAt: new Date(),
        })
      )

      // Verify price exists
      const pricesBeforeDelete = await db.select().from(prices)
      expect(pricesBeforeDelete).toHaveLength(1)

      // Delete item
      await db.delete(items).where(eq(items.id, testItem.id))

      // Verify price was cascade deleted
      const pricesAfterDelete = await db.select().from(prices)
      expect(pricesAfterDelete).toHaveLength(0)
    })

    it('should cascade delete prices when system is deleted', async () => {
      // Create price
      await db.insert(prices).values(
        validateNewPrice({
          itemId: testItem.id,
          systemId: testSystem.id,
          buyPrice: 5000,
          stationType: 'trading_post' as const,
          dataSource: 'manual_entry' as const,
          observedAt: new Date(),
        })
      )

      // Verify price exists
      const pricesBeforeDelete = await db.select().from(prices)
      expect(pricesBeforeDelete).toHaveLength(1)

      // Delete system
      await db.delete(systems).where(eq(systems.id, testSystem.id))

      // Verify price was cascade deleted
      const pricesAfterDelete = await db.select().from(prices)
      expect(pricesAfterDelete).toHaveLength(0)
    })
  })
})
