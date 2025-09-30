import request from 'supertest'
import type { Response } from 'supertest'
import { Express } from 'express'
import { db } from '@/server/db/connection'
import { items, systems, prices } from '@/server/db/schema'
import {
  WorkflowTestItem,
  WorkflowTestSystem,
  WorkflowTestPrice,
} from '../fixtures/test-data'

export interface WorkflowContext {
  app: Express
  createdItems: Array<{ input: WorkflowTestItem; response: any }>
  createdSystems: Array<{ input: WorkflowTestSystem; response: any }>
  createdPrices: Array<{ input: WorkflowTestPrice; response: any }>
  exportedData: {
    json?: any
    csv?: string
  }
}

export class WorkflowTestHelper {
  private app: Express

  constructor(app: Express) {
    this.app = app
  }

  private unwrapResponse<T = any>(response: Response): T {
    const body = response.body
    if (body && typeof body === 'object' && 'data' in body) {
      return (body as { data: T }).data
    }
    return body as T
  }

  async cleanDatabase(): Promise<void> {
    await db.delete(prices)
    await db.delete(items)
    await db.delete(systems)
  }

  async createItemsFromTestData(
    testItems: WorkflowTestItem[]
  ): Promise<Array<{ input: WorkflowTestItem; response: any }>> {
    const results: Array<{ input: WorkflowTestItem; response: any }> = []

    for (const item of testItems) {
      const response = await request(this.app)
        .post('/api/v1/items')
        .send(item)
        .expect(201)

      results.push({
        input: item,
        response: this.unwrapResponse(response),
      })
    }

    return results
  }

  async createSystemsFromTestData(
    testSystems: WorkflowTestSystem[]
  ): Promise<Array<{ input: WorkflowTestSystem; response: any }>> {
    const results: Array<{ input: WorkflowTestSystem; response: any }> = []

    for (const system of testSystems) {
      const response = await request(this.app)
        .post('/api/v1/systems')
        .send(system)
        .expect(201)

      results.push({
        input: system,
        response: this.unwrapResponse(response),
      })
    }

    return results
  }

  async createPricesFromTestData(
    testPrices: WorkflowTestPrice[],
    itemMap: Map<string, string>, // Test item index to actual ID
    systemMap: Map<string, string> // Test system index to actual ID
  ): Promise<Array<{ input: WorkflowTestPrice; response: any }>> {
    const results: Array<{ input: WorkflowTestPrice; response: any }> = []

    for (const price of testPrices) {
      const actualItemId = itemMap.get(price.itemId)
      const actualSystemId = systemMap.get(price.systemId)

      if (!actualItemId || !actualSystemId) {
        throw new Error(
          `Missing mapping for itemId: ${price.itemId} or systemId: ${price.systemId}`
        )
      }

      const priceData = {
        ...price,
        itemId: actualItemId,
        systemId: actualSystemId,
      }

      const response = await request(this.app)
        .post('/api/v1/prices')
        .send(priceData)
        .expect(201)

      results.push({
        input: price,
        response: this.unwrapResponse(response),
      })
    }

    return results
  }

  async validatePriceComparison(
    itemId: string,
    expectedPatterns: {
      hasMultipleSystems: boolean
      hasReasonablePriceVariation: boolean
      includesProfitOpportunities: boolean
    }
  ): Promise<void> {
    const response = await request(this.app)
      .get(`/api/v1/analysis/items/${itemId}/market`)
      .expect(200)

    const marketData = response.body

    // Validate multiple systems data
    if (expectedPatterns.hasMultipleSystems) {
      expect(marketData.priceStats.buyPrices.count).toBeGreaterThan(1)
      expect(marketData.priceStats.sellPrices.count).toBeGreaterThan(1)
    }

    // Validate price variation
    if (expectedPatterns.hasReasonablePriceVariation) {
      const buyPrices = marketData.priceStats.buyPrices
      const sellPrices = marketData.priceStats.sellPrices

      if (buyPrices.min && buyPrices.max) {
        expect(buyPrices.max - buyPrices.min).toBeGreaterThan(0)
      }
      if (sellPrices.min && sellPrices.max) {
        expect(sellPrices.max - sellPrices.min).toBeGreaterThan(0)
      }
    }

    // Validate profit opportunities
    if (
      expectedPatterns.includesProfitOpportunities &&
      marketData.opportunities
    ) {
      expect(marketData.opportunities.length).toBeGreaterThan(0)
      marketData.opportunities.forEach((opp: any) => {
        expect(opp.profitPerUnit).toBeGreaterThan(0)
        expect(opp.profitMargin).toBeGreaterThan(0)
      })
    }
  }

