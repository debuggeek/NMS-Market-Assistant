// import { z } from 'zod';
import { Item } from '../models/Item.js'
import { System } from '../models/System.js'
import { Price } from '../models/Price.js'
import { ItemRepository } from '../repositories/ItemRepository.js'
import { SystemRepository } from '../repositories/SystemRepository.js'
import { PriceRepository } from '../repositories/PriceRepository.js'
import {
  validateItem,
  validateSystem,
  validatePrice,
} from '../db/validation.js'
import * as fs from 'fs/promises'
import * as fsSync from 'fs'
import * as path from 'path'
import csv from 'csv-parser'
import createCsvWriter from 'csv-writer'
import { pipeline } from 'stream/promises'

interface ExportData {
  metadata: {
    exportDate: string
    version: string
    source: string
  }
  items: any[]
  systems: any[]
  prices: any[]
}

interface ImportResult {
  success: boolean
  message: string
  importedCounts: {
    items: number
    systems: number
    prices: number
  }
  errors: string[]
  warnings: string[]
  skipped: {
    items: number
    systems: number
    prices: number
  }
}

interface _ValidationResult {
  valid: any[]
  invalid: Array<{
    data: any
    errors: string[]
    index: number
  }>
}

export class DataImportExportService {
  private itemRepository: ItemRepository
  private systemRepository: SystemRepository
  private priceRepository: PriceRepository

  constructor(
    itemRepository: ItemRepository,
    systemRepository: SystemRepository,
    priceRepository: PriceRepository
  ) {
    this.itemRepository = itemRepository
    this.systemRepository = systemRepository
    this.priceRepository = priceRepository
  }

  /**
   * Export all data to JSON format
   */
  async exportToJSON(): Promise<ExportData> {
    const [items, systems, prices] = await Promise.all([
      this.itemRepository.findAll(),
      this.systemRepository.findAll(),
      this.priceRepository.findAll(),
    ])

    return {
      metadata: {
        exportDate: new Date().toISOString(),
        version: '1.0.0',
        source: 'nomansky-market-assistant',
      },
      items: items.map(item => new Item(item).toJSON()),
      systems: systems.map(system => new System(system).toJSON()),
      prices: prices.map(price => new Price(price).toJSON()),
    }
  }

  /**
   * Export filtered data to JSON format
   */
  async exportFilteredToJSON(filters: {
    itemIds?: number[]
    systemIds?: number[]
    includeInactive?: boolean
    dateRange?: { from: Date; to: Date }
  }): Promise<ExportData> {
    // Apply filters when fetching data
    const items = await this.getFilteredItems(filters)
    const systems = await this.getFilteredSystems(filters)
    const prices = await this.getFilteredPrices(filters)

    return {
      metadata: {
        exportDate: new Date().toISOString(),
        version: '1.0.0',
        source: 'nomansky-market-assistant',
      },
      items: items.map(item => item.toJSON()),
      systems: systems.map(system => system.toJSON()),
      prices: prices.map(price => price.toJSON()),
    }
  }

  /**
   * Import data from JSON format
   */
  async importFromJSON(
    data: ExportData,
    options: {
      skipDuplicates?: boolean
      overwriteExisting?: boolean
      validateOnly?: boolean
    } = {}
  ): Promise<ImportResult> {
    const result: ImportResult = {
      success: false,
      message: '',
      importedCounts: { items: 0, systems: 0, prices: 0 },
      errors: [],
      warnings: [],
      skipped: { items: 0, systems: 0, prices: 0 },
    }

    try {
      // Validate the overall structure
      const validationResult = this.validateImportData(data)
      if (validationResult.errors.length > 0) {
        result.errors = validationResult.errors
        result.message = 'Data validation failed'
        return result
      }

      if (options.validateOnly) {
        result.success = true
        result.message = 'Validation passed - data is ready for import'
        return result
      }

      // Import items first (they're referenced by prices)
      if (data.items?.length > 0) {
        const itemResult = await this.importItems(data.items, options)
        result.importedCounts.items = itemResult.imported
        result.skipped.items = itemResult.skipped
        result.errors.push(...itemResult.errors)
        result.warnings.push(...itemResult.warnings)
      }

      // Import systems (they're referenced by prices)
      if (data.systems?.length > 0) {
        const systemResult = await this.importSystems(data.systems, options)
        result.importedCounts.systems = systemResult.imported
        result.skipped.systems = systemResult.skipped
        result.errors.push(...systemResult.errors)
        result.warnings.push(...systemResult.warnings)
      }

      // Import prices last (they reference items and systems)
      if (data.prices?.length > 0) {
        const priceResult = await this.importPrices(data.prices, options)
        result.importedCounts.prices = priceResult.imported
        result.skipped.prices = priceResult.skipped
        result.errors.push(...priceResult.errors)
        result.warnings.push(...priceResult.warnings)
      }

      const totalImported =
        result.importedCounts.items +
        result.importedCounts.systems +
        result.importedCounts.prices
      const totalSkipped =
        result.skipped.items + result.skipped.systems + result.skipped.prices

      result.success = totalImported > 0
      result.message = `Imported ${totalImported} records successfully${totalSkipped > 0 ? ` (${totalSkipped} skipped)` : ''}`

      if (result.errors.length > 0) {
        result.message += `. ${result.errors.length} errors encountered.`
      }
    } catch (error) {
      result.errors.push(
        `Import failed: ${error instanceof Error ? error.message : String(error)}`
      )
      result.message = 'Import failed due to unexpected error'
    }

    return result
  }

