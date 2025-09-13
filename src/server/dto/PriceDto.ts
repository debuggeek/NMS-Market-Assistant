import { z } from 'zod';
import { StationType, SupplyDemandLevel, DataSource } from '../db/schema';

// Request DTOs
export const CreatePriceDto = z.object({
  itemId: z.number().int().positive(),
  systemId: z.number().int().positive(),
  buyPrice: z.number().int().min(0).optional(),
  sellPrice: z.number().int().min(0).optional(),
  stationType: z.enum(['space_station', 'trading_post', 'outpost', 'freighter']) as z.ZodType<StationType>,
  supplyLevel: z.enum(['none', 'low', 'medium', 'high']).optional() as z.ZodType<SupplyDemandLevel | undefined>,
  demandLevel: z.enum(['none', 'low', 'medium', 'high']).optional() as z.ZodType<SupplyDemandLevel | undefined>,
  quantityAvailable: z.number().int().min(0).max(999999).optional(),
  dataSource: z.enum(['manual_entry', 'save_file', 'community_api', 'estimated']) as z.ZodType<DataSource>,
  reliability: z.number().int().min(0).max(100).default(100),
  reportedBy: z.string().max(255).optional(),
  observedAt: z.string().datetime().optional(), // ISO string, defaults to now
  expiresAt: z.string().datetime().optional(),
  notes: z.string().max(1000).optional()
}).refine(
  (data) => data.buyPrice !== undefined || data.sellPrice !== undefined,
  {
    message: "At least one of buyPrice or sellPrice must be provided",
    path: ["buyPrice", "sellPrice"]
  }
);

export const UpdatePriceDto = CreatePriceDto.partial().extend({
  id: z.number().int().positive()
});

export const PriceQueryDto = z.object({
  itemId: z.number().int().positive().optional(),
  systemId: z.number().int().positive().optional(),
  itemName: z.string().optional(),
  systemName: z.string().optional(),
  stationType: z.enum(['space_station', 'trading_post', 'outpost', 'freighter']).optional(),
  minBuyPrice: z.number().int().min(0).optional(),
  maxBuyPrice: z.number().int().min(0).optional(),
  minSellPrice: z.number().int().min(0).optional(),
  maxSellPrice: z.number().int().min(0).optional(),
  supplyLevel: z.enum(['none', 'low', 'medium', 'high']).optional(),
  demandLevel: z.enum(['none', 'low', 'medium', 'high']).optional(),
  dataSource: z.enum(['manual_entry', 'save_file', 'community_api', 'estimated']).optional(),
  minReliability: z.number().int().min(0).max(100).optional(),
  maxAgeHours: z.number().int().min(1).max(8760).optional(), // Max 1 year
  isActive: z.boolean().optional(),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
  sortBy: z.enum(['buyPrice', 'sellPrice', 'profitMargin', 'observedAt', 'reliability']).default('observedAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc')
});

export const TradeOpportunityQueryDto = z.object({
  maxDistance: z.number().min(1).max(10000).optional(),
  minProfitMargin: z.number().min(0).max(1000).default(15),
  maxResults: z.number().int().min(1).max(100).default(50),
  preferredEconomyTypes: z.array(z.enum(['Trading', 'Manufacturing', 'Mining', 'Scientific', 'Advanced Materials', 'Technology', 'Power Generation'])).optional(),
  minReliability: z.number().int().min(0).max(100).default(70),
  maxAgeHours: z.number().int().min(1).max(168).default(48) // Max 1 week
});

// Response DTOs
export const PriceStationDto = z.object({
  type: z.string(),
  typeDescription: z.string()
});

export const PriceMarketDto = z.object({
  supply: z.object({
    level: z.string(),
    description: z.string()
  }),
  demand: z.object({
    level: z.string(),
    description: z.string()
  }),
  marketCondition: z.string()
});

export const PriceQualityDto = z.object({
  score: z.number().int(),
  source: z.string(),
  reliability: z.number().int(),
  reportedBy: z.string().optional(),
  isFresh: z.boolean(),
  observedAt: z.string(),
  expiresAt: z.string().optional()
});

