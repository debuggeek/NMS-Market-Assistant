import { Router } from 'express'
import { z } from 'zod'
import { PriceRepository } from '../repositories/PriceRepository.js'
import { ItemRepository } from '../repositories/ItemRepository.js'
import { SystemRepository } from '../repositories/SystemRepository.js'
import { validateRequest, commonSchemas } from '../middleware/validation.js'
import { asyncHandler } from '../middleware/errorHandler.js'
import { NotFoundError } from '../middleware/errorHandler.js'
import { PriceSerializer } from '../serializers/PriceSerializer.js'
import { PriceWithRelations } from '../services/RelationshipService.js'

export const pricesRouter = Router()
const priceRepository = new PriceRepository()
const itemRepository = new ItemRepository()
const systemRepository = new SystemRepository()

// Validation schemas
const stationTypeEnum = z.enum([
  'space_station',
  'trading_post',
  'outpost',
  'freighter',
])
const supplyDemandEnum = z.enum(['none', 'low', 'medium', 'high'])
const dataSourceEnum = z.enum([
  'manual_entry',
  'save_file',
  'community_api',
  'estimated',
])

const baseReliabilitySchema = z.union([
  z
    .number()
    .min(0)
    .max(1)
    .transform(value => Math.round(value * 100)),
  z
    .number()
    .min(0)
    .max(100)
    .transform(value => Math.round(value)),
])

const createReliabilitySchema = baseReliabilitySchema.default(80)
const updateReliabilitySchema = baseReliabilitySchema.optional()

const createPriceSchema = z
  .object({
    itemId: z.number().int().positive('Item ID must be a positive integer'),
    systemId: z.number().int().positive('System ID must be a positive integer'),
    buyPrice: z
      .number()
      .int()
      .min(0, 'Buy price must be non-negative')
      .optional(),
    sellPrice: z
      .number()
      .int()
      .min(0, 'Sell price must be non-negative')
      .optional(),
    stationType: stationTypeEnum,
    priceModifierUsed: z.number().min(-1).max(1).optional(),
    tierEffectApplied: z.number().min(-1).max(1).optional(),
    supplyLevel: supplyDemandEnum.optional(),
    demandLevel: supplyDemandEnum.optional(),
    quantityAvailable: z
      .number()
      .int()
      .min(0, 'Quantity must be non-negative')
      .optional(),
    dataSource: dataSourceEnum.default('manual_entry'),
    reliability: createReliabilitySchema,
    reportedBy: z.string().max(255, 'Reporter name too long').optional(),
    observedAt: z
      .string()
      .datetime()
      .transform(val => new Date(val))
      .default(() => new Date()),
    expiresAt: z
      .string()
      .datetime()
      .transform(val => new Date(val))
      .optional(),
    notes: z.string().max(1000, 'Notes too long').optional(),
    isActive: z.boolean().default(true),
  })
  .refine(data => data.buyPrice !== undefined || data.sellPrice !== undefined, {
    message: 'Either buy price or sell price must be provided',
  })

const updatePriceSchema = z.object({
  itemId: z
    .number()
    .int()
    .positive('Item ID must be a positive integer')
    .optional(),
  systemId: z
    .number()
    .int()
    .positive('System ID must be a positive integer')
    .optional(),
  buyPrice: z
    .number()
    .int()
    .min(0, 'Buy price must be non-negative')
    .optional(),
  sellPrice: z
    .number()
    .int()
    .min(0, 'Sell price must be non-negative')
    .optional(),
  stationType: stationTypeEnum.optional(),
  priceModifierUsed: z.number().min(-1).max(1).optional(),
  tierEffectApplied: z.number().min(-1).max(1).optional(),
  supplyLevel: supplyDemandEnum.optional(),
  demandLevel: supplyDemandEnum.optional(),
  quantityAvailable: z
    .number()
    .int()
    .min(0, 'Quantity must be non-negative')
    .optional(),
  dataSource: dataSourceEnum.optional(),
  reliability: updateReliabilitySchema,
  reportedBy: z.string().max(255, 'Reporter name too long').optional(),
  observedAt: z
    .string()
    .datetime()
    .transform(val => new Date(val))
    .optional(),
  expiresAt: z
    .string()
    .datetime()
    .transform(val => new Date(val))
    .optional(),
  notes: z.string().max(1000, 'Notes too long').optional(),
  isActive: z.boolean().optional(),
})

