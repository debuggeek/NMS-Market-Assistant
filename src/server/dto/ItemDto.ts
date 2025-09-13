import { z } from 'zod';
import { RarityTier } from '../db/schema';

// Request DTOs
export const CreateItemDto = z.object({
  name: z.string().min(1).max(255),
  baseValue: z.number().int().min(0),
  category: z.string().min(1).max(100),
  rarityTier: z.number().int().min(1).max(5) as z.ZodType<RarityTier>,
  stackSize: z.number().int().min(1).max(9999).default(1),
  description: z.string().max(1000).optional(),
  gameId: z.string().max(100).optional()
});

export const UpdateItemDto = CreateItemDto.partial();

export const ItemQueryDto = z.object({
  name: z.string().optional(),
  category: z.string().optional(),
  rarityTier: z.number().int().min(1).max(5).optional(),
  minBaseValue: z.number().int().min(0).optional(),
  maxBaseValue: z.number().int().min(0).optional(),
  minStackSize: z.number().int().min(1).optional(),
  maxStackSize: z.number().int().min(1).optional(),
  isActive: z.boolean().optional(),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
  sortBy: z.enum(['name', 'baseValue', 'rarityTier', 'stackSize', 'category', 'createdAt']).default('name'),
  sortOrder: z.enum(['asc', 'desc']).default('asc')
});

// Response DTOs
export const ItemResponseDto = z.object({
  id: z.number().int(),
  name: z.string(),
  baseValue: z.number().int(),
  adjustedBaseValue: z.number().int(),
  category: z.string(),
  categoryInfo: z.object({
    type: z.string(),
    description: z.string()
  }),
  rarityTier: z.number().int(),
  rarityName: z.string(),
  stackSize: z.number().int(),
  maxStackValue: z.number().int(),
  description: z.string().optional(),
  gameId: z.string().optional(),
  isActive: z.boolean(),
  isTradeable: z.boolean(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional()
});

export const ItemSummaryDto = z.object({
  id: z.number().int(),
  name: z.string(),
  baseValue: z.number().int(),
  category: z.string(),
  rarityTier: z.number().int(),
  rarityName: z.string(),
  isTradeable: z.boolean()
});

export const ItemWithPricesDto = ItemResponseDto.extend({
  prices: z.array(z.object({
    id: z.number().int(),
    systemId: z.number().int(),
    systemName: z.string(),
    buyPrice: z.number().int().optional(),
    sellPrice: z.number().int().optional(),
    stationType: z.string(),
    observedAt: z.string(),
    reliability: z.number().int()
  })),
  priceStats: z.object({
    totalSystems: z.number().int(),
    averageBuyPrice: z.number().int(),
    averageSellPrice: z.number().int(),
    bestBuyPrice: z.object({
      price: z.number().int(),
      systemName: z.string(),
      systemId: z.number().int()
    }).optional(),
    bestSellPrice: z.object({
      price: z.number().int(),
      systemName: z.string(),
      systemId: z.number().int()
    }).optional()
  })
});

export const ItemCategoryStatsDto = z.object({
  category: z.string(),
  count: z.number().int(),
  avgValue: z.number().int(),
  minValue: z.number().int(),
  maxValue: z.number().int()
});

export const ItemRarityDistributionDto = z.object({
  tier: z.number().int(),
  name: z.string(),
  count: z.number().int(),
  percentage: z.number().int()
});

// Paginated response
export const PaginatedItemsDto = z.object({
  data: z.array(ItemResponseDto),
  pagination: z.object({
    page: z.number().int(),
    pageSize: z.number().int(),
    total: z.number().int(),
    totalPages: z.number().int(),
    hasNext: z.boolean(),
    hasPrevious: z.boolean()
  })
});

// Bulk operations
export const BulkCreateItemsDto = z.object({
  items: z.array(CreateItemDto)
});

export const BulkUpdateItemsDto = z.object({
  updates: z.array(z.object({
    id: z.number().int(),
    data: UpdateItemDto
  }))
});

// Import/Export DTOs
export const ItemImportDto = z.object({
  format: z.enum(['json', 'csv']),
  data: z.string(), // Base64 encoded or JSON string
  options: z.object({
    skipDuplicates: z.boolean().default(true),
    updateExisting: z.boolean().default(false),
    validateOnly: z.boolean().default(false)
  }).optional()
});

export const ItemExportDto = z.object({
  format: z.enum(['json', 'csv']),
  filters: ItemQueryDto.omit({ page: true, pageSize: true }).optional(),
  includeInactive: z.boolean().default(false)
});

// Validation helpers
export const validateCreateItem = (data: unknown) => CreateItemDto.parse(data);
export const validateUpdateItem = (data: unknown) => UpdateItemDto.parse(data);
export const validateItemQuery = (data: unknown) => ItemQueryDto.parse(data);

// Type exports
export type CreateItemRequest = z.infer<typeof CreateItemDto>;
export type UpdateItemRequest = z.infer<typeof UpdateItemDto>;
export type ItemQueryRequest = z.infer<typeof ItemQueryDto>;
export type ItemResponse = z.infer<typeof ItemResponseDto>;
export type ItemSummaryResponse = z.infer<typeof ItemSummaryDto>;
export type ItemWithPricesResponse = z.infer<typeof ItemWithPricesDto>;
export type PaginatedItemsResponse = z.infer<typeof PaginatedItemsDto>;
export type ItemCategoryStats = z.infer<typeof ItemCategoryStatsDto>;
export type ItemRarityDistribution = z.infer<typeof ItemRarityDistributionDto>;
export type BulkCreateItemsRequest = z.infer<typeof BulkCreateItemsDto>;
export type BulkUpdateItemsRequest = z.infer<typeof BulkUpdateItemsDto>;
export type ItemImportRequest = z.infer<typeof ItemImportDto>;
export type ItemExportRequest = z.infer<typeof ItemExportDto>;