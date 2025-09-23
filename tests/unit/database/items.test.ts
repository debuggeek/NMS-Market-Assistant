import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { db } from '../../../src/server/db/connection'
import { items } from '../../../src/server/db/schema'
import { validateNewItem } from '../../../src/server/db/validation'
import { eq } from 'drizzle-orm'

describe('Items Database Operations', () => {
  beforeEach(async () => {
    // Clean up test data before each test
    await db.delete(items)
  })

  afterEach(async () => {
    // Clean up test data after each test
    await db.delete(items)
  })

  describe('Item Creation', () => {
    it('should create a new item with valid data', async () => {
      const itemData = {
        name: 'Activated Copper',
        baseValue: 52500,
        category: 'Trade Commodities',
        rarityTier: 2,
        stackSize: 9999,
        description: 'Highly refined stellar metal',
      }

      const validatedData = validateNewItem(itemData)
      const [result] = await db.insert(items).values(validatedData).returning()

      expect(result).toBeDefined()
      expect(result.name).toBe('Activated Copper')
      expect(result.baseValue).toBe(52500)
      expect(result.rarityTier).toBe(2)
      expect(result.isActive).toBe(true)
      expect(result.id).toBeGreaterThan(0)
    })

    it('should enforce unique item names', async () => {
      const itemData = {
        name: 'Unique Item',
        baseValue: 1000,
        category: 'Test',
        rarityTier: 3,
        stackSize: 100,
      }

      // Insert first item
      await db.insert(items).values(validateNewItem(itemData)).returning()

      // Try to insert duplicate
      await expect(async () => {
        await db.insert(items).values(validateNewItem(itemData)).returning()
      }).rejects.toThrow()
    })

    it('should set default values correctly', async () => {
      const minimalItem = {
        name: 'Minimal Item',
        baseValue: 1000,
        category: 'Test',
        rarityTier: 3,
        stackSize: 50,
      }

      const [result] = await db
        .insert(items)
        .values(validateNewItem(minimalItem))
        .returning()

      expect(result.isActive).toBe(true)
      expect(result.stackSize).toBe(50)
      expect(result.createdAt).toBeDefined()
      expect(result.updatedAt).toBeDefined()
    })
  })

  describe('Item Validation', () => {
    it('should validate correct item data', () => {
      const validItem = {
        name: 'Test Item',
        baseValue: 5000,
        category: 'Trade Commodities',
        rarityTier: 1,
        stackSize: 999,
      }

      expect(() => validateNewItem(validItem)).not.toThrow()
    })

    it('should reject invalid rarity tier', () => {
      const invalidItem = {
        name: 'Invalid Item',
        baseValue: 5000,
        category: 'Trade Commodities',
        rarityTier: 6, // Invalid: must be 1-5
        stackSize: 999,
      }

      expect(() => validateNewItem(invalidItem)).toThrow()
    })

    it('should reject empty name', () => {
      const invalidItem = {
        name: '',
        baseValue: 5000,
        category: 'Trade Commodities',
        rarityTier: 3,
        stackSize: 999,
      }

      expect(() => validateNewItem(invalidItem)).toThrow()
    })

    it('should reject negative base value', () => {
      const invalidItem = {
        name: 'Invalid Item',
        baseValue: -100,
        category: 'Trade Commodities',
        rarityTier: 3,
        stackSize: 999,
      }

      expect(() => validateNewItem(invalidItem)).toThrow()
    })

    it('should reject invalid stack size', () => {
      const invalidItem = {
        name: 'Invalid Item',
        baseValue: 5000,
        category: 'Trade Commodities',
        rarityTier: 3,
        stackSize: 0, // Invalid: must be at least 1
      }

      expect(() => validateNewItem(invalidItem)).toThrow()
    })
  })

  describe('Item Queries', () => {
    beforeEach(async () => {
      // Insert test data
      const testItems = [
        {
          name: 'Copper',
          baseValue: 100,
          category: 'Raw Materials',
          rarityTier: 5,
          stackSize: 9999,
        },
        {
          name: 'Gold',
          baseValue: 300,
          category: 'Raw Materials',
          rarityTier: 4,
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
      ]

      for (const item of testItems) {
        await db.insert(items).values(validateNewItem(item))
      }
    })

    it('should find items by category', async () => {
      const rawMaterials = await db
        .select()
        .from(items)
        .where(eq(items.category, 'Raw Materials'))

      expect(rawMaterials).toHaveLength(2)
      expect(
        rawMaterials.every(item => item.category === 'Raw Materials')
      ).toBe(true)
    })

    it('should find items by rarity tier', async () => {
      const highValueItems = await db
        .select()
        .from(items)
        .where(eq(items.rarityTier, 1))

      expect(highValueItems).toHaveLength(1)
      expect(highValueItems[0].name).toBe('Stasis Device')
    })

    it('should order items by base value', async () => {
      const itemsByValue = await db
        .select()
        .from(items)
        .orderBy(items.baseValue)

      expect(itemsByValue[0].name).toBe('Copper') // Lowest value
      expect(itemsByValue[itemsByValue.length - 1].name).toBe('Stasis Device') // Highest value
    })
  })

  describe('Item Updates', () => {
    it('should update item properties', async () => {
      const [originalItem] = await db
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

      const updatedData = {
        baseValue: 2000,
        description: 'Updated description',
      }

      await db
        .update(items)
        .set(updatedData)
        .where(eq(items.id, originalItem.id))

      const [updatedItem] = await db
        .select()
        .from(items)
        .where(eq(items.id, originalItem.id))

      expect(updatedItem.baseValue).toBe(2000)
      expect(updatedItem.description).toBe('Updated description')
      expect(updatedItem.name).toBe('Test Item') // Unchanged
    })
  })

  describe('Item Deletion', () => {
    it('should soft delete item by setting isActive to false', async () => {
      const [item] = await db
        .insert(items)
        .values(
          validateNewItem({
            name: 'To Delete',
            baseValue: 1000,
            category: 'Test',
            rarityTier: 3,
            stackSize: 100,
          })
        )
        .returning()

      await db
        .update(items)
        .set({ isActive: false })
        .where(eq(items.id, item.id))

      const [deletedItem] = await db
        .select()
        .from(items)
        .where(eq(items.id, item.id))

      expect(deletedItem.isActive).toBe(false)
    })
  })
})