  /**
   * Create a complete backup of all data
   */
  async createBackup(
    backupPath: string
  ): Promise<{ success: boolean; filePath: string; size: number }> {
    try {
      const exportData = await this.exportToJSON()
      const fileName = `nomansky_backup_${new Date().toISOString().replace(/[:.]/g, '-')}.json`
      const fullPath = path.join(backupPath, fileName)

      // Ensure backup directory exists
      await fs.mkdir(backupPath, { recursive: true })

      const jsonString = JSON.stringify(exportData, null, 2)
      await fs.writeFile(fullPath, jsonString, 'utf-8')

      const stats = await fs.stat(fullPath)

      return {
        success: true,
        filePath: fullPath,
        size: stats.size,
      }
    } catch (error) {
      throw new Error(
        `Backup creation failed: ${error instanceof Error ? error.message : String(error)}`
      )
    }
  }

  /**
   * Restore data from backup file
   */
  async restoreFromBackup(
    backupFilePath: string,
    options: {
      clearExistingData?: boolean
      skipDuplicates?: boolean
    } = {}
  ): Promise<ImportResult> {
    try {
      const jsonString = await fs.readFile(backupFilePath, 'utf-8')
      const backupData: ExportData = JSON.parse(jsonString)

      // If requested, clear existing data first
      if (options.clearExistingData) {
        await this.clearAllData()
      }

      return await this.importFromJSON(backupData, {
        skipDuplicates: options.skipDuplicates ?? true,
        overwriteExisting: !options.skipDuplicates,
      })
    } catch (error) {
      return {
        success: false,
        message: `Restore failed: ${error instanceof Error ? error.message : String(error)}`,
        importedCounts: { items: 0, systems: 0, prices: 0 },
        errors: [error instanceof Error ? error.message : String(error)],
        warnings: [],
        skipped: { items: 0, systems: 0, prices: 0 },
      }
    }
  }

  /**
   * Validate import data structure
   */
  private validateImportData(data: any): { valid: boolean; errors: string[] } {
    const errors: string[] = []

    if (!data || typeof data !== 'object') {
      errors.push('Invalid data format - expected object')
      return { valid: false, errors }
    }

    if (!data.metadata) {
      errors.push('Missing metadata section')
    }

    if (!Array.isArray(data.items)) {
      errors.push('Items section must be an array')
    }

    if (!Array.isArray(data.systems)) {
      errors.push('Systems section must be an array')
    }

    if (!Array.isArray(data.prices)) {
      errors.push('Prices section must be an array')
    }

    return { valid: errors.length === 0, errors }
  }

  /**
   * Import items with validation
   */
  private async importItems(
    items: any[],
    options: any
  ): Promise<{
    imported: number
    skipped: number
    errors: string[]
    warnings: string[]
  }> {
    const result = { imported: 0, skipped: 0, errors: [], warnings: [] }

    for (let i = 0; i < items.length; i++) {
      try {
        const itemData = items[i]

        // Validate the item data
        const validatedData = validateItem(itemData)

        // Check for duplicates if requested
        if (options.skipDuplicates) {
          const existing = await this.itemRepository.findByName(
            validatedData.name
          )
          if (existing.length > 0) {
            result.skipped++
            result.warnings.push(
              `Item "${validatedData.name}" already exists, skipped`
            )
            continue
          }
        }

        // Create and save the item
        const item = Item.fromJSON(validatedData)
        await this.itemRepository.create(item.toDbObject())
        result.imported++
      } catch (error) {
        result.errors.push(
          `Item ${i + 1}: ${error instanceof Error ? error.message : String(error)}`
        )
        result.skipped++
      }
    }

    return result
  }

