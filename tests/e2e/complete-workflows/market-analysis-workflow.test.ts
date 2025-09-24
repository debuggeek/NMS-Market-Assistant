import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import request from 'supertest'
import { Server } from 'http'
import { app } from '@/server/index'
import { runMigrations } from '@/server/db/connection'
import { WorkflowTestHelper, measureWorkflowPerformance } from '../helpers/workflow-helpers'
import {
  MARKET_ANALYSIS_HISTORICAL_DATA,
  JSON_IMPORT_DATA
} from '../fixtures/test-data'

describe('Market Analysis Workflow', () => {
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

  describe('Complete Market Analysis User Journey', () => {
    it('should complete full market analysis workflow: import → analyze trends → find opportunities → track profits', async () => {
      await measureWorkflowPerformance('Complete Market Analysis Workflow', async () => {
        // STEP 1: Import market data from external sources
        console.log('🔹 Step 1: Importing historical market data...')

        // First, create base items and systems for analysis
        const baseItems = await workflowHelper.createItemsFromTestData(
          MARKET_ANALYSIS_HISTORICAL_DATA.items
        )
        const baseSystems = await workflowHelper.createSystemsFromTestData(
          MARKET_ANALYSIS_HISTORICAL_DATA.systems
        )

        expect(baseItems).toHaveLength(MARKET_ANALYSIS_HISTORICAL_DATA.items.length)
        expect(baseSystems).toHaveLength(MARKET_ANALYSIS_HISTORICAL_DATA.systems.length)

        // Import additional systems via JSON import
        const systemImportResult = await workflowHelper.validateDataImport(
          'systems',
          JSON_IMPORT_DATA.systems,
          JSON_IMPORT_DATA.systems.length
        )
        expect(systemImportResult.success).toBe(true)

        // Generate and import historical price data
        const itemIdMap = workflowHelper.createItemIdMap(baseItems)
        const systemIdMap = workflowHelper.createSystemIdMap(baseSystems)

        const historicalPrices = MARKET_ANALYSIS_HISTORICAL_DATA.generateHistoricalPrices(
          Array.from(itemIdMap.keys()),
          Array.from(systemIdMap.keys())
        )

        const createdPrices = await workflowHelper.createPricesFromTestData(
          historicalPrices,
          itemIdMap,
          systemIdMap
        )

        expect(createdPrices.length).toBeGreaterThan(0)
        console.log(`   - Imported ${createdPrices.length} historical price points`)

        // STEP 2: Analyze price trends using historical data
        console.log('🔹 Step 2: Analyzing price trends over time...')

        for (const { response: item } of baseItems) {
          const trendAnalysis = await workflowHelper.validateHistoricalPriceAnalysis(
            item.id,
            {
              hasTrendData: true,
              hasReasonableDataPoints: true,
              includesVolatilityMetrics: true
            }
          )

          // Validate trend analysis contains useful insights
          expect(trendAnalysis.trends).toBeDefined()
          expect(trendAnalysis.trends.length).toBeGreaterThan(5) // Should have multiple data points
          expect(trendAnalysis.volatility).toBeDefined()
          expect(trendAnalysis.volatility.averageDeviation).toBeDefined()

          // Validate trend direction calculation
          if (trendAnalysis.summary) {
            expect(trendAnalysis.summary).toHaveProperty('direction') // 'up', 'down', 'stable'
            expect(trendAnalysis.summary).toHaveProperty('strength') // 0-1 scale
          }
        }

        // Analyze market-wide trends
        const marketOverviewResponse = await request(app)
          .get('/api/v1/analysis/market-overview')
          .query({ days: 30 })
          .expect(200)

        const marketOverview = marketOverviewResponse.body
        expect(marketOverview).toHaveProperty('totalItems')
        expect(marketOverview).toHaveProperty('totalSystems')
        expect(marketOverview).toHaveProperty('totalPricePoints')
        expect(marketOverview.totalItems).toBe(baseItems.length)
        expect(marketOverview.totalPricePoints).toBe(createdPrices.length)

        // STEP 3: Find optimal trading opportunities based on analysis
        console.log('🔹 Step 3: Identifying optimal trading opportunities...')

        const tradeOpportunitiesResponse = await request(app)
          .get('/api/v1/analysis/trade-opportunities')
          .query({
            minProfitMargin: 15, // 15% minimum profit margin
            maxRisk: 'medium',
            includeVolatilityScore: true,
            limit: 20
          })
          .expect(200)

        const opportunities = tradeOpportunitiesResponse.body
        expect(Array.isArray(opportunities)).toBe(true)
        expect(opportunities.length).toBeGreaterThan(0)

        // Validate opportunity quality
        opportunities.forEach((opportunity: any) => {
          expect(opportunity).toHaveProperty('item')
          expect(opportunity).toHaveProperty('buySystem')
          expect(opportunity).toHaveProperty('sellSystem')
          expect(opportunity).toHaveProperty('profitPerUnit')
          expect(opportunity).toHaveProperty('profitMargin')
          expect(opportunity).toHaveProperty('volatilityScore')

          expect(opportunity.profitMargin).toBeGreaterThanOrEqual(15) // Should meet minimum requirement
          expect(opportunity.volatilityScore).toBeGreaterThanOrEqual(0)
          expect(opportunity.volatilityScore).toBeLessThanOrEqual(1)
        })

        // Find opportunities for specific high-value items
        const quantumProcessorItem = baseItems.find(item =>
          item.input.name === 'Quantum Processors'
        )
        expect(quantumProcessorItem).toBeDefined()

        const specificOpportunitiesResponse = await request(app)
          .get('/api/v1/analysis/trade-opportunities')
          .query({
            itemId: quantumProcessorItem!.response.id,
            includeHistoricalPerformance: true
          })
          .expect(200)

        const specificOpportunities = specificOpportunitiesResponse.body
        expect(Array.isArray(specificOpportunities)).toBe(true)

        if (specificOpportunities.length > 0) {
          const bestOpportunity = specificOpportunities[0]
          expect(bestOpportunity.item.id).toBe(quantumProcessorItem!.response.id)
          expect(bestOpportunity).toHaveProperty('historicalPerformance')
        }

        // STEP 4: Track profit potential over time
        console.log('🔹 Step 4: Tracking profit potential and performance...')

        // Simulate profit tracking by analyzing recent vs historical performance
        const profitTrackingResponse = await request(app)
          .get('/api/v1/analysis/profit-tracking')
          .query({
            days: 30,
            groupBy: 'item'
          })
          .expect(200)

        const profitTracking = profitTrackingResponse.body
        expect(profitTracking).toHaveProperty('summary')
        expect(profitTracking).toHaveProperty('itemPerformance')
        expect(Array.isArray(profitTracking.itemPerformance)).toBe(true)

        // Validate profit tracking data
        profitTracking.itemPerformance.forEach((itemPerf: any) => {
          expect(itemPerf).toHaveProperty('itemId')
          expect(itemPerf).toHaveProperty('averageProfitMargin')
          expect(itemPerf).toHaveProperty('bestProfitMargin')
          expect(itemPerf).toHaveProperty('profitStability')
          expect(itemPerf).toHaveProperty('tradingVolume')
        })

        // Test portfolio-style analysis
        const portfolioAnalysisResponse = await request(app)
          .post('/api/v1/analysis/portfolio-simulation')
          .send({
            items: baseItems.slice(0, 3).map(item => ({
              itemId: item.response.id,
              allocation: 0.33 // Equal 33% allocation
            })),
            initialCapital: 1000000, // 1M units starting capital
            timeframe: 30 // 30 days
          })
          .expect(200)

        const portfolioResults = portfolioAnalysisResponse.body
        expect(portfolioResults).toHaveProperty('totalReturn')
        expect(portfolioResults).toHaveProperty('riskMetrics')
        expect(portfolioResults).toHaveProperty('itemContributions')

        // STEP 5: Generate comprehensive market analysis report
        console.log('🔹 Step 5: Generating comprehensive analysis report...')

        const marketReportResponse = await request(app)
          .get('/api/v1/analysis/market-report')
          .query({
            includeForecasts: true,
            includeTechnicalIndicators: true,
            format: 'detailed'
          })
          .expect(200)

        const marketReport = marketReportResponse.body
        expect(marketReport).toHaveProperty('summary')
        expect(marketReport).toHaveProperty('trends')
        expect(marketReport).toHaveProperty('opportunities')
        expect(marketReport).toHaveProperty('risks')
        expect(marketReport).toHaveProperty('forecasts')

        // Validate report completeness
        expect(marketReport.summary).toHaveProperty('totalMarketValue')
        expect(marketReport.summary).toHaveProperty('mostVolatileItems')
        expect(marketReport.summary).toHaveProperty('bestPerformingItems')

        // STEP 6: Export analysis results for external use
        console.log('🔹 Step 6: Exporting analysis results...')

        // Export detailed analysis data
        const analysisExportResponse = await request(app)
          .get('/api/v1/data/export/analysis')
          .query({
            format: 'json',
            includeHistoricalData: true,
            includePredictions: true
          })
          .expect(200)

        const exportedAnalysis = analysisExportResponse.body
        expect(exportedAnalysis).toHaveProperty('metadata')
        expect(exportedAnalysis).toHaveProperty('trends')
        expect(exportedAnalysis).toHaveProperty('opportunities')
        expect(exportedAnalysis).toHaveProperty('historicalData')

        // Validate exported data integrity
        expect(exportedAnalysis.metadata.exportDate).toBeDefined()
        expect(exportedAnalysis.metadata.dataPoints).toBeGreaterThan(0)
        expect(Array.isArray(exportedAnalysis.opportunities)).toBe(true)

        console.log(`✅ Market Analysis Workflow completed successfully:`)
        console.log(`   - Historical data points: ${createdPrices.length}`)
        console.log(`   - Trading opportunities found: ${opportunities.length}`)
        console.log(`   - Portfolio return simulated: ${portfolioResults.totalReturn?.toFixed(2)}%`)
      })
    })
  })

  describe('Advanced Market Analysis Features', () => {
    it('should perform correlation analysis between items', async () => {
      // Create base data
      const baseItems = await workflowHelper.createItemsFromTestData(
        MARKET_ANALYSIS_HISTORICAL_DATA.items
      )
      const baseSystems = await workflowHelper.createSystemsFromTestData(
        MARKET_ANALYSIS_HISTORICAL_DATA.systems
      )

      const itemIdMap = workflowHelper.createItemIdMap(baseItems)
      const systemIdMap = workflowHelper.createSystemIdMap(baseSystems)
      const historicalPrices = MARKET_ANALYSIS_HISTORICAL_DATA.generateHistoricalPrices(
        Array.from(itemIdMap.keys()),
        Array.from(systemIdMap.keys())
      )

      await workflowHelper.createPricesFromTestData(historicalPrices, itemIdMap, systemIdMap)

      // Test correlation analysis
      const correlationResponse = await request(app)
        .get('/api/v1/analysis/item-correlations')
        .query({
          itemIds: baseItems.slice(0, 3).map(item => item.response.id).join(','),
          days: 30
        })
        .expect(200)

      const correlations = correlationResponse.body
      expect(correlations).toHaveProperty('correlationMatrix')
      expect(correlations).toHaveProperty('strongCorrelations')

      // Validate correlation data
      expect(Array.isArray(correlations.strongCorrelations)).toBe(true)
      correlations.strongCorrelations.forEach((corr: any) => {
        expect(corr).toHaveProperty('item1Id')
        expect(corr).toHaveProperty('item2Id')
        expect(corr).toHaveProperty('correlationCoefficient')
        expect(corr.correlationCoefficient).toBeGreaterThanOrEqual(-1)
        expect(corr.correlationCoefficient).toBeLessThanOrEqual(1)
      })
    })

    it('should detect market anomalies and outliers', async () => {
      // Create test data with some intentional anomalies
      const baseItems = await workflowHelper.createItemsFromTestData([
        MARKET_ANALYSIS_HISTORICAL_DATA.items[0]
      ])
      const baseSystems = await workflowHelper.createSystemsFromTestData(
        MARKET_ANALYSIS_HISTORICAL_DATA.systems
      )

      // Create normal prices
      const itemIdMap = workflowHelper.createItemIdMap(baseItems)
      const systemIdMap = workflowHelper.createSystemIdMap(baseSystems)
      const normalPrices = MARKET_ANALYSIS_HISTORICAL_DATA.generateHistoricalPrices(
        Array.from(itemIdMap.keys()),
        Array.from(systemIdMap.keys())
      ).slice(0, 10)

      await workflowHelper.createPricesFromTestData(normalPrices, itemIdMap, systemIdMap)

      // Add an anomalous price (much higher than normal)
      const anomalousPrice = {
        itemId: baseItems[0].response.id,
        systemId: baseSystems[0].response.id,
        buyPrice: null,
        sellPrice: 50000, // Much higher than normal for Cobalt
        stationType: 'space_station' as const,
        dataSource: 'manual_entry' as const,
        reliability: 95,
        observedAt: new Date().toISOString(),
      }

      await request(app)
        .post('/api/v1/prices')
        .send(anomalousPrice)
        .expect(201)

      // Test anomaly detection
      const anomalyResponse = await request(app)
        .get('/api/v1/analysis/anomalies')
        .query({
          itemId: baseItems[0].response.id,
          days: 7,
          threshold: 2.0 // 2 standard deviations
        })
        .expect(200)

      const anomalies = anomalyResponse.body
      expect(Array.isArray(anomalies)).toBe(true)
      expect(anomalies.length).toBeGreaterThan(0)

      // Should detect our anomalous price
      const detectedAnomaly = anomalies.find((a: any) => a.price === 50000)
      expect(detectedAnomaly).toBeDefined()
      expect(detectedAnomaly.deviationScore).toBeGreaterThan(2.0)
    })

    it('should provide seasonal pattern analysis', async () => {
      // Create data spanning multiple "seasons" (weeks)
      const baseItems = await workflowHelper.createItemsFromTestData([
        MARKET_ANALYSIS_HISTORICAL_DATA.items[0]
      ])
      const baseSystems = await workflowHelper.createSystemsFromTestData([
        MARKET_ANALYSIS_HISTORICAL_DATA.systems[0]
      ])

      const itemIdMap = workflowHelper.createItemIdMap(baseItems)
      const systemIdMap = workflowHelper.createSystemIdMap(baseSystems)

      // Generate price data with artificial weekly patterns
      const seasonalPrices = []
      for (let week = 0; week < 12; week++) {
        for (let day = 0; day < 7; day++) {
          const daysAgo = week * 7 + day
          const basePrice = 628 // Cobalt base price

          // Create artificial weekly pattern (higher prices on weekends)
          const weekdayMultiplier = day >= 5 ? 1.2 : 0.9 // Weekend spike
          const price = Math.round(basePrice * weekdayMultiplier)

          seasonalPrices.push({
            itemId: Array.from(itemIdMap.keys())[0],
            systemId: Array.from(systemIdMap.keys())[0],
            buyPrice: price,
            sellPrice: null,
            stationType: 'space_station' as const,
            dataSource: 'manual_entry' as const,
            reliability: 90,
            observedAt: new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString(),
          })
        }
      }

      await workflowHelper.createPricesFromTestData(seasonalPrices, itemIdMap, systemIdMap)

      // Test seasonal analysis
      const seasonalResponse = await request(app)
        .get('/api/v1/analysis/seasonal-patterns')
        .query({
          itemId: baseItems[0].response.id,
          pattern: 'weekly',
          minCycles: 4
        })
        .expect(200)

      const seasonalAnalysis = seasonalResponse.body
      expect(seasonalAnalysis).toHaveProperty('patterns')
      expect(seasonalAnalysis).toHaveProperty('significance')
      expect(seasonalAnalysis.patterns).toHaveProperty('weekly')

      // Should detect the weekend price pattern
      const weeklyPattern = seasonalAnalysis.patterns.weekly
      expect(weeklyPattern).toHaveProperty('peakDays')
      expect(weeklyPattern).toHaveProperty('lowDays')
    })
  })
})