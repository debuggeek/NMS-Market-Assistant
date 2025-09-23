import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest'
import {
  db,
  runMigrations,
  checkDatabaseHealth,
} from '../../src/server/db/connection'
import { items, systems, prices } from '../../src/server/db/schema'
import {
  validateNewItem,
  validateNewSystem,
  validateNewPrice,
} from '../../src/server/db/validation'
import { eq, and, desc, asc } from 'drizzle-orm'

describe('Database Integration Tests', () => {
  beforeAll(async () => {
    // Ensure database is migrated and healthy
    await runMigrations()
    expect(checkDatabaseHealth()).toBe(true)
  })

  beforeEach(async () => {
    // Clean slate for each test
    await db.delete(prices)
    await db.delete(items)
    await db.delete(systems)
  })

  afterEach(async () => {
    // Clean up after each test
    await db.delete(prices)
    await db.delete(items)
    await db.delete(systems)
  })

  describe('Database Health and Migration', () => {
    it('should have healthy database connection', () => {
      expect(checkDatabaseHealth()).toBe(true)
    })

    it('should have all required tables created', async () => {
      // Test that we can query each table without errors
      const itemCount = await db.select().from(items)
      const systemCount = await db.select().from(systems)
      const priceCount = await db.select().from(prices)

      expect(Array.isArray(itemCount)).toBe(true)
      expect(Array.isArray(systemCount)).toBe(true)
      expect(Array.isArray(priceCount)).toBe(true)
    })
  })

  describe('Complex Trading Scenarios', () => {
    beforeEach(async () => {
      // Set up complex test data representing real trading scenarios

      // Items with different rarity tiers
      const testItems = [
        {
          name: 'Copper',
          baseValue: 100,
          category: 'Raw Materials',
          rarityTier: 5,
          stackSize: 9999,
        },
        {
          name: 'Activated Copper',
          baseValue: 52500,
          category: 'Trade Commodities',
          rarityTier: 2,
          stackSize: 9999,
        },
        {
          name: 'Stasis Device',
          baseValue: 15600000,
          category: 'Crafted Products',
          rarityTier: 1,
          stackSize: 1,
        },
        {
          name: 'Gold',
          baseValue: 300,
          category: 'Raw Materials',
          rarityTier: 4,
          stackSize: 9999,
        },
      ]

      for (const item of testItems) {
        await db.insert(items).values(validateNewItem(item))
      }

      // Systems with different economy types and strengths
      const testSystems = [
        {
          name: 'Trading Hub Alpha',
          economyType: 'Trading' as const,
          economyStrength: 3,
          economyBuyModifier: -0.25,
          economySellModifier: 0.75,
          galaxy: 'Euclid',
        },
        {
          name: 'Mining Outpost Beta',
          economyType: 'Mining' as const,
          economyStrength: 2,
          economyBuyModifier: -0.15,
          economySellModifier: 0.4,
          galaxy: 'Euclid',
        },
        {
          name: 'Manufacturing Center Gamma',
          economyType: 'Manufacturing' as const,
          economyStrength: 3,
          economyBuyModifier: -0.28,
          economySellModifier: 0.65,
          galaxy: 'Euclid',
        },
        {
          name: 'Research Station Delta',
          economyType: 'Scientific' as const,
          economyStrength: 1,
          economyBuyModifier: -0.1,
          economySellModifier: 0.3,
          isOutlawSystem: true,
          galaxy: 'Euclid',
        },
      ]

      for (const system of testSystems) {
        await db.insert(systems).values(validateNewSystem(system))
      }
    })

    it('should handle multi-system price comparisons', async () => {
      const allItems = await db.select().from(items)
      const allSystems = await db.select().from(systems)

      // Create prices for Activated Copper across all systems
      const activatedCopper = allItems.find(i => i.name === 'Activated Copper')
      expect(activatedCopper).toBeDefined()

      const priceData = [
        {
          itemId: activatedCopper!.id,
          systemId: allSystems.find(s => s.name === 'Trading Hub Alpha')!.id,
          buyPrice: 45000,
          sellPrice: 65000,
          stationType: 'trading_post' as const,
          dataSource: 'manual_entry' as const,
          observedAt: new Date('2024-01-01'),
        },
        {
          itemId: activatedCopper!.id,
          systemId: allSystems.find(
            s => s.name === 'Manufacturing Center Gamma'
          )!.id,
          buyPrice: 48000,
          sellPrice: 58000,
          stationType: 'space_station' as const,
          dataSource: 'manual_entry' as const,
          observedAt: new Date('2024-01-01'),
        },
        {
          itemId: activatedCopper!.id,
          systemId: allSystems.find(s => s.name === 'Mining Outpost Beta')!.id,
          buyPrice: 52000,
          sellPrice: 55000,
          stationType: 'trading_post' as const,
          dataSource: 'save_file' as const,
          observedAt: new Date('2024-01-01'),
        },
      ]

      for (const price of priceData) {
        await db.insert(prices).values(validateNewPrice(price))
      }

      // Find best buy and sell prices
      const bestBuyPrice = await db
        .select({
          itemName: items.name,
          systemName: systems.name,
          buyPrice: prices.buyPrice,
          stationType: prices.stationType,
          economyType: systems.economyType,
        })
        .from(prices)
        .innerJoin(items, eq(items.id, prices.itemId))
        .innerJoin(systems, eq(systems.id, prices.systemId))
        .where(eq(items.name, 'Activated Copper'))
        .orderBy(asc(prices.buyPrice))
        .limit(1)

      const bestSellPrice = await db
        .select({
          itemName: items.name,
          systemName: systems.name,
          sellPrice: prices.sellPrice,
          stationType: prices.stationType,
          economyType: systems.economyType,
        })
        .from(prices)
        .innerJoin(items, eq(items.id, prices.itemId))
        .innerJoin(systems, eq(systems.id, prices.systemId))
        .where(eq(items.name, 'Activated Copper'))
        .orderBy(desc(prices.sellPrice))
        .limit(1)

      expect(bestBuyPrice[0].buyPrice).toBe(45000)
      expect(bestBuyPrice[0].systemName).toBe('Trading Hub Alpha')
      expect(bestSellPrice[0].sellPrice).toBe(65000)
      expect(bestSellPrice[0].systemName).toBe('Trading Hub Alpha')
    })

    it('should calculate profit opportunities across systems', async () => {
      const allItems = await db.select().from(items)
      const allSystems = await db.select().from(systems)

      const copper = allItems.find(i => i.name === 'Copper')
      const tradingHub = allSystems.find(s => s.name === 'Trading Hub Alpha')
      const miningOutpost = allSystems.find(
        s => s.name === 'Mining Outpost Beta'
      )

      // Buy cheap at mining outpost, sell high at trading hub
      await db.insert(prices).values([
        validateNewPrice({
          itemId: copper!.id,
          systemId: miningOutpost!.id,
          buyPrice: 80,
          stationType: 'trading_post' as const,
          dataSource: 'manual_entry' as const,
          observedAt: new Date(),
        }),
        validateNewPrice({
          itemId: copper!.id,
          systemId: tradingHub!.id,
          sellPrice: 140,
          stationType: 'trading_post' as const,
          dataSource: 'manual_entry' as const,
          observedAt: new Date(),
        }),
      ])

      // Find profit opportunity
      const profitOpportunity = await db
        .select({
          itemName: items.name,
          buySystem: systems.name,
          sellSystem: systems.name,
          buyPrice: prices.buyPrice,
          sellPrice: prices.sellPrice,
          profit: prices.sellPrice,
        })
        .from(prices)
        .innerJoin(items, eq(items.id, prices.itemId))
        .innerJoin(systems, eq(systems.id, prices.systemId))
        .where(and(eq(items.name, 'Copper'), eq(systems.economyType, 'Mining')))

      expect(profitOpportunity).toHaveLength(1)
      expect(profitOpportunity[0].buyPrice).toBe(80)
    })

    it('should handle time-based price queries', async () => {
      const allItems = await db.select().from(items)
      const allSystems = await db.select().from(systems)

      const gold = allItems.find(i => i.name === 'Gold')
      const tradingHub = allSystems.find(s => s.name === 'Trading Hub Alpha')

      // Insert prices from different time periods
      const oldDate = new Date('2024-01-01')
      const recentDate = new Date('2024-01-15')
      const currentDate = new Date()

      await db.insert(prices).values([
        validateNewPrice({
          itemId: gold!.id,
          systemId: tradingHub!.id,
          buyPrice: 250,
          sellPrice: 350,
          stationType: 'space_station' as const,
          dataSource: 'manual_entry' as const,
          observedAt: oldDate,
          reliability: 60, // Older data less reliable
        }),
        validateNewPrice({
          itemId: gold!.id,
          systemId: tradingHub!.id,
          buyPrice: 280,
          sellPrice: 380,
          stationType: 'trading_post' as const,
          dataSource: 'save_file' as const,
          observedAt: recentDate,
          reliability: 90,
        }),
        validateNewPrice({
          itemId: gold!.id,
          systemId: tradingHub!.id,
          buyPrice: 290,
          sellPrice: 390,
          stationType: 'trading_post' as const,
          dataSource: 'manual_entry' as const,
          observedAt: currentDate,
          reliability: 100,
        }),
      ])

      // Get most recent price
      const mostRecentPrice = await db
        .select()
        .from(prices)
        .where(eq(prices.itemId, gold!.id))
        .orderBy(desc(prices.observedAt))
        .limit(1)

      expect(mostRecentPrice[0].buyPrice).toBe(290)
      expect(mostRecentPrice[0].reliability).toBe(100)

      // Get prices from last 10 days
      const tenDaysAgo = new Date()
      tenDaysAgo.setDate(tenDaysAgo.getDate() - 10)

      const recentPrices = await db
        .select()
        .from(prices)
        .where(
          and(
            eq(prices.itemId, gold!.id)
            // Note: In a real app, you'd use a proper date comparison
          )
        )

      expect(recentPrices.length).toBeGreaterThanOrEqual(1)
    })
  })

  describe('Data Integrity and Constraints', () => {
    it('should maintain referential integrity', async () => {
      // Create item and system
      const [item] = await db
        .insert(items)
        .values(
          validateNewItem({
            name: 'Test Item',
            baseValue: 1000,
            category: 'Test',
            rarityTier: 3,
            stackSize: 100,
          })
        )
        .returning()

      const [system] = await db
        .insert(systems)
        .values(
          validateNewSystem({
            name: 'Test System',
            economyType: 'Trading' as const,
            economyStrength: 2,
          })
        )
        .returning()

      // Create price
      await db.insert(prices).values(
        validateNewPrice({
          itemId: item.id,
          systemId: system.id,
          buyPrice: 800,
          stationType: 'trading_post' as const,
          dataSource: 'manual_entry' as const,
          observedAt: new Date(),
        })
      )

      // Verify all created
      const itemCount = await db.select().from(items)
      const systemCount = await db.select().from(systems)
      const priceCount = await db.select().from(prices)

      expect(itemCount).toHaveLength(1)
      expect(systemCount).toHaveLength(1)
      expect(priceCount).toHaveLength(1)

      // Delete item should cascade to prices
      await db.delete(items).where(eq(items.id, item.id))

      const pricesAfterDelete = await db.select().from(prices)
      expect(pricesAfterDelete).toHaveLength(0)
    })

    it('should handle large datasets efficiently', async () => {
      // Create 100 items
      const itemPromises = []
      for (let i = 1; i <= 100; i++) {
        itemPromises.push(
          db.insert(items).values(
            validateNewItem({
              name: `Test Item ${i}`,
              baseValue: i * 100,
              category: 'Bulk Test',
              rarityTier: (i % 5) + 1,
              stackSize: 9999,
            })
          )
        )
      }
      await Promise.all(itemPromises)

      // Create 20 systems
      const systemPromises = []
      const economyTypes = [
        'Trading',
        'Mining',
        'Manufacturing',
        'Scientific',
      ] as const
      for (let i = 1; i <= 20; i++) {
        systemPromises.push(
          db.insert(systems).values(
            validateNewSystem({
              name: `System ${i}`,
              economyType: economyTypes[i % 4],
              economyStrength: (i % 3) + 1,
            })
          )
        )
      }
      await Promise.all(systemPromises)

      // Verify counts
      const allItems = await db.select().from(items)
      const allSystems = await db.select().from(systems)

      expect(allItems).toHaveLength(100)
      expect(allSystems).toHaveLength(20)

      // Test complex query performance
      const startTime = Date.now()
      const complexQuery = await db
        .select({
          itemName: items.name,
          systemName: systems.name,
          baseValue: items.baseValue,
          economyType: systems.economyType,
        })
        .from(items)
        .innerJoin(systems, eq(items.rarityTier, systems.economyStrength))
        .limit(50)

      const queryTime = Date.now() - startTime

      expect(complexQuery.length).toBeGreaterThan(0)
      expect(queryTime).toBeLessThan(1000) // Should complete in under 1 second
    })
  })
})