const priceSearchSchema = z
  .object({
    itemId: z
      .string()
      .transform(val => (val ? parseInt(val, 10) : undefined))
      .optional(),
    systemId: z
      .string()
      .transform(val => (val ? parseInt(val, 10) : undefined))
      .optional(),
    itemName: z.string().optional(),
    systemName: z.string().optional(),
    stationType: stationTypeEnum.optional(),
    minBuyPrice: z
      .string()
      .transform(val => (val ? parseInt(val, 10) : undefined))
      .optional(),
    maxBuyPrice: z
      .string()
      .transform(val => (val ? parseInt(val, 10) : undefined))
      .optional(),
    minSellPrice: z
      .string()
      .transform(val => (val ? parseInt(val, 10) : undefined))
      .optional(),
    maxSellPrice: z
      .string()
      .transform(val => (val ? parseInt(val, 10) : undefined))
      .optional(),
    supplyLevel: supplyDemandEnum.optional(),
    demandLevel: supplyDemandEnum.optional(),
    dataSource: dataSourceEnum.optional(),
    minReliability: z
      .string()
      .transform(val => (val ? parseFloat(val) : undefined))
      .optional(),
    maxAgeHours: z
      .string()
      .transform(val => (val ? parseInt(val, 10) : undefined))
      .optional(),
    isActive: z
      .string()
      .transform(val =>
        val === 'true' ? true : val === 'false' ? false : undefined
      )
      .optional(),
    sortBy: z
      .enum([
        'buyPrice',
        'sellPrice',
        'profitMargin',
        'observedAt',
        'reliability',
      ])
      .optional(),
    sortOrder: z.enum(['asc', 'desc']).optional(),
  })
  .merge(commonSchemas.pagination)

// GET /api/v1/prices - Get all prices with optional filtering
pricesRouter.get(
  '/',
  validateRequest({ query: priceSearchSchema }),
  asyncHandler(async (req, res) => {
    const { page, limit, sortBy, sortOrder, ...searchOptions } = req.query

    const result = await priceRepository.searchPrices(
      searchOptions,
      { sortBy, sortOrder },
      { page, limit }
    )

    const priceModels = priceRepository.toModels(result.data)
    const itemIds = Array.from(new Set(priceModels.map(price => price.itemId)))
    const systemIds = Array.from(
      new Set(priceModels.map(price => price.systemId))
    )

    const [itemsById, systemsById] = await Promise.all([
      itemIds.length
        ? itemRepository
            .findByIds(itemIds)
            .then(
              items =>
                new Map(
                  items.map(item => [item.id!, itemRepository.toModel(item)])
                )
            )
        : Promise.resolve(
            new Map<number, ReturnType<typeof itemRepository.toModel>>()
          ),
      systemIds.length
        ? systemRepository
            .findByIds(systemIds)
            .then(
              systems =>
                new Map(
                  systems.map(system => [
                    system.id!,
                    systemRepository.toModel(system),
                  ])
                )
            )
        : Promise.resolve(
            new Map<number, ReturnType<typeof systemRepository.toModel>>()
          ),
    ])

    const data = priceModels.map(priceModel => {
      const priceWithRelations = Object.assign(priceModel, {
        item: itemsById.get(priceModel.itemId),
        system: systemsById.get(priceModel.systemId),
      }) as PriceWithRelations

      return PriceSerializer.toWithDetailsResponse(priceWithRelations)
    })

    res.json({
      data,
      pagination: result.pagination,
      timestamp: new Date().toISOString(),
    })
  })
)

// GET /api/v1/prices/stats - Get price statistics
pricesRouter.get(
  '/stats',
  asyncHandler(async (req, res) => {
    const [priceStats, dataSourceStats] = await Promise.all([
      priceRepository.getPriceStats(),
      priceRepository.getDataSourceStats(),
    ])

    res.json({
      priceStats,
      dataSourceStats,
      timestamp: new Date().toISOString(),
    })
  })
)

