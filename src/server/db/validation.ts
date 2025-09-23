import { z } from 'zod'

// Item validation schemas
export const itemSchema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().min(1).max(255),
  baseValue: z.number().int().min(0),
  category: z.string().min(1).max(100),
  rarityTier: z.number().int().min(1).max(5),
  stackSize: z.number().int().min(1).max(9999),
  description: z.string().max(1000).nullable().optional(),
  gameId: z.string().max(100).nullable().optional(),
  isActive: z.boolean().default(true),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
})

export const newItemSchema = z.object({
  name: z.string().min(1).max(255),
  baseValue: z.number().int().min(0),
  category: z.string().min(1).max(100),
  rarityTier: z.number().int().min(1).max(5),
  stackSize: z.number().int().min(1).max(9999),
  description: z.string().max(1000).nullable().optional(),
  gameId: z.string().max(100).nullable().optional(),
  isActive: z.boolean().default(true),
})

// System validation schemas
export const systemSchema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().min(1).max(255),

  // Coordinate validation
  signalBoosterCoords: z
    .string()
    .regex(/^[A-Z0-9]{5}:[A-F0-9]{4}:[A-F0-9]{4}:[A-F0-9]{4}:[A-F0-9]{4}$/)
    .nullable()
    .optional(),
  portalAddress: z
    .string()
    .regex(/^[A-F0-9]{12}$/)
    .nullable()
    .optional(),
  galacticCoordX: z
    .number()
    .int()
    .min(-999999)
    .max(999999)
    .nullable()
    .optional(),
  galacticCoordY: z
    .number()
    .int()
    .min(-999999)
    .max(999999)
    .nullable()
    .optional(),
  galacticCoordZ: z
    .number()
    .int()
    .min(-999999)
    .max(999999)
    .nullable()
    .optional(),

  // Economy validation
  economyType: z.enum([
    'Trading',
    'Manufacturing',
    'Mining',
    'Scientific',
    'Advanced Materials',
    'Technology',
    'Power Generation',
  ]),
  economyStrength: z.number().int().min(1).max(3),
  economyBuyModifier: z.number().min(-0.3).max(0.0).nullable().optional(),
  economySellModifier: z.number().min(0.0).max(0.8).nullable().optional(),

  // System characteristics
  conflictLevel: z.number().int().min(0).max(3).nullable().optional(),
  galaxy: z.string().min(1).max(100).default('Euclid'),
  region: z.string().max(255).nullable().optional(),

  // Discovery data
  discoveredBy: z.string().max(255).nullable().optional(),
  isOutlawSystem: z.boolean().default(false),
  hasSpaceStation: z.boolean().default(true),
  hasTradingPosts: z.boolean().default(true),

  // Metadata
  notes: z.string().max(2000).nullable().optional(),
  isActive: z.boolean().default(true),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
})

export const newSystemSchema = z.object({
  name: z.string().min(1).max(255),
  signalBoosterCoords: z
    .string()
    .regex(/^[A-Z0-9]{5}:[A-F0-9]{4}:[A-F0-9]{4}:[A-F0-9]{4}:[A-F0-9]{4}$/)
    .nullable()
    .optional(),
  portalAddress: z
    .string()
    .regex(/^[A-F0-9]{12}$/)
    .nullable()
    .optional(),
  galacticCoordX: z
    .number()
    .int()
    .min(-999999)
    .max(999999)
    .nullable()
    .optional(),
  galacticCoordY: z
    .number()
    .int()
    .min(-999999)
    .max(999999)
    .nullable()
    .optional(),
  galacticCoordZ: z
    .number()
    .int()
    .min(-999999)
    .max(999999)
    .nullable()
    .optional(),
  economyType: z.enum([
    'Trading',
    'Manufacturing',
    'Mining',
    'Scientific',
    'Advanced Materials',
    'Technology',
    'Power Generation',
  ]),
  economyStrength: z.number().int().min(1).max(3),
  economyBuyModifier: z.number().min(-0.3).max(0.0).nullable().optional(),
  economySellModifier: z.number().min(0.0).max(0.8).nullable().optional(),
  conflictLevel: z.number().int().min(0).max(3).nullable().optional(),
  galaxy: z.string().min(1).max(100).default('Euclid'),
  region: z.string().max(255).nullable().optional(),
  discoveredBy: z.string().max(255).nullable().optional(),
  isOutlawSystem: z.boolean().default(false),
  hasSpaceStation: z.boolean().default(true),
  hasTradingPosts: z.boolean().default(true),
  notes: z.string().max(2000).nullable().optional(),
  isActive: z.boolean().default(true),
})