export const PriceProfitDto = z.object({
  margin: z.number().optional(),
  perUnit: z.number().int().optional()
});

export const PriceRecommendationDto = z.object({
  action: z.enum(['buy', 'sell', 'hold', 'avoid']),
  reason: z.string(),
  confidence: z.number().int()
});

export const PriceResponseDto = z.object({
  id: z.number().int(),
  itemId: z.number().int(),
  systemId: z.number().int(),
  prices: z.object({
    buy: z.number().int().optional(),
    sell: z.number().int().optional()
  }),
  station: PriceStationDto,
  market: PriceMarketDto,
  quantity: z.object({
    available: z.number().int().optional(),
    unlimited: z.boolean()
  }),
  quality: PriceQualityDto,
  profit: PriceProfitDto,
  recommendation: PriceRecommendationDto,
  metadata: z.object({
    priceModifier: z.number().optional(),
    tierEffect: z.number().optional(),
    notes: z.string().optional(),
    isActive: z.boolean(),
    createdAt: z.string().optional(),
    updatedAt: z.string().optional()
  })
});

export const PriceWithDetailsDto = z.object({
  price: PriceResponseDto,
  item: z.object({
    id: z.number().int(),
    name: z.string(),
    category: z.string(),
    rarityTier: z.number().int()
  }),
  system: z.object({
    id: z.number().int(),
    name: z.string(),
    economyType: z.string(),
    galaxy: z.string()
  })
});

export const PriceStatsDto = z.object({
  buyPrices: z.object({
    min: z.number().int(),
    max: z.number().int(),
    avg: z.number().int(),
    count: z.number().int()
  }),
  sellPrices: z.object({
    min: z.number().int(),
    max: z.number().int(),
    avg: z.number().int(),
    count: z.number().int()
  }),
  bestProfitMargin: z.number(),
  dataQuality: z.object({
    totalEntries: z.number().int(),
    avgReliability: z.number().int(),
    freshDataCount: z.number().int()
  })
});

export const TradeOpportunityDto = z.object({
  buySystem: z.object({
    id: z.number().int(),
    name: z.string(),
    economyType: z.string()
  }),
  sellSystem: z.object({
    id: z.number().int(),
    name: z.string(),
    economyType: z.string()
  }),
  item: z.object({
    id: z.number().int(),
    name: z.string(),
    category: z.string()
  }),
  buyPrice: z.number().int(),
  sellPrice: z.number().int(),
  profitPerUnit: z.number().int(),
  profitMargin: z.number(),
  distance: z.number().optional(),
  buyQuantity: z.number().int().optional(),
  sellDemand: z.string().optional(),
  reliability: z.number()
});

export const TradeAnalysisDto = z.object({
  fromSystem: z.object({
    id: z.number().int(),
    name: z.string(),
    economyType: z.string()
  }),
  toSystem: z.object({
    id: z.number().int(),
    name: z.string(),
    economyType: z.string()
  }),
  distance: z.number().optional(),
  opportunities: z.array(z.object({
    item: z.object({
      id: z.number().int(),
      name: z.string(),
      category: z.string()
    }),
    buyPrice: z.number().int(),
    sellPrice: z.number().int(),
    profitPerUnit: z.number().int(),
    profitMargin: z.number(),
    maxQuantity: z.number().int().optional()
  })),
  summary: z.object({
    totalOpportunities: z.number().int(),
    avgProfitMargin: z.number(),
    bestProfitMargin: z.number(),
    estimatedProfit: z.number().int()
  })
});

// Paginated responses
export const PaginatedPricesDto = z.object({
  data: z.array(PriceResponseDto),
  pagination: z.object({
    page: z.number().int(),
    pageSize: z.number().int(),
    total: z.number().int(),
    totalPages: z.number().int(),
    hasNext: z.boolean(),
    hasPrevious: z.boolean()
  })
});