// GET /api/v1/prices/opportunities - Get trade opportunities
pricesRouter.get(
  '/opportunities',
  validateRequest({
    query: z.object({
      limit: z
        .string()
        .transform(val => (val ? parseInt(val, 10) : 20))
        .optional(),
      minProfitMargin: z
        .string()
        .transform(val => (val ? parseFloat(val) : 10))
        .optional(),
      maxDistance: z
        .string()
        .transform(val => (val ? parseFloat(val) : undefined))
        .optional(),
      itemCategory: z.string().optional(),
    }),
  }),
  asyncHandler(async (req, res) => {
    const { limit, minProfitMargin, maxDistance, itemCategory } = req.query

    const opportunities = await priceRepository.findTradeOpportunities({
      minProfitMargin: minProfitMargin as number,
      maxDistance,
      itemCategory,
      limit: limit as number,
    })

    res.json({
      data: opportunities,
      count: opportunities.length,
      filters: { minProfitMargin, maxDistance, itemCategory },
      timestamp: new Date().toISOString(),
    })
  })
)

// GET /api/v1/prices/item/:itemId - Get all prices for an item
pricesRouter.get(
  '/item/:itemId',
  validateRequest({
    params: z.object({
      itemId: z.string().transform(val => parseInt(val, 10)),
    }),
    query: commonSchemas.pagination,
  }),
  asyncHandler(async (req, res) => {
    const { itemId } = req.params
    const { page, limit } = req.query

    // Verify item exists
    const item = await itemRepository.findById(itemId)
    if (!item) {
      throw new NotFoundError('Item', itemId.toString())
    }

    const result = await priceRepository.findPaginatedByItem(itemId, {
      page,
      limit,
    })

    res.json({
      data: result.data.map(price => priceRepository.toModel(price).toJSON()),
      pagination: result.pagination,
      item: itemRepository.toModel(item).toJSON(),
      timestamp: new Date().toISOString(),
    })
  })
)

// GET /api/v1/prices/system/:systemId - Get all prices for a system
pricesRouter.get(
  '/system/:systemId',
  validateRequest({
    params: z.object({
      systemId: z.string().transform(val => parseInt(val, 10)),
    }),
    query: commonSchemas.pagination,
  }),
  asyncHandler(async (req, res) => {
    const { systemId } = req.params
    const { page, limit } = req.query

    // Verify system exists
    const system = await systemRepository.findById(systemId)
    if (!system) {
      throw new NotFoundError('System', systemId.toString())
    }

    const result = await priceRepository.findPaginatedBySystem(systemId, {
      page,
      limit,
    })

    res.json({
      data: result.data.map(price => priceRepository.toModel(price).toJSON()),
      pagination: result.pagination,
      system: systemRepository.toModel(system).toJSON(),
      timestamp: new Date().toISOString(),
    })
  })
)

// GET /api/v1/prices/item/:itemId/system/:systemId - Get price for specific item in system
pricesRouter.get(
  '/item/:itemId/system/:systemId',
  validateRequest({
    params: z.object({
      itemId: z.string().transform(val => parseInt(val, 10)),
      systemId: z.string().transform(val => parseInt(val, 10)),
    }),
    query: z.object({
      stationType: stationTypeEnum.optional(),
    }),
  }),
  asyncHandler(async (req, res) => {
    const { itemId, systemId } = req.params
    const { stationType } = req.query

    // Verify item and system exist
    const [item, system] = await Promise.all([
      itemRepository.findById(itemId),
      systemRepository.findById(systemId),
    ])

    if (!item) {
      throw new NotFoundError('Item', itemId.toString())
    }
    if (!system) {
      throw new NotFoundError('System', systemId.toString())
    }

    const prices = await priceRepository.findByItemAndSystem(itemId, systemId)
    let filteredPrices = prices

    if (stationType) {
      filteredPrices = prices.filter(price => price.stationType === stationType)
    }

    res.json({
      data: filteredPrices.map(price =>
        priceRepository.toModel(price).toJSON()
      ),
      count: filteredPrices.length,
      item: itemRepository.toModel(item).toJSON(),
      system: systemRepository.toModel(system).toJSON(),
      timestamp: new Date().toISOString(),
    })
  })
)

