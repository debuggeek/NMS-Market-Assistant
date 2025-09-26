import { describe, it, expect, beforeEach, beforeAll } from 'vitest'
import { db, runMigrations } from '@/server/db/connection'
import { items } from '@/server/db/schema/items'
import { requestApp } from '../../utils/httpClient'

describe('Items API Integration Tests', () => {
  beforeAll(async () => {
    await runMigrations()
  })

  beforeEach(async () => {
    // Clean up items table before each test
    await db.delete(items)
  })

  describe('GET /api/v1/items', () => {
    it('should return empty array when no items exist', async () => {
      const response = await requestApp<{
        data: unknown[]
        pagination: { total: number }
      }>({
        method: 'GET',
        path: '/api/v1/items',
      })

      expect(response.status).toBe(200)
      expect(response.body?.data).toEqual([])
      expect(response.body?.pagination.total).toBe(0)
    })

    it('should return items with default pagination', async () => {
      // Create test items
      const testItems = [
        {
          name: 'Cobalt',
          baseValue: 628,
          category: 'Minerals',
          rarityTier: 4,
          stackSize: 9999,
        },
        {
          name: 'Gold',
          baseValue: 740,
          category: 'Minerals',
          rarityTier: 3,
          stackSize: 1000,
        },
      ]

      // Insert test items
      for (const item of testItems) {
        await db.insert(items).values(item)
      }

      const response = await requestApp<{
        data: any[]
        pagination: { total: number; page: number; pageSize: number }
      }>({
        method: 'GET',
        path: '/api/v1/items',
      })

      expect(response.status).toBe(200)
      expect(response.body?.data).toHaveLength(2)
      expect(response.body?.pagination.total).toBe(2)
      expect(response.body?.pagination.page).toBe(1)
      expect(response.body?.pagination.pageSize).toBe(20)
    })

    it('should filter items by category', async () => {
      // Create test items with different categories
      await db.insert(items).values([
        {
          name: 'Cobalt',
          baseValue: 628,
          category: 'Minerals',
          rarityTier: 4,
          stackSize: 9999,
        },
        {
          name: 'Carbon',
          baseValue: 12,
          category: 'Organics',
          rarityTier: 5,
          stackSize: 9999,
        },
      ])

      const response = await requestApp<{ data: any[] }>({
        method: 'GET',
        path: '/api/v1/items',
        query: { category: 'Minerals' },
      })

      expect(response.status).toBe(200)
      expect(response.body?.data).toHaveLength(1)
      expect(response.body?.data[0].name).toBe('Cobalt')
    })

    it('should sort items by base value descending', async () => {
      await db.insert(items).values([
        {
          name: 'Low Value',
          baseValue: 100,
          category: 'Test',
          rarityTier: 5,
          stackSize: 1000,
        },
        {
          name: 'High Value',
          baseValue: 5000,
          category: 'Test',
          rarityTier: 1,
          stackSize: 10,
        },
      ])

      const response = await requestApp<{ data: any[] }>({
        method: 'GET',
        path: '/api/v1/items',
        query: { sortBy: 'baseValue', sortOrder: 'desc' },
      })

      expect(response.status).toBe(200)
      expect(response.body?.data[0].name).toBe('High Value')
      expect(response.body?.data[1].name).toBe('Low Value')
    })
  })

  describe('POST /api/v1/items', () => {
    it('should create a new item', async () => {
      const newItem = {
        name: 'Activated Cobalt',
        baseValue: 1234,
        category: 'Minerals',
        rarityTier: 2,
        stackSize: 9999,
        description: 'A rare mineral',
      }

      const response = await requestApp<{ data: any }>({
        method: 'POST',
        path: '/api/v1/items',
        body: newItem,
      })

      expect(response.status).toBe(201)
      expect(response.body?.data).toMatchObject({
        name: newItem.name,
        baseValue: newItem.baseValue,
        category: newItem.category,
        rarityTier: newItem.rarityTier,
        stackSize: newItem.stackSize,
        description: newItem.description,
      })
      expect(response.body?.data.id).toBeDefined()
      expect(response.body?.data.createdAt).toBeDefined()
    })

    it('should validate required fields', async () => {
      const invalidItem = {
        baseValue: 1000,
        // Missing required fields: name, category, rarityTier, stackSize
      }

      const response = await requestApp<{ error: string; details: unknown }>({
        method: 'POST',
        path: '/api/v1/items',
        body: invalidItem,
      })

      expect(response.status).toBe(400)
      expect(response.body?.error).toBe('Validation failed')
      expect(response.body?.details).toBeDefined()
    })

    it('should prevent duplicate item names', async () => {
      const itemData = {
        name: 'Unique Item',
        baseValue: 1000,
        category: 'Test',
        rarityTier: 3,
        stackSize: 500,
      }

      // Create first item
      await requestApp({
        method: 'POST',
        path: '/api/v1/items',
        body: itemData,
      })

      // Try to create duplicate
      const response = await requestApp<{ error: string }>({
        method: 'POST',
        path: '/api/v1/items',
        body: itemData,
      })

      expect(response.status).toBe(400)
      expect(response.body?.error).toContain('already exists')
    })
  })

  describe('GET /api/v1/items/:id', () => {
    it('should return a single item by ID', async () => {
      const itemData = {
        name: 'Test Item',
        baseValue: 500,
        category: 'Test',
        rarityTier: 3,
        stackSize: 250,
      }

      const [created] = await db.insert(items).values(itemData).returning()

      const response = await requestApp<{ data: any }>({
        method: 'GET',
        path: `/api/v1/items/${created.id}`,
      })

      expect(response.status).toBe(200)
      expect(response.body?.data).toMatchObject({
        id: created.id,
        name: itemData.name,
        baseValue: itemData.baseValue,
      })
    })

    it('should return 404 for non-existent item', async () => {
      const response = await requestApp<{ error: string }>({
        method: 'GET',
        path: '/api/v1/items/99999',
      })

      expect(response.status).toBe(404)
      expect(response.body?.error).toContain('not found')
    })
  })

  describe('PUT /api/v1/items/:id', () => {
    it('should update an existing item', async () => {
      const itemData = {
        name: 'Original Name',
        baseValue: 500,
        category: 'Original',
        rarityTier: 3,
        stackSize: 250,
      }

      const [created] = await db.insert(items).values(itemData).returning()

      const updateData = {
        name: 'Updated Name',
        baseValue: 750,
        category: 'Updated',
      }

      const response = await requestApp<{ data: any }>({
        method: 'PUT',
        path: `/api/v1/items/${created.id}`,
        body: updateData,
      })

      expect(response.status).toBe(200)
      expect(response.body?.data.name).toBe('Updated Name')
      expect(response.body?.data.baseValue).toBe(750)
      expect(response.body?.data.category).toBe('Updated')
      expect(response.body?.data.rarityTier).toBe(3) // Should remain unchanged
    })

    it('should return 404 when updating non-existent item', async () => {
      const response = await requestApp<{ error: string }>({
        method: 'PUT',
        path: '/api/v1/items/99999',
        body: { name: 'Updated' },
      })

      expect(response.status).toBe(404)
      expect(response.body?.error).toContain('not found')
    })
  })

  describe('DELETE /api/v1/items/:id', () => {
    it('should delete an existing item', async () => {
      const itemData = {
        name: 'To Delete',
        baseValue: 500,
        category: 'Test',
        rarityTier: 3,
        stackSize: 250,
      }

      const [created] = await db.insert(items).values(itemData).returning()

      const deleteResponse = await requestApp<{ deletedId: number }>({
        method: 'DELETE',
        path: `/api/v1/items/${created.id}`,
      })

      expect(deleteResponse.status).toBe(200)
      expect(deleteResponse.body?.deletedId).toBe(created.id)

      // Verify item was deleted
      const fetchResponse = await requestApp({
        method: 'GET',
        path: `/api/v1/items/${created.id}`,
      })

      expect(fetchResponse.status).toBe(404)
    })

    it('should return 404 when deleting non-existent item', async () => {
      const response = await requestApp<{ error: string }>({
        method: 'DELETE',
        path: '/api/v1/items/99999',
      })

      expect(response.status).toBe(404)
      expect(response.body?.error).toContain('not found')
    })
  })

  describe('GET /api/v1/items/categories', () => {
    it('should return all unique categories', async () => {
      await db.insert(items).values([
        {
          name: 'Item 1',
          baseValue: 100,
          category: 'Minerals',
          rarityTier: 3,
          stackSize: 1000,
        },
        {
          name: 'Item 2',
          baseValue: 200,
          category: 'Organics',
          rarityTier: 4,
          stackSize: 2000,
        },
        {
          name: 'Item 3',
          baseValue: 300,
          category: 'Minerals', // Duplicate category
          rarityTier: 2,
          stackSize: 500,
        },
      ])

      const response = await requestApp<{ data: string[] }>({
        method: 'GET',
        path: '/api/v1/items/categories',
      })

      expect(response.status).toBe(200)
      expect(response.body?.data).toHaveLength(2)
      expect(response.body?.data).toContain('Minerals')
      expect(response.body?.data).toContain('Organics')
    })
  })
})
