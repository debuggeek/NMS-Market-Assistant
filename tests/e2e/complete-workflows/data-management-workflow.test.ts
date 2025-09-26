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
  DATA_MANAGEMENT_SAMPLE_DATA,
  CSV_IMPORT_DATA,
  JSON_IMPORT_DATA,
} from '../fixtures/test-data'

describe('Data Management Workflow', () => {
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

  describe('Complete Data Management User Journey', () => {
    it('should complete full data management workflow: import → clean duplicates → update outdated → export refined', async () => {
      await measureWorkflowPerformance(
        'Complete Data Management Workflow',
        async () => {
          // STEP 1: Import existing data with potential duplicates and inconsistencies
          console.log(
            '🔹 Step 1: Importing raw data with duplicates and inconsistencies...'
          )

          // Import items with duplicates
          const duplicateItems = DATA_MANAGEMENT_SAMPLE_DATA.duplicateItems
          const importedItems =
            await workflowHelper.createItemsFromTestData(duplicateItems)

          expect(importedItems.length).toBe(duplicateItems.length)
          console.log(
            `   - Imported ${importedItems.length} items (including duplicates)`
          )

          // Import systems with duplicates
          const duplicateSystems = DATA_MANAGEMENT_SAMPLE_DATA.duplicateSystems
          const importedSystems =
            await workflowHelper.createSystemsFromTestData(duplicateSystems)

          expect(importedSystems.length).toBe(duplicateSystems.length)
          console.log(
            `   - Imported ${importedSystems.length} systems (including duplicates)`
          )

          // Import additional data via CSV
          const csvImportResult = await request(app)
            .post('/api/v1/data/import/csv')
            .send({
              data: CSV_IMPORT_DATA,
              type: 'items',
              skipDuplicates: false, // Allow duplicates for this test
            })
            .expect(200)

          expect(csvImportResult.body.success).toBe(true)
          console.log(
            `   - Imported ${csvImportResult.body.imported} items from CSV`
          )

          // Import JSON data
          const jsonImportResult = await workflowHelper.validateDataImport(
            'systems',
            JSON_IMPORT_DATA.systems,
            JSON_IMPORT_DATA.systems.length
          )
          expect(jsonImportResult.success).toBe(true)

          // Add some outdated price data
          const itemIdMap = workflowHelper.createItemIdMap(
            importedItems.slice(0, 4)
          ) // Use original items
          const systemIdMap = workflowHelper.createSystemIdMap(
            importedSystems.slice(0, 4)
          )

          const outdatedPrices = DATA_MANAGEMENT_SAMPLE_DATA.outdatedPrices(
            Array.from(itemIdMap.keys()),
            Array.from(systemIdMap.keys())
          )

          await workflowHelper.createPricesFromTestData(
            outdatedPrices,
            itemIdMap,
            systemIdMap
          )
          console.log(
            `   - Added ${outdatedPrices.length} outdated price entries`
          )

          // STEP 2: Clean duplicate entries using deduplication services
          console.log(
            '🔹 Step 2: Identifying and cleaning duplicate entries...'
          )

          // Detect duplicate items
          const itemDuplicates =
            await workflowHelper.validateDuplicateDetection(
              'items',
              2 // Expecting 2 groups: original vs. duplicates of Cobalt
            )

          expect(itemDuplicates.length).toBe(2) // Should find Cobalt duplicates and any CSV duplicates
          console.log(
            `   - Found ${itemDuplicates.length} duplicate item groups`
          )

          // Detect duplicate systems
          const systemDuplicates =
            await workflowHelper.validateDuplicateDetection(
              'systems',
              1 // Expecting 1 group: Korvax Mining duplicate
            )

          expect(systemDuplicates.length).toBe(1)
          console.log(
            `   - Found ${systemDuplicates.length} duplicate system groups`
          )

          // Clean item duplicates (keep the first, remove others)
          const itemsBeforeCleaning = await request(app)
            .get('/api/v1/items')
            .expect(200)
          const initialItemCount =
            itemsBeforeCleaning.body.data?.length ||
            itemsBeforeCleaning.body.length

          const itemCleaningResult = await workflowHelper.validateDataCleaning(
            'items',
            itemDuplicates,
            initialItemCount -
              itemDuplicates.reduce(
                (sum, group) => sum + group.items.length - 1,
                0
              )
          )

          expect(itemCleaningResult.success).toBe(true)
          expect(itemCleaningResult.removed).toBeGreaterThan(0)
          console.log(
            `   - Removed ${itemCleaningResult.removed} duplicate items`
          )

          // Clean system duplicates
          const systemsBeforeCleaning = await request(app)
            .get('/api/v1/systems')
            .expect(200)
          const initialSystemCount =
            systemsBeforeCleaning.body.data?.length ||
            systemsBeforeCleaning.body.length

          const systemCleaningResult =
            await workflowHelper.validateDataCleaning(
              'systems',
              systemDuplicates,
              initialSystemCount -
                systemDuplicates.reduce(
                  (sum, group) => sum + group.items.length - 1,
                  0
                )
            )

          expect(systemCleaningResult.success).toBe(true)
          expect(systemCleaningResult.removed).toBeGreaterThan(0)
          console.log(
            `   - Removed ${systemCleaningResult.removed} duplicate systems`
          )

          // STEP 3: Update outdated information with timestamp validation
          console.log('🔹 Step 3: Updating outdated information...')

          // Identify outdated prices (older than 7 days)
          const outdatedPricesResponse = await request(app)
            .get('/api/v1/prices/outdated')
            .query({
              daysThreshold: 7,
              includeDetails: true,
            })
            .expect(200)

          const outdatedPricesList = outdatedPricesResponse.body
          expect(Array.isArray(outdatedPricesList)).toBe(true)
          expect(outdatedPricesList.length).toBe(outdatedPrices.length)
          console.log(
            `   - Identified ${outdatedPricesList.length} outdated prices`
          )

          // Update outdated prices with fresh data
          let updatedPricesCount = 0
          for (const outdatedPrice of outdatedPricesList) {
            const updatedPriceData = {
              buyPrice: outdatedPrice.buyPrice
                ? Math.round(outdatedPrice.buyPrice * 1.1)
                : null,
              sellPrice: outdatedPrice.sellPrice
                ? Math.round(outdatedPrice.sellPrice * 1.1)
                : null,
              reliability: 95,
              observedAt: new Date().toISOString(), // Fresh timestamp
            }

            await request(app)
              .put(`/api/v1/prices/${outdatedPrice.id}`)
              .send(updatedPriceData)
              .expect(200)

            updatedPricesCount++
          }

          expect(updatedPricesCount).toBe(outdatedPricesList.length)
          console.log(`   - Updated ${updatedPricesCount} outdated prices`)

          // Update item information (e.g., base values from market analysis)
          const itemsToUpdate = await request(app)
            .get('/api/v1/items')
            .expect(200)
          const currentItems = itemsToUpdate.body.data || itemsToUpdate.body

          let updatedItemsCount = 0
          for (const item of currentItems.slice(0, 3)) {
            const updatedItemData = {
              baseValue: Math.round(item.baseValue * 1.05), // 5% market appreciation
              description: `${item.description} (Updated from market data)`,
            }

            await request(app)
              .put(`/api/v1/items/${item.id}`)
              .send(updatedItemData)
              .expect(200)

            updatedItemsCount++
          }

          console.log(`   - Updated ${updatedItemsCount} item records`)

          // STEP 4: Validate data consistency after updates
          console.log('🔹 Step 4: Validating data consistency...')

          const finalIntegrity = await workflowHelper.validateDataIntegrity()
          expect(finalIntegrity.orphanedPrices).toBe(0) // No orphaned prices after cleaning

          // Validate no more duplicate detection after cleaning
          const remainingItemDuplicates = await request(app)
            .get('/api/v1/data/duplicates/items')
            .expect(200)

          const remainingSystemDuplicates = await request(app)
            .get('/api/v1/data/duplicates/systems')
            .expect(200)

          expect(remainingItemDuplicates.body.length).toBe(0)
          expect(remainingSystemDuplicates.body.length).toBe(0)
          console.log(`   - Verified no remaining duplicates`)

          // Validate that all prices are now recent
          const stillOutdatedPrices = await request(app)
            .get('/api/v1/prices/outdated')
            .query({ daysThreshold: 7 })
            .expect(200)

          expect(stillOutdatedPrices.body.length).toBe(0)
          console.log(`   - Verified all prices are now current`)

          // STEP 5: Export refined dataset with integrity checks
          console.log('🔹 Step 5: Exporting refined and cleaned dataset...')

          // Export cleaned items
          const cleanedItemsExport = await workflowHelper.validateDataExport(
            'items',
            'json',
            finalIntegrity.itemsCount
          )

          expect(cleanedItemsExport.data).toHaveLength(
            finalIntegrity.itemsCount
          )

          // Validate exported items have updated information
          const exportedItems = cleanedItemsExport.data
          const updatedItemsInExport = exportedItems.filter((item: any) =>
            item.description?.includes('Updated from market data')
          )
          expect(updatedItemsInExport.length).toBe(updatedItemsCount)

          // Export systems in CSV format for external tools
          const systemsCsvExport = await workflowHelper.validateDataExport(
            'systems',
            'csv',
            finalIntegrity.systemsCount
          )

          expect(typeof systemsCsvExport.data).toBe('string')
          expect(systemsCsvExport.data).toContain(
            'name,galacticCoordX,galacticCoordY'
          )

          // Export comprehensive dataset including relationships
          const comprehensiveExportResponse = await request(app)
            .get('/api/v1/data/export/comprehensive')
            .query({
              format: 'json',
              includeRelationships: true,
              includeMetadata: true,
            })
            .expect(200)

          const comprehensiveExport = comprehensiveExportResponse.body
          expect(comprehensiveExport).toHaveProperty('items')
          expect(comprehensiveExport).toHaveProperty('systems')
          expect(comprehensiveExport).toHaveProperty('prices')
          expect(comprehensiveExport).toHaveProperty('metadata')

          // Validate metadata includes cleaning information
          expect(comprehensiveExport.metadata).toHaveProperty('exportDate')
          expect(comprehensiveExport.metadata).toHaveProperty('totalRecords')
          expect(comprehensiveExport.metadata).toHaveProperty(
            'dataQualityScore'
          )

          // STEP 6: Generate data quality report
          console.log('🔹 Step 6: Generating final data quality report...')

          const qualityReportResponse = await request(app)
            .get('/api/v1/data/quality-report')
            .expect(200)

          const qualityReport = qualityReportResponse.body
          expect(qualityReport).toHaveProperty('overallScore')
          expect(qualityReport).toHaveProperty('itemsQuality')
          expect(qualityReport).toHaveProperty('systemsQuality')
          expect(qualityReport).toHaveProperty('pricesQuality')
          expect(qualityReport).toHaveProperty('recommendations')

          // Quality should be high after cleaning
          expect(qualityReport.overallScore).toBeGreaterThan(0.8) // > 80% quality
          expect(qualityReport.itemsQuality.duplicateCount).toBe(0)
          expect(qualityReport.systemsQuality.duplicateCount).toBe(0)
          expect(qualityReport.pricesQuality.outdatedCount).toBe(0)

          console.log(`✅ Data Management Workflow completed successfully:`)
          console.log(`   - Final item count: ${finalIntegrity.itemsCount}`)
          console.log(`   - Final system count: ${finalIntegrity.systemsCount}`)
          console.log(`   - Final price count: ${finalIntegrity.pricesCount}`)
          console.log(
            `   - Data quality score: ${(qualityReport.overallScore * 100).toFixed(1)}%`
          )
          console.log(
            `   - Duplicates removed: ${itemCleaningResult.removed + systemCleaningResult.removed}`
          )
          console.log(
            `   - Records updated: ${updatedPricesCount + updatedItemsCount}`
          )
        }
      )
    })
  })

  describe('Data Management Edge Cases and Recovery', () => {
    it('should handle corrupted import data gracefully', async () => {
      // Test with malformed CSV data
      const corruptedCsvData = `name,baseValue,category
"Ferrite Dust",invalid_value,"Minerals"
"",14,"Minerals"
"Pure Ferrite",-100,"Invalid Category"`

      const corruptedImportResponse = await request(app)
        .post('/api/v1/data/import/csv')
        .send({
          data: corruptedCsvData,
          type: 'items',
          validateData: true,
        })
        .expect(200) // Should handle gracefully, not fail

      const result = corruptedImportResponse.body
      expect(result).toHaveProperty('success')
      expect(result).toHaveProperty('imported')
      expect(result).toHaveProperty('failed')
      expect(result).toHaveProperty('errors')

      expect(result.failed).toBeGreaterThan(0) // Should report failures
      expect(Array.isArray(result.errors)).toBe(true)
      expect(result.errors.length).toBeGreaterThan(0)
    })

    it('should provide rollback capability for failed operations', async () => {
      // Create initial data
      const initialItems = await workflowHelper.createItemsFromTestData(
        DATA_MANAGEMENT_SAMPLE_DATA.duplicateItems.slice(0, 2)
      )

      const initialCount = initialItems.length

      // Start a data operation with rollback support
      const operationResponse = await request(app)
        .post('/api/v1/data/operations/bulk-update')
        .send({
          operation: 'update_base_values',
          items: initialItems.map(item => ({
            id: item.response.id,
            baseValue: 'invalid_value', // This should cause a failure
          })),
          rollbackOnError: true,
        })
        .expect(400) // Should fail validation

      expect(operationResponse.body.error).toBeDefined()

      // Verify rollback - items should remain unchanged
      const itemsAfterFailure = await request(app)
        .get('/api/v1/items')
        .expect(200)
      const currentItems = itemsAfterFailure.body.data || itemsAfterFailure.body

      expect(currentItems.length).toBe(initialCount)
      // Verify original values are preserved
      initialItems.forEach(originalItem => {
        const currentItem = currentItems.find(
          (item: any) => item.id === originalItem.response.id
        )
        expect(currentItem).toBeDefined()
        expect(currentItem.baseValue).toBe(originalItem.response.baseValue)
      })
    })

    it('should handle large-scale data operations efficiently', async () => {
      // Create a large dataset
      const largeItemSet = Array.from({ length: 100 }, (_, i) => ({
        name: `Test Item ${i + 1}`,
        baseValue: 100 + i,
        category: 'Test' as const,
        rarityTier: ((i % 5) + 1) as 1 | 2 | 3 | 4 | 5,
        stackSize: 1000,
        description: `Test item number ${i + 1}`,
      }))

      const performance = await measureWorkflowPerformance(
        'Large Scale Data Operations',
        async () => {
          // Bulk import
          const importedItems =
            await workflowHelper.createItemsFromTestData(largeItemSet)
          expect(importedItems.length).toBe(largeItemSet.length)

          // Bulk update
          const bulkUpdateResponse = await request(app)
            .post('/api/v1/data/operations/bulk-update')
            .send({
              operation: 'update_base_values',
              items: importedItems.map(item => ({
                id: item.response.id,
                baseValue: item.response.baseValue * 1.1,
              })),
            })
            .expect(200)

          expect(bulkUpdateResponse.body.updated).toBe(importedItems.length)

          // Bulk export
          const exportResult = await workflowHelper.validateDataExport(
            'items',
            'json',
            importedItems.length
          )

          expect(exportResult.data.length).toBe(importedItems.length)
        }
      )

      // Should complete within reasonable time even with large datasets
      expect(performance.duration).toBeLessThan(60000) // Less than 1 minute
    })

    it('should maintain referential integrity during complex operations', async () => {
      // Create interlinked data
      const items = await workflowHelper.createItemsFromTestData([
        DATA_MANAGEMENT_SAMPLE_DATA.duplicateItems[0],
      ])
      const systems = await workflowHelper.createSystemsFromTestData([
        DATA_MANAGEMENT_SAMPLE_DATA.duplicateSystems[0],
      ])

      const itemIdMap = workflowHelper.createItemIdMap(items)
      const systemIdMap = workflowHelper.createSystemIdMap(systems)

      await workflowHelper.createPricesFromTestData(
        [
          {
            itemId: Array.from(itemIdMap.keys())[0],
            systemId: Array.from(systemIdMap.keys())[0],
            buyPrice: 500,
            sellPrice: null,
            stationType: 'space_station' as const,
            dataSource: 'manual_entry' as const,
            reliability: 90,
            observedAt: new Date().toISOString(),
          },
        ],
        itemIdMap,
        systemIdMap
      )

      // Try to delete item that has associated prices (should fail or cascade)
      const deleteResponse = await request(app)
        .delete(`/api/v1/items/${items[0].response.id}`)
        .query({ cascadeDelete: false })
        .expect(409) // Should conflict due to foreign key constraint

      expect(deleteResponse.body.error).toContain('referential integrity')

      // Try with cascade delete (should succeed)
      const cascadeDeleteResponse = await request(app)
        .delete(`/api/v1/items/${items[0].response.id}`)
        .query({ cascadeDelete: true })
        .expect(200)

      expect(cascadeDeleteResponse.body.success).toBe(true)
      expect(cascadeDeleteResponse.body.cascadedDeletions).toBeGreaterThan(0)

      // Verify price was also deleted
      const remainingPrices = await request(app)
        .get('/api/v1/prices')
        .expect(200)
      const priceData = remainingPrices.body.data || remainingPrices.body

      expect(priceData.length).toBe(0) // Price should be deleted
    })
  })
})
