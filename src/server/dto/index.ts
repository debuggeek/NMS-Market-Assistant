// Export all DTOs and types
export * from './ItemDto';
export * from './SystemDto';
export * from './PriceDto';

// Common DTOs used across all entities
import { z } from 'zod';

// Error response DTOs
export const ErrorResponseDto = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.array(z.string()).optional(),
    timestamp: z.string(),
    path: z.string().optional()
  })
});

export const ValidationErrorResponseDto = z.object({
  error: z.object({
    code: z.literal('VALIDATION_ERROR'),
    message: z.string(),
    validationErrors: z.array(z.object({
      field: z.string(),
      message: z.string(),
      code: z.string().optional()
    })),
    timestamp: z.string(),
    path: z.string().optional()
  })
});

// Success response DTOs
export const SuccessResponseDto = z.object({
  success: z.boolean(),
  message: z.string().optional(),
  data: z.unknown().optional()
});

export const BulkOperationResponseDto = z.object({
  success: z.boolean(),
  results: z.object({
    created: z.number().int(),
    updated: z.number().int(),
    failed: z.number().int(),
    total: z.number().int()
  }),
  errors: z.array(z.object({
    index: z.number().int(),
    error: z.string(),
    data: z.unknown().optional()
  })).optional()
});

// Pagination meta
export const PaginationMetaDto = z.object({
  page: z.number().int(),
  pageSize: z.number().int(),
  total: z.number().int(),
  totalPages: z.number().int(),
  hasNext: z.boolean(),
  hasPrevious: z.boolean()
});

// Health check DTOs
export const HealthCheckResponseDto = z.object({
  status: z.enum(['healthy', 'degraded', 'unhealthy']),
  timestamp: z.string(),
  version: z.string().optional(),
  uptime: z.number().optional(),
  checks: z.object({
    database: z.object({
      status: z.enum(['pass', 'fail']),
      responseTime: z.number().optional(),
      message: z.string().optional()
    }),
    memory: z.object({
      status: z.enum(['pass', 'warn', 'fail']),
      usage: z.number().optional(),
      message: z.string().optional()
    }).optional()
  })
});

// API Info DTOs
export const ApiInfoResponseDto = z.object({
  name: z.string(),
  version: z.string(),
  description: z.string(),
  documentation: z.string(),
  endpoints: z.object({
    items: z.string(),
    systems: z.string(),
    prices: z.string(),
    trade: z.string()
  })
});

// Search DTOs
export const GlobalSearchDto = z.object({
  query: z.string().min(1).max(255),
  types: z.array(z.enum(['items', 'systems', 'prices'])).optional(),
  limit: z.number().int().min(1).max(100).default(20)
});

export const GlobalSearchResultDto = z.object({
  items: z.array(z.object({
    id: z.number().int(),
    name: z.string(),
    category: z.string(),
    relevance: z.number()
  })).optional(),
  systems: z.array(z.object({
    id: z.number().int(),
    name: z.string(),
    economyType: z.string(),
    galaxy: z.string(),
    relevance: z.number()
  })).optional(),
  prices: z.array(z.object({
    id: z.number().int(),
    itemName: z.string(),
    systemName: z.string(),
    buyPrice: z.number().int().optional(),
    sellPrice: z.number().int().optional(),
    relevance: z.number()
  })).optional(),
  totalResults: z.number().int()
});

// Statistics DTOs
export const StatisticsResponseDto = z.object({
  overview: z.object({
    totalItems: z.number().int(),
    totalSystems: z.number().int(),
    totalPrices: z.number().int(),
    lastUpdated: z.string()
  }),
  items: z.object({
    categories: z.number().int(),
    averageBaseValue: z.number().int(),
    rareItemsCount: z.number().int()
  }),
  systems: z.object({
    galaxies: z.number().int(),
    averageEconomyStrength: z.number(),
    tradingSystemsCount: z.number().int()
  }),
  prices: z.object({
    averageAge: z.number(),
    highReliabilityCount: z.number().int(),
    totalTradeOpportunities: z.number().int()
  })
});

// Export/Import DTOs
export const ExportRequestDto = z.object({
  type: z.enum(['items', 'systems', 'prices', 'all']),
  format: z.enum(['json', 'csv']),
  filters: z.object({
    dateRange: z.object({
      from: z.string().datetime(),
      to: z.string().datetime()
    }).optional(),
    includeInactive: z.boolean().default(false)
  }).optional()
});

export const ImportRequestDto = z.object({
  type: z.enum(['items', 'systems', 'prices']),
  format: z.enum(['json', 'csv']),
  data: z.string(), // Base64 encoded file content
  options: z.object({
    skipDuplicates: z.boolean().default(true),
    updateExisting: z.boolean().default(false),
    validateOnly: z.boolean().default(false),
    batchSize: z.number().int().min(1).max(1000).default(100)
  }).optional()
});

export const ImportResponseDto = z.object({
  success: z.boolean(),
  results: z.object({
    processed: z.number().int(),
    created: z.number().int(),
    updated: z.number().int(),
    skipped: z.number().int(),
    failed: z.number().int()
  }),
  errors: z.array(z.object({
    row: z.number().int(),
    field: z.string().optional(),
    message: z.string(),
    data: z.unknown().optional()
  })).optional(),
  warnings: z.array(z.string()).optional()
});

// Type exports for common DTOs
export type ErrorResponse = z.infer<typeof ErrorResponseDto>;
export type ValidationErrorResponse = z.infer<typeof ValidationErrorResponseDto>;
export type SuccessResponse = z.infer<typeof SuccessResponseDto>;
export type BulkOperationResponse = z.infer<typeof BulkOperationResponseDto>;
export type PaginationMeta = z.infer<typeof PaginationMetaDto>;
export type HealthCheckResponse = z.infer<typeof HealthCheckResponseDto>;
export type ApiInfoResponse = z.infer<typeof ApiInfoResponseDto>;
export type GlobalSearchRequest = z.infer<typeof GlobalSearchDto>;
export type GlobalSearchResult = z.infer<typeof GlobalSearchResultDto>;
export type StatisticsResponse = z.infer<typeof StatisticsResponseDto>;
export type ExportRequest = z.infer<typeof ExportRequestDto>;
export type ImportRequest = z.infer<typeof ImportRequestDto>;
export type ImportResponse = z.infer<typeof ImportResponseDto>;

// Validation helpers
export const validateGlobalSearch = (data: unknown) => GlobalSearchDto.parse(data);
export const validateExportRequest = (data: unknown) => ExportRequestDto.parse(data);
export const validateImportRequest = (data: unknown) => ImportRequestDto.parse(data);