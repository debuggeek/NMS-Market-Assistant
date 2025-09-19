import { describe, it, expect } from 'vitest'
import { Item } from '@/server/models/Item'
import { Item as DbItem, NewItem } from '@/server/db/schema'

describe('Item Model', () => {
  const validDbItem: DbItem = {
    id: 1,
    name: 'Carbon',
    category: 'Organics',
    baseValue: 12,
    rarityTier: 5,
    stackSize: 9999,
    description: 'A common organic element',
    gameId: 'CARBON',
    isActive: true,
    createdAt: new Date('2023-01-01'),
    updatedAt: new Date('2023-01-01'),
  }

  const validNewItem: NewItem = {
    name: 'Cobalt',
    category: 'Minerals',
    baseValue: 628,
    rarityTier: 4,
    stackSize: 9999,
    description: 'A valuable mineral',
    gameId: 'COBALT',
  }

  describe('Constructor', () => {
    it('should create an Item instance from valid database item', () => {
      const item = new Item(validDbItem)

      expect(item.id).toBe(1)
      expect(item.name).toBe('Carbon')
      expect(item.category).toBe('Organics')
      expect(item.baseValue).toBe(12)
      expect(item.rarityTier).toBe(5)
      expect(item.stackSize).toBe(9999)
      expect(item.description).toBe('A common organic element')
      expect(item.gameId).toBe('CARBON')
      expect(item.isActive).toBe(true)
      expect(item.createdAt).toEqual(new Date('2023-01-01'))
      expect(item.updatedAt).toEqual(new Date('2023-01-01'))
    })

    it('should handle minimal item data', () => {
      const minimalItem: DbItem = {
        id: 2,
        name: 'Test Item',
        category: 'Test',
        baseValue: 100,
        rarityTier: 3,
        stackSize: 500,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      }

      const item = new Item(minimalItem)

      expect(item.id).toBe(2)
      expect(item.name).toBe('Test Item')
      expect(item.category).toBe('Test')
      expect(item.baseValue).toBe(100)
      expect(item.rarityTier).toBe(3)
      expect(item.stackSize).toBe(500)
      expect(item.isActive).toBe(true)
      expect(item.description).toBeUndefined()
      expect(item.gameId).toBeUndefined()
    })
  })

  describe('Static Methods', () => {
    it('should create an Item from new item data', () => {
      const item = Item.create(validNewItem)

      expect(item.name).toBe('Cobalt')
      expect(item.category).toBe('Minerals')
      expect(item.baseValue).toBe(628)
      expect(item.rarityTier).toBe(4)
      expect(item.stackSize).toBe(9999)
      expect(item.description).toBe('A valuable mineral')
      expect(item.gameId).toBe('COBALT')
      expect(item.id).toBeUndefined()
      expect(item.createdAt).toBeUndefined()
      expect(item.updatedAt).toBeUndefined()
    })

    it('should create item from JSON data', () => {
      const jsonData = {
        id: 1,
        name: 'Test Item',
        baseValue: 100,
        category: 'Test',
        rarityTier: 3,
        stackSize: 500,
        isActive: true,
        createdAt: '2023-01-01T00:00:00.000Z',
        updatedAt: '2023-01-01T00:00:00.000Z',
      }

      const item = Item.fromJSON(jsonData)
      expect(item.name).toBe('Test Item')
      expect(item.baseValue).toBe(100)
      expect(item.createdAt).toEqual(new Date('2023-01-01T00:00:00.000Z'))
    })
  })

  describe('Calculated Properties', () => {
    it('should calculate adjusted base value with rarity multiplier', () => {
      const legendaryItem = new Item({
        ...validDbItem,
        rarityTier: 1, // Legendary
        baseValue: 1000,
      })

      const commonItem = new Item({
        ...validDbItem,
        rarityTier: 4, // Common
        baseValue: 1000,
      })

      expect(legendaryItem.getAdjustedBaseValue()).toBe(2000) // 1000 * 2.0
      expect(commonItem.getAdjustedBaseValue()).toBe(1000) // 1000 * 1.0
    })

    it('should calculate max stack value', () => {
      const item = new Item({
        ...validDbItem,
        baseValue: 100,
        rarityTier: 1, // 2.0 multiplier
        stackSize: 500,
      })

      expect(item.getMaxStackValue()).toBe(100000) // (100 * 2.0) * 500
    })

    it('should determine if item is tradeable', () => {
      const tradeableItem = new Item({
        ...validDbItem,
        baseValue: 100,
        isActive: true,
      })

      const nonTradeableItem = new Item({
        ...validDbItem,
        baseValue: 0,
        isActive: true,
      })

      const inactiveItem = new Item({
        ...validDbItem,
        baseValue: 100,
        isActive: false,
      })

      expect(tradeableItem.isTradeable()).toBe(true)
      expect(nonTradeableItem.isTradeable()).toBe(false)
      expect(inactiveItem.isTradeable()).toBe(false)
    })

    it('should check if items can stack together', () => {
      const item1 = new Item(validDbItem)
      const item2 = new Item({
        ...validDbItem,
        id: 2, // Different ID but same other properties
      })
      const differentItem = new Item({
        ...validDbItem,
        name: 'Different Item',
      })

      expect(item1.canStackWith(item2)).toBe(true)
      expect(item1.canStackWith(differentItem)).toBe(false)
    })

    it('should get rarity name', () => {
      const legendaryItem = new Item({ ...validDbItem, rarityTier: 1 })
      const epicItem = new Item({ ...validDbItem, rarityTier: 2 })
      const rareItem = new Item({ ...validDbItem, rarityTier: 3 })
      const commonItem = new Item({ ...validDbItem, rarityTier: 4 })
      const abundantItem = new Item({ ...validDbItem, rarityTier: 5 })

      expect(legendaryItem.getRarityName()).toBe('Legendary')
      expect(epicItem.getRarityName()).toBe('Epic')
      expect(rareItem.getRarityName()).toBe('Rare')
      expect(commonItem.getRarityName()).toBe('Common')
      expect(abundantItem.getRarityName()).toBe('Abundant')
    })

    it('should handle unknown rarity tier', () => {
      // Create item with valid tier first, then access the method directly
      const item = new Item(validDbItem)
      // Manually test getRarityName with invalid tier by modifying the object
      const itemWithUnknownTier = { ...item, rarityTier: 99 } as any
      expect(itemWithUnknownTier.rarityTier).toBe(99)
      // Test that the getRarityName method handles unknown tiers
      expect(Item.prototype.getRarityName.call(itemWithUnknownTier)).toBe(
        'Unknown'
      )
    })

    it('should get category information', () => {
      const tradeItem = new Item({
        ...validDbItem,
        category: 'Trade Commodities',
      })

      const rawMaterialItem = new Item({
        ...validDbItem,
        category: 'Raw Materials',
      })

      const unknownCategoryItem = new Item({
        ...validDbItem,
        category: 'Unknown Category',
      })

      expect(tradeItem.getCategoryInfo()).toEqual({
        type: 'tradable',
        description: 'High-value items meant for trading between systems',
      })

      expect(rawMaterialItem.getCategoryInfo()).toEqual({
        type: 'resource',
        description: 'Basic materials used for crafting and construction',
      })

      expect(unknownCategoryItem.getCategoryInfo()).toEqual({
        type: 'unknown',
        description: 'Category information not available',
      })
    })
  })

  describe('Utility Methods', () => {
    it('should validate item data', () => {
      const validItem = new Item(validDbItem)
      const result = validItem.validate()
      expect(result.valid).toBe(true)
      expect(result.errors).toBeUndefined()
    })

    it('should convert to database object', () => {
      const item = new Item(validDbItem)
      const dbObject = item.toDbObject()

      expect(dbObject).toEqual(validDbItem)
    })

    it('should convert to JSON with computed properties', () => {
      const item = new Item(validDbItem)
      const json = item.toJSON()

      expect(json).toEqual({
        id: 1,
        name: 'Carbon',
        baseValue: 12,
        adjustedBaseValue: expect.any(Number),
        category: 'Organics',
        categoryInfo: expect.objectContaining({
          type: 'unknown',
          description: 'Category information not available',
        }),
        rarityTier: 5,
        rarityName: 'Abundant',
        stackSize: 9999,
        maxStackValue: expect.any(Number),
        description: 'A common organic element',
        gameId: 'CARBON',
        isActive: true,
        isTradeable: true,
        createdAt: '2023-01-01T00:00:00.000Z',
        updatedAt: '2023-01-01T00:00:00.000Z',
      })
    })
  })
})
