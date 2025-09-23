import { DataImportExportService } from './DataImportExportService.js'
// import { ItemRepository } from '../repositories/ItemRepository.js';
// import { SystemRepository } from '../repositories/SystemRepository.js';
// import { PriceRepository } from '../repositories/PriceRepository.js';
import * as fs from 'fs/promises'
import * as path from 'path'
import { randomUUID } from 'crypto'

interface ShareableDataSet {
  id: string
  name: string
  description: string
  author: string
  tags: string[]
  isPublic: boolean
  data: any
  metadata: {
    createdAt: Date
    updatedAt: Date
    downloadCount: number
    size: number
    itemCount: number
    systemCount: number
    priceCount: number
    version: string
  }
}

interface ShareResult {
  success: boolean
  message: string
  shareId?: string
  shareUrl?: string
  errors: string[]
}

interface ShareOptions {
  name: string
  description?: string
  author: string
  tags?: string[]
  isPublic?: boolean
  includeItems?: boolean
  includeSystems?: boolean
  includePrices?: boolean
  itemIds?: number[]
  systemIds?: number[]
  expirationDays?: number
}

export class DataSharingService {
  private importExportService: DataImportExportService
  private sharesDirectory: string

  constructor(
    importExportService: DataImportExportService,
    sharesDirectory: string = path.join(process.cwd(), 'data', 'shares')
  ) {
    this.importExportService = importExportService
    this.sharesDirectory = sharesDirectory
  }

  /**
   * Create a shareable data set
   */
  async createShare(options: ShareOptions): Promise<ShareResult> {
    const result: ShareResult = {
      success: false,
      message: '',
      errors: [],
    }

    try {
      // Validate options
      if (!options.name || options.name.trim().length === 0) {
        result.errors.push('Share name is required')
      }

      if (!options.author || options.author.trim().length === 0) {
        result.errors.push('Author name is required')
      }

      if (
        !options.includeItems &&
        !options.includeSystems &&
        !options.includePrices
      ) {
        result.errors.push('At least one data type must be included')
      }

      if (result.errors.length > 0) {
        result.message = 'Validation failed'
        return result
      }

      // Generate share ID
      const shareId = randomUUID()

      // Build filters for export
      const filters: any = {
        includeInactive: false,
      }

      if (options.itemIds && options.itemIds.length > 0) {
        filters.itemIds = options.itemIds
      }

      if (options.systemIds && options.systemIds.length > 0) {
        filters.systemIds = options.systemIds
      }

      // Export data based on options
      let exportData
      if (
        options.includeItems ||
        options.includeSystems ||
        options.includePrices
      ) {
        exportData =
          await this.importExportService.exportFilteredToJSON(filters)
      } else {
        exportData = {
          metadata: {
            exportDate: new Date().toISOString(),
            version: '1.0.0',
            source: 'nomansky-market-assistant',
          },
          items: [],
          systems: [],
          prices: [],
        }
      }

      // Filter data types based on options
      if (!options.includeItems) exportData.items = []
      if (!options.includeSystems) exportData.systems = []
      if (!options.includePrices) exportData.prices = []

      // Create shareable data set
      const shareableData: ShareableDataSet = {
        id: shareId,
        name: options.name.trim(),
        description: options.description?.trim() || '',
        author: options.author.trim(),
        tags: options.tags || [],
        isPublic: options.isPublic ?? true,
        data: exportData,
        metadata: {
          createdAt: new Date(),
          updatedAt: new Date(),
          downloadCount: 0,
          size: JSON.stringify(exportData).length,
          itemCount: exportData.items.length,
          systemCount: exportData.systems.length,
          priceCount: exportData.prices.length,
          version: '1.0.0',
        },
      }

      // Ensure shares directory exists
      await fs.mkdir(this.sharesDirectory, { recursive: true })

      // Save share to file
      const shareFilePath = path.join(this.sharesDirectory, `${shareId}.json`)
      await fs.writeFile(shareFilePath, JSON.stringify(shareableData, null, 2))

      // Set expiration if specified
      if (options.expirationDays && options.expirationDays > 0) {
        const expirationDate = new Date()
        expirationDate.setDate(
          expirationDate.getDate() + options.expirationDays
        )

        // Create expiration file
        const expirationFilePath = path.join(
          this.sharesDirectory,
          `${shareId}.expires`
        )
        await fs.writeFile(expirationFilePath, expirationDate.toISOString())
      }

      result.success = true
      result.shareId = shareId
      result.shareUrl = `/api/data/share/${shareId}`
      result.message = `Data set "${options.name}" shared successfully`
    } catch (error) {
      result.errors.push(
        `Failed to create share: ${error instanceof Error ? error.message : String(error)}`
      )
      result.message = 'Failed to create share'
    }

    return result
  }

