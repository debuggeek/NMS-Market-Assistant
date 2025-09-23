import { db } from '../db/connection.js'
import { ItemRepository } from '../repositories/ItemRepository.js'
import { SystemRepository } from '../repositories/SystemRepository.js'
import { PriceRepository } from '../repositories/PriceRepository.js'
import { DataImportExportService } from './DataImportExportService.js'
import * as fs from 'fs/promises'
// import * as path from 'path';
import { sql } from 'drizzle-orm'

interface MigrationResult {
  success: boolean
  message: string
  migratedRecords: number
  errors: string[]
  warnings: string[]
}

interface DataTransformation {
  name: string
  description: string
  version: string
  execute: () => Promise<MigrationResult>
}

export class DataMigrationService {
  private itemRepository: ItemRepository
  private systemRepository: SystemRepository
  private priceRepository: PriceRepository
  private importExportService: DataImportExportService

  constructor(
    itemRepository: ItemRepository,
    systemRepository: SystemRepository,
    priceRepository: PriceRepository,
    importExportService: DataImportExportService
  ) {
    this.itemRepository = itemRepository
    this.systemRepository = systemRepository
    this.priceRepository = priceRepository
    this.importExportService = importExportService
  }

  /**
   * Run data migration from old format to new format
   */
  async migrateFromLegacyFormat(
    legacyDataPath: string,
    backupPath?: string
  ): Promise<MigrationResult> {
    const result: MigrationResult = {
      success: false,
      message: '',
      migratedRecords: 0,
      errors: [],
      warnings: [],
    }

    try {
      // Create backup before migration if requested
      if (backupPath) {
        try {
          await this.importExportService.createBackup(backupPath)
          result.warnings.push(
            `Backup created at ${backupPath} before migration`
          )
        } catch (error) {
          result.warnings.push(
            `Failed to create backup: ${error instanceof Error ? error.message : String(error)}`
          )
        }
      }

      // Read legacy data file
      const legacyData = await fs.readFile(legacyDataPath, 'utf-8')
      const parsedData = JSON.parse(legacyData)

      // Transform legacy data structure to current format
      const transformedData = await this.transformLegacyData(parsedData)

      // Import transformed data
      const importResult = await this.importExportService.importFromJSON(
        transformedData,
        {
          skipDuplicates: true,
          overwriteExisting: false,
        }
      )

      result.success = importResult.success
      result.message = importResult.message
      result.migratedRecords =
        importResult.importedCounts.items +
        importResult.importedCounts.systems +
        importResult.importedCounts.prices
      result.errors = importResult.errors
      result.warnings.push(...importResult.warnings)
    } catch (error) {
      result.errors.push(
        `Migration failed: ${error instanceof Error ? error.message : String(error)}`
      )
      result.message = 'Migration failed due to unexpected error'
    }

    return result
  }

  /**
   * Update data formats to new schema version
   */
  async updateDataFormats(): Promise<MigrationResult> {
    const result: MigrationResult = {
      success: false,
      message: '',
      migratedRecords: 0,
      errors: [],
      warnings: [],
    }

    try {
      // Get available transformations
      const transformations = this.getAvailableTransformations()

      for (const transformation of transformations) {
        try {
          const transformationResult = await transformation.execute()

          result.migratedRecords += transformationResult.migratedRecords
          result.errors.push(...transformationResult.errors)
          result.warnings.push(...transformationResult.warnings)

          if (transformationResult.success) {
            result.warnings.push(
              `Applied transformation: ${transformation.name} (${transformation.version})`
            )
          } else {
            result.warnings.push(
              `Failed transformation: ${transformation.name} - ${transformationResult.message}`
            )
          }
        } catch (error) {
          result.errors.push(
            `Transformation ${transformation.name} failed: ${error instanceof Error ? error.message : String(error)}`
          )
        }
      }

      result.success = result.errors.length === 0
      result.message = result.success
        ? `Applied ${transformations.length} data transformations successfully`
        : `Data format update completed with ${result.errors.length} errors`
    } catch (error) {
      result.errors.push(
        `Data format update failed: ${error instanceof Error ? error.message : String(error)}`
      )
      result.message = 'Data format update failed due to unexpected error'
    }

    return result
  }