// GET /api/v1/prices/:id - Get price by ID
pricesRouter.get(
  '/:id',
  validateRequest({ params: commonSchemas.id }),
  asyncHandler(async (req, res) => {
    const { id } = req.params
    const price = await priceRepository.findById(parseInt(id))

    if (!price) {
      throw new NotFoundError('Price', id)
    }

    res.json({
      data: priceRepository.toModel(price).toJSON(),
      timestamp: new Date().toISOString(),
    })
  })
)

// POST /api/v1/prices - Create new price
pricesRouter.post(
  '/',
  validateRequest({ body: createPriceSchema }),
  asyncHandler(async (req, res) => {
    // Verify item and system exist
    const [item, system] = await Promise.all([
      itemRepository.findById(req.body.itemId),
      systemRepository.findById(req.body.systemId),
    ])

    if (!item) {
      throw new NotFoundError('Item', req.body.itemId.toString())
    }
    if (!system) {
      throw new NotFoundError('System', req.body.systemId.toString())
    }

    // Calculate profit metrics if both buy and sell prices are provided
    const priceData = { ...req.body }
    if (priceData.buyPrice && priceData.sellPrice) {
      priceData.profitPerUnit = priceData.sellPrice - priceData.buyPrice
      priceData.profitMargin =
        (priceData.profitPerUnit / priceData.buyPrice) * 100
    }

    const createdPrice = await priceRepository.create(priceData)

    if (!createdPrice) {
      throw new Error('Failed to retrieve created price')
    }

    res.status(201).json({
      data: priceRepository.toModel(createdPrice).toJSON(),
      message: 'Price created successfully',
      timestamp: new Date().toISOString(),
    })
  })
)

// PUT /api/v1/prices/:id - Update price
pricesRouter.put(
  '/:id',
  validateRequest({
    params: commonSchemas.id,
    body: updatePriceSchema,
  }),
  asyncHandler(async (req, res) => {
    const { id } = req.params
    const priceId = parseInt(id)

    // Check if price exists
    const existingPrice = await priceRepository.findById(priceId)
    if (!existingPrice) {
      throw new NotFoundError('Price', id)
    }

    // Verify item and system exist if they are being updated
    if (req.body.itemId || req.body.systemId) {
      const itemId = req.body.itemId || existingPrice.itemId
      const systemId = req.body.systemId || existingPrice.systemId

      const [item, system] = await Promise.all([
        itemRepository.findById(itemId),
        systemRepository.findById(systemId),
      ])

      if (!item) {
        throw new NotFoundError('Item', itemId.toString())
      }
      if (!system) {
        throw new NotFoundError('System', systemId.toString())
      }
    }

    // Calculate profit metrics if both buy and sell prices are available
    const updateData = { ...req.body }
    const finalBuyPrice = updateData.buyPrice ?? existingPrice.buyPrice
    const finalSellPrice = updateData.sellPrice ?? existingPrice.sellPrice

    if (finalBuyPrice && finalSellPrice) {
      updateData.profitPerUnit = finalSellPrice - finalBuyPrice
      updateData.profitMargin = (updateData.profitPerUnit / finalBuyPrice) * 100
    }

    await priceRepository.update(priceId, updateData)
    const updatedPrice = await priceRepository.findById(priceId)

    if (!updatedPrice) {
      throw new Error('Failed to retrieve updated price')
    }

    res.json({
      data: priceRepository.toModel(updatedPrice).toJSON(),
      message: 'Price updated successfully',
      timestamp: new Date().toISOString(),
    })
  })
)

