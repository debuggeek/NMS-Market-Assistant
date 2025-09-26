import { Router } from 'express'
import { z, type ZodType } from 'zod'
import { SystemRepository } from '../repositories/SystemRepository.js'
import { validateRequest, commonSchemas } from '../middleware/validation.js'
import { asyncHandler } from '../middleware/errorHandler.js'
import { NotFoundError, ValidationError } from '../middleware/errorHandler.js'

export const systemsRouter = Router()
const systemRepository = new SystemRepository()

// Validation schemas
const economyTypeEnum = z.enum([
  'Trading',
  'Manufacturing',
  'Mining',
  'Scientific',
  'Advanced Materials',
  'Technology',
  'Power Generation',
  'Unknown',
])
const economyStrengthEnum = z.coerce.number().int().min(1).max(3)

const conflictLevelUnion = z.union([
  z.coerce.number().int().min(0).max(3),
  z.literal('unknown'),
  z.null(),
])

const conflictLevelSchema = conflictLevelUnion.optional().transform(val => {
  if (val === undefined) return undefined
  if (val === 'unknown') return null
  return val
}) as ZodType<number | null | undefined>

const createSystemSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255, 'Name too long'),
  signalBoosterCoords: z
    .string()
    .regex(
      /^[A-Z0-9]{5}:[A-F0-9]{4}:[A-F0-9]{4}:[A-F0-9]{4}:[A-F0-9]{4}$/,
      'Invalid signal booster coordinate format'
    )
    .optional(),
  portalAddress: z
    .string()
    .regex(/^[A-F0-9]{12}$/i, 'Invalid portal address format')
    .optional(),
  galacticCoordX: z.number().int().optional(),
  galacticCoordY: z.number().int().optional(),
  galacticCoordZ: z.number().int().optional(),
  economyType: economyTypeEnum,
  economyStrength: economyStrengthEnum.default(2),
  economyBuyModifier: z.number().min(-1).max(1).optional(),
  economySellModifier: z.number().min(-1).max(1).optional(),
  conflictLevel: conflictLevelSchema,
  galaxy: z
    .string()
    .min(1, 'Galaxy is required')
    .max(100, 'Galaxy name too long')
    .default('Euclid'),
  region: z.string().max(255, 'Region name too long').optional(),
  discoveredBy: z.string().max(255, 'Discoverer name too long').optional(),
  isOutlawSystem: z.boolean().default(false),
  hasSpaceStation: z.boolean().default(true),
  hasTradingPosts: z.boolean().default(true),
  notes: z.string().max(2000, 'Notes too long').optional(),
  isActive: z.boolean().default(true),
})

const updateSystemSchema = z.object({
  name: z
    .string()
    .min(1, 'Name is required')
    .max(255, 'Name too long')
    .optional(),
  signalBoosterCoords: z
    .string()
    .regex(
      /^[A-Z0-9]{5}:[A-F0-9]{4}:[A-F0-9]{4}:[A-F0-9]{4}:[A-F0-9]{4}$/,
      'Invalid signal booster coordinate format'
    )
    .optional(),
  portalAddress: z
    .string()
    .regex(/^[A-F0-9]{12}$/i, 'Invalid portal address format')
    .optional(),
  galacticCoordX: z.number().int().optional(),
  galacticCoordY: z.number().int().optional(),
  galacticCoordZ: z.number().int().optional(),
  economyType: economyTypeEnum.optional(),
  economyStrength: economyStrengthEnum.optional(),
  economyBuyModifier: z.number().min(-1).max(1).optional(),
  economySellModifier: z.number().min(-1).max(1).optional(),
  conflictLevel: conflictLevelSchema,
  galaxy: z
    .string()
    .min(1, 'Galaxy is required')
    .max(100, 'Galaxy name too long')
    .optional(),
  region: z.string().max(255, 'Region name too long').optional(),
  discoveredBy: z.string().max(255, 'Discoverer name too long').optional(),
  isOutlawSystem: z.boolean().optional(),
  hasSpaceStation: z.boolean().optional(),
  hasTradingPosts: z.boolean().optional(),
  notes: z.string().max(2000, 'Notes too long').optional(),
  isActive: z.boolean().optional(),
})