  /**
   * Get a shareable data set
   */
  async getShare(shareId: string): Promise<{
    success: boolean
    data?: ShareableDataSet
    message: string
    errors: string[]
  }> {
    const result = {
      success: false,
      data: undefined as ShareableDataSet | undefined,
      message: '',
      errors: [],
    }

    try {
      // Validate share ID format
      if (!this.isValidShareId(shareId)) {
        result.errors.push('Invalid share ID format')
        result.message = 'Invalid share ID'
        return result
      }

      // Check if share exists
      const shareFilePath = path.join(this.sharesDirectory, `${shareId}.json`)
      const shareExists = await this.fileExists(shareFilePath)

      if (!shareExists) {
        result.errors.push('Share not found')
        result.message = 'Share not found'
        return result
      }

      // Check if share has expired
      const isExpired = await this.isShareExpired(shareId)
      if (isExpired) {
        // Clean up expired share
        await this.deleteShare(shareId)
        result.errors.push('Share has expired')
        result.message = 'Share has expired and has been removed'
        return result
      }

      // Load share data
      const shareData = await fs.readFile(shareFilePath, 'utf-8')
      const share: ShareableDataSet = JSON.parse(shareData)

      // Increment download count
      share.metadata.downloadCount++
      share.metadata.updatedAt = new Date()

      // Save updated share
      await fs.writeFile(shareFilePath, JSON.stringify(share, null, 2))

      result.success = true
      result.data = share
      result.message = 'Share retrieved successfully'
    } catch (error) {
      result.errors.push(
        `Failed to get share: ${error instanceof Error ? error.message : String(error)}`
      )
      result.message = 'Failed to get share'
    }

    return result
  }

  /**
   * List all public shares
   */
  async listPublicShares(
    options: {
      tags?: string[]
      author?: string
      search?: string
      limit?: number
      offset?: number
    } = {}
  ): Promise<{
    success: boolean
    shares: Array<Omit<ShareableDataSet, 'data'>>
    total: number
    message: string
    errors: string[]
  }> {
    const result = {
      success: false,
      shares: [] as Array<Omit<ShareableDataSet, 'data'>>,
      total: 0,
      message: '',
      errors: [],
    }

    try {
      // Ensure shares directory exists
      await fs.mkdir(this.sharesDirectory, { recursive: true })

      // Get all share files
      const files = await fs.readdir(this.sharesDirectory)
      const shareFiles = files.filter(f => f.endsWith('.json'))

      const allShares: Array<Omit<ShareableDataSet, 'data'>> = []

      for (const file of shareFiles) {
        try {
          const shareId = path.basename(file, '.json')

          // Check if expired
          const isExpired = await this.isShareExpired(shareId)
          if (isExpired) {
            await this.deleteShare(shareId)
            continue
          }

          const shareFilePath = path.join(this.sharesDirectory, file)
          const shareData = await fs.readFile(shareFilePath, 'utf-8')
          const share: ShareableDataSet = JSON.parse(shareData)

          // Only include public shares
          if (!share.isPublic) continue

          // Apply filters
          let include = true

          if (
            options.author &&
            !share.author.toLowerCase().includes(options.author.toLowerCase())
          ) {
            include = false
          }

          if (options.search) {
            const search = options.search.toLowerCase()
            const searchable = [
              share.name,
              share.description,
              share.author,
              ...share.tags,
            ]
              .join(' ')
              .toLowerCase()

            if (!searchable.includes(search)) {
              include = false
            }
          }

          if (options.tags && options.tags.length > 0) {
            const hasMatchingTag = options.tags.some(tag =>
              share.tags.some(shareTag =>
                shareTag.toLowerCase().includes(tag.toLowerCase())
              )
            )

            if (!hasMatchingTag) {
              include = false
            }
          }

          if (include) {
            // Remove data to reduce response size
            const { data: _data, ...shareWithoutData } = share
            allShares.push(shareWithoutData)
          }
        } catch (error) {
          // console.error(`Error processing share file ${file}:`, error);
          continue
        }
      }

      // Sort by creation date (newest first)
      allShares.sort(
        (a, b) =>
          new Date(b.metadata.createdAt).getTime() -
          new Date(a.metadata.createdAt).getTime()
      )

      // Apply pagination
      const limit = Math.min(options.limit || 50, 100)
      const offset = options.offset || 0
      const paginatedShares = allShares.slice(offset, offset + limit)

      result.success = true
      result.shares = paginatedShares
      result.total = allShares.length
      result.message = `Found ${allShares.length} public shares`
    } catch (error) {
      result.errors.push(
        `Failed to list shares: ${error instanceof Error ? error.message : String(error)}`
      )
      result.message = 'Failed to list shares'
    }

    return result
  }