// PATCH /api/v1/prices/:id - Partial update price
pricesRouter.patch(
  '/:id',
  validateRequest({
    params: commonSchemas.id,
    body: updatePriceSchema,
  }),
  asyncHandler(async (req, res) => {
    const { id } = req.params
    const priceId = parseInt(id)

    // Check if price exists
    const existingPrice = await priceRepository.findById(priceId)
    if (!existingPrice) {
      throw new NotFoundError('Price', id)
    }

    // Calculate profit metrics if prices are being updated
    const updateData = { ...req.body }
    const finalBuyPrice = updateData.buyPrice ?? existingPrice.buyPrice
    const finalSellPrice = updateData.sellPrice ?? existingPrice.sellPrice

    if (finalBuyPrice && finalSellPrice) {
      updateData.profitPerUnit = finalSellPrice - finalBuyPrice
      updateData.profitMargin = (updateData.profitPerUnit / finalBuyPrice) * 100
    }

    await priceRepository.update(priceId, updateData)
    const updatedPrice = await priceRepository.findById(priceId)

    if (!updatedPrice) {
      throw new Error('Failed to retrieve updated price')
    }

    res.json({
      data: priceRepository.toModel(updatedPrice).toJSON(),
      message: 'Price updated successfully',
      timestamp: new Date().toISOString(),
    })
  })
)

// DELETE /api/v1/prices/:id - Delete price
pricesRouter.delete(
  '/:id',
  validateRequest({ params: commonSchemas.id }),
  asyncHandler(async (req, res) => {
    const { id } = req.params
    const priceId = parseInt(id)

    // Check if price exists
    const existingPrice = await priceRepository.findById(priceId)
    if (!existingPrice) {
      throw new NotFoundError('Price', id)
    }

    await priceRepository.delete(priceId)

    res.json({
      message: 'Price deleted successfully',
      deletedId: priceId,
      timestamp: new Date().toISOString(),
    })
  })
)

// POST /api/v1/prices/bulk - Bulk create prices
pricesRouter.post(
  '/bulk',
  validateRequest({ body: z.object({ prices: z.array(createPriceSchema) }) }),
  asyncHandler(async (req, res) => {
    const { prices: pricesData } = req.body

    // Verify all items and systems exist
    const itemIds = [...new Set(pricesData.map(p => p.itemId))]
    const systemIds = [...new Set(pricesData.map(p => p.systemId))]

    const [items, systems] = await Promise.all([
      Promise.all(itemIds.map(id => itemRepository.findById(id))),
      Promise.all(systemIds.map(id => systemRepository.findById(id))),
    ])

    const missingItems = itemIds.filter((id, index) => !items[index])
    const missingSystems = systemIds.filter((id, index) => !systems[index])

    if (missingItems.length > 0) {
      throw new NotFoundError('Items', missingItems.join(', '))
    }
    if (missingSystems.length > 0) {
      throw new NotFoundError('Systems', missingSystems.join(', '))
    }

    // Process each price to calculate profit metrics
    const processedPrices = pricesData.map(priceData => {
      const data = { ...priceData }
      if (data.buyPrice && data.sellPrice) {
        data.profitPerUnit = data.sellPrice - data.buyPrice
        data.profitMargin = (data.profitPerUnit / data.buyPrice) * 100
      }
      return data
    })

    // Create prices
    const createdPrices = await Promise.all(
      processedPrices.map(priceData => priceRepository.create(priceData))
    )

    const validPrices = createdPrices.filter(price => price !== null)

    res.status(201).json({
      data: validPrices.map(price => priceRepository.toModel(price!).toJSON()),
      count: validPrices.length,
      message: `${validPrices.length} prices created successfully`,
      timestamp: new Date().toISOString(),
    })
  })
)

// POST /api/v1/prices/expire-old - Mark old prices as expired
pricesRouter.post(
  '/expire-old',
  validateRequest({
    body: z.object({
      maxAgeHours: z.number().int().min(1).max(8760).default(72), // Default 3 days
      dataSource: dataSourceEnum.optional(),
      dryRun: z.boolean().default(false),
    }),
  }),
  asyncHandler(async (req, res) => {
    const { maxAgeHours, dataSource, dryRun } = req.body

    const result = await priceRepository.expireOldPrices(
      maxAgeHours,
      dataSource,
      dryRun
    )

    res.json({
      expired: result.expiredCount,
      dryRun,
      maxAgeHours,
      dataSource: dataSource || 'all',
      message: dryRun
        ? `Would expire ${result.expiredCount} prices`
        : `Expired ${result.expiredCount} prices`,
      timestamp: new Date().toISOString(),
    })
  })
)