export const PaginatedPricesWithDetailsDto = z.object({
  data: z.array(PriceWithDetailsDto),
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
export const BulkCreatePricesDto = z.object({
  prices: z.array(CreatePriceDto)
});

export const BulkUpdatePricesDto = z.object({
  updates: z.array(UpdatePriceDto)
});

// Import/Export DTOs
export const PriceImportDto = z.object({
  format: z.enum(['json', 'csv']),
  data: z.string(),
  options: z.object({
    skipDuplicates: z.boolean().default(true),
    updateExisting: z.boolean().default(true),
    calculateProfits: z.boolean().default(true),
    validatePrices: z.boolean().default(true),
    validateOnly: z.boolean().default(false)
  }).optional()
});

export const PriceExportDto = z.object({
  format: z.enum(['json', 'csv']),
  filters: PriceQueryDto.omit({ page: true, pageSize: true }).optional(),
  includeInactive: z.boolean().default(false),
  includeRelatedData: z.boolean().default(true)
});

// Price validation DTOs
export const PriceValidationDto = z.object({
  priceId: z.number().int().positive(),
  expectedRange: z.object({
    min: z.number().int(),
    max: z.number().int()
  }).optional()
});

export const PriceValidationResponseDto = z.object({
  isRealistic: z.boolean(),
  confidence: z.number().int(),
  warnings: z.array(z.string()),
  estimatedRange: z.object({
    min: z.number().int(),
    max: z.number().int()
  })
});

// Market analysis DTOs
export const MarketOverviewDto = z.object({
  item: z.object({
    id: z.number().int(),
    name: z.string(),
    category: z.string()
  }),
  totalSystems: z.number().int(),
  priceRange: z.object({
    minBuy: z.number().int(),
    maxBuy: z.number().int(),
    minSell: z.number().int(),
    maxSell: z.number().int()
  }),
  bestMarkets: z.object({
    buying: z.array(z.object({
      system: z.object({
        id: z.number().int(),
        name: z.string()
      }),
      price: z.number().int()
    })),
    selling: z.array(z.object({
      system: z.object({
        id: z.number().int(),
        name: z.string()
      }),
      price: z.number().int()
    }))
  }),
  economyDistribution: z.array(z.object({
    economyType: z.string(),
    systemCount: z.number().int(),
    avgBuyPrice: z.number().int(),
    avgSellPrice: z.number().int()
  }))
});

// Validation helpers
export const validateCreatePrice = (data: unknown) => CreatePriceDto.parse(data);
export const validateUpdatePrice = (data: unknown) => UpdatePriceDto.parse(data);
export const validatePriceQuery = (data: unknown) => PriceQueryDto.parse(data);
export const validateTradeOpportunityQuery = (data: unknown) => TradeOpportunityQueryDto.parse(data);

// Type exports
export type CreatePriceRequest = z.infer<typeof CreatePriceDto>;
export type UpdatePriceRequest = z.infer<typeof UpdatePriceDto>;
export type PriceQueryRequest = z.infer<typeof PriceQueryDto>;
export type TradeOpportunityQueryRequest = z.infer<typeof TradeOpportunityQueryDto>;
export type PriceResponse = z.infer<typeof PriceResponseDto>;
export type PriceWithDetailsResponse = z.infer<typeof PriceWithDetailsDto>;
export type PriceStatsResponse = z.infer<typeof PriceStatsDto>;
export type TradeOpportunityResponse = z.infer<typeof TradeOpportunityDto>;
export type TradeAnalysisResponse = z.infer<typeof TradeAnalysisDto>;
export type PaginatedPricesResponse = z.infer<typeof PaginatedPricesDto>;
export type PaginatedPricesWithDetailsResponse = z.infer<typeof PaginatedPricesWithDetailsDto>;
export type BulkCreatePricesRequest = z.infer<typeof BulkCreatePricesDto>;
export type BulkUpdatePricesRequest = z.infer<typeof BulkUpdatePricesDto>;
export type PriceImportRequest = z.infer<typeof PriceImportDto>;
export type PriceExportRequest = z.infer<typeof PriceExportDto>;
export type PriceValidationRequest = z.infer<typeof PriceValidationDto>;
export type PriceValidationResponse = z.infer<typeof PriceValidationResponseDto>;
export type MarketOverviewResponse = z.infer<typeof MarketOverviewDto>;