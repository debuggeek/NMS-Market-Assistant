import { Router } from 'express'
import { z } from 'zod'
import { ItemRepository } from '../repositories/ItemRepository.js'
import { validateRequest, commonSchemas } from '../middleware/validation.js'
import { asyncHandler } from '../middleware/errorHandler.js'
import { NotFoundError, ValidationError } from '../middleware/errorHandler.js'

export const itemsRouter = Router()
const itemRepository = new ItemRepository()

// Validation schemas
const createItemSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255, 'Name too long'),
  baseValue: z.number().int().min(0, 'Base value must be positive'),
  category: z
    .string()
    .min(1, 'Category is required')
    .max(100, 'Category too long'),
  rarityTier: z
    .number()
    .int()
    .min(1, 'Rarity tier must be between 1 and 5')
    .max(5, 'Rarity tier must be between 1 and 5'),
  stackSize: z
    .number()
    .int()
    .min(1, 'Stack size must be at least 1')
    .max(10000, 'Stack size too large'),
  description: z.string().max(1000, 'Description too long').optional(),
  gameId: z.string().max(100, 'Game ID too long').optional(),
  isActive: z.boolean().default(true),
})

const updateItemSchema = z.object({
  name: z
    .string()
    .min(1, 'Name is required')
    .max(255, 'Name too long')
    .optional(),
  baseValue: z.number().int().min(0, 'Base value must be positive').optional(),
  category: z
    .string()
    .min(1, 'Category is required')
    .max(100, 'Category too long')
    .optional(),
  rarityTier: z
    .number()
    .int()
    .min(1, 'Rarity tier must be between 1 and 5')
    .max(5, 'Rarity tier must be between 1 and 5')
    .optional(),
  stackSize: z
    .number()
    .int()
    .min(1, 'Stack size must be at least 1')
    .max(10000, 'Stack size too large')
    .optional(),
  description: z.string().max(1000, 'Description too long').optional(),
  gameId: z.string().max(100, 'Game ID too long').optional(),
  isActive: z.boolean().optional(),
})

const itemSearchSchema = z
  .object({
    name: z.string().optional(),
    category: z.string().optional(),
    rarityTier: z
      .string()
      .transform(val => (val ? parseInt(val, 10) : undefined))
      .optional(),
    minBaseValue: z
      .string()
      .transform(val => (val ? parseInt(val, 10) : undefined))
      .optional(),
    maxBaseValue: z
      .string()
      .transform(val => (val ? parseInt(val, 10) : undefined))
      .optional(),
    minStackSize: z
      .string()
      .transform(val => (val ? parseInt(val, 10) : undefined))
      .optional(),
    maxStackSize: z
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
        'name',
        'baseValue',
        'rarityTier',
        'stackSize',
        'category',
        'createdAt',
      ])
      .optional(),
    sortOrder: z.enum(['asc', 'desc']).optional(),
  })
  .merge(commonSchemas.pagination)

// GET /api/v1/items - Get all items with optional filtering
itemsRouter.get(
  '/',
  validateRequest({ query: itemSearchSchema }),
  asyncHandler(async (req, res) => {
    const { page, limit, sortBy, sortOrder, ...searchOptions } = req.query

    const result = await itemRepository.searchItems(
      searchOptions,
      { sortBy, sortOrder },
      { page, pageSize: limit }
    )

    res.json({
      data: result.data.map(item => itemRepository.toModel(item).toJSON()),
      pagination: result.pagination,
      timestamp: new Date().toISOString(),
    })
  })
)

// GET /api/v1/items/stats - Get item statistics
itemsRouter.get(
  '/stats',
  asyncHandler(async (req, res) => {
    const [categoryStats, rarityDistribution] = await Promise.all([
      itemRepository.getCategoryStats(),
      itemRepository.getRarityDistribution(),
    ])

    res.json({
      categoryStats,
      rarityDistribution,
      timestamp: new Date().toISOString(),
    })
  })
)

// GET /api/v1/items/categories - Get all categories
itemsRouter.get(
  '/categories',
  asyncHandler(async (req, res) => {
    const categories = await itemRepository.getCategories()

    res.json({
      data: categories,
      count: categories.length,
      timestamp: new Date().toISOString(),
    })
  })
)

// GET /api/v1/items/best-trading - Get best items for trading
itemsRouter.get(
  '/best-trading',
  validateRequest({
    query: z.object({
      limit: z
        .string()
        .transform(val => (val ? parseInt(val, 10) : 20))
        .optional(),
    }),
  }),
  asyncHandler(async (req, res) => {
    const { limit } = req.query
    const items = await itemRepository.findBestTradingItems(limit)

    res.json({
      data: items.map(item => itemRepository.toModel(item).toJSON()),
      count: items.length,
      timestamp: new Date().toISOString(),
    })
  })
)

// GET /api/v1/items/high-profit - Get high profit potential items
itemsRouter.get(
  '/high-profit',
  validateRequest({
    query: z.object({
      limit: z
        .string()
        .transform(val => (val ? parseInt(val, 10) : 20))
        .optional(),
    }),
  }),
  asyncHandler(async (req, res) => {
    const { limit } = req.query
    const items = await itemRepository.findHighProfitPotentialItems(limit)

    res.json({
      data: items.map(item => itemRepository.toModel(item).toJSON()),
      count: items.length,
      timestamp: new Date().toISOString(),
    })
  })
)

// GET /api/v1/items/:id - Get item by ID
itemsRouter.get(
  '/:id',
  validateRequest({ params: commonSchemas.id }),
  asyncHandler(async (req, res) => {
    const { id } = req.params
    const item = await itemRepository.findById(parseInt(id))

    if (!item) {
      throw new NotFoundError('Item', id)
    }

    res.json({
      data: itemRepository.toModel(item).toJSON(),
      timestamp: new Date().toISOString(),
    })
  })
)