  /**
   * Import systems with validation
   */
  private async importSystems(
    systems: any[],
    options: any
  ): Promise<{
    imported: number
    skipped: number
    errors: string[]
    warnings: string[]
  }> {
    const result = { imported: 0, skipped: 0, errors: [], warnings: [] }

    for (let i = 0; i < systems.length; i++) {
      try {
        const systemData = systems[i]

        // Validate the system data
        const validatedData = validateSystem(systemData)

        // Check for duplicates if requested
        if (options.skipDuplicates) {
          const existing = await this.systemRepository.findByName(
            validatedData.name
          )
          if (existing.length > 0) {
            result.skipped++
            result.warnings.push(
              `System "${validatedData.name}" already exists, skipped`
            )
            continue
          }
        }

        // Create and save the system
        const system = System.fromJSON(validatedData)
        await this.systemRepository.create(system.toDbObject())
        result.imported++
      } catch (error) {
        result.errors.push(
          `System ${i + 1}: ${error instanceof Error ? error.message : String(error)}`
        )
        result.skipped++
      }
    }

    return result
  }

  /**
   * Import prices with validation
   */
  private async importPrices(
    prices: any[],
    options: any
  ): Promise<{
    imported: number
    skipped: number
    errors: string[]
    warnings: string[]
  }> {
    const result = { imported: 0, skipped: 0, errors: [], warnings: [] }

    for (let i = 0; i < prices.length; i++) {
      try {
        const priceData = prices[i]

        // Validate the price data
        const validatedData = validatePrice(priceData)

        // Verify that referenced item and system exist
        const item = await this.itemRepository.findById(validatedData.itemId)
        const system = await this.systemRepository.findById(
          validatedData.systemId
        )

        if (!item) {
          result.errors.push(
            `Price ${i + 1}: Referenced item ID ${validatedData.itemId} not found`
          )
          result.skipped++
          continue
        }

        if (!system) {
          result.errors.push(
            `Price ${i + 1}: Referenced system ID ${validatedData.systemId} not found`
          )
          result.skipped++
          continue
        }

        // Check for duplicates if requested
        if (options.skipDuplicates) {
          const existing = await this.priceRepository.findByItemAndSystem(
            validatedData.itemId,
            validatedData.systemId
          )
          if (existing.length > 0) {
            result.skipped++
            result.warnings.push(
              `Price for item ${validatedData.itemId} in system ${validatedData.systemId} already exists, skipped`
            )
            continue
          }
        }

        // Create and save the price
        const price = Price.fromJSON(validatedData)
        await this.priceRepository.create(price.toDbObject())
        result.imported++
      } catch (error) {
        result.errors.push(
          `Price ${i + 1}: ${error instanceof Error ? error.message : String(error)}`
        )
        result.skipped++
      }
    }

    return result
  }

  /**
   * Clear all data from the database
   */
  private async clearAllData(): Promise<void> {
    // Clear in reverse dependency order - use raw SQL for bulk delete
    await this.priceRepository.raw('DELETE FROM prices')
    await this.systemRepository.raw('DELETE FROM systems')
    await this.itemRepository.raw('DELETE FROM items')
  }

  /**
   * Get filtered items based on criteria
   */
  private async getFilteredItems(filters: any): Promise<Item[]> {
    if (filters.itemIds && filters.itemIds.length > 0) {
      const items = []
      for (const id of filters.itemIds) {
        const item = await this.itemRepository.findById(id)
        if (item && (filters.includeInactive || item.isActive)) {
          items.push(new Item(item))
        }
      }
      return items
    }

    const allItems = await this.itemRepository.findAll()
    return allItems
      .filter(item => filters.includeInactive || item.isActive)
      .map(item => new Item(item))
  }

  /**
   * Get filtered systems based on criteria
   */
  private async getFilteredSystems(filters: any): Promise<System[]> {
    if (filters.systemIds && filters.systemIds.length > 0) {
      const systems = []
      for (const id of filters.systemIds) {
        const system = await this.systemRepository.findById(id)
        if (system && (filters.includeInactive || system.isActive)) {
          systems.push(new System(system))
        }
      }
      return systems
    }

    const allSystems = await this.systemRepository.findAll()
    return allSystems
      .filter(system => filters.includeInactive || system.isActive)
      .map(system => new System(system))
  }

  /**
   * Get filtered prices based on criteria
   */
  private async getFilteredPrices(filters: any): Promise<Price[]> {
    const allPrices = await this.priceRepository.findAll()

    return allPrices
      .filter(priceData => {
        const price = new Price(priceData)
        if (!filters.includeInactive && !price.isActive) return false

        if (
          filters.itemIds &&
          filters.itemIds.length > 0 &&
          !filters.itemIds.includes(price.itemId)
        )
          return false

        if (
          filters.systemIds &&
          filters.systemIds.length > 0 &&
          !filters.systemIds.includes(price.systemId)
        )
          return false

        if (filters.dateRange) {
          const observedDate = new Date(price.observedAt)
          if (
            observedDate < filters.dateRange.from ||
            observedDate > filters.dateRange.to
          )
            return false
        }

        return true
      })
      .map(priceData => new Price(priceData))
  }