// Price validation schemas
export const priceSchema = z
  .object({
    id: z.number().int().positive().optional(),
    itemId: z.number().int().positive(),
    systemId: z.number().int().positive(),

    // Price validation
    buyPrice: z.number().int().min(0).nullable().optional(),
    sellPrice: z.number().int().min(0).nullable().optional(),

    // Trading location
    stationType: z.enum([
      'space_station',
      'trading_post',
      'outpost',
      'freighter',
    ]),

    // Price calculation metadata
    priceModifierUsed: z.number().min(-1.0).max(1.0).nullable().optional(),
    tierEffectApplied: z.number().min(0.2).max(1.0).nullable().optional(),

    // Supply/demand
    supplyLevel: z
      .enum(['none', 'low', 'medium', 'high'])
      .nullable()
      .optional(),
    demandLevel: z
      .enum(['none', 'low', 'medium', 'high'])
      .nullable()
      .optional(),
    quantityAvailable: z
      .number()
      .int()
      .min(0)
      .max(999999)
      .nullable()
      .optional(),

    // Data quality
    dataSource: z.enum([
      'manual_entry',
      'save_file',
      'community_api',
      'estimated',
    ]),
    reliability: z.number().int().min(0).max(100).default(100),
    reportedBy: z.string().max(255).nullable().optional(),

    // Temporal data
    observedAt: z.date(),
    expiresAt: z.date().nullable().optional(),

    // Profit calculations
    profitMargin: z.number().nullable().optional(),
    profitPerUnit: z.number().int().nullable().optional(),

    // Metadata
    notes: z.string().max(1000).nullable().optional(),
    isActive: z.boolean().default(true),
    createdAt: z.date().optional(),
    updatedAt: z.date().optional(),
  })
  .refine(data => data.buyPrice !== undefined || data.sellPrice !== undefined, {
    message: 'At least one of buyPrice or sellPrice must be provided',
    path: ['buyPrice', 'sellPrice'],
  })

export const newPriceSchema = z
  .object({
    itemId: z.number().int().positive(),
    systemId: z.number().int().positive(),
    buyPrice: z.number().int().min(0).nullable().optional(),
    sellPrice: z.number().int().min(0).nullable().optional(),
    stationType: z.enum([
      'space_station',
      'trading_post',
      'outpost',
      'freighter',
    ]),
    priceModifierUsed: z.number().min(-1.0).max(1.0).nullable().optional(),
    tierEffectApplied: z.number().min(0.2).max(1.0).nullable().optional(),
    supplyLevel: z
      .enum(['none', 'low', 'medium', 'high'])
      .nullable()
      .optional(),
    demandLevel: z
      .enum(['none', 'low', 'medium', 'high'])
      .nullable()
      .optional(),
    quantityAvailable: z
      .number()
      .int()
      .min(0)
      .max(999999)
      .nullable()
      .optional(),
    dataSource: z.enum([
      'manual_entry',
      'save_file',
      'community_api',
      'estimated',
    ]),
    reliability: z.number().int().min(0).max(100).default(100),
    reportedBy: z.string().max(255).nullable().optional(),
    observedAt: z.date(),
    expiresAt: z.date().nullable().optional(),
    profitMargin: z.number().nullable().optional(),
    profitPerUnit: z.number().int().nullable().optional(),
    notes: z.string().max(1000).nullable().optional(),
    isActive: z.boolean().default(true),
  })
  .refine(data => data.buyPrice !== undefined || data.sellPrice !== undefined, {
    message: 'At least one of buyPrice or sellPrice must be provided',
    path: ['buyPrice', 'sellPrice'],
  })

// Trade route calculation schemas
export const tradeRouteQuerySchema = z.object({
  startSystemId: z.number().int().positive().optional(),
  maxJumps: z.number().int().min(1).max(10).default(3),
  minProfitMargin: z.number().min(0).max(100).default(15),
  cargoCapacity: z.number().int().min(1).max(999999).default(1000),
  availableFunds: z.number().int().min(0).default(1000000),
  preferredEconomyTypes: z
    .array(
      z.enum([
        'Trading',
        'Manufacturing',
        'Mining',
        'Scientific',
        'Advanced Materials',
        'Technology',
        'Power Generation',
      ])
    )
    .optional(),
  onlyTradingPosts: z.boolean().default(false),
})

// Coordinate conversion schemas
export const coordinateConversionSchema = z
  .object({
    signalBoosterCoords: z.string().optional(),
    portalAddress: z.string().optional(),
    galacticCoords: z
      .object({
        x: z.number().int(),
        y: z.number().int(),
        z: z.number().int(),
      })
      .optional(),
  })
  .refine(
    data =>
      data.signalBoosterCoords || data.portalAddress || data.galacticCoords,
    {
      message: 'At least one coordinate format must be provided',
      path: ['coordinates'],
    }
  )

// Export all validation functions
export const validateItem = (data: unknown) => itemSchema.parse(data)
export const validateNewItem = (data: unknown) => newItemSchema.parse(data)
export const validateSystem = (data: unknown) => systemSchema.parse(data)
export const validateNewSystem = (data: unknown) => newSystemSchema.parse(data)
export const validatePrice = (data: unknown) => priceSchema.parse(data)
export const validateNewPrice = (data: unknown) => newPriceSchema.parse(data)
export const validateTradeRouteQuery = (data: unknown) =>
  tradeRouteQuerySchema.parse(data)
export const validateCoordinateConversion = (data: unknown) =>
  coordinateConversionSchema.parse(data)
