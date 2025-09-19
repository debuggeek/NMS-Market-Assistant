import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { inArray } from 'drizzle-orm'
import { db, runMigrations } from '@/server/db/connection'
import { ItemRepository } from '@/server/repositories/ItemRepository'
import { items } from '@/server/db/schema/items'
import { NewItem } from '@/server/db/schema'

describe('ItemRepository', () => {
  let itemRepository: ItemRepository
  let createdItems: number[] = []

  beforeEach(async () => {
    console.log('🧪 Setting up test environment...')
    await runMigrations()
    console.log('✅ Test database initialized successfully')
    itemRepository = new ItemRepository()
  })

  afterEach(async () => {
    console.log('🧹 Cleaning up test environment...')
    // Clean up created items
    if (createdItems.length > 0) {
      await db.delete(items).where(inArray(items.id, createdItems))
      createdItems = []
    }
  })

  describe('Basic Operations', () => {
    it('should find item by name', async () => {
      const itemData: NewItem = {
        name: 'Cobalt',
        category: 'Minerals',
        baseValue: 628,
        rarityTier: 4,
        stackSize: 9999,
      }

      const created = await itemRepository.create(itemData)
      createdItems.push(created.id)

      const found = await itemRepository.findByName('Cobalt')
      expect(found).toBeTruthy()
      expect(found?.name).toBe('Cobalt')
    })

    it('should search items by name pattern', async () => {
      const itemData1: NewItem = {
        name: 'Cobalt Ore',
        category: 'Minerals',
        baseValue: 628,
        rarityTier: 4,
        stackSize: 9999,
      }

      const itemData2: NewItem = {
        name: 'Cobalt Mirror',
        category: 'Technology',
        baseValue: 1200,
        rarityTier: 3,
        stackSize: 500,
      }

      const created1 = await itemRepository.create(itemData1)
      const created2 = await itemRepository.create(itemData2)
      createdItems.push(created1.id, created2.id)

      const results = await itemRepository.searchByName('Cobalt')
      expect(results).toHaveLength(2)
      expect(results.map(i => i.name)).toContain('Cobalt Ore')
      expect(results.map(i => i.name)).toContain('Cobalt Mirror')
    })

    it('should find items by category', async () => {
      const itemData: NewItem = {
        name: 'Carbon',
        category: 'Organics',
        baseValue: 12,
        rarityTier: 5,
        stackSize: 9999,
      }

      const created = await itemRepository.create(itemData)
      createdItems.push(created.id)

      const results = await itemRepository.findByCategory('Organics')
      expect(results.length).toBeGreaterThan(0)
      expect(results.some(i => i.name === 'Carbon')).toBe(true)
    })

    it('should find items by rarity tier', async () => {
      const itemData: NewItem = {
        name: 'Platinum',
        category: 'Minerals',
        baseValue: 2500,
        rarityTier: 2,
        stackSize: 250,
      }

      const created = await itemRepository.create(itemData)
      createdItems.push(created.id)

      const results = await itemRepository.findByRarityTier(2)
      expect(results.length).toBeGreaterThan(0)
      expect(results.some(i => i.name === 'Platinum')).toBe(true)
    })

    it('should find items by value range', async () => {
      const itemData1: NewItem = {
        name: 'Low Value Item',
        category: 'Test',
        baseValue: 100,
        rarityTier: 5,
        stackSize: 1000,
      }

      const itemData2: NewItem = {
        name: 'High Value Item',
        category: 'Test',
        baseValue: 5000,
        rarityTier: 1,
        stackSize: 10,
      }

      const created1 = await itemRepository.create(itemData1)
      const created2 = await itemRepository.create(itemData2)
      createdItems.push(created1.id, created2.id)

      const results = await itemRepository.findByValueRange(4000, 6000)
      expect(results.some(i => i.name === 'High Value Item')).toBe(true)
      expect(results.some(i => i.name === 'Low Value Item')).toBe(false)
    })
  })

  describe('Statistics and Analytics', () => {
    it('should get all categories', async () => {
      const itemData: NewItem = {
        name: 'Test Category Item',
        category: 'TestCategory',
        baseValue: 100,
        rarityTier: 4,
        stackSize: 1000,
      }

      const created = await itemRepository.create(itemData)
      createdItems.push(created.id)

      const categories = await itemRepository.getCategories()
      expect(categories).toContain('TestCategory')
      expect(categories).toEqual(expect.arrayContaining(['TestCategory']))
    })

    it('should get category statistics', async () => {
      const itemData1: NewItem = {
        name: 'Stats Test Item 1',
        category: 'StatsTest',
        baseValue: 100,
        rarityTier: 4,
        stackSize: 1000,
      }

      const itemData2: NewItem = {
        name: 'Stats Test Item 2',
        category: 'StatsTest',
        baseValue: 200,
        rarityTier: 3,
        stackSize: 500,
      }

      const created1 = await itemRepository.create(itemData1)
      const created2 = await itemRepository.create(itemData2)
      createdItems.push(created1.id, created2.id)

      const stats = await itemRepository.getCategoryStats()
      const statsTestCategory = stats.find(s => s.category === 'StatsTest')

      expect(statsTestCategory).toBeTruthy()
      expect(statsTestCategory?.count).toBe(2)
      expect(statsTestCategory?.minValue).toBe(100)
      expect(statsTestCategory?.maxValue).toBe(200)
      expect(statsTestCategory?.avgValue).toBe(150)
    })

    it('should get rarity distribution', async () => {
      const itemData: NewItem = {
        name: 'Rarity Test Item',
        category: 'RarityTest',
        baseValue: 1000,
        rarityTier: 1,
        stackSize: 100,
      }

      const created = await itemRepository.create(itemData)
      createdItems.push(created.id)

      const distribution = await itemRepository.getRarityDistribution()
      expect(distribution).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            tier: 1,
            name: 'Legendary',
            count: expect.any(Number),
            percentage: expect.any(Number),
          }),
        ])
      )
    })
  })

  describe('Complex Queries', () => {
    it('should find most valuable items by category', async () => {
      const itemData1: NewItem = {
        name: 'Valuable Item 1',
        category: 'ValuableTest',
        baseValue: 1000,
        rarityTier: 3,
        stackSize: 100,
      }

      const itemData2: NewItem = {
        name: 'Valuable Item 2',
        category: 'ValuableTest',
        baseValue: 2000,
        rarityTier: 2,
        stackSize: 50,
      }

      const created1 = await itemRepository.create(itemData1)
      const created2 = await itemRepository.create(itemData2)
      createdItems.push(created1.id, created2.id)

      const results = await itemRepository.findMostValuableByCategory(
        'ValuableTest',
        10
      )
      expect(results).toHaveLength(2)
      expect(results[0].name).toBe('Valuable Item 2') // Should be ordered by value desc
      expect(results[1].name).toBe('Valuable Item 1')
    })

    it('should find best trading items', async () => {
      const itemData: NewItem = {
        name: 'Trading Item',
        category: 'Trading',
        baseValue: 5000,
        rarityTier: 1,
        stackSize: 20,
      }

      const created = await itemRepository.create(itemData)
      createdItems.push(created.id)

      const results = await itemRepository.findBestTradingItems(20)
      expect(results.some(i => i.name === 'Trading Item')).toBe(true)
      expect(results.every(i => i.baseValue > 1000)).toBe(true)
    })

    it('should search items with complex filters', async () => {
      const itemData: NewItem = {
        name: 'Filter Test Item',
        category: 'FilterTest',
        baseValue: 1500,
        rarityTier: 2,
        stackSize: 300,
      }

      const created = await itemRepository.create(itemData)
      createdItems.push(created.id)

      const results = await itemRepository.searchItems(
        {
          category: 'FilterTest',
          minBaseValue: 1000,
          maxBaseValue: 2000,
          rarityTier: 2,
        },
        { sortBy: 'baseValue', sortOrder: 'desc' },
        { page: 1, pageSize: 10 }
      )

      expect(results.data.some(i => i.name === 'Filter Test Item')).toBe(true)
      expect(results.pagination.page).toBe(1)
      expect(results.pagination.pageSize).toBe(10)
    })

    it('should find similar items', async () => {
      const baseItem: NewItem = {
        name: 'Base Item',
        category: 'SimilarTest',
        baseValue: 1000,
        rarityTier: 3,
        stackSize: 500,
      }

      const similarItem: NewItem = {
        name: 'Similar Item',
        category: 'SimilarTest',
        baseValue: 1100,
        rarityTier: 3,
        stackSize: 450,
      }

      const createdBase = await itemRepository.create(baseItem)
      const createdSimilar = await itemRepository.create(similarItem)
      createdItems.push(createdBase.id, createdSimilar.id)

      const results = await itemRepository.findSimilarItems(createdBase.id, 5)
      expect(results.some(i => i.name === 'Similar Item')).toBe(true)
    })

    it('should find high profit potential items', async () => {
      const itemData: NewItem = {
        name: 'High Profit Item',
        category: 'ProfitTest',
        baseValue: 10000,
        rarityTier: 1,
        stackSize: 1, // High value, low stack = high profit per slot
      }

      const created = await itemRepository.create(itemData)
      createdItems.push(created.id)

      const results = await itemRepository.findHighProfitPotentialItems(20)
      expect(results.some(i => i.name === 'High Profit Item')).toBe(true)
    })
  })

  describe('Bulk Operations', () => {
    it('should update items by category', async () => {
      const itemData: NewItem = {
        name: 'Bulk Update Item',
        category: 'BulkTest',
        baseValue: 100,
        rarityTier: 4,
        stackSize: 1000,
      }

      const created = await itemRepository.create(itemData)
      createdItems.push(created.id)

      const updatedCount = await itemRepository.updateByCategory('BulkTest', {
        baseValue: 200,
      })

      expect(updatedCount).toBe(1)

      const updated = await itemRepository.findByName('Bulk Update Item')
      expect(updated?.baseValue).toBe(200)
    })

    it('should find duplicate items', async () => {
      const itemData1: NewItem = {
        name: 'Duplicate Item',
        category: 'DuplicateTest',
        baseValue: 100,
        rarityTier: 4,
        stackSize: 1000,
      }

      const itemData2: NewItem = {
        name: 'Duplicate Item', // Same name
        category: 'DuplicateTest',
        baseValue: 150,
        rarityTier: 3,
        stackSize: 800,
      }

      const created1 = await itemRepository.create(itemData1)
      const created2 = await itemRepository.create(itemData2)
      createdItems.push(created1.id, created2.id)

      const duplicates = await itemRepository.findDuplicates()
      const duplicateItem = duplicates.find(d => d.name === 'Duplicate Item')

      expect(duplicateItem).toBeTruthy()
      expect(duplicateItem?.count).toBe(2)
      expect(duplicateItem?.ids).toHaveLength(2)
    })
  })

  describe('Model Conversion', () => {
    it('should convert database item to model', async () => {
      const itemData: NewItem = {
        name: 'Model Test Item',
        category: 'ModelTest',
        baseValue: 500,
        rarityTier: 3,
        stackSize: 250,
      }

      const created = await itemRepository.create(itemData)
      createdItems.push(created.id)

      const model = itemRepository.toModel(created)
      expect(model).toBeDefined()
      expect(model.name).toBe('Model Test Item')
    })

    it('should convert database items to models', async () => {
      const itemData1: NewItem = {
        name: 'Model Test Item 1',
        category: 'ModelsTest',
        baseValue: 500,
        rarityTier: 3,
        stackSize: 250,
      }

      const itemData2: NewItem = {
        name: 'Model Test Item 2',
        category: 'ModelsTest',
        baseValue: 750,
        rarityTier: 2,
        stackSize: 100,
      }

      const created1 = await itemRepository.create(itemData1)
      const created2 = await itemRepository.create(itemData2)
      createdItems.push(created1.id, created2.id)

      const items = [created1, created2]
      const models = itemRepository.toModels(items)

      expect(models).toHaveLength(2)
      expect(models[0].name).toBe('Model Test Item 1')
      expect(models[1].name).toBe('Model Test Item 2')
    })
  })
})