const systemSearchSchema = z
  .object({
    name: z.string().optional(),
    economyType: economyTypeEnum.optional(),
    economyStrength: z
      .string()
      .transform(val => (val ? (parseInt(val, 10) as 1 | 2 | 3) : undefined))
      .optional(),
    minConflictLevel: z
      .string()
      .transform(val => (val ? parseInt(val, 10) : undefined))
      .optional(),
    maxConflictLevel: z
      .string()
      .transform(val => (val ? parseInt(val, 10) : undefined))
      .optional(),
    galaxy: z.string().optional(),
    region: z.string().optional(),
    isOutlawSystem: z
      .string()
      .transform(val =>
        val === 'true' ? true : val === 'false' ? false : undefined
      )
      .optional(),
    hasSpaceStation: z
      .string()
      .transform(val =>
        val === 'true' ? true : val === 'false' ? false : undefined
      )
      .optional(),
    hasTradingPosts: z
      .string()
      .transform(val =>
        val === 'true' ? true : val === 'false' ? false : undefined
      )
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
        'economyType',
        'economyStrength',
        'conflictLevel',
        'galaxy',
        'createdAt',
      ])
      .optional(),
    sortOrder: z.enum(['asc', 'desc']).optional(),
  })
  .merge(commonSchemas.pagination)

const coordinateSearchSchema = z.object({
  x: z.string().transform(val => parseInt(val, 10)),
  y: z.string().transform(val => parseInt(val, 10)),
  z: z.string().transform(val => parseInt(val, 10)),
  radius: z
    .string()
    .transform(val => parseFloat(val))
    .default('50'),
})

// GET /api/v1/systems - Get all systems with optional filtering
systemsRouter.get(
  '/',
  validateRequest({ query: systemSearchSchema }),
  asyncHandler(async (req, res) => {
    const { page, limit, sortBy, sortOrder, ...searchOptions } = req.query

    const result = await systemRepository.searchSystems(
      searchOptions,
      { sortBy, sortOrder },
      { page, limit }
    )

    res.json({
      data: result.data.map(system =>
        systemRepository.toModel(system).toJSON()
      ),
      pagination: result.pagination,
      timestamp: new Date().toISOString(),
    })
  })
)

// GET /api/v1/systems/stats - Get system statistics
systemsRouter.get(
  '/stats',
  asyncHandler(async (req, res) => {
    const [economyStats, conflictStats] = await Promise.all([
      systemRepository.getEconomyStats(),
      systemRepository.getConflictStats(),
    ])

    res.json({
      economyStats,
      conflictStats,
      timestamp: new Date().toISOString(),
    })
  })
)

// GET /api/v1/systems/economy-types - Get all economy types
systemsRouter.get(
  '/economy-types',
  asyncHandler(async (req, res) => {
    const economyTypes = await systemRepository.getEconomyTypes()

    res.json({
      data: economyTypes,
      count: economyTypes.length,
      timestamp: new Date().toISOString(),
    })
  })
)

// GET /api/v1/systems/best-trading - Get best trading systems
systemsRouter.get(
  '/best-trading',
  validateRequest({
    query: z.object({
      limit: z
        .string()
        .transform(val => (val ? parseInt(val, 10) : 20))
        .optional(),
      economyTypes: z
        .string()
        .optional()
        .transform(val => (val ? (val.split(',') as any) : undefined)),
    }),
  }),
  asyncHandler(async (req, res) => {
    const { limit, economyTypes } = req.query
    const systems = await systemRepository.findBestTradingSystems(
      economyTypes,
      limit
    )

    res.json({
      data: systems.map(system => systemRepository.toModel(system).toJSON()),
      count: systems.length,
      timestamp: new Date().toISOString(),
    })
  })
)

// GET /api/v1/systems/safe - Get safe systems (low conflict)
systemsRouter.get(
  '/safe',
  validateRequest({
    query: z.object({
      limit: z
        .string()
        .transform(val => (val ? parseInt(val, 10) : 50))
        .optional(),
    }),
  }),
  asyncHandler(async (req, res) => {
    const { limit } = req.query
    const systems = await systemRepository.findSafeSystems(limit)

    res.json({
      data: systems.map(system => systemRepository.toModel(system).toJSON()),
      count: systems.length,
      timestamp: new Date().toISOString(),
    })
  })
)

// GET /api/v1/systems/near - Find systems near coordinates
systemsRouter.get(
  '/near',
  validateRequest({ query: coordinateSearchSchema }),
  asyncHandler(async (req, res) => {
    const { x, y, z, radius } = req.query

    const systems = await systemRepository.findWithinRadius({
      centerX: x,
      centerY: y,
      centerZ: z,
      radius: radius as number,
    })

    res.json({
      data: systems.map(system => systemRepository.toModel(system).toJSON()),
      count: systems.length,
      searchCenter: { x, y, z },
      searchRadius: radius,
      timestamp: new Date().toISOString(),
    })
  })
)

