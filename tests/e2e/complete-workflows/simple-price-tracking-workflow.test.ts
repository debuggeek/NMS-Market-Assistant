import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import request from 'supertest'
import type { Response } from 'supertest'
import { Server } from 'http'
import { app } from '@/server/index'
import { runMigrations } from '@/server/db/connection'
import {
  WorkflowTestHelper,
  measureWorkflowPerformance,
} from '../helpers/workflow-helpers'
import {
  PRICE_TRACKING_ITEMS,
  PRICE_TRACKING_SYSTEMS,
} from '../fixtures/test-data'

const unwrap = <T = any>(response: Response): T => {
  const body = response.body
  if (body && typeof body === 'object' && 'data' in body) {
    return (body as { data: T }).data
  }
  return body as T
}

describe('Simple Price Tracking Workflow (Currently Implemented APIs)', () => {
  let server: Server
  let workflowHelper: WorkflowTestHelper

  beforeAll(async () => {
    await runMigrations()
    server = app.listen(0)
    workflowHelper = new WorkflowTestHelper(app)
  })

  afterAll(async () => {
    if (server) {
      await new Promise(resolve => server.close(resolve))
    }
  })

  beforeEach(async () => {
    await workflowHelper.cleanDatabase()
  })

  describe('Basic Price Tracking User Journey', () => {
    it('should complete basic workflow: items → systems → prices → basic analysis', async () => {
      await measureWorkflowPerformance(
        'Simple Price Tracking Workflow',
        async () => {
          // STEP 1: Create items
          console.log('🔹 Step 1: Creating items...')
          const createdItems =
            await workflowHelper.createItemsFromTestData(PRICE_TRACKING_ITEMS)

          expect(createdItems).toHaveLength(PRICE_TRACKING_ITEMS.length)
          createdItems.forEach((item, index) => {
            expect(item.response.name).toBe(PRICE_TRACKING_ITEMS[index].name)
            expect(item.response.baseValue).toBe(
              PRICE_TRACKING_ITEMS[index].baseValue
            )
            expect(item.response.id).toBeDefined()
          })

          // STEP 2: Create systems
          console.log('🔹 Step 2: Creating systems...')
          const createdSystems = await workflowHelper.createSystemsFromTestData(
            PRICE_TRACKING_SYSTEMS
          )

          expect(createdSystems).toHaveLength(PRICE_TRACKING_SYSTEMS.length)
          createdSystems.forEach((system, index) => {
            expect(system.response.name).toBe(
              PRICE_TRACKING_SYSTEMS[index].name
            )
            expect(system.response.economyType).toBe(
              PRICE_TRACKING_SYSTEMS[index].economyType
            )
            expect(system.response.id).toBeDefined()
          })

          // STEP 3: Create prices
          console.log('🔹 Step 3: Recording prices...')

          // Create a simple price for the first item in the first system
          const priceResponse = await request(app)
            .post('/api/v1/prices')
            .send({
              itemId: createdItems[0].response.id,
              systemId: createdSystems[0].response.id,
              buyPrice: 500,
              sellPrice: 750,
              stationType: 'space_station',
              dataSource: 'manual_entry',
              reliability: 90,
              observedAt: new Date().toISOString(),
            })
            .expect(201)

          const priceData = unwrap(priceResponse)
          expect(priceData.buyPrice).toBe(500)
          expect(priceData.sellPrice).toBe(750)
          expect(priceData.itemId).toBe(createdItems[0].response.id)
          expect(priceData.systemId).toBe(createdSystems[0].response.id)

          // STEP 4: Verify data retrieval works
          console.log('🔹 Step 4: Verifying data retrieval...')

          // Get all items
          const itemsResponse = await request(app)
            .get('/api/v1/items')
            .expect(200)
          const itemsData = itemsResponse.body.data || itemsResponse.body
          expect(itemsData).toHaveLength(createdItems.length)

          // Get all systems
          const systemsResponse = await request(app)
            .get('/api/v1/systems')
            .expect(200)
          const systemsData = systemsResponse.body.data || systemsResponse.body
          expect(systemsData).toHaveLength(createdSystems.length)

          // Get all prices
          const pricesResponse = await request(app)
            .get('/api/v1/prices')
            .expect(200)
          const pricesData = pricesResponse.body.data || pricesResponse.body
          expect(pricesData).toHaveLength(1)

          // STEP 5: Test basic filtering
          console.log('🔹 Step 5: Testing basic filtering...')

          // Filter items by category
          const mineralsResponse = await request(app)
            .get('/api/v1/items')
            .query({ category: 'Minerals' })
            .expect(200)

          const mineralsData =
            mineralsResponse.body.data || mineralsResponse.body
          expect(mineralsData.length).toBeGreaterThan(0)
          mineralsData.forEach((item: any) => {
            expect(item.category).toBe('Minerals')
          })

          // Filter systems by economy type
          const miningSystemsResponse = await request(app)
            .get('/api/v1/systems')
            .query({ economyType: 'mining' })
            .expect(200)

          const miningSystemsData =
            miningSystemsResponse.body.data || miningSystemsResponse.body
          expect(miningSystemsData.length).toBeGreaterThan(0)
          miningSystemsData.forEach((system: any) => {
            expect(system.economyType).toBe('mining')
          })

          // Filter prices by item
          const itemPricesResponse = await request(app)
            .get('/api/v1/prices')
            .query({ itemId: createdItems[0].response.id })
            .expect(200)

          const itemPricesData =
            itemPricesResponse.body.data || itemPricesResponse.body
          expect(itemPricesData).toHaveLength(1)
          expect(itemPricesData[0].itemId).toBe(createdItems[0].response.id)

          console.log(`✅ Simple workflow completed successfully:`)
          console.log(`   - Items created: ${createdItems.length}`)
          console.log(`   - Systems created: ${createdSystems.length}`)
          console.log(`   - Prices recorded: 1`)
          console.log(`   - All basic CRUD operations verified`)
        }
      )
    })
  })

  describe('Basic Data Management Operations', () => {
    it('should handle CRUD operations correctly', async () => {
      // Test CREATE
      const createItemResponse = await request(app)
        .post('/api/v1/items')
        .send({
          name: 'Test Item',
          baseValue: 1000,
          category: 'Test',
          rarityTier: 3,
          stackSize: 100,
          description: 'A test item',
          isActive: true,
        })
        .expect(201)

      const createdItem = unwrap(createItemResponse)
      expect(createdItem.name).toBe('Test Item')
      expect(createdItem.id).toBeDefined()

      // Test READ
      const readItemResponse = await request(app)
        .get(`/api/v1/items/${createdItem.id}`)
        .expect(200)

      const readItem = unwrap(readItemResponse)
      expect(readItem.name).toBe('Test Item')

      // Test UPDATE
      const updateItemResponse = await request(app)
        .put(`/api/v1/items/${createdItem.id}`)
        .send({
          name: 'Updated Test Item',
          baseValue: 1500,
        })
        .expect(200)

      const updatedItem = unwrap(updateItemResponse)
      expect(updatedItem.name).toBe('Updated Test Item')
      expect(updatedItem.baseValue).toBe(1500)

      // Test DELETE
      await request(app).delete(`/api/v1/items/${createdItem.id}`).expect(200)

      // Verify deletion
      await request(app).get(`/api/v1/items/${createdItem.id}`).expect(404)
    })

    it('should validate data correctly', async () => {
      // Test invalid item creation
      const invalidItemResponse = await request(app)
        .post('/api/v1/items')
        .send({
          name: '', // Invalid: empty name
          baseValue: -100, // Invalid: negative value
          rarityTier: 10, // Invalid: out of range
        })
        .expect(400)

      expect(invalidItemResponse.body.error).toMatch(/validation/i)
    })
  })

  describe('Performance and Scalability', () => {
    it('should handle multiple simultaneous operations efficiently', async () => {
      const startTime = Date.now()

      // Create multiple items in parallel
      const itemPromises = Array.from({ length: 10 }, (_, i) =>
        request(app)
          .post('/api/v1/items')
          .send({
            name: `Parallel Item ${i + 1}`,
            baseValue: 100 + i,
            category: 'Test',
            rarityTier: (i % 5) + 1,
            stackSize: 100,
            isActive: true,
          })
          .expect(201)
      )

      const results = await Promise.all(itemPromises)
      const endTime = Date.now()

      expect(results).toHaveLength(10)
      results.forEach((result, i) => {
        const item = unwrap(result)
        expect(item.name).toBe(`Parallel Item ${i + 1}`)
      })

      // Should complete within reasonable time
      expect(endTime - startTime).toBeLessThan(5000) // Less than 5 seconds

      console.log(`✅ Created 10 items in parallel in ${endTime - startTime}ms`)
    })
  })
})
