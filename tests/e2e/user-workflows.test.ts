import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import request from 'supertest'
import type { Response } from 'supertest'
import { app } from '@/server/index'
import { db, runMigrations } from '@/server/db/connection'
import { items } from '@/server/db/schema/items'
import { systems } from '@/server/db/schema/systems'
import { prices } from '@/server/db/schema/prices'
import { Server } from 'http'

const unwrap = <T = any>(response: Response): T => {
  const body = response.body
  if (body && typeof body === 'object' && 'data' in body) {
    return (body as { data: T }).data
  }
  return body as T
}

describe('End-to-End User Workflows', () => {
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
    // Clean all tables for fresh state
    await db.delete(prices)
    await db.delete(items)
    await db.delete(systems)
  })

  // NOTE: The comprehensive end-to-end workflows are now implemented in separate files:
  // - tests/e2e/complete-workflows/price-tracking-workflow.test.ts
  // - tests/e2e/complete-workflows/market-analysis-workflow.test.ts
  // - tests/e2e/complete-workflows/data-management-workflow.test.ts
  //
  // These provide the full user journey tests specified in TEST_SPEC.md.
  // The tests below are the original basic workflow tests.

  describe('Complete Trading Workflow', () => {
    it('should allow user to create items, systems, prices and find trade opportunities', async () => {
      // Step 1: Create items for trading
      const cobaltResponse = await request(app)
        .post('/api/v1/items')
        .send({
          name: 'Cobalt',
          baseValue: 628,
          category: 'Minerals',
          rarityTier: 4,
          stackSize: 9999,
          description: 'A common metal found throughout the galaxy',
        })
        .expect(201)

      const goldResponse = await request(app)
        .post('/api/v1/items')
        .send({
          name: 'Gold',
          baseValue: 740,
          category: 'Minerals',
          rarityTier: 3,
          stackSize: 1000,
          description: 'A precious metal',
        })
        .expect(201)

      const cobalt = unwrap(cobaltResponse)
      const gold = unwrap(goldResponse)

      expect(cobalt.name).toBe('Cobalt')
      expect(gold.name).toBe('Gold')

      // Step 2: Create systems for trading
      const buySystemResponse = await request(app)
        .post('/api/v1/systems')
        .send({
          name: 'Mining Hub Alpha',
          galacticCoordX: 1000,
          galacticCoordY: 2000,
          galacticCoordZ: 3000,
          economyType: 'mining',
          economyStrength: 3,
          conflictLevel: 1,
          galaxy: 'Euclid',
          hasSpaceStation: true,
          hasTradingPosts: true,
        })
        .expect(201)

      const sellSystemResponse = await request(app)
        .post('/api/v1/systems')
        .send({
          name: 'Trading Station Beta',
          galacticCoordX: 1200,
          galacticCoordY: 2100,
          galacticCoordZ: 3200,
          economyType: 'trading',
          economyStrength: 3,
          conflictLevel: 0,
          galaxy: 'Euclid',
          hasSpaceStation: true,
          hasTradingPosts: false,
        })
        .expect(201)

      const buySystem = unwrap(buySystemResponse)
      const sellSystem = unwrap(sellSystemResponse)

      expect(buySystem.name).toBe('Mining Hub Alpha')
      expect(sellSystem.name).toBe('Trading Station Beta')

      // Step 3: Record prices for items in different systems
      const buyPriceResponse = await request(app)
        .post('/api/v1/prices')
        .send({
          itemId: cobalt.id,
          systemId: buySystem.id,
          buyPrice: 500, // Cheaper in mining system
          sellPrice: null,
          stationType: 'space_station',
          dataSource: 'manual_entry',
          supplyLevel: 'high',
          demandLevel: 'low',
          reliability: 95,
          observedAt: new Date().toISOString(),
        })
        .expect(201)

      const sellPriceResponse = await request(app)
        .post('/api/v1/prices')
        .send({
          itemId: cobalt.id,
          systemId: sellSystem.id,
          buyPrice: null,
          sellPrice: 750, // More expensive in trading system
          stationType: 'space_station',
          dataSource: 'manual_entry',
          supplyLevel: 'low',
          demandLevel: 'high',
          reliability: 90,
          observedAt: new Date().toISOString(),
        })
        .expect(201)

      const buyPrice = unwrap(buyPriceResponse)
      const sellPrice = unwrap(sellPriceResponse)

      expect(buyPrice.buyPrice).toBe(500)
      expect(sellPrice.sellPrice).toBe(750)

      // Step 4: Search for trade opportunities using analysis endpoints
      const tradeOpportunitiesResponse = await request(app)
        .get('/api/v1/analysis/trade-opportunities')
        .query({
          minProfitMargin: 10,
          limit: 10,
        })
        .expect(200)

      const tradeOpportunities = unwrap(tradeOpportunitiesResponse)
      expect(tradeOpportunities).toHaveLength(1)
      const opportunity = tradeOpportunities[0]
      expect(opportunity.item.name).toBe('Cobalt')
      expect(opportunity.buyPrice).toBe(500)
      expect(opportunity.sellPrice).toBe(750)
      expect(opportunity.profitPerUnit).toBe(250)
      expect(opportunity.profitMargin).toBeCloseTo(33.33, 1) // (250/750) * 100

      // Step 5: Get trade route recommendations
      const tradeRoutesResponse = await request(app)
        .get('/api/v1/routes/recommendations')
        .query({
          originSystemId: buySystem.id,
          maxDistance: 1000,
          cargoCapacity: 48,
          limit: 5,
        })
        .expect(200)

      const tradeRoutes = unwrap(tradeRoutesResponse)
      expect(Array.isArray(tradeRoutes)).toBe(true)

      // Step 6: Get market analysis for the item
      const itemAnalysisResponse = await request(app)
        .get(`/api/v1/analysis/items/${cobalt.id}/market`)
        .expect(200)

      const itemAnalysis = itemAnalysisResponse.body
      expect(itemAnalysis.item.name).toBe('Cobalt')
      expect(itemAnalysis.priceStats.buyPrices.count).toBe(1)
      expect(itemAnalysis.priceStats.sellPrices.count).toBe(1)
    })
  })

  describe('Price Management Workflow', () => {
    it('should allow user to manage prices with validation and updates', async () => {
      // Setup: Create item and system
      const itemResponse = await request(app)
        .post('/api/v1/items')
        .send({
          name: 'Activated Cobalt',
          baseValue: 1234,
          category: 'Minerals',
          rarityTier: 2,
          stackSize: 9999,
        })
        .expect(201)

      const item = unwrap(itemResponse)

      const systemResponse = await request(app)
        .post('/api/v1/systems')
        .send({
          name: 'Test System',
          galacticCoordX: 1000,
          galacticCoordY: 2000,
          galacticCoordZ: 3000,
          economyType: 'manufacturing',
          economyStrength: 2,
          conflictLevel: 1,
          galaxy: 'Euclid',
        })
        .expect(201)

      const system = unwrap(systemResponse)

      // Step 1: Create initial price entry
      const priceResponse = await request(app)
        .post('/api/v1/prices')
        .send({
          itemId: item.id,
          systemId: system.id,
          buyPrice: 1000,
          sellPrice: 1400,
          stationType: 'space_station',
          dataSource: 'manual_entry',
          reliability: 85,
          observedAt: new Date().toISOString(),
        })
        .expect(201)

      const price = unwrap(priceResponse)

      expect(price.buyPrice).toBe(1000)
      expect(price.sellPrice).toBe(1400)

      // Step 2: Update price with new information
      const updatedPriceResponse = await request(app)
        .put(`/api/v1/prices/${price.id}`)
        .send({
          buyPrice: 1050,
          sellPrice: 1450,
          reliability: 90,
          observedAt: new Date().toISOString(),
        })
        .expect(200)

      const updatedPrice = unwrap(updatedPriceResponse)

      expect(updatedPrice.buyPrice).toBe(1050)
      expect(updatedPrice.sellPrice).toBe(1450)
      expect(updatedPrice.reliability).toBe(90)

      // Step 3: Get price history
      const priceHistoryResponse = await request(app)
        .get(`/api/v1/prices/history`)
        .query({
          itemId: item.id,
          systemId: system.id,
          days: 7,
        })
        .expect(200)

      const priceHistory = unwrap(priceHistoryResponse)
      expect(Array.isArray(priceHistory)).toBe(true)

      // Step 4: Search prices with filters
      const priceSearchResponse = await request(app)
        .get('/api/v1/prices')
        .query({
          itemId: item.id,
          minBuyPrice: 1000,
          maxBuyPrice: 1100,
        })
        .expect(200)

      const priceSearchData =
        priceSearchResponse.body.data || priceSearchResponse.body
      expect(priceSearchData).toHaveLength(1)
      expect(priceSearchData[0].id).toBe(price.id)
    })
  })

  describe('Data Import/Export Workflow', () => {
    it('should allow user to export and import data', async () => {
      // Setup: Create test data
      await request(app)
        .post('/api/v1/items')
        .send({
          name: 'Export Test Item',
          baseValue: 500,
          category: 'Test',
          rarityTier: 3,
          stackSize: 1000,
        })
        .expect(201)

      await request(app)
        .post('/api/v1/systems')
        .send({
          name: 'Export Test System',
          galacticCoordX: 500,
          galacticCoordY: 600,
          galacticCoordZ: 700,
          economyType: 'trading',
          economyStrength: 2,
          conflictLevel: 0,
          galaxy: 'Euclid',
        })
        .expect(201)

      // Step 1: Export items data
      const itemsExportResponse = await request(app)
        .get('/api/v1/data/export/items')
        .query({ format: 'json' })
        .expect(200)

      expect(Array.isArray(itemsExportResponse.body)).toBe(true)
      expect(itemsExportResponse.body).toHaveLength(1)
      expect(itemsExportResponse.body[0].name).toBe('Export Test Item')

      // Step 2: Export systems data
      const systemsExportResponse = await request(app)
        .get('/api/v1/data/export/systems')
        .query({ format: 'json' })
        .expect(200)

      expect(Array.isArray(systemsExportResponse.body)).toBe(true)
      expect(systemsExportResponse.body).toHaveLength(1)
      expect(systemsExportResponse.body[0].name).toBe('Export Test System')

      // Step 3: Test CSV export format
      const csvExportResponse = await request(app)
        .get('/api/v1/data/export/items')
        .query({ format: 'csv' })
        .expect(200)

      expect(typeof csvExportResponse.text).toBe('string')
      expect(csvExportResponse.text).toContain('Export Test Item')
      expect(csvExportResponse.text).toContain('name,baseValue,category') // CSV headers
    })
  })

  describe('Error Handling and Validation Workflow', () => {
    it('should handle validation errors gracefully across all endpoints', async () => {
      // Test invalid item creation
      const invalidItemResponse = await request(app)
        .post('/api/v1/items')
        .send({
          name: '', // Invalid: empty name
          baseValue: -100, // Invalid: negative value
          rarityTier: 10, // Invalid: out of range
        })
        .expect(400)

      expect(invalidItemResponse.body.error).toBe('Validation Error')
      expect(invalidItemResponse.body.details).toBeDefined()

      // Test invalid system creation
      const invalidSystemResponse = await request(app)
        .post('/api/v1/systems')
        .send({
          name: 'Test System',
          // Missing required coordinates
          economyType: 'invalid_economy', // Invalid economy type
        })
        .expect(400)

      expect(invalidSystemResponse.body.error).toBe('Validation Error')

      // Test 404 handling
      const notFoundResponse = await request(app)
        .get('/api/v1/items/999999')
        .expect(404)

      expect(notFoundResponse.body.error).toBe('Not Found')

      // Test method not allowed
      const methodNotAllowedResponse = await request(app)
        .patch('/api/v1/items')
        .expect(405)

      expect(methodNotAllowedResponse.body.error).toBe('Method Not Allowed')
    })
  })
})