// GET /api/v1/systems/nearest - Find nearest systems to coordinates
systemsRouter.get(
  '/nearest',
  validateRequest({
    query: z.object({
      x: z.string().transform(val => parseInt(val, 10)),
      y: z.string().transform(val => parseInt(val, 10)),
      z: z.string().transform(val => parseInt(val, 10)),
      limit: z
        .string()
        .transform(val => (val ? parseInt(val, 10) : 10))
        .optional(),
    }),
  }),
  asyncHandler(async (req, res) => {
    const { x, y, z, limit } = req.query

    const nearest = await systemRepository.findNearest({ x, y, z }, limit)

    res.json({
      data: nearest.map(({ system, distance }) => ({
        system: systemRepository.toModel(system).toJSON(),
        distance: Math.round(distance * 10) / 10,
      })),
      count: nearest.length,
      searchCenter: { x, y, z },
      timestamp: new Date().toISOString(),
    })
  })
)

// GET /api/v1/systems/:id - Get system by ID
systemsRouter.get(
  '/:id',
  validateRequest({ params: commonSchemas.id }),
  asyncHandler(async (req, res) => {
    const { id } = req.params
    const system = await systemRepository.findById(parseInt(id))

    if (!system) {
      throw new NotFoundError('System', id)
    }

    res.json({
      data: systemRepository.toModel(system).toJSON(),
      timestamp: new Date().toISOString(),
    })
  })
)

// GET /api/v1/systems/coords/signal/:coords - Find system by signal booster coordinates
systemsRouter.get(
  '/coords/signal/:coords',
  validateRequest({
    params: z.object({
      coords: z
        .string()
        .regex(
          /^[A-Z0-9]{5}:[A-F0-9]{4}:[A-F0-9]{4}:[A-F0-9]{4}:[A-F0-9]{4}$/,
          'Invalid signal booster coordinate format'
        ),
    }),
  }),
  asyncHandler(async (req, res) => {
    const { coords } = req.params
    const system = await systemRepository.findBySignalBoosterCoords(coords)

    if (!system) {
      throw new NotFoundError(
        'System',
        `with signal booster coordinates ${coords}`
      )
    }

    res.json({
      data: systemRepository.toModel(system).toJSON(),
      timestamp: new Date().toISOString(),
    })
  })
)

// GET /api/v1/systems/coords/portal/:address - Find system by portal address
systemsRouter.get(
  '/coords/portal/:address',
  validateRequest({
    params: z.object({
      address: z
        .string()
        .regex(/^[A-F0-9]{12}$/i, 'Invalid portal address format'),
    }),
  }),
  asyncHandler(async (req, res) => {
    const { address } = req.params
    const system = await systemRepository.findByPortalAddress(
      address.toUpperCase()
    )

    if (!system) {
      throw new NotFoundError('System', `with portal address ${address}`)
    }

    res.json({
      data: systemRepository.toModel(system).toJSON(),
      timestamp: new Date().toISOString(),
    })
  })
)

// POST /api/v1/systems - Create new system
systemsRouter.post(
  '/',
  validateRequest({ body: createSystemSchema }),
  asyncHandler(async (req, res) => {
    // Check for duplicate name
    const existingSystem = await systemRepository.findByName(req.body.name)
    if (existingSystem) {
      throw new ValidationError(
        `System with name '${req.body.name}' already exists`
      )
    }

    // Check for duplicate coordinates
    if (req.body.signalBoosterCoords) {
      const existingBySignal = await systemRepository.findBySignalBoosterCoords(
        req.body.signalBoosterCoords
      )
      if (existingBySignal) {
        throw new ValidationError(
          `System with signal booster coordinates '${req.body.signalBoosterCoords}' already exists`
        )
      }
    }

    if (req.body.portalAddress) {
      const existingByPortal = await systemRepository.findByPortalAddress(
        req.body.portalAddress.toUpperCase()
      )
      if (existingByPortal) {
        throw new ValidationError(
          `System with portal address '${req.body.portalAddress}' already exists`
        )
      }
    }

    const createdSystem = await systemRepository.create(req.body)

    if (!createdSystem) {
      throw new Error('Failed to retrieve created system')
    }

    res.status(201).json({
      data: systemRepository.toModel(createdSystem).toJSON(),
      message: 'System created successfully',
      timestamp: new Date().toISOString(),
    })
  })
)