  /**
   * Download and import a shared data set
   */
  async importShare(
    shareId: string,
    options: {
      skipDuplicates?: boolean
      overwriteExisting?: boolean
      includeItems?: boolean
      includeSystems?: boolean
      includePrices?: boolean
    } = {}
  ): Promise<{
    success: boolean
    message: string
    importResult?: any
    errors: string[]
  }> {
    const result = {
      success: false,
      message: '',
      importResult: undefined,
      errors: [],
    }

    try {
      // Get the share
      const shareResult = await this.getShare(shareId)
      if (!shareResult.success || !shareResult.data) {
        result.errors = shareResult.errors
        result.message = shareResult.message
        return result
      }

      const share = shareResult.data

      // Prepare data for import based on options
      const importData = {
        ...share.data,
        items: options.includeItems !== false ? share.data.items : [],
        systems: options.includeSystems !== false ? share.data.systems : [],
        prices: options.includePrices !== false ? share.data.prices : [],
      }

      // Import the data
      const importResult = await this.importExportService.importFromJSON(
        importData,
        {
          skipDuplicates: options.skipDuplicates ?? true,
          overwriteExisting: options.overwriteExisting ?? false,
        }
      )

      result.success = importResult.success
      result.message = `Imported "${share.name}" by ${share.author}: ${importResult.message}`
      result.importResult = importResult

      if (!importResult.success) {
        result.errors = importResult.errors
      }
    } catch (error) {
      result.errors.push(
        `Failed to import share: ${error instanceof Error ? error.message : String(error)}`
      )
      result.message = 'Failed to import share'
    }

    return result
  }

  /**
   * Delete a share
   */
  async deleteShare(shareId: string): Promise<{
    success: boolean
    message: string
    errors: string[]
  }> {
    const result = {
      success: false,
      message: '',
      errors: [],
    }

    try {
      const shareFilePath = path.join(this.sharesDirectory, `${shareId}.json`)
      const expirationFilePath = path.join(
        this.sharesDirectory,
        `${shareId}.expires`
      )

      // Delete share file
      try {
        await fs.unlink(shareFilePath)
      } catch (error) {
        if ((error as any).code !== 'ENOENT') {
          throw error
        }
      }

      // Delete expiration file if it exists
      try {
        await fs.unlink(expirationFilePath)
      } catch (error) {
        if ((error as any).code !== 'ENOENT') {
          throw error
        }
      }

      result.success = true
      result.message = 'Share deleted successfully'
    } catch (error) {
      result.errors.push(
        `Failed to delete share: ${error instanceof Error ? error.message : String(error)}`
      )
      result.message = 'Failed to delete share'
    }

    return result
  }

  /**
   * Clean up expired shares
   */
  async cleanupExpiredShares(): Promise<{
    success: boolean
    message: string
    deletedCount: number
    errors: string[]
  }> {
    const result = {
      success: false,
      message: '',
      deletedCount: 0,
      errors: [],
    }

    try {
      const files = await fs.readdir(this.sharesDirectory)
      const shareFiles = files.filter(f => f.endsWith('.json'))

      for (const file of shareFiles) {
        const shareId = path.basename(file, '.json')

        if (await this.isShareExpired(shareId)) {
          await this.deleteShare(shareId)
          result.deletedCount++
        }
      }

      result.success = true
      result.message = `Cleaned up ${result.deletedCount} expired shares`
    } catch (error) {
      result.errors.push(
        `Failed to cleanup expired shares: ${error instanceof Error ? error.message : String(error)}`
      )
      result.message = 'Failed to cleanup expired shares'
    }

    return result
  }

  /**
   * Check if a share has expired
   */
  private async isShareExpired(shareId: string): Promise<boolean> {
    try {
      const expirationFilePath = path.join(
        this.sharesDirectory,
        `${shareId}.expires`
      )
      const exists = await this.fileExists(expirationFilePath)

      if (!exists) return false // No expiration set

      const expirationDateStr = await fs.readFile(expirationFilePath, 'utf-8')
      const expirationDate = new Date(expirationDateStr)

      return new Date() > expirationDate
    } catch (error) {
      return false
    }
  }

  /**
   * Check if a file exists
   */
  private async fileExists(filePath: string): Promise<boolean> {
    try {
      await fs.access(filePath)
      return true
    } catch {
      return false
    }
  }

  /**
   * Validate share ID format
   */
  private isValidShareId(shareId: string): boolean {
    // UUID v4 format
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    return uuidRegex.test(shareId)
  }
}