  /**
   * Export items to CSV format
   */
  async exportItemsToCSV(filePath: string, filters: any = {}): Promise<void> {
    const items = await this.getFilteredItems(filters)

    const csvWriter = createCsvWriter.createObjectCsvWriter({
      path: filePath,
      header: [
        { id: 'id', title: 'ID' },
        { id: 'name', title: 'Name' },
        { id: 'baseValue', title: 'Base Value' },
        { id: 'category', title: 'Category' },
        { id: 'rarityTier', title: 'Rarity Tier' },
        { id: 'stackSize', title: 'Stack Size' },
        { id: 'description', title: 'Description' },
        { id: 'gameId', title: 'Game ID' },
        { id: 'isActive', title: 'Active' },
        { id: 'createdAt', title: 'Created At' },
        { id: 'updatedAt', title: 'Updated At' },
      ],
    })

    const records = items.map(item => ({
      id: item.id,
      name: item.name,
      baseValue: item.baseValue,
      category: item.category,
      rarityTier: item.rarityTier,
      stackSize: item.stackSize,
      description: item.description || '',
      gameId: item.gameId || '',
      isActive: item.isActive,
      createdAt: item.createdAt?.toISOString() || '',
      updatedAt: item.updatedAt?.toISOString() || '',
    }))

    await csvWriter.writeRecords(records)
  }

  /**
   * Export systems to CSV format
   */
  async exportSystemsToCSV(filePath: string, filters: any = {}): Promise<void> {
    const systems = await this.getFilteredSystems(filters)

    const csvWriter = createCsvWriter.createObjectCsvWriter({
      path: filePath,
      header: [
        { id: 'id', title: 'ID' },
        { id: 'name', title: 'Name' },
        { id: 'signalBoosterCoords', title: 'Signal Booster Coords' },
        { id: 'portalAddress', title: 'Portal Address' },
        { id: 'galacticCoordX', title: 'Galactic X' },
        { id: 'galacticCoordY', title: 'Galactic Y' },
        { id: 'galacticCoordZ', title: 'Galactic Z' },
        { id: 'economyType', title: 'Economy Type' },
        { id: 'economyStrength', title: 'Economy Strength' },
        { id: 'conflictLevel', title: 'Conflict Level' },
        { id: 'galaxy', title: 'Galaxy' },
        { id: 'region', title: 'Region' },
        { id: 'discoveredBy', title: 'Discovered By' },
        { id: 'isOutlawSystem', title: 'Outlaw System' },
        { id: 'hasSpaceStation', title: 'Has Space Station' },
        { id: 'hasTradingPosts', title: 'Has Trading Posts' },
        { id: 'notes', title: 'Notes' },
        { id: 'isActive', title: 'Active' },
        { id: 'createdAt', title: 'Created At' },
        { id: 'updatedAt', title: 'Updated At' },
      ],
    })

    const records = systems.map(system => ({
      id: system.id,
      name: system.name,
      signalBoosterCoords: system.signalBoosterCoords || '',
      portalAddress: system.portalAddress || '',
      galacticCoordX: system.galacticCoordX || '',
      galacticCoordY: system.galacticCoordY || '',
      galacticCoordZ: system.galacticCoordZ || '',
      economyType: system.economyType,
      economyStrength: system.economyStrength,
      conflictLevel: system.conflictLevel || '',
      galaxy: system.galaxy,
      region: system.region || '',
      discoveredBy: system.discoveredBy || '',
      isOutlawSystem: system.isOutlawSystem,
      hasSpaceStation: system.hasSpaceStation,
      hasTradingPosts: system.hasTradingPosts,
      notes: system.notes || '',
      isActive: system.isActive,
      createdAt: system.createdAt?.toISOString() || '',
      updatedAt: system.updatedAt?.toISOString() || '',
    }))

    await csvWriter.writeRecords(records)
  }

