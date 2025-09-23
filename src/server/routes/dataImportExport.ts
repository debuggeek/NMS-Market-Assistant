import { Router } from 'express'
import multer from 'multer'
import { DataImportExportService } from '../services/DataImportExportService.js'
import { DataMigrationService } from '../services/DataMigrationService.js'
import { DataSharingService } from '../services/DataSharingService.js'
import { ItemRepository } from '../repositories/ItemRepository.js'
import { SystemRepository } from '../repositories/SystemRepository.js'
import { PriceRepository } from '../repositories/PriceRepository.js'
import { validateRequest } from '../middleware/validation.js'
import { z } from 'zod'
import * as path from 'path'
import * as fs from 'fs/promises'
import * as fsSync from 'fs'
import * as os from 'os'

const router = Router()

// Set up multer for file uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = path.join(os.tmpdir(), 'nomansky-uploads')
    await fs.mkdir(uploadDir, { recursive: true })
    cb(null, uploadDir)
  },
  filename: (req, file, cb) => {
    const uniqueName = `import_${Date.now()}_${Math.random().toString(36).substring(2, 15)}.json`
    cb(null, uniqueName)
  },
})

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (
      file.mimetype === 'application/json' ||
      file.originalname.endsWith('.json')
    ) {
      cb(null, true)
    } else {
      cb(new Error('Only JSON files are allowed'))
    }
  },
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
})

// Initialize service
const itemRepository = new ItemRepository()
const systemRepository = new SystemRepository()
const priceRepository = new PriceRepository()
const importExportService = new DataImportExportService(
  itemRepository,
  systemRepository,
  priceRepository
)

const migrationService = new DataMigrationService(
  itemRepository,
  systemRepository,
  priceRepository,
  importExportService
)

const sharingService = new DataSharingService(importExportService)

// Validation schemas
const exportFilterSchema = z.object({
  itemIds: z.array(z.number()).optional(),
  systemIds: z.array(z.number()).optional(),
  includeInactive: z.boolean().default(false),
  dateRange: z
    .object({
      from: z.string().transform(str => new Date(str)),
      to: z.string().transform(str => new Date(str)),
    })
    .optional(),
})

const importOptionsSchema = z.object({
  skipDuplicates: z.boolean().default(true),
  overwriteExisting: z.boolean().default(false),
  validateOnly: z.boolean().default(false),
})

const backupPathSchema = z.object({
  path: z.string().min(1, 'Backup path is required'),
})

const restoreOptionsSchema = z.object({
  clearExistingData: z.boolean().default(false),
  skipDuplicates: z.boolean().default(true),
})

const shareOptionsSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  description: z.string().max(500).optional(),
  author: z.string().min(1, 'Author is required').max(100),
  tags: z.array(z.string().max(50)).max(20).optional(),
  isPublic: z.boolean().default(true),
  includeItems: z.boolean().default(true),
  includeSystems: z.boolean().default(true),
  includePrices: z.boolean().default(true),
  itemIds: z.array(z.number()).optional(),
  systemIds: z.array(z.number()).optional(),
  expirationDays: z.number().min(1).max(365).optional(),
})

const importShareOptionsSchema = z.object({
  skipDuplicates: z.boolean().default(true),
  overwriteExisting: z.boolean().default(false),
  includeItems: z.boolean().default(true),
  includeSystems: z.boolean().default(true),
  includePrices: z.boolean().default(true),
})

/**
 * @swagger
 * /api/data/export:
 *   get:
 *     summary: Export all data to JSON
 *     tags: [Data Management]
 *     responses:
 *       200:
 *         description: Data exported successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 metadata:
 *                   type: object
 *                   properties:
 *                     exportDate:
 *                       type: string
 *                       format: date-time
 *                     version:
 *                       type: string
 *                     source:
 *                       type: string
 *                 items:
 *                   type: array
 *                   items: {}
 *                 systems:
 *                   type: array
 *                   items: {}
 *                 prices:
 *                   type: array
 *                   items: {}
 */
