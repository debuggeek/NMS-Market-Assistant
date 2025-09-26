import { z } from 'zod'
import { EconomyType, EconomyStrength } from '../db/schema'

// Coordinate DTOs
export const GalacticCoordinatesDto = z.object({
  x: z.number().int().min(-2048).max(2047),
  y: z.number().int().min(-128).max(127),
  z: z.number().int().min(-2048).max(2047),
})

export const CoordinateInputDto = z
  .object({
    signalBoosterCoords: z
      .string()
      .regex(/^[A-Z0-9]{5}:[A-F0-9]{4}:[A-F0-9]{4}:[A-F0-9]{4}:[A-F0-9]{4}$/)
      .optional(),
    portalAddress: z
      .string()
      .regex(/^[A-F0-9]{12}$/)
      .optional(),
    galacticCoords: GalacticCoordinatesDto.optional(),
  })
  .refine(
    data =>
      data.signalBoosterCoords || data.portalAddress || data.galacticCoords,
    {
      message: 'At least one coordinate format must be provided',
    }
  )

// Request DTOs
export const CreateSystemDto = z.object({
  name: z.string().min(1).max(255),
  coordinates: CoordinateInputDto.optional(),
  economyType: z.enum([
    'Trading',
    'Manufacturing',
    'Mining',
    'Scientific',
    'Advanced Materials',
    'Technology',
    'Power Generation',
    'Unknown',
  ]) as z.ZodType<EconomyType>,
  economyStrength: z.number().int().min(1).max(3) as z.ZodType<EconomyStrength>,
  economyBuyModifier: z.number().min(-0.3).max(0.0).optional(),
  economySellModifier: z.number().min(0.0).max(0.8).optional(),
  conflictLevel: z.number().int().min(0).max(3).nullable().default(1),
  galaxy: z.string().min(1).max(100).default('Euclid'),
  region: z.string().max(255).optional(),
  discoveredBy: z.string().max(255).optional(),
  isOutlawSystem: z.boolean().default(false),
  hasSpaceStation: z.boolean().default(true),
  hasTradingPosts: z.boolean().default(true),
  notes: z.string().max(2000).optional(),
})

export const UpdateSystemDto = CreateSystemDto.partial()