  /**
   * Export prices to CSV format
   */
  async exportPricesToCSV(filePath: string, filters: any = {}): Promise<void> {
    const prices = await this.getFilteredPrices(filters)

    const csvWriter = createCsvWriter.createObjectCsvWriter({
      path: filePath,
      header: [
        { id: 'id', title: 'ID' },
        { id: 'itemId', title: 'Item ID' },
        { id: 'systemId', title: 'System ID' },
        { id: 'buyPrice', title: 'Buy Price' },
        { id: 'sellPrice', title: 'Sell Price' },
        { id: 'stationType', title: 'Station Type' },
        { id: 'supplyLevel', title: 'Supply Level' },
        { id: 'demandLevel', title: 'Demand Level' },
        { id: 'quantityAvailable', title: 'Quantity Available' },
        { id: 'dataSource', title: 'Data Source' },
        { id: 'reliability', title: 'Reliability' },
        { id: 'reportedBy', title: 'Reported By' },
        { id: 'observedAt', title: 'Observed At' },
        { id: 'expiresAt', title: 'Expires At' },
        { id: 'notes', title: 'Notes' },
        { id: 'isActive', title: 'Active' },
        { id: 'createdAt', title: 'Created At' },
        { id: 'updatedAt', title: 'Updated At' },
      ],
    })

    const records = prices.map(price => ({
      id: price.id,
      itemId: price.itemId,
      systemId: price.systemId,
      buyPrice: price.buyPrice || '',
      sellPrice: price.sellPrice || '',
      stationType: price.stationType,
      supplyLevel: price.supplyLevel || '',
      demandLevel: price.demandLevel || '',
      quantityAvailable: price.quantityAvailable || '',
      dataSource: price.dataSource,
      reliability: price.reliability,
      reportedBy: price.reportedBy || '',
      observedAt: price.observedAt.toISOString(),
      expiresAt: price.expiresAt?.toISOString() || '',
      notes: price.notes || '',
      isActive: price.isActive,
      createdAt: price.createdAt?.toISOString() || '',
      updatedAt: price.updatedAt?.toISOString() || '',
    }))

    await csvWriter.writeRecords(records)
  }

  /**
   * Import items from CSV file
   */
  async importItemsFromCSV(
    filePath: string,
    options: {
      skipDuplicates?: boolean
      overwriteExisting?: boolean
    } = {}
  ): Promise<ImportResult> {
    const result: ImportResult = {
      success: false,
      message: '',
      importedCounts: { items: 0, systems: 0, prices: 0 },
      errors: [],
      warnings: [],
      skipped: { items: 0, systems: 0, prices: 0 },
    }

    try {
      const records: any[] = []

      // Read CSV file
      await pipeline(
        fsSync.createReadStream(filePath),
        csv(),
        async function* (source) {
          for await (const chunk of source) {
            records.push(chunk)
            yield
          }
        }
      )

      // Import each record
      for (let i = 0; i < records.length; i++) {
        try {
          const record = records[i]

          // Convert string booleans to actual booleans
          record.isActive =
            record.isActive === 'true' || record.isActive === '1'
          record.baseValue = parseInt(record.baseValue)
          record.rarityTier = parseInt(record.rarityTier)
          record.stackSize = parseInt(record.stackSize)

          // Validate the item data
          const validatedData = validateItem(record)

          // Check for duplicates if requested
          if (options.skipDuplicates) {
            const existing = await this.itemRepository.findByName(
              validatedData.name
            )
            if (existing) {
              result.skipped.items++
              result.warnings.push(
                `Item "${validatedData.name}" already exists, skipped`
              )
              continue
            }
          }

          // Create and save the item
          const item = Item.fromJSON(validatedData)
          await this.itemRepository.create(item.toDbObject())
          result.importedCounts.items++
        } catch (error) {
          result.errors.push(
            `Item row ${i + 1}: ${error instanceof Error ? error.message : String(error)}`
          )
          result.skipped.items++
        }
      }

      result.success = result.importedCounts.items > 0
      result.message = `Imported ${result.importedCounts.items} items from CSV${result.skipped.items > 0 ? ` (${result.skipped.items} skipped)` : ''}`
    } catch (error) {
      result.errors.push(
        `CSV import failed: ${error instanceof Error ? error.message : String(error)}`
      )
      result.message = 'CSV import failed due to unexpected error'
    }

    return result
  }

  /**
   * Import systems from CSV file
   */
  async importSystemsFromCSV(
    filePath: string,
    options: {
      skipDuplicates?: boolean
      overwriteExisting?: boolean
    } = {}
  ): Promise<ImportResult> {
    const result: ImportResult = {
      success: false,
      message: '',
      importedCounts: { items: 0, systems: 0, prices: 0 },
      errors: [],
      warnings: [],
      skipped: { items: 0, systems: 0, prices: 0 },
    }

    try {
      const records: any[] = []

      // Read CSV file
      await pipeline(
        fsSync.createReadStream(filePath),
        csv(),
        async function* (source) {
          for await (const chunk of source) {
            records.push(chunk)
            yield
          }
        }
      )

      // Import each record
      for (let i = 0; i < records.length; i++) {
        try {
          const record = records[i]

          // Convert string values to appropriate types
          record.isActive =
            record.isActive === 'true' || record.isActive === '1'
          record.isOutlawSystem =
            record.isOutlawSystem === 'true' || record.isOutlawSystem === '1'
          record.hasSpaceStation =
            record.hasSpaceStation === 'true' || record.hasSpaceStation === '1'
          record.hasTradingPosts =
            record.hasTradingPosts === 'true' || record.hasTradingPosts === '1'
          record.economyStrength = parseInt(record.economyStrength)
          if (record.conflictLevel)
            record.conflictLevel = parseInt(record.conflictLevel)
          if (record.galacticCoordX)
            record.galacticCoordX = parseInt(record.galacticCoordX)
          if (record.galacticCoordY)
            record.galacticCoordY = parseInt(record.galacticCoordY)
          if (record.galacticCoordZ)
            record.galacticCoordZ = parseInt(record.galacticCoordZ)

          // Validate the system data
          const validatedData = validateSystem(record)

          // Check for duplicates if requested
          if (options.skipDuplicates) {
            const existing = await this.systemRepository.findByName(
              validatedData.name
            )
            if (existing.length > 0) {
              result.skipped.systems++
              result.warnings.push(
                `System "${validatedData.name}" already exists, skipped`
              )
              continue
            }
          }

          // Create and save the system
          const system = System.fromJSON(validatedData)
          await this.systemRepository.create(system.toDbObject())
          result.importedCounts.systems++
        } catch (error) {
          result.errors.push(
            `System row ${i + 1}: ${error instanceof Error ? error.message : String(error)}`
          )
          result.skipped.systems++
        }
      }

      result.success = result.importedCounts.systems > 0
      result.message = `Imported ${result.importedCounts.systems} systems from CSV${result.skipped.systems > 0 ? ` (${result.skipped.systems} skipped)` : ''}`
    } catch (error) {
      result.errors.push(
        `CSV import failed: ${error instanceof Error ? error.message : String(error)}`
      )
      result.message = 'CSV import failed due to unexpected error'
    }

    return result
  }