  /**
   * Clean up orphaned records and fix data integrity issues
   */
  async cleanupData(): Promise<MigrationResult> {
    const result: MigrationResult = {
      success: false,
      message: '',
      migratedRecords: 0,
      errors: [],
      warnings: [],
    }

    try {
      // Clean up orphaned prices (prices without valid item or system references)
      const orphanedPricesCount = await this.cleanupOrphanedPrices()
      result.migratedRecords += orphanedPricesCount
      if (orphanedPricesCount > 0) {
        result.warnings.push(
          `Cleaned up ${orphanedPricesCount} orphaned price records`
        )
      }

      // Remove duplicate items based on name and category
      const duplicateItemsCount = await this.removeDuplicateItems()
      result.migratedRecords += duplicateItemsCount
      if (duplicateItemsCount > 0) {
        result.warnings.push(
          `Removed ${duplicateItemsCount} duplicate item records`
        )
      }

      // Remove duplicate systems based on name and coordinates
      const duplicateSystemsCount = await this.removeDuplicateSystems()
      result.migratedRecords += duplicateSystemsCount
      if (duplicateSystemsCount > 0) {
        result.warnings.push(
          `Removed ${duplicateSystemsCount} duplicate system records`
        )
      }

      // Fix invalid data formats
      const fixedDataCount = await this.fixInvalidData()
      result.migratedRecords += fixedDataCount
      if (fixedDataCount > 0) {
        result.warnings.push(
          `Fixed ${fixedDataCount} records with invalid data`
        )
      }

      result.success = true
      result.message = `Data cleanup completed. Processed ${result.migratedRecords} records.`
    } catch (error) {
      result.errors.push(
        `Data cleanup failed: ${error instanceof Error ? error.message : String(error)}`
      )
      result.message = 'Data cleanup failed due to unexpected error'
    }

    return result
  }

  /**
   * Optimize database performance and rebuild indexes
   */
  async optimizeDatabase(): Promise<MigrationResult> {
    const result: MigrationResult = {
      success: false,
      message: '',
      migratedRecords: 0,
      errors: [],
      warnings: [],
    }

    try {
      // Run VACUUM on SQLite database to reclaim space and optimize
      await db.run(sql`VACUUM`)
      result.warnings.push('Vacuumed database to reclaim space')

      // Analyze tables for query optimizer
      await db.run(sql`ANALYZE`)
      result.warnings.push('Analyzed tables for query optimization')

      // Update table statistics
      await db.run(sql`PRAGMA optimize`)
      result.warnings.push('Updated database statistics')

      result.success = true
      result.message = 'Database optimization completed successfully'
    } catch (error) {
      result.errors.push(
        `Database optimization failed: ${error instanceof Error ? error.message : String(error)}`
      )
      result.message = 'Database optimization failed'
    }

    return result
  }

  /**
   * Get database statistics and health information
   */
  async getDatabaseStats(): Promise<{
    tables: Array<{
      name: string
      rowCount: number
      size: string
    }>
    totalSize: string
    orphanedRecords: {
      prices: number
    }
    duplicateRecords: {
      items: number
      systems: number
    }
  }> {
    try {
      // Get table information
      const tables = []

      // Items table stats
      const itemCount = await this.itemRepository.count()
      tables.push({
        name: 'items',
        rowCount: itemCount,
        size: 'N/A', // SQLite doesn't provide easy table size info
      })

      // Systems table stats
      const systemCount = await this.systemRepository.count()
      tables.push({
        name: 'systems',
        rowCount: systemCount,
        size: 'N/A',
      })

      // Prices table stats
      const priceCount = await this.priceRepository.count()
      tables.push({
        name: 'prices',
        rowCount: priceCount,
        size: 'N/A',
      })

      // Count orphaned records
      const orphanedPricesCount = await this.countOrphanedPrices()

      // Count duplicates
      const duplicateItems = await this.itemRepository.findDuplicates()
      const duplicateSystems = await this.countDuplicateSystems()

      return {
        tables,
        totalSize: 'N/A', // Would need filesystem access to get actual file size
        orphanedRecords: {
          prices: orphanedPricesCount,
        },
        duplicateRecords: {
          items: duplicateItems.length,
          systems: duplicateSystems,
        },
      }
    } catch (error) {
      throw new Error(
        `Failed to get database stats: ${error instanceof Error ? error.message : String(error)}`
      )
    }
  }