export const SystemQueryDto = z.object({
  name: z.string().optional(),
  economyType: z
    .enum([
      'Trading',
      'Manufacturing',
      'Mining',
      'Scientific',
      'Advanced Materials',
      'Technology',
      'Power Generation',
      'Unknown',
    ])
    .optional(),
  economyStrength: z.number().int().min(1).max(3).optional(),
  minConflictLevel: z.number().int().min(0).max(3).optional(),
  maxConflictLevel: z.number().int().min(0).max(3).optional(),
  galaxy: z.string().optional(),
  region: z.string().optional(),
  isOutlawSystem: z.boolean().optional(),
  hasSpaceStation: z.boolean().optional(),
  hasTradingPosts: z.boolean().optional(),
  isActive: z.boolean().optional(),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
  sortBy: z
    .enum([
      'name',
      'economyType',
      'economyStrength',
      'conflictLevel',
      'galaxy',
      'createdAt',
    ])
    .default('name'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
})

export const CoordinateSearchDto = z.object({
  centerX: z.number().int(),
  centerY: z.number().int(),
  centerZ: z.number().int(),
  radius: z.number().min(1).max(10000),
  limit: z.number().int().min(1).max(100).default(20),
})

// Response DTOs
export const SystemCoordinatesResponseDto = z.object({
  signalBooster: z.string().optional(),
  portal: z.string().optional(),
  galactic: GalacticCoordinatesDto.optional(),
})

export const SystemEconomyResponseDto = z.object({
  type: z.string(),
  strength: z.string(),
  buyModifier: z.number(),
  sellModifier: z.number(),
  description: z.string(),
})

export const SystemConflictResponseDto = z.object({
  level: z.number().int(),
  name: z.string(),
  description: z.string(),
})

export const SystemResponseDto = z.object({
  id: z.number().int(),
  name: z.string(),
  coordinates: SystemCoordinatesResponseDto,
  economy: SystemEconomyResponseDto,
  conflict: SystemConflictResponseDto,
  galaxy: z.string(),
  region: z.string().optional(),
  discoveredBy: z.string().optional(),
  isOutlawSystem: z.boolean(),
  hasSpaceStation: z.boolean(),
  hasTradingPosts: z.boolean(),
  tradingRating: z.number().int(),
  isSuitableForTrading: z.boolean(),
  notes: z.string().optional(),
  isActive: z.boolean(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
})

export const SystemSummaryDto = z.object({
  id: z.number().int(),
  name: z.string(),
  economyType: z.string(),
  economyStrength: z.number().int(),
  galaxy: z.string(),
  tradingRating: z.number().int(),
  hasSpaceStation: z.boolean(),
})

export const SystemWithPricesDto = SystemResponseDto.extend({
  prices: z.array(
    z.object({
      id: z.number().int(),
      itemId: z.number().int(),
      itemName: z.string(),
      buyPrice: z.number().int().optional(),
      sellPrice: z.number().int().optional(),
      stationType: z.string(),
      observedAt: z.string(),
      reliability: z.number().int(),
    })
  ),
  priceStats: z.object({
    totalItems: z.number().int(),
    averagePriceReliability: z.number().int(),
    mostTradedItems: z.array(
      z.object({
        itemId: z.number().int(),
        itemName: z.string(),
        priceCount: z.number().int(),
        avgBuyPrice: z.number().int().optional(),
        avgSellPrice: z.number().int().optional(),
      })
    ),
  }),
})

export const SystemDistanceDto = z.object({
  system: SystemSummaryDto,
  distance: z.number(),
})

// Statistics DTOs
export const EconomyStatsDto = z.object({
  economyType: z.string(),
  totalSystems: z.number().int(),
  averageStrength: z.number(),
  strengthDistribution: z.array(
    z.object({
      strength: z.number().int(),
      count: z.number().int(),
    })
  ),
})

export const ConflictStatsDto = z.object({
  level: z.number().int(),
  name: z.string(),
  count: z.number().int(),
  percentage: z.number().int(),
})

export const GalaxyStatsDto = z.object({
  galaxy: z.string(),
  systemCount: z.number().int(),
  economyDistribution: z.array(
    z.object({
      type: z.string(),
      count: z.number().int(),
    })
  ),
  averageConflictLevel: z.number(),
})

// Paginated response
export const PaginatedSystemsDto = z.object({
  data: z.array(SystemResponseDto),
  pagination: z.object({
    page: z.number().int(),
    pageSize: z.number().int(),
    total: z.number().int(),
    totalPages: z.number().int(),
    hasNext: z.boolean(),
    hasPrevious: z.boolean(),
  }),
})

// Bulk operations
export const BulkCreateSystemsDto = z.object({
  systems: z.array(CreateSystemDto),
})

export const BulkUpdateSystemsDto = z.object({
  updates: z.array(
    z.object({
      id: z.number().int(),
      data: UpdateSystemDto,
    })
  ),
})

// Import/Export DTOs
export const SystemImportDto = z.object({
  format: z.enum(['json', 'csv']),
  data: z.string(),
  options: z
    .object({
      skipDuplicates: z.boolean().default(true),
      updateExisting: z.boolean().default(false),
      validateCoordinates: z.boolean().default(true),
      validateOnly: z.boolean().default(false),
    })
    .optional(),
})

export const SystemExportDto = z.object({
  format: z.enum(['json', 'csv']),
  filters: SystemQueryDto.omit({ page: true, pageSize: true }).optional(),
  includeInactive: z.boolean().default(false),
  includeCoordinates: z.boolean().default(true),
})

// Coordinate conversion DTOs
export const CoordinateConversionDto = z.object({
  from: z.enum(['signalBooster', 'portal', 'galactic']),
  to: z.enum(['signalBooster', 'portal', 'galactic']),
  coordinates: z.string(),
})

export const CoordinateConversionResponseDto = z.object({
  original: z.object({
    format: z.string(),
    coordinates: z.string(),
  }),
  converted: z.object({
    format: z.string(),
    coordinates: z.string(),
  }),
  galacticCoords: GalacticCoordinatesDto,
})

// Validation helpers
export const validateCreateSystem = (data: unknown) =>
  CreateSystemDto.parse(data)
export const validateUpdateSystem = (data: unknown) =>
  UpdateSystemDto.parse(data)
export const validateSystemQuery = (data: unknown) => SystemQueryDto.parse(data)
export const validateCoordinateSearch = (data: unknown) =>
  CoordinateSearchDto.parse(data)

// Type exports
export type CreateSystemRequest = z.infer<typeof CreateSystemDto>
export type UpdateSystemRequest = z.infer<typeof UpdateSystemDto>
export type SystemQueryRequest = z.infer<typeof SystemQueryDto>
export type CoordinateSearchRequest = z.infer<typeof CoordinateSearchDto>
export type SystemResponse = z.infer<typeof SystemResponseDto>
export type SystemSummaryResponse = z.infer<typeof SystemSummaryDto>
export type SystemWithPricesResponse = z.infer<typeof SystemWithPricesDto>
export type SystemDistanceResponse = z.infer<typeof SystemDistanceDto>
export type PaginatedSystemsResponse = z.infer<typeof PaginatedSystemsDto>
export type EconomyStats = z.infer<typeof EconomyStatsDto>
export type ConflictStats = z.infer<typeof ConflictStatsDto>
export type GalaxyStats = z.infer<typeof GalaxyStatsDto>
export type BulkCreateSystemsRequest = z.infer<typeof BulkCreateSystemsDto>
export type BulkUpdateSystemsRequest = z.infer<typeof BulkUpdateSystemsDto>
export type SystemImportRequest = z.infer<typeof SystemImportDto>
export type SystemExportRequest = z.infer<typeof SystemExportDto>
export type CoordinateConversionRequest = z.infer<
  typeof CoordinateConversionDto
>
export type CoordinateConversionResponse = z.infer<
  typeof CoordinateConversionResponseDto
>
export type GalacticCoordinates = z.infer<typeof GalacticCoordinatesDto>
