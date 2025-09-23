import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import request from 'supertest'
import { eq } from 'drizzle-orm'
import { app } from '@/server/index'
import { db, runMigrations } from '@/server/db/connection'
import { items } from '@/server/db/schema/items'
import { systems } from '@/server/db/schema/systems'
import { prices } from '@/server/db/schema/prices'
import { Server } from 'http'

describe('API Performance Tests', () => {
  let server: Server

  beforeAll(async () => {
    await runMigrations()
    server = app.listen(0)
  })

  afterAll(async () => {
    if (server) {
      await new Promise(resolve => server.close(resolve))
    }
  })

  beforeEach(async () => {
    await db.delete(prices)
    await db.delete(items)
    await db.delete(systems)
  })

  describe('Database Performance', () => {
    it('should handle large dataset queries within acceptable time limits', async () => {
      // Create a large dataset for performance testing
      const itemData = []
      const systemData = []
      const _priceData = []

      // Generate 1000 items
      for (let i = 1; i <= 1000; i++) {
        itemData.push({
          name: `Test Item ${i}`,
          baseValue: Math.floor(Math.random() * 10000) + 100,
          category: ['Minerals', 'Organics', 'Technology', 'Trade Commodities'][
            i % 4
          ],
          rarityTier: (i % 5) + 1,
          stackSize: Math.floor(Math.random() * 9999) + 1,
        })
      }

      // Generate 500 systems
      for (let i = 1; i <= 500; i++) {
        systemData.push({
          name: `Test System ${i}`,
          galacticCoordX: Math.floor(Math.random() * 10000),
          galacticCoordY: Math.floor(Math.random() * 10000),
          galacticCoordZ: Math.floor(Math.random() * 10000),
          economyType: ['trading', 'mining', 'manufacturing', 'scientific'][
            i % 4
          ],
          economyStrength: (i % 3) + 1,
          conflictLevel: i % 4,
          galaxy: 'Euclid',
        })
      }

      // Batch insert items and systems
      const startInsert = Date.now()
      await db.insert(items).values(itemData)
      await db.insert(systems).values(systemData)
      const insertTime = Date.now() - startInsert

      console.log(`Large dataset insert time: ${insertTime}ms`)
      expect(insertTime).toBeLessThan(5000) // Should complete within 5 seconds

      // Test pagination performance with large dataset
      const startPagination = Date.now()
      const paginationResponse = await request(app)
        .get('/api/v1/items')
        .query({ page: 1, pageSize: 50 })
        .expect(200)
      const paginationTime = Date.now() - startPagination

      console.log(`Pagination query time: ${paginationTime}ms`)
      expect(paginationTime).toBeLessThan(200) // Should be under 200ms
      expect(paginationResponse.body.data).toHaveLength(50)
      expect(paginationResponse.body.pagination.total).toBe(1000)

      // Test filtered search performance
      const startFilter = Date.now()
      const filterResponse = await request(app)
        .get('/api/v1/items')
        .query({
          category: 'Minerals',
          minBaseValue: 5000,
          sortBy: 'baseValue',
          sortOrder: 'desc',
        })
        .expect(200)
      const filterTime = Date.now() - startFilter

      console.log(`Filtered search time: ${filterTime}ms`)
      expect(filterTime).toBeLessThan(300) // Should be under 300ms
      expect(
        filterResponse.body.data.every(
          (item: any) => item.category === 'Minerals'
        )
      ).toBe(true)

      // Test complex query performance (systems within radius)
      const startRadius = Date.now()
      await request(app)
        .get('/api/v1/systems/within-radius')
        .query({
          centerX: 5000,
          centerY: 5000,
          centerZ: 5000,
          radius: 2000,
        })
        .expect(200)
      const radiusTime = Date.now() - startRadius

      console.log(`Radius search time: ${radiusTime}ms`)
      expect(radiusTime).toBeLessThan(500) // Should be under 500ms
    })

    it('should handle concurrent requests efficiently', async () => {
      // Create some test data
      const itemData = []
      for (let i = 1; i <= 100; i++) {
        itemData.push({
          name: `Concurrent Test Item ${i}`,
          baseValue: Math.floor(Math.random() * 1000) + 100,
          category: 'Test',
          rarityTier: (i % 5) + 1,
          stackSize: 1000,
        })
      }
      await db.insert(items).values(itemData)

      // Test concurrent requests
      const concurrentRequests = 10
      const requests = []

      const startConcurrent = Date.now()

      for (let i = 0; i < concurrentRequests; i++) {
        requests.push(
          request(app)
            .get('/api/v1/items')
            .query({ page: (i % 5) + 1, pageSize: 20 })
        )
      }

      const responses = await Promise.all(requests)
      const concurrentTime = Date.now() - startConcurrent

      console.log(`Concurrent requests time: ${concurrentTime}ms`)
      expect(concurrentTime).toBeLessThan(2000) // All 10 requests should complete within 2 seconds

      // Verify all requests succeeded
      responses.forEach(response => {
        expect(response.status).toBe(200)
        expect(response.body.data).toBeDefined()
      })
    })
  })

  describe('Memory Usage', () => {
    it('should not have excessive memory growth during bulk operations', async () => {
      const initialMemory = process.memoryUsage().heapUsed

      // Perform multiple bulk operations
      for (let batch = 0; batch < 5; batch++) {
        const batchData = []
        for (let i = 1; i <= 200; i++) {
          batchData.push({
            name: `Memory Test Item ${batch}-${i}`,
            baseValue: Math.floor(Math.random() * 1000),
            category: 'Memory Test',
            rarityTier: (i % 5) + 1,
            stackSize: 500,
          })
        }

        await db.insert(items).values(batchData)

        // Query the data back
        await request(app)
          .get('/api/v1/items')
          .query({ category: 'Memory Test', page: 1, pageSize: 200 })
          .expect(200)

        // Clean up batch
        await db.delete(items).where(eq(items.category, 'Memory Test'))
      }

      // Force garbage collection if available
      if (global.gc) {
        global.gc()
      }

      const finalMemory = process.memoryUsage().heapUsed
      const memoryGrowth = finalMemory - initialMemory
      const memoryGrowthMB = memoryGrowth / 1024 / 1024

      console.log(`Memory growth: ${memoryGrowthMB.toFixed(2)}MB`)
      expect(memoryGrowthMB).toBeLessThan(50) // Should not grow more than 50MB
    })
  })

  describe('Response Time Consistency', () => {
    it('should maintain consistent response times under load', async () => {
      // Create test data
      const itemData = []
      for (let i = 1; i <= 500; i++) {
        itemData.push({
          name: `Consistency Test Item ${i}`,
          baseValue: Math.floor(Math.random() * 1000),
          category: 'Consistency Test',
          rarityTier: (i % 5) + 1,
          stackSize: 1000,
        })
      }
      await db.insert(items).values(itemData)

      // Perform multiple identical requests and measure response times
      const responseTimes = []
      const iterations = 20

      for (let i = 0; i < iterations; i++) {
        const start = Date.now()

        await request(app)
          .get('/api/v1/items')
          .query({
            category: 'Consistency Test',
            sortBy: 'baseValue',
            sortOrder: 'desc',
            page: 1,
            pageSize: 50,
          })
          .expect(200)

        const responseTime = Date.now() - start
        responseTimes.push(responseTime)
      }

      // Calculate statistics
      const avgResponseTime =
        responseTimes.reduce((sum, time) => sum + time, 0) / iterations
      const maxResponseTime = Math.max(...responseTimes)
      const minResponseTime = Math.min(...responseTimes)
      const variance =
        responseTimes.reduce(
          (sum, time) => sum + Math.pow(time - avgResponseTime, 2),
          0
        ) / iterations
      const standardDeviation = Math.sqrt(variance)

      console.log(`Response time stats:`)
      console.log(`  Average: ${avgResponseTime.toFixed(2)}ms`)
      console.log(`  Min: ${minResponseTime}ms`)
      console.log(`  Max: ${maxResponseTime}ms`)
      console.log(`  Standard Deviation: ${standardDeviation.toFixed(2)}ms`)

      // Performance assertions
      expect(avgResponseTime).toBeLessThan(200) // Average should be under 200ms
      expect(maxResponseTime).toBeLessThan(500) // No single request should exceed 500ms
      expect(standardDeviation).toBeLessThan(100) // Low variance in response times
    })
  })
})