  /**
   * Import prices from CSV file
   */
  async importPricesFromCSV(
    filePath: string,
    options: {
      skipDuplicates?: boolean
      overwriteExisting?: boolean
    } = {}
  ): Promise<ImportResult> {
    const result: ImportResult = {
      success: false,
      message: '',
      importedCounts: { items: 0, systems: 0, prices: 0 },
      errors: [],
      warnings: [],
      skipped: { items: 0, systems: 0, prices: 0 },
    }

    try {
      const records: any[] = []

      // Read CSV file
      await pipeline(
        fsSync.createReadStream(filePath),
        csv(),
        async function* (source) {
          for await (const chunk of source) {
            records.push(chunk)
            yield
          }
        }
      )

      // Import each record
      for (let i = 0; i < records.length; i++) {
        try {
          const record = records[i]

          // Convert string values to appropriate types
          record.isActive =
            record.isActive === 'true' || record.isActive === '1'
          record.itemId = parseInt(record.itemId)
          record.systemId = parseInt(record.systemId)
          if (record.buyPrice) record.buyPrice = parseFloat(record.buyPrice)
          if (record.sellPrice) record.sellPrice = parseFloat(record.sellPrice)
          record.reliability = parseInt(record.reliability)
          if (record.quantityAvailable)
            record.quantityAvailable = parseInt(record.quantityAvailable)
          record.observedAt = new Date(record.observedAt)
          if (record.expiresAt) record.expiresAt = new Date(record.expiresAt)

          // Validate the price data
          const validatedData = validatePrice(record)

          // Verify that referenced item and system exist
          const item = await this.itemRepository.findById(validatedData.itemId)
          const system = await this.systemRepository.findById(
            validatedData.systemId
          )

          if (!item) {
            result.errors.push(
              `Price row ${i + 1}: Referenced item ID ${validatedData.itemId} not found`
            )
            result.skipped.prices++
            continue
          }

          if (!system) {
            result.errors.push(
              `Price row ${i + 1}: Referenced system ID ${validatedData.systemId} not found`
            )
            result.skipped.prices++
            continue
          }

          // Check for duplicates if requested
          if (options.skipDuplicates) {
            const existing = await this.priceRepository.findByItemAndSystem(
              validatedData.itemId,
              validatedData.systemId
            )
            if (existing.length > 0) {
              result.skipped.prices++
              result.warnings.push(
                `Price for item ${validatedData.itemId} in system ${validatedData.systemId} already exists, skipped`
              )
              continue
            }
          }

          // Create and save the price
          const price = Price.fromJSON(validatedData)
          await this.priceRepository.create(price.toDbObject())
          result.importedCounts.prices++
        } catch (error) {
          result.errors.push(
            `Price row ${i + 1}: ${error instanceof Error ? error.message : String(error)}`
          )
          result.skipped.prices++
        }
      }

      result.success = result.importedCounts.prices > 0
      result.message = `Imported ${result.importedCounts.prices} prices from CSV${result.skipped.prices > 0 ? ` (${result.skipped.prices} skipped)` : ''}`
    } catch (error) {
      result.errors.push(
        `CSV import failed: ${error instanceof Error ? error.message : String(error)}`
      )
      result.message = 'CSV import failed due to unexpected error'
    }

    return result
  }