  /**
   * Transform legacy data format to current schema
   */
  private async transformLegacyData(legacyData: any): Promise<any> {
    // This would contain specific transformation logic for old data formats
    // For now, assume data is already in a compatible format
    return {
      metadata: {
        exportDate: new Date().toISOString(),
        version: '1.0.0',
        source: 'legacy-migration',
      },
      items: legacyData.items || [],
      systems: legacyData.systems || [],
      prices: legacyData.prices || [],
    }
  }

  /**
   * Get available data transformations
   */
  private getAvailableTransformations(): DataTransformation[] {
    return [
      {
        name: 'Update Price Reliability Scores',
        description: 'Recalculate reliability scores for all price entries',
        version: '1.1.0',
        execute: async () => {
          const result: MigrationResult = {
            success: false,
            message: '',
            migratedRecords: 0,
            errors: [],
            warnings: [],
          }

          try {
            // Update prices that have outdated reliability calculations
            const prices = await this.priceRepository.findAll()
            let updated = 0

            for (const priceData of prices) {
              // Recalculate reliability based on age and data source
              const age =
                (Date.now() - new Date(priceData.observedAt).getTime()) /
                (1000 * 60 * 60)
              let newReliability = priceData.reliability

              // Reduce reliability for old data
              if (age > 168) {
                // 1 week
                newReliability = Math.max(
                  10,
                  newReliability - Math.floor(age / 24) * 2
                )
              }

              if (newReliability !== priceData.reliability) {
                await this.priceRepository.update(priceData.id!, {
                  reliability: newReliability,
                })
                updated++
              }
            }

            result.success = true
            result.migratedRecords = updated
            result.message = `Updated reliability scores for ${updated} price records`
          } catch (error) {
            result.errors.push(
              `Failed to update price reliability: ${error instanceof Error ? error.message : String(error)}`
            )
          }

          return result
        },
      },
      {
        name: 'Normalize System Coordinates',
        description: 'Ensure all system coordinates are in the correct format',
        version: '1.1.0',
        execute: async () => {
          const result: MigrationResult = {
            success: false,
            message: '',
            migratedRecords: 0,
            errors: [],
            warnings: [],
          }

          try {
            const systems = await this.systemRepository.findAll()
            let updated = 0

            for (const systemData of systems) {
              let needsUpdate = false
              const updates: any = {}

              // Validate and fix coordinate formats
              if (systemData.signalBoosterCoords) {
                const coordRegex =
                  /^[A-Z0-9]{5}:[A-F0-9]{4}:[A-F0-9]{4}:[A-F0-9]{4}:[A-F0-9]{4}$/
                if (!coordRegex.test(systemData.signalBoosterCoords)) {
                  // Attempt to fix common formatting issues
                  const cleaned = systemData.signalBoosterCoords
                    .toUpperCase()
                    .replace(/[^A-F0-9:]/g, '')
                  if (coordRegex.test(cleaned)) {
                    updates.signalBoosterCoords = cleaned
                    needsUpdate = true
                  }
                }
              }

              if (systemData.portalAddress) {
                const portalRegex = /^[A-F0-9]{12}$/
                if (!portalRegex.test(systemData.portalAddress)) {
                  const cleaned = systemData.portalAddress
                    .toUpperCase()
                    .replace(/[^A-F0-9]/g, '')
                  if (cleaned.length === 12 && portalRegex.test(cleaned)) {
                    updates.portalAddress = cleaned
                    needsUpdate = true
                  }
                }
              }

              if (needsUpdate) {
                await this.systemRepository.update(systemData.id!, updates)
                updated++
              }
            }

            result.success = true
            result.migratedRecords = updated
            result.message = `Normalized coordinates for ${updated} system records`
          } catch (error) {
            result.errors.push(
              `Failed to normalize coordinates: ${error instanceof Error ? error.message : String(error)}`
            )
          }

          return result
        },
      },
    ]
  }