// PUT /api/v1/systems/:id - Update system
systemsRouter.put(
  '/:id',
  validateRequest({
    params: commonSchemas.id,
    body: updateSystemSchema,
  }),
  asyncHandler(async (req, res) => {
    const { id } = req.params
    const systemId = parseInt(id)

    // Check if system exists
    const existingSystem = await systemRepository.findById(systemId)
    if (!existingSystem) {
      throw new NotFoundError('System', id)
    }

    // Check for duplicate name if name is being updated
    if (req.body.name && req.body.name !== existingSystem.name) {
      const duplicateSystem = await systemRepository.findByName(req.body.name)
      if (duplicateSystem && duplicateSystem.id !== systemId) {
        throw new ValidationError(
          `System with name '${req.body.name}' already exists`
        )
      }
    }

    await systemRepository.update(systemId, req.body)
    const updatedSystem = await systemRepository.findById(systemId)

    if (!updatedSystem) {
      throw new Error('Failed to retrieve updated system')
    }

    res.json({
      data: systemRepository.toModel(updatedSystem).toJSON(),
      message: 'System updated successfully',
      timestamp: new Date().toISOString(),
    })
  })
)

// PATCH /api/v1/systems/:id - Partial update system
systemsRouter.patch(
  '/:id',
  validateRequest({
    params: commonSchemas.id,
    body: updateSystemSchema,
  }),
  asyncHandler(async (req, res) => {
    const { id } = req.params
    const systemId = parseInt(id)

    // Check if system exists
    const existingSystem = await systemRepository.findById(systemId)
    if (!existingSystem) {
      throw new NotFoundError('System', id)
    }

    // Check for duplicate name if name is being updated
    if (req.body.name && req.body.name !== existingSystem.name) {
      const duplicateSystem = await systemRepository.findByName(req.body.name)
      if (duplicateSystem && duplicateSystem.id !== systemId) {
        throw new ValidationError(
          `System with name '${req.body.name}' already exists`
        )
      }
    }

    await systemRepository.update(systemId, req.body)
    const updatedSystem = await systemRepository.findById(systemId)

    if (!updatedSystem) {
      throw new Error('Failed to retrieve updated system')
    }

    res.json({
      data: systemRepository.toModel(updatedSystem).toJSON(),
      message: 'System updated successfully',
      timestamp: new Date().toISOString(),
    })
  })
)

// DELETE /api/v1/systems/:id - Delete system
systemsRouter.delete(
  '/:id',
  validateRequest({ params: commonSchemas.id }),
  asyncHandler(async (req, res) => {
    const { id } = req.params
    const systemId = parseInt(id)

    // Check if system exists
    const existingSystem = await systemRepository.findById(systemId)
    if (!existingSystem) {
      throw new NotFoundError('System', id)
    }

    await systemRepository.delete(systemId)

    res.json({
      message: 'System deleted successfully',
      deletedId: systemId,
      timestamp: new Date().toISOString(),
    })
  })
)

// POST /api/v1/systems/bulk - Bulk create systems
systemsRouter.post(
  '/bulk',
  validateRequest({ body: z.object({ systems: z.array(createSystemSchema) }) }),
  asyncHandler(async (req, res) => {
    const { systems: systemsData } = req.body

    // Check for duplicate names within the request
    const names = systemsData.map(system => system.name)
    const duplicateNames = names.filter(
      (name, index) => names.indexOf(name) !== index
    )
    if (duplicateNames.length > 0) {
      throw new ValidationError(
        `Duplicate names found in request: ${duplicateNames.join(', ')}`
      )
    }

    // Check for existing systems
    const existingByName = await Promise.all(
      names.map(name => systemRepository.findByName(name))
    )
    const existingNames = existingByName
      .filter(system => system !== null)
      .map(system => system!.name)

    if (existingNames.length > 0) {
      throw new ValidationError(
        `Systems with these names already exist: ${existingNames.join(', ')}`
      )
    }

    // Create systems
    const createdSystems = await Promise.all(
      systemsData.map(systemData => systemRepository.create(systemData))
    )

    const validSystems = createdSystems.filter(system => system !== null)

    res.status(201).json({
      data: validSystems.map(system =>
        systemRepository.toModel(system!).toJSON()
      ),
      count: validSystems.length,
      message: `${validSystems.length} systems created successfully`,
      timestamp: new Date().toISOString(),
    })
  })
)