  async validateTradeRouteGeneration(
    originSystemId: string,
    expectedResults: {
      hasRoutes: boolean
      routesIncludeProfitability: boolean
      routesIncludeDistance: boolean
    }
  ): Promise<any[]> {
    const response = await request(this.app)
      .get('/api/v1/routes/recommendations')
      .query({
        originSystemId,
        maxDistance: 1000,
        cargoCapacity: 48,
        limit: 10,
      })
      .expect(200)

    const routes = response.body

    if (expectedResults.hasRoutes) {
      expect(Array.isArray(routes)).toBe(true)
      expect(routes.length).toBeGreaterThan(0)
    }

    if (expectedResults.routesIncludeProfitability) {
      routes.forEach((route: any) => {
        expect(route).toHaveProperty('totalProfit')
        expect(route.totalProfit).toBeGreaterThan(0)
      })
    }

    if (expectedResults.routesIncludeDistance) {
      routes.forEach((route: any) => {
        expect(route).toHaveProperty('totalDistance')
        expect(route.totalDistance).toBeGreaterThan(0)
      })
    }

    return routes
  }

  async validateDataExport(
    exportType: 'items' | 'systems' | 'prices',
    format: 'json' | 'csv',
    expectedCount: number
  ): Promise<{ data: any; contentType: string }> {
    const response = await request(this.app)
      .get(`/api/v1/data/export/${exportType}`)
      .query({ format })
      .expect(200)

    if (format === 'json') {
      expect(Array.isArray(response.body)).toBe(true)
      expect(response.body).toHaveLength(expectedCount)
      expect(response.headers['content-type']).toMatch(/application\/json/)
    } else {
      expect(typeof response.text).toBe('string')
      expect(response.text.split('\n').length - 1).toBeGreaterThanOrEqual(
        expectedCount
      ) // Account for headers
      expect(response.headers['content-type']).toMatch(/text\/csv/)
    }

    return {
      data: format === 'json' ? response.body : response.text,
      contentType: response.headers['content-type'],
    }
  }

  async validateDataImport(
    importType: 'items' | 'systems',
    data: any,
    expectedSuccessCount: number
  ): Promise<any> {
    const response = await request(this.app)
      .post(`/api/v1/data/import/${importType}`)
      .send({ data })
      .expect(200)

    expect(response.body.success).toBe(true)
    expect(response.body.imported).toBe(expectedSuccessCount)

    return response.body
  }

  async validateHistoricalPriceAnalysis(
    itemId: string,
    expectedPatterns: {
      hasTrendData: boolean
      hasReasonableDataPoints: boolean
      includesVolatilityMetrics: boolean
    }
  ): Promise<any> {
    const response = await request(this.app)
      .get('/api/v1/analysis/price-trends')
      .query({
        itemId,
        days: 30,
        includeVolatility: true,
      })
      .expect(200)

    const trendData = response.body

    if (expectedPatterns.hasTrendData) {
      expect(trendData).toHaveProperty('trends')
      expect(Array.isArray(trendData.trends)).toBe(true)
    }

    if (expectedPatterns.hasReasonableDataPoints) {
      expect(trendData.trends.length).toBeGreaterThan(1)
    }

    if (expectedPatterns.includesVolatilityMetrics) {
      expect(trendData).toHaveProperty('volatility')
      expect(trendData.volatility).toHaveProperty('averageDeviation')
    }

    return trendData
  }