  /**
   * Clean up orphaned price records
   */
  private async cleanupOrphanedPrices(): Promise<number> {
    try {
      const result = await db.run(sql`
        DELETE FROM prices
        WHERE item_id NOT IN (SELECT id FROM items WHERE is_active = 1)
        OR system_id NOT IN (SELECT id FROM systems WHERE is_active = 1)
      `)
      return result.changes
    } catch (error) {
      // console.error('Error cleaning up orphaned prices:', error);
      return 0
    }
  }

  /**
   * Remove duplicate items
   */
  private async removeDuplicateItems(): Promise<number> {
    try {
      const result = await db.run(sql`
        DELETE FROM items
        WHERE id NOT IN (
          SELECT MIN(id)
          FROM items
          GROUP BY name, category
        )
      `)
      return result.changes
    } catch (error) {
      // console.error('Error removing duplicate items:', error);
      return 0
    }
  }

  /**
   * Remove duplicate systems
   */
  private async removeDuplicateSystems(): Promise<number> {
    try {
      const result = await db.run(sql`
        DELETE FROM systems
        WHERE id NOT IN (
          SELECT MIN(id)
          FROM systems
          GROUP BY name, COALESCE(galactic_coord_x, 0), COALESCE(galactic_coord_y, 0), COALESCE(galactic_coord_z, 0)
        )
      `)
      return result.changes
    } catch (error) {
      // console.error('Error removing duplicate systems:', error);
      return 0
    }
  }

  /**
   * Fix invalid data formats
   */
  private async fixInvalidData(): Promise<number> {
    let fixedCount = 0

    try {
      // Fix items with invalid base values
      const result1 = await db.run(sql`
        UPDATE items
        SET base_value = 1
        WHERE base_value <= 0
      `)
      fixedCount += result1.changes

      // Fix items with invalid stack sizes
      const result2 = await db.run(sql`
        UPDATE items
        SET stack_size = 1
        WHERE stack_size <= 0
      `)
      fixedCount += result2.changes

      // Fix prices with invalid reliability scores
      const result3 = await db.run(sql`
        UPDATE prices
        SET reliability = CASE
          WHEN reliability < 0 THEN 0
          WHEN reliability > 100 THEN 100
          ELSE reliability
        END
        WHERE reliability < 0 OR reliability > 100
      `)
      fixedCount += result3.changes
    } catch (error) {
      // console.error('Error fixing invalid data:', error);
    }

    return fixedCount
  }

  /**
   * Count orphaned price records
   */
  private async countOrphanedPrices(): Promise<number> {
    try {
      const result = await db.get(sql`
        SELECT COUNT(*) as count
        FROM prices
        WHERE item_id NOT IN (SELECT id FROM items WHERE is_active = 1)
        OR system_id NOT IN (SELECT id FROM systems WHERE is_active = 1)
      `)
      return Number(result?.count || 0)
    } catch (error) {
      // console.error('Error counting orphaned prices:', error);
      return 0
    }
  }

  /**
   * Count duplicate systems
   */
  private async countDuplicateSystems(): Promise<number> {
    try {
      const result = await db.get(sql`
        SELECT COUNT(*) - COUNT(DISTINCT name, COALESCE(galactic_coord_x, 0), COALESCE(galactic_coord_y, 0), COALESCE(galactic_coord_z, 0)) as count
        FROM systems
      `)
      return Number(result?.count || 0)
    } catch (error) {
      // console.error('Error counting duplicate systems:', error);
      return 0
    }
  }
}