  /**
   * Bulk create items
   */
  async bulkCreateItems(items: any[]): Promise<ImportResult> {
    const result: ImportResult = {
      success: false,
      message: '',
      importedCounts: { items: 0, systems: 0, prices: 0 },
      errors: [],
      warnings: [],
      skipped: { items: 0, systems: 0, prices: 0 },
    }

    try {
      const validItems = []

      for (let i = 0; i < items.length; i++) {
        try {
          const validatedData = validateItem(items[i])
          const item = Item.fromJSON(validatedData)
          validItems.push(item.toDbObject())
        } catch (error) {
          result.errors.push(
            `Item ${i + 1}: ${error instanceof Error ? error.message : String(error)}`
          )
          result.skipped.items++
        }
      }

      if (validItems.length > 0) {
        await this.itemRepository.createMany(validItems)
        result.importedCounts.items = validItems.length
      }

      result.success = result.importedCounts.items > 0
      result.message = `Bulk created ${result.importedCounts.items} items${result.skipped.items > 0 ? ` (${result.skipped.items} failed)` : ''}`
    } catch (error) {
      result.errors.push(
        `Bulk create failed: ${error instanceof Error ? error.message : String(error)}`
      )
      result.message = 'Bulk create failed'
    }

    return result
  }

  /**
   * Bulk create systems
   */
  async bulkCreateSystems(systems: any[]): Promise<ImportResult> {
    const result: ImportResult = {
      success: false,
      message: '',
      importedCounts: { items: 0, systems: 0, prices: 0 },
      errors: [],
      warnings: [],
      skipped: { items: 0, systems: 0, prices: 0 },
    }

    try {
      const validSystems = []

      for (let i = 0; i < systems.length; i++) {
        try {
          const validatedData = validateSystem(systems[i])
          const system = System.fromJSON(validatedData)
          validSystems.push(system.toDbObject())
        } catch (error) {
          result.errors.push(
            `System ${i + 1}: ${error instanceof Error ? error.message : String(error)}`
          )
          result.skipped.systems++
        }
      }

      if (validSystems.length > 0) {
        await this.systemRepository.createMany(validSystems)
        result.importedCounts.systems = validSystems.length
      }

      result.success = result.importedCounts.systems > 0
      result.message = `Bulk created ${result.importedCounts.systems} systems${result.skipped.systems > 0 ? ` (${result.skipped.systems} failed)` : ''}`
    } catch (error) {
      result.errors.push(
        `Bulk create failed: ${error instanceof Error ? error.message : String(error)}`
      )
      result.message = 'Bulk create failed'
    }

    return result
  }

  /**
   * Bulk create prices
   */
  async bulkCreatePrices(prices: any[]): Promise<ImportResult> {
    const result: ImportResult = {
      success: false,
      message: '',
      importedCounts: { items: 0, systems: 0, prices: 0 },
      errors: [],
      warnings: [],
      skipped: { items: 0, systems: 0, prices: 0 },
    }

    try {
      const validPrices = []

      for (let i = 0; i < prices.length; i++) {
        try {
          const validatedData = validatePrice(prices[i])

          // Verify references exist
          const item = await this.itemRepository.findById(validatedData.itemId)
          const system = await this.systemRepository.findById(
            validatedData.systemId
          )

          if (!item) {
            result.errors.push(
              `Price ${i + 1}: Referenced item ID ${validatedData.itemId} not found`
            )
            result.skipped.prices++
            continue
          }

          if (!system) {
            result.errors.push(
              `Price ${i + 1}: Referenced system ID ${validatedData.systemId} not found`
            )
            result.skipped.prices++
            continue
          }

          const price = Price.fromJSON(validatedData)
          validPrices.push(price.toDbObject())
        } catch (error) {
          result.errors.push(
            `Price ${i + 1}: ${error instanceof Error ? error.message : String(error)}`
          )
          result.skipped.prices++
        }
      }

      if (validPrices.length > 0) {
        await this.priceRepository.createMany(validPrices)
        result.importedCounts.prices = validPrices.length
      }

      result.success = result.importedCounts.prices > 0
      result.message = `Bulk created ${result.importedCounts.prices} prices${result.skipped.prices > 0 ? ` (${result.skipped.prices} failed)` : ''}`
    } catch (error) {
      result.errors.push(
        `Bulk create failed: ${error instanceof Error ? error.message : String(error)}`
      )
      result.message = 'Bulk create failed'
    }

    return result
  }