// GET /api/v1/items/:id/similar - Get similar items
itemsRouter.get(
  '/:id/similar',
  validateRequest({
    params: commonSchemas.id,
    query: z.object({
      limit: z
        .string()
        .transform(val => (val ? parseInt(val, 10) : 5))
        .optional(),
    }),
  }),
  asyncHandler(async (req, res) => {
    const { id } = req.params
    const { limit } = req.query

    const items = await itemRepository.findSimilarItems(parseInt(id), limit)

    res.json({
      data: items.map(item => itemRepository.toModel(item).toJSON()),
      count: items.length,
      timestamp: new Date().toISOString(),
    })
  })
)

// POST /api/v1/items - Create new item
itemsRouter.post(
  '/',
  validateRequest({ body: createItemSchema }),
  asyncHandler(async (req, res) => {
    // Check for duplicate name
    const existingItem = await itemRepository.findByName(req.body.name)
    if (existingItem) {
      throw new ValidationError(
        `Item with name '${req.body.name}' already exists`
      )
    }

    const createdItem = await itemRepository.create(req.body)

    if (!createdItem) {
      throw new Error('Failed to retrieve created item')
    }

    res.status(201).json({
      data: itemRepository.toModel(createdItem).toJSON(),
      message: 'Item created successfully',
      timestamp: new Date().toISOString(),
    })
  })
)

// PUT /api/v1/items/:id - Update item
itemsRouter.put(
  '/:id',
  validateRequest({
    params: commonSchemas.id,
    body: updateItemSchema,
  }),
  asyncHandler(async (req, res) => {
    const { id } = req.params
    const itemId = parseInt(id)

    // Check if item exists
    const existingItem = await itemRepository.findById(itemId)
    if (!existingItem) {
      throw new NotFoundError('Item', id)
    }

    // Check for duplicate name if name is being updated
    if (req.body.name && req.body.name !== existingItem.name) {
      const duplicateItem = await itemRepository.findByName(req.body.name)
      if (duplicateItem && duplicateItem.id !== itemId) {
        throw new ValidationError(
          `Item with name '${req.body.name}' already exists`
        )
      }
    }

    await itemRepository.update(itemId, req.body)
    const updatedItem = await itemRepository.findById(itemId)

    if (!updatedItem) {
      throw new Error('Failed to retrieve updated item')
    }

    res.json({
      data: itemRepository.toModel(updatedItem).toJSON(),
      message: 'Item updated successfully',
      timestamp: new Date().toISOString(),
    })
  })
)

// PATCH /api/v1/items/:id - Partial update item
itemsRouter.patch(
  '/:id',
  validateRequest({
    params: commonSchemas.id,
    body: updateItemSchema,
  }),
  asyncHandler(async (req, res) => {
    const { id } = req.params
    const itemId = parseInt(id)

    // Check if item exists
    const existingItem = await itemRepository.findById(itemId)
    if (!existingItem) {
      throw new NotFoundError('Item', id)
    }

    // Check for duplicate name if name is being updated
    if (req.body.name && req.body.name !== existingItem.name) {
      const duplicateItem = await itemRepository.findByName(req.body.name)
      if (duplicateItem && duplicateItem.id !== itemId) {
        throw new ValidationError(
          `Item with name '${req.body.name}' already exists`
        )
      }
    }

    await itemRepository.update(itemId, req.body)
    const updatedItem = await itemRepository.findById(itemId)

    if (!updatedItem) {
      throw new Error('Failed to retrieve updated item')
    }

    res.json({
      data: itemRepository.toModel(updatedItem).toJSON(),
      message: 'Item updated successfully',
      timestamp: new Date().toISOString(),
    })
  })
)

// DELETE /api/v1/items/:id - Delete item
itemsRouter.delete(
  '/:id',
  validateRequest({ params: commonSchemas.id }),
  asyncHandler(async (req, res) => {
    const { id } = req.params
    const itemId = parseInt(id)

    // Check if item exists
    const existingItem = await itemRepository.findById(itemId)
    if (!existingItem) {
      throw new NotFoundError('Item', id)
    }

    await itemRepository.delete(itemId)

    res.json({
      message: 'Item deleted successfully',
      deletedId: itemId,
      timestamp: new Date().toISOString(),
    })
  })
)

// POST /api/v1/items/bulk - Bulk create items
itemsRouter.post(
  '/bulk',
  validateRequest({ body: z.object({ items: z.array(createItemSchema) }) }),
  asyncHandler(async (req, res) => {
    const { items: itemsData } = req.body

    // Check for duplicate names within the request
    const names = itemsData.map(item => item.name)
    const duplicateNames = names.filter(
      (name, index) => names.indexOf(name) !== index
    )
    if (duplicateNames.length > 0) {
      throw new ValidationError(
        `Duplicate names found in request: ${duplicateNames.join(', ')}`
      )
    }

    // Check for existing items
    const existingItems = await Promise.all(
      names.map(name => itemRepository.findByName(name))
    )
    const existingNames = existingItems
      .filter(item => item !== null)
      .map(item => item!.name)

    if (existingNames.length > 0) {
      throw new ValidationError(
        `Items with these names already exist: ${existingNames.join(', ')}`
      )
    }

    // Create items
    const createdItems = await Promise.all(
      itemsData.map(itemData => itemRepository.create(itemData))
    )

    const validItems = createdItems.filter(item => item !== null)

    res.status(201).json({
      data: validItems.map(item => itemRepository.toModel(item!).toJSON()),
      count: validItems.length,
      message: `${validItems.length} items created successfully`,
      timestamp: new Date().toISOString(),
    })
  })
)