router.get('/export', async (req, res) => {
  try {
    const exportData = await importExportService.exportToJSON()

    res.setHeader('Content-Type', 'application/json')
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="nomansky_export.json"'
    )

    res.json(exportData)
  } catch (error) {
    console.error('Export error:', error)
    res.status(500).json({
      error: 'Export failed',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

/**
 * @swagger
 * /api/data/export/filtered:
 *   post:
 *     summary: Export filtered data to JSON
 *     tags: [Data Management]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               itemIds:
 *                 type: array
 *                 items:
 *                   type: number
 *               systemIds:
 *                 type: array
 *                 items:
 *                   type: number
 *               includeInactive:
 *                 type: boolean
 *                 default: false
 *               dateRange:
 *                 type: object
 *                 properties:
 *                   from:
 *                     type: string
 *                     format: date-time
 *                   to:
 *                     type: string
 *                     format: date-time
 */
router.post(
  '/export/filtered',
  validateRequest({ body: exportFilterSchema }),
  async (req, res) => {
    try {
      const filters = req.body
      const exportData = await importExportService.exportFilteredToJSON(filters)

      res.setHeader('Content-Type', 'application/json')
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="nomansky_export_filtered.json"'
      )

      res.json(exportData)
    } catch (error) {
      console.error('Filtered export error:', error)
      res.status(500).json({
        error: 'Filtered export failed',
        message: error instanceof Error ? error.message : 'Unknown error',
      })
    }
  }
)

/**
 * @swagger
 * /api/data/import:
 *   post:
 *     summary: Import data from JSON file
 *     tags: [Data Management]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *               options:
 *                 type: string
 *                 description: JSON string with import options
 */
router.post('/import', upload.single('file'), async (req, res) => {
  let tempFilePath: string | undefined

  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' })
    }

    tempFilePath = req.file.path

    // Parse options from form data if provided
    let options = {
      skipDuplicates: true,
      overwriteExisting: false,
      validateOnly: false,
    }
    if (req.body.options) {
      try {
        const parsedOptions = JSON.parse(req.body.options)
        options = importOptionsSchema.parse(parsedOptions)
      } catch (error) {
        return res.status(400).json({
          error: 'Invalid options format',
          message: 'Options must be valid JSON',
        })
      }
    }

    // Read and parse the uploaded file
    const fileContent = await fs.readFile(tempFilePath, 'utf-8')
    const importData = JSON.parse(fileContent)

    const result = await importExportService.importFromJSON(importData, options)

    res.json(result)
  } catch (error) {
    console.error('Import error:', error)
    res.status(500).json({
      error: 'Import failed',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  } finally {
    // Clean up temporary file
    if (tempFilePath) {
      try {
        await fs.unlink(tempFilePath)
      } catch (error) {
        console.error('Failed to cleanup temp file:', error)
      }
    }
  }
})

/**
 * @swagger
 * /api/data/backup:
 *   post:
 *     summary: Create a complete data backup
 *     tags: [Data Management]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               path:
 *                 type: string
 *                 description: Directory path to save backup
 */
router.post(
  '/backup',
  validateRequest({ body: backupPathSchema }),
  async (req, res) => {
    try {
      const { path: backupPath } = req.body
      const result = await importExportService.createBackup(backupPath)

      res.json({
        success: true,
        message: 'Backup created successfully',
        filePath: result.filePath,
        size: result.size,
        sizeFormatted: formatBytes(result.size),
      })
    } catch (error) {
      console.error('Backup error:', error)
      res.status(500).json({
        error: 'Backup creation failed',
        message: error instanceof Error ? error.message : 'Unknown error',
      })
    }
  }
)

/**
 * @swagger
 * /api/data/restore:
 *   post:
 *     summary: Restore data from backup file
 *     tags: [Data Management]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *               options:
 *                 type: string
 *                 description: JSON string with restore options
 */
router.post('/restore', upload.single('file'), async (req, res) => {
  let tempFilePath: string | undefined

  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No backup file uploaded' })
    }

    tempFilePath = req.file.path

    // Parse options from form data if provided
    let options = { clearExistingData: false, skipDuplicates: true }
    if (req.body.options) {
      try {
        const parsedOptions = JSON.parse(req.body.options)
        options = restoreOptionsSchema.parse(parsedOptions)
      } catch (error) {
        return res.status(400).json({
          error: 'Invalid options format',
          message: 'Options must be valid JSON',
        })
      }
    }

    const result = await importExportService.restoreFromBackup(
      tempFilePath,
      options
    )

    res.json(result)
  } catch (error) {
    console.error('Restore error:', error)
    res.status(500).json({
      error: 'Restore failed',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  } finally {
    // Clean up temporary file
    if (tempFilePath) {
      try {
        await fs.unlink(tempFilePath)
      } catch (error) {
        console.error('Failed to cleanup temp file:', error)
      }
    }
  }
})

/**
 * @swagger
 * /api/data/validate:
 *   post:
 *     summary: Validate import data without importing
 *     tags: [Data Management]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 */
router.post('/validate', upload.single('file'), async (req, res) => {
  let tempFilePath: string | undefined

  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' })
    }

    tempFilePath = req.file.path

    // Read and parse the uploaded file
    const fileContent = await fs.readFile(tempFilePath, 'utf-8')
    const importData = JSON.parse(fileContent)

    const result = await importExportService.importFromJSON(importData, {
      validateOnly: true,
    })

    res.json(result)
  } catch (error) {
    console.error('Validation error:', error)
    res.status(500).json({
      error: 'Validation failed',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  } finally {
    // Clean up temporary file
    if (tempFilePath) {
      try {
        await fs.unlink(tempFilePath)
      } catch (error) {
        console.error('Failed to cleanup temp file:', error)
      }
    }
  }
})

/**
 * @swagger
 * /api/data/export/csv/{type}:
 *   get:
 *     summary: Export data to CSV format
 *     tags: [Data Management]
 *     parameters:
 *       - in: path
 *         name: type
 *         required: true
 *         schema:
 *           type: string
 *           enum: [items, systems, prices]
 *         description: Type of data to export
 */
router.get('/export/csv/:type', async (req, res) => {
  const { type } = req.params
  const validTypes = ['items', 'systems', 'prices']

  if (!validTypes.includes(type)) {
    return res.status(400).json({
      error: 'Invalid export type',
      message: `Type must be one of: ${validTypes.join(', ')}`,
    })
  }

  try {
    const tempFileName = `nomansky_${type}_${Date.now()}.csv`
    const tempFilePath = path.join(os.tmpdir(), tempFileName)

    // Export based on type
    switch (type) {
      case 'items':
        await importExportService.exportItemsToCSV(tempFilePath)
        break
      case 'systems':
        await importExportService.exportSystemsToCSV(tempFilePath)
        break
      case 'prices':
        await importExportService.exportPricesToCSV(tempFilePath)
        break
    }

    // Stream the file back to client
    res.setHeader('Content-Type', 'text/csv')
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${tempFileName}"`
    )

    const fileStream = fsSync.createReadStream(tempFilePath)
    fileStream.pipe(res)

    // Clean up temp file after streaming
    fileStream.on('end', async () => {
      try {
        await fs.unlink(tempFilePath)
      } catch (error) {
        console.error('Failed to cleanup temp CSV file:', error)
      }
    })
  } catch (error) {
    console.error('CSV export error:', error)
    res.status(500).json({
      error: 'CSV export failed',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

/**
 * @swagger
 * /api/data/import/csv/{type}:
 *   post:
 *     summary: Import data from CSV file
 *     tags: [Data Management]
 *     parameters:
 *       - in: path
 *         name: type
 *         required: true
 *         schema:
 *           type: string
 *           enum: [items, systems, prices]
 *         description: Type of data to import
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *               options:
 *                 type: string
 *                 description: JSON string with import options
 */
router.post('/import/csv/:type', upload.single('file'), async (req, res) => {
  const { type } = req.params
  const validTypes = ['items', 'systems', 'prices']
  let tempFilePath: string | undefined

  if (!validTypes.includes(type)) {
    return res.status(400).json({
      error: 'Invalid import type',
      message: `Type must be one of: ${validTypes.join(', ')}`,
    })
  }

  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No CSV file uploaded' })
    }

    tempFilePath = req.file.path

    // Parse options from form data if provided
    let options = { skipDuplicates: true, overwriteExisting: false }
    if (req.body.options) {
      try {
        const parsedOptions = JSON.parse(req.body.options)
        options = {
          skipDuplicates: parsedOptions.skipDuplicates ?? true,
          overwriteExisting: parsedOptions.overwriteExisting ?? false,
        }
      } catch (error) {
        return res.status(400).json({
          error: 'Invalid options format',
          message: 'Options must be valid JSON',
        })
      }
    }

    let result

    // Import based on type
    switch (type) {
      case 'items':
        result = await importExportService.importItemsFromCSV(
          tempFilePath,
          options
        )
        break
      case 'systems':
        result = await importExportService.importSystemsFromCSV(
          tempFilePath,
          options
        )
        break
      case 'prices':
        result = await importExportService.importPricesFromCSV(
          tempFilePath,
          options
        )
        break
      default:
        throw new Error('Invalid import type')
    }

    res.json(result)
  } catch (error) {
    console.error('CSV import error:', error)
    res.status(500).json({
      error: 'CSV import failed',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  } finally {
    // Clean up temporary file
    if (tempFilePath) {
      try {
        await fs.unlink(tempFilePath)
      } catch (error) {
        console.error('Failed to cleanup temp file:', error)
      }
    }
  }
})

/**
 * @swagger
 * /api/data/migrate/legacy:
 *   post:
 *     summary: Migrate data from legacy format
 *     tags: [Data Management]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *               createBackup:
 *                 type: boolean
 *                 default: true
 */
router.post('/migrate/legacy', upload.single('file'), async (req, res) => {
  let tempFilePath: string | undefined

  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No legacy data file uploaded' })
    }

    tempFilePath = req.file.path

    const createBackup = req.body.createBackup !== 'false'
    const backupPath = createBackup
      ? path.join(os.tmpdir(), 'nomansky-backups')
      : undefined

    const result = await migrationService.migrateFromLegacyFormat(
      tempFilePath,
      backupPath
    )

    res.json(result)
  } catch (error) {
    console.error('Legacy migration error:', error)
    res.status(500).json({
      error: 'Legacy migration failed',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  } finally {
    // Clean up temporary file
    if (tempFilePath) {
      try {
        await fs.unlink(tempFilePath)
      } catch (error) {
        console.error('Failed to cleanup temp file:', error)
      }
    }
  }
})

/**
 * @swagger
 * /api/data/migrate/update-formats:
 *   post:
 *     summary: Update data formats to current schema version
 *     tags: [Data Management]
 */
router.post('/migrate/update-formats', async (req, res) => {
  try {
    const result = await migrationService.updateDataFormats()
    res.json(result)
  } catch (error) {
    console.error('Format update error:', error)
    res.status(500).json({
      error: 'Format update failed',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

/**
 * @swagger
 * /api/data/migrate/cleanup:
 *   post:
 *     summary: Clean up orphaned records and fix data integrity issues
 *     tags: [Data Management]
 */
router.post('/migrate/cleanup', async (req, res) => {
  try {
    const result = await migrationService.cleanupData()
    res.json(result)
  } catch (error) {
    console.error('Data cleanup error:', error)
    res.status(500).json({
      error: 'Data cleanup failed',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

/**
 * @swagger
 * /api/data/migrate/optimize:
 *   post:
 *     summary: Optimize database performance
 *     tags: [Data Management]
 */
router.post('/migrate/optimize', async (req, res) => {
  try {
    const result = await migrationService.optimizeDatabase()
    res.json(result)
  } catch (error) {
    console.error('Database optimization error:', error)
    res.status(500).json({
      error: 'Database optimization failed',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

/**
 * @swagger
 * /api/data/stats:
 *   get:
 *     summary: Get database statistics and health information
 *     tags: [Data Management]
 */
router.get('/stats', async (req, res) => {
  try {
    const stats = await migrationService.getDatabaseStats()
    res.json(stats)
  } catch (error) {
    console.error('Database stats error:', error)
    res.status(500).json({
      error: 'Failed to get database stats',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

/**
 * @swagger
 * /api/data/bulk/create/{type}:
 *   post:
 *     summary: Bulk create records
 *     tags: [Data Management]
 *     parameters:
 *       - in: path
 *         name: type
 *         required: true
 *         schema:
 *           type: string
 *           enum: [items, systems, prices]
 *         description: Type of records to create
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               records:
 *                 type: array
 *                 items: {}
 */
router.post('/bulk/create/:type', async (req, res) => {
  const { type } = req.params
  const { records } = req.body
  const validTypes = ['items', 'systems', 'prices']

  if (!validTypes.includes(type)) {
    return res.status(400).json({
      error: 'Invalid type',
      message: `Type must be one of: ${validTypes.join(', ')}`,
    })
  }

  if (!Array.isArray(records) || records.length === 0) {
    return res.status(400).json({
      error: 'Invalid records',
      message: 'Records must be a non-empty array',
    })
  }

  try {
    let result

    switch (type) {
      case 'items':
        result = await importExportService.bulkCreateItems(records)
        break
      case 'systems':
        result = await importExportService.bulkCreateSystems(records)
        break
      case 'prices':
        result = await importExportService.bulkCreatePrices(records)
        break
    }

    res.json(result)
  } catch (error) {
    console.error('Bulk create error:', error)
    res.status(500).json({
      error: 'Bulk create failed',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

/**
 * @swagger
 * /api/data/bulk/update/items-by-category:
 *   post:
 *     summary: Bulk update items by category
 *     tags: [Data Management]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               category:
 *                 type: string
 *               updates:
 *                 type: object
 *                 properties:
 *                   baseValue:
 *                     type: number
 *                   rarityTier:
 *                     type: number
 *                   stackSize:
 *                     type: number
 *                   isActive:
 *                     type: boolean
 */
router.post('/bulk/update/items-by-category', async (req, res) => {
  const { category, updates } = req.body

  if (!category || typeof category !== 'string') {
    return res.status(400).json({
      error: 'Invalid category',
      message: 'Category must be a non-empty string',
    })
  }

  if (!updates || typeof updates !== 'object') {
    return res.status(400).json({
      error: 'Invalid updates',
      message: 'Updates must be an object',
    })
  }

  try {
    const result = await importExportService.bulkUpdateItemsByCategory(
      category,
      updates
    )
    res.json(result)
  } catch (error) {
    console.error('Bulk update error:', error)
    res.status(500).json({
      error: 'Bulk update failed',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

/**
 * @swagger
 * /api/data/bulk/delete/inactive:
 *   post:
 *     summary: Bulk delete inactive records
 *     tags: [Data Management]
 */
router.post('/bulk/delete/inactive', async (req, res) => {
  try {
    const result = await importExportService.bulkDeleteInactiveRecords()
    res.json(result)
  } catch (error) {
    console.error('Bulk delete error:', error)
    res.status(500).json({
      error: 'Bulk delete failed',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

/**
 * @swagger
 * /api/data/bulk/toggle-active:
 *   post:
 *     summary: Bulk activate/deactivate records
 *     tags: [Data Management]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               type:
 *                 type: string
 *                 enum: [items, systems, prices]
 *               ids:
 *                 type: array
 *                 items:
 *                   type: number
 *               active:
 *                 type: boolean
 */
router.post('/bulk/toggle-active', async (req, res) => {
  const { type, ids, active } = req.body
  const validTypes = ['items', 'systems', 'prices']

  if (!validTypes.includes(type)) {
    return res.status(400).json({
      error: 'Invalid type',
      message: `Type must be one of: ${validTypes.join(', ')}`,
    })
  }

  if (!Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({
      error: 'Invalid ids',
      message: 'IDs must be a non-empty array of numbers',
    })
  }

  if (typeof active !== 'boolean') {
    return res.status(400).json({
      error: 'Invalid active',
      message: 'Active must be a boolean',
    })
  }

  try {
    const result = await importExportService.bulkToggleActive(
      type as any,
      ids,
      active
    )
    res.json(result)
  } catch (error) {
    console.error('Bulk toggle error:', error)
    res.status(500).json({
      error: 'Bulk toggle failed',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

/**
 * @swagger
 * /api/data/share:
 *   post:
 *     summary: Create a shareable data set
 *     tags: [Data Management]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 maxLength: 100
 *               description:
 *                 type: string
 *                 maxLength: 500
 *               author:
 *                 type: string
 *                 maxLength: 100
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *               isPublic:
 *                 type: boolean
 *                 default: true
 *               includeItems:
 *                 type: boolean
 *                 default: true
 *               includeSystems:
 *                 type: boolean
 *                 default: true
 *               includePrices:
 *                 type: boolean
 *                 default: true
 *               itemIds:
 *                 type: array
 *                 items:
 *                   type: number
 *               systemIds:
 *                 type: array
 *                 items:
 *                   type: number
 *               expirationDays:
 *                 type: number
 *                 minimum: 1
 *                 maximum: 365
 */
router.post(
  '/share',
  validateRequest({ body: shareOptionsSchema }),
  async (req, res) => {
    try {
      const result = await sharingService.createShare(req.body)

      if (result.success) {
        res.status(201).json(result)
      } else {
        res.status(400).json(result)
      }
    } catch (error) {
      console.error('Share creation error:', error)
      res.status(500).json({
        success: false,
        error: 'Share creation failed',
        message: error instanceof Error ? error.message : 'Unknown error',
        errors: [error instanceof Error ? error.message : String(error)],
      })
    }
  }
)

/**
 * @swagger
 * /api/data/share/{shareId}:
 *   get:
 *     summary: Get a shareable data set
 *     tags: [Data Management]
 *     parameters:
 *       - in: path
 *         name: shareId
 *         required: true
 *         schema:
 *           type: string
 *         description: Share ID (UUID)
 */
router.get('/share/:shareId', async (req, res) => {
  try {
    const { shareId } = req.params
    const result = await sharingService.getShare(shareId)

    if (result.success) {
      res.json(result)
    } else {
      const statusCode = result.errors.some(
        e => e.includes('not found') || e.includes('expired')
      )
        ? 404
        : 400
      res.status(statusCode).json(result)
    }
  } catch (error) {
    console.error('Get share error:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to get share',
      message: error instanceof Error ? error.message : 'Unknown error',
      errors: [error instanceof Error ? error.message : String(error)],
    })
  }
})

/**
 * @swagger
 * /api/data/shares:
 *   get:
 *     summary: List public shareable data sets
 *     tags: [Data Management]
 *     parameters:
 *       - in: query
 *         name: tags
 *         schema:
 *           type: array
 *           items:
 *             type: string
 *         description: Filter by tags
 *       - in: query
 *         name: author
 *         schema:
 *           type: string
 *         description: Filter by author
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search in name, description, author, and tags
 *       - in: query
 *         name: limit
 *         schema:
 *           type: number
 *           maximum: 100
 *           default: 50
 *         description: Maximum number of results
 *       - in: query
 *         name: offset
 *         schema:
 *           type: number
 *           default: 0
 *         description: Number of results to skip
 */
router.get('/shares', async (req, res) => {
  try {
    const options = {
      tags: req.query.tags
        ? ((Array.isArray(req.query.tags)
            ? req.query.tags
            : [req.query.tags]) as string[])
        : undefined,
      author: req.query.author as string,
      search: req.query.search as string,
      limit: req.query.limit ? parseInt(req.query.limit as string) : 50,
      offset: req.query.offset ? parseInt(req.query.offset as string) : 0,
    }

    const result = await sharingService.listPublicShares(options)
    res.json(result)
  } catch (error) {
    console.error('List shares error:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to list shares',
      message: error instanceof Error ? error.message : 'Unknown error',
      errors: [error instanceof Error ? error.message : String(error)],
    })
  }
})

/**
 * @swagger
 * /api/data/share/{shareId}/import:
 *   post:
 *     summary: Import a shared data set
 *     tags: [Data Management]
 *     parameters:
 *       - in: path
 *         name: shareId
 *         required: true
 *         schema:
 *           type: string
 *         description: Share ID (UUID)
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               skipDuplicates:
 *                 type: boolean
 *                 default: true
 *               overwriteExisting:
 *                 type: boolean
 *                 default: false
 *               includeItems:
 *                 type: boolean
 *                 default: true
 *               includeSystems:
 *                 type: boolean
 *                 default: true
 *               includePrices:
 *                 type: boolean
 *                 default: true
 */
router.post('/share/:shareId/import', async (req, res) => {
  try {
    const { shareId } = req.params
    const options = importShareOptionsSchema.parse(req.body || {})

    const result = await sharingService.importShare(shareId, options)

    if (result.success) {
      res.json(result)
    } else {
      const statusCode = result.errors.some(
        e => e.includes('not found') || e.includes('expired')
      )
        ? 404
        : 400
      res.status(statusCode).json(result)
    }
  } catch (error) {
    console.error('Import share error:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to import share',
      message: error instanceof Error ? error.message : 'Unknown error',
      errors: [error instanceof Error ? error.message : String(error)],
    })
  }
})

/**
 * @swagger
 * /api/data/shares/cleanup:
 *   post:
 *     summary: Clean up expired shares
 *     tags: [Data Management]
 */
router.post('/shares/cleanup', async (req, res) => {
  try {
    const result = await sharingService.cleanupExpiredShares()
    res.json(result)
  } catch (error) {
    console.error('Cleanup shares error:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to cleanup expired shares',
      message: error instanceof Error ? error.message : 'Unknown error',
      errors: [error instanceof Error ? error.message : String(error)],
    })
  }
})

/**
 * Helper function to format bytes
 */
function formatBytes(bytes: number, decimals = 2): string {
  if (bytes === 0) return '0 Bytes'

  const k = 1024
  const dm = decimals < 0 ? 0 : decimals
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB']

  const i = Math.floor(Math.log(bytes) / Math.log(k))

  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i]
}

export { router as dataImportExportRouter }