  /**
   * Bulk update items by category
   */
  async bulkUpdateItemsByCategory(
    category: string,
    updates: any
  ): Promise<{
    success: boolean
    message: string
    updatedCount: number
    errors: string[]
  }> {
    const result = {
      success: false,
      message: '',
      updatedCount: 0,
      errors: [],
    }

    try {
      // Validate the updates
      const validUpdates: any = {}

      if (updates.baseValue !== undefined) {
        if (typeof updates.baseValue === 'number' && updates.baseValue > 0) {
          validUpdates.baseValue = updates.baseValue
        } else {
          result.errors.push('Invalid baseValue: must be a positive number')
        }
      }

      if (updates.rarityTier !== undefined) {
        if (
          typeof updates.rarityTier === 'number' &&
          updates.rarityTier >= 1 &&
          updates.rarityTier <= 5
        ) {
          validUpdates.rarityTier = updates.rarityTier
        } else {
          result.errors.push('Invalid rarityTier: must be between 1 and 5')
        }
      }

      if (updates.stackSize !== undefined) {
        if (typeof updates.stackSize === 'number' && updates.stackSize > 0) {
          validUpdates.stackSize = updates.stackSize
        } else {
          result.errors.push('Invalid stackSize: must be a positive number')
        }
      }

      if (updates.isActive !== undefined) {
        validUpdates.isActive = Boolean(updates.isActive)
      }

      if (Object.keys(validUpdates).length === 0) {
        result.errors.push('No valid updates provided')
        return result
      }

      const updatedCount = await this.itemRepository.updateByCategory(
        category,
        validUpdates
      )

      result.success = updatedCount > 0
      result.updatedCount = updatedCount
      result.message = `Updated ${updatedCount} items in category "${category}"`
    } catch (error) {
      result.errors.push(
        `Bulk update failed: ${error instanceof Error ? error.message : String(error)}`
      )
      result.message = 'Bulk update failed'
    }

    return result
  }

  /**
   * Bulk delete inactive records
   */
  async bulkDeleteInactiveRecords(): Promise<{
    success: boolean
    message: string
    deletedCounts: {
      items: number
      systems: number
      prices: number
    }
    errors: string[]
  }> {
    const result = {
      success: false,
      message: '',
      deletedCounts: { items: 0, systems: 0, prices: 0 },
      errors: [],
    }

    try {
      // Delete inactive prices first (they reference items and systems)
      const pricesResult = await this.priceRepository.raw(
        'DELETE FROM prices WHERE is_active = 0'
      )
      result.deletedCounts.prices = Array.isArray(pricesResult)
        ? 0
        : pricesResult.changes || 0

      // Delete inactive items
      const itemsResult = await this.itemRepository.raw(
        'DELETE FROM items WHERE is_active = 0'
      )
      result.deletedCounts.items = Array.isArray(itemsResult)
        ? 0
        : itemsResult.changes || 0

      // Delete inactive systems
      const systemsResult = await this.systemRepository.raw(
        'DELETE FROM systems WHERE is_active = 0'
      )
      result.deletedCounts.systems = Array.isArray(systemsResult)
        ? 0
        : systemsResult.changes || 0

      const totalDeleted =
        result.deletedCounts.items +
        result.deletedCounts.systems +
        result.deletedCounts.prices

      result.success = true
      result.message = `Deleted ${totalDeleted} inactive records (${result.deletedCounts.items} items, ${result.deletedCounts.systems} systems, ${result.deletedCounts.prices} prices)`
    } catch (error) {
      result.errors.push(
        `Bulk delete failed: ${error instanceof Error ? error.message : String(error)}`
      )
      result.message = 'Bulk delete failed'
    }

    return result
  }

  /**
   * Bulk activate/deactivate records by IDs
   */
  async bulkToggleActive(
    type: 'items' | 'systems' | 'prices',
    ids: number[],
    active: boolean
  ): Promise<{
    success: boolean
    message: string
    updatedCount: number
    errors: string[]
  }> {
    const result = {
      success: false,
      message: '',
      updatedCount: 0,
      errors: [],
    }

    try {
      if (!Array.isArray(ids) || ids.length === 0) {
        result.errors.push('No IDs provided')
        return result
      }

      let repository
      let tableName

      switch (type) {
        case 'items':
          repository = this.itemRepository
          tableName = 'items'
          break
        case 'systems':
          repository = this.systemRepository
          tableName = 'systems'
          break
        case 'prices':
          repository = this.priceRepository
          tableName = 'prices'
          break
        default:
          result.errors.push('Invalid type: must be items, systems, or prices')
          return result
      }

      const idsString = ids.join(',')
      const updateResult = await repository.raw(
        `UPDATE ${tableName} SET is_active = ?, updated_at = datetime('now') WHERE id IN (${idsString})`,
        [active ? 1 : 0]
      )

      result.updatedCount = Array.isArray(updateResult)
        ? 0
        : updateResult.changes || 0
      result.success = result.updatedCount > 0
      result.message = `${active ? 'Activated' : 'Deactivated'} ${result.updatedCount} ${type}`
    } catch (error) {
      result.errors.push(
        `Bulk toggle failed: ${error instanceof Error ? error.message : String(error)}`
      )
      result.message = 'Bulk toggle failed'
    }

    return result
  }
}
