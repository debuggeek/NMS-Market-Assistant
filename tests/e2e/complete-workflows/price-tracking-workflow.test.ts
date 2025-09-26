import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import request from 'supertest'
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
  generatePriceData,
} from '../fixtures/test-data'

describe('Complete Price Tracking Workflow', () => {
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

  describe('Complete Price Tracking User Journey', () => {
    it('should complete full price tracking workflow: items → systems → prices → analysis → routes → export', async () => {
      await measureWorkflowPerformance(
        'Complete Price Tracking Workflow',
        async () => {
          // STEP 1: Add new items for trading
          console.log('🔹 Step 1: Creating items for price tracking...')
          const createdItems =
            await workflowHelper.createItemsFromTestData(PRICE_TRACKING_ITEMS)

          expect(createdItems).toHaveLength(PRICE_TRACKING_ITEMS.length)
          createdItems.forEach((item, index) => {
            expect(item.response.name).toBe(PRICE_TRACKING_ITEMS[index].name)
            expect(item.response.baseValue).toBe(
              PRICE_TRACKING_ITEMS[index].baseValue
            )
            expect(item.response.category).toBe(
              PRICE_TRACKING_ITEMS[index].category
            )
            expect(item.response.id).toBeDefined()
          })

          // STEP 2: Create systems in multiple economic regions
          console.log(
            '🔹 Step 2: Creating systems with different economic profiles...'
          )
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

          // STEP 3: Record prices in multiple systems
          console.log('🔹 Step 3: Recording prices across different systems...')
          const itemIdMap = workflowHelper.createItemIdMap(createdItems)
          const systemIdMap = workflowHelper.createSystemIdMap(createdSystems)

          const testPrices = generatePriceData(
            Array.from(itemIdMap.keys()),
            Array.from(systemIdMap.keys())
          )

          const createdPrices = await workflowHelper.createPricesFromTestData(
            testPrices,
            itemIdMap,
            systemIdMap
          )

          expect(createdPrices.length).toBeGreaterThan(0)
          createdPrices.forEach(price => {
            expect(price.response.id).toBeDefined()
            expect(price.response.itemId).toBeDefined()
            expect(price.response.systemId).toBeDefined()
            expect(
              price.response.buyPrice || price.response.sellPrice
            ).toBeTruthy()
          })

          // STEP 4: View price comparison across systems
          console.log('🔹 Step 4: Analyzing price comparisons...')
          for (const { response: item } of createdItems) {
            await workflowHelper.validatePriceComparison(item.id, {
              hasMultipleSystems: true,
              hasReasonablePriceVariation: true,
              includesProfitOpportunities: true,
            })
          }

          // Verify specific price analysis for Cobalt (should have good mining vs trading system spread)
          const cobaltItem = createdItems.find(
            item => item.input.name === 'Cobalt'
          )
          expect(cobaltItem).toBeDefined()

          await workflowHelper.validatePriceComparison(
            cobaltItem!.response.id,
            {
              hasMultipleSystems: true,
              hasReasonablePriceVariation: true,
              includesProfitOpportunities: true,
            }
          )

          // STEP 5: Generate trade routes based on price data
          console.log('🔹 Step 5: Generating optimal trade routes...')
          const miningSystem = createdSystems.find(
            s => s.input.economyType === 'mining'
          )
          expect(miningSystem).toBeDefined()

          const tradeRoutes = await workflowHelper.validateTradeRouteGeneration(
            miningSystem!.response.id,
            {
              hasRoutes: true,
              routesIncludeProfitability: true,
              routesIncludeDistance: true,
            }
          )

          // Validate route quality
          expect(tradeRoutes.length).toBeGreaterThan(0)
          const bestRoute = tradeRoutes[0] // Routes should be sorted by profitability

          expect(bestRoute).toHaveProperty('totalProfit')
          expect(bestRoute).toHaveProperty('totalDistance')
          expect(bestRoute).toHaveProperty('estimatedTime')
          expect(bestRoute.totalProfit).toBeGreaterThan(0)

          // Validate route contains profitable item trades
          if ('legs' in bestRoute) {
            // Multi-hop route
            expect(bestRoute.legs).toBeDefined()
            expect(bestRoute.legs.length).toBeGreaterThan(0)
            bestRoute.legs.forEach((leg: any) => {
              expect(leg.profit).toBeGreaterThan(0)
              expect(leg.item).toBeDefined()
            })
          } else {
            // Single hop route
            expect(bestRoute.profit).toBeGreaterThan(0)
            expect(bestRoute.item).toBeDefined()
          }

          // STEP 6: Export comprehensive data in multiple formats
          console.log('🔹 Step 6: Exporting data in JSON and CSV formats...')

          // Export items in JSON format
          const itemsJsonExport = await workflowHelper.validateDataExport(
            'items',
            'json',
            createdItems.length
          )
          expect(itemsJsonExport.data).toHaveLength(createdItems.length)
          expect(itemsJsonExport.contentType).toMatch(/application\/json/)

          // Export items in CSV format
          const itemsCsvExport = await workflowHelper.validateDataExport(
            'items',
            'csv',
            createdItems.length
          )
          expect(typeof itemsCsvExport.data).toBe('string')
          expect(itemsCsvExport.data).toContain('name,baseValue,category')
          expect(itemsCsvExport.contentType).toMatch(/text\/csv/)

          // Export systems data
          const systemsJsonExport = await workflowHelper.validateDataExport(
            'systems',
            'json',
            createdSystems.length
          )
          expect(systemsJsonExport.data).toHaveLength(createdSystems.length)

          // Export price data
          const pricesJsonExport = await workflowHelper.validateDataExport(
            'prices',
            'json',
            createdPrices.length
          )
          expect(pricesJsonExport.data).toHaveLength(createdPrices.length)

          // Validate exported price data contains analysis-ready information
          const exportedPrices = pricesJsonExport.data
          exportedPrices.forEach((price: any) => {
            expect(price).toHaveProperty('itemId')
            expect(price).toHaveProperty('systemId')
            expect(price.buyPrice || price.sellPrice).toBeTruthy()
            expect(price).toHaveProperty('observedAt')
            expect(price).toHaveProperty('reliability')
          })

          // STEP 7: Verify data integrity throughout the workflow
          console.log('🔹 Step 7: Validating data integrity...')
          const integrityResults = await workflowHelper.validateDataIntegrity()

          expect(integrityResults.itemsCount).toBe(createdItems.length)
          expect(integrityResults.systemsCount).toBe(createdSystems.length)
          expect(integrityResults.pricesCount).toBe(createdPrices.length)
          expect(integrityResults.orphanedPrices).toBe(0) // No orphaned price entries

          console.log(`✅ Workflow completed successfully:`)
          console.log(`   - Items created: ${integrityResults.itemsCount}`)
          console.log(`   - Systems created: ${integrityResults.systemsCount}`)
          console.log(`   - Prices recorded: ${integrityResults.pricesCount}`)
          console.log(`   - Trade routes generated: ${tradeRoutes.length}`)
        }
      )
    })
  })

  describe('Price Tracking Edge Cases and Error Handling', () => {
    it('should handle missing price data gracefully', async () => {
      // Create items and systems but no prices
      const createdItems = await workflowHelper.createItemsFromTestData([
        PRICE_TRACKING_ITEMS[0],
      ])
      await workflowHelper.createSystemsFromTestData([
        PRICE_TRACKING_SYSTEMS[0],
      ])

      // Try to get price analysis for item with no prices
      const response = await request(app)
        .get(`/api/v1/analysis/items/${createdItems[0].response.id}/market`)
        .expect(200)

      expect(response.body.priceStats.buyPrices.count).toBe(0)
      expect(response.body.priceStats.sellPrices.count).toBe(0)
      expect(response.body.opportunities || []).toHaveLength(0)
    })

    it('should validate price data consistency', async () => {
      const createdItems = await workflowHelper.createItemsFromTestData([
        PRICE_TRACKING_ITEMS[0],
      ])
      const createdSystems = await workflowHelper.createSystemsFromTestData([
        PRICE_TRACKING_SYSTEMS[0],
      ])

      // Try to create price with invalid data
      const invalidPriceResponse = await request(app)
        .post('/api/v1/prices')
        .send({
          itemId: createdItems[0].response.id,
          systemId: createdSystems[0].response.id,
          buyPrice: -100, // Invalid negative price
          sellPrice: null,
          stationType: 'space_station',
          dataSource: 'manual_entry',
          observedAt: new Date().toISOString(),
        })
        .expect(400)

      expect(invalidPriceResponse.body.error).toBe('Validation Error')
    })

    it('should handle large datasets efficiently', async () => {
      // Create a larger dataset to test performance
      const manyItems = Array.from({ length: 20 }, (_, i) => ({
        ...PRICE_TRACKING_ITEMS[i % PRICE_TRACKING_ITEMS.length],
        name: `${PRICE_TRACKING_ITEMS[i % PRICE_TRACKING_ITEMS.length].name} ${i + 1}`,
      }))

      const performance = await measureWorkflowPerformance(
        'Large Dataset Price Tracking',
        async () => {
          const createdItems =
            await workflowHelper.createItemsFromTestData(manyItems)
          const createdSystems = await workflowHelper.createSystemsFromTestData(
            PRICE_TRACKING_SYSTEMS
          )

          const itemIdMap = workflowHelper.createItemIdMap(createdItems)
          const systemIdMap = workflowHelper.createSystemIdMap(createdSystems)

          const testPrices = generatePriceData(
            Array.from(itemIdMap.keys()),
            Array.from(systemIdMap.keys())
          )

          await workflowHelper.createPricesFromTestData(
            testPrices,
            itemIdMap,
            systemIdMap
          )
        }
      )

      // Performance should be reasonable even with larger datasets
      expect(performance.duration).toBeLessThan(30000) // Less than 30 seconds
    })
  })
})