  async validateDuplicateDetection(
    entityType: 'items' | 'systems',
    expectedDuplicateCount: number
  ): Promise<any> {
    const response = await request(this.app)
      .get(`/api/v1/data/duplicates/${entityType}`)
      .expect(200)

    expect(Array.isArray(response.body)).toBe(true)
    expect(response.body.length).toBe(expectedDuplicateCount)

    response.body.forEach((duplicate: any) => {
      expect(duplicate).toHaveProperty('group')
      expect(duplicate).toHaveProperty('items')
      expect(duplicate.items.length).toBeGreaterThanOrEqual(2)
    })

    return response.body
  }

  async validateDataCleaning(
    entityType: 'items' | 'systems',
    duplicateGroups: any[],
    expectedRemainingCount: number
  ): Promise<any> {
    const response = await request(this.app)
      .post(`/api/v1/data/clean/${entityType}`)
      .send({ duplicateGroups })
      .expect(200)

    expect(response.body.success).toBe(true)
    expect(response.body.remaining).toBe(expectedRemainingCount)
    expect(response.body.removed).toBeGreaterThan(0)

    return response.body
  }

  async validateDataIntegrity(): Promise<{
    itemsCount: number
    systemsCount: number
    pricesCount: number
    orphanedPrices: number
  }> {
    const [itemsResponse, systemsResponse, pricesResponse] = await Promise.all([
      request(this.app).get('/api/v1/items').expect(200),
      request(this.app).get('/api/v1/systems').expect(200),
      request(this.app).get('/api/v1/prices').expect(200),
    ])

    const integrityCheck = await request(this.app)
      .get('/api/v1/data/integrity-check')
      .expect(200)

    return {
      itemsCount:
        itemsResponse.body.data?.length || itemsResponse.body.length || 0,
      systemsCount:
        systemsResponse.body.data?.length || systemsResponse.body.length || 0,
      pricesCount:
        pricesResponse.body.data?.length || pricesResponse.body.length || 0,
      orphanedPrices: integrityCheck.body.orphanedPrices || 0,
    }
  }

  async waitForProcessingComplete(
    endpoint: string,
    timeout: number = 30000
  ): Promise<void> {
    const startTime = Date.now()

    while (Date.now() - startTime < timeout) {
      try {
        const response = await request(this.app).get(endpoint).expect(200)

        if (response.body.status === 'complete') {
          return
        }
      } catch (error) {
        // Continue polling
      }

      await new Promise(resolve => setTimeout(resolve, 1000))
    }

    throw new Error(`Processing did not complete within ${timeout}ms`)
  }

  createItemIdMap(
    createdItems: Array<{ input: WorkflowTestItem; response: any }>
  ): Map<string, string> {
    const map = new Map<string, string>()
    createdItems.forEach((item, index) => {
      map.set(`item-${index + 1}`, item.response.id)
    })
    return map
  }

  createSystemIdMap(
    createdSystems: Array<{ input: WorkflowTestSystem; response: any }>
  ): Map<string, string> {
    const map = new Map<string, string>()
    createdSystems.forEach((system, index) => {
      map.set(`system-${index + 1}`, system.response.id)
    })
    return map
  }
}

export const createWorkflowContext = (app: Express): WorkflowContext => ({
  app,
  createdItems: [],
  createdSystems: [],
  createdPrices: [],
  exportedData: {},
})

export const measureWorkflowPerformance = async (
  workflowName: string,
  workflowFn: () => Promise<void>
): Promise<{ duration: number; memoryUsage: NodeJS.MemoryUsage }> => {
  const startTime = process.hrtime.bigint()
  const startMemory = process.memoryUsage()

  await workflowFn()

  const endTime = process.hrtime.bigint()
  const endMemory = process.memoryUsage()

  const duration = Number(endTime - startTime) / 1000000 // Convert to milliseconds

  console.log(
    `Workflow "${workflowName}" completed in ${duration.toFixed(2)}ms`
  )

  return {
    duration,
    memoryUsage: {
      rss: endMemory.rss - startMemory.rss,
      heapTotal: endMemory.heapTotal - startMemory.heapTotal,
      heapUsed: endMemory.heapUsed - startMemory.heapUsed,
      external: endMemory.external - startMemory.external,
      arrayBuffers: endMemory.arrayBuffers - startMemory.arrayBuffers,
    },
  }
}
