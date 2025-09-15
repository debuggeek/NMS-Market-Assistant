import { Router } from 'express';
import { z } from 'zod';
import { TradeRouteService } from '../services/TradeRouteService.js';
import { SystemRepository } from '../repositories/SystemRepository.js';
import { PriceRepository } from '../repositories/PriceRepository.js';
import { ItemRepository } from '../repositories/ItemRepository.js';
import { RouteBookmarkRepository } from '../repositories/RouteBookmarkRepository.js';
import { validateRequest, commonSchemas } from '../middleware/validation.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { NotFoundError } from '../middleware/errorHandler.js';

export const tradeRoutesRouter = Router();

// Initialize services
const systemRepository = new SystemRepository();
const priceRepository = new PriceRepository();
const itemRepository = new ItemRepository();
const bookmarkRepository = new RouteBookmarkRepository();
const tradeRouteService = new TradeRouteService(systemRepository, priceRepository, itemRepository, bookmarkRepository);

// Validation schemas
const economyTypeEnum = z.enum(['Trading', 'Manufacturing', 'Mining', 'Scientific', 'Advanced Materials', 'Technology', 'Power Generation']);

const routeParametersSchema = z.object({
  maxDistance: z.number().min(1).max(10000).optional(),
  cargoCapacity: z.number().min(1).max(100000).optional(),
  minProfitMargin: z.number().min(0).max(1000).optional(),
  maxJumps: z.number().int().min(1).max(5).optional(),
  startSystemId: z.number().int().positive().optional(),
  targetItemIds: z.array(z.number().int().positive()).optional(),
  economyTypes: z.array(economyTypeEnum).optional(),
  avoidOutlawSystems: z.boolean().optional(),
  maxConflictLevel: z.number().int().min(0).max(3).optional(),
});

const paginationSchema = z.object({
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(100).default(10),
});

/**
 * GET /api/routes/single-hop
 * Calculate single-hop trade routes
 */
tradeRoutesRouter.get('/single-hop',
  validateRequest({
    query: routeParametersSchema.merge(paginationSchema)
  }),
  asyncHandler(async (req, res) => {
    const { page, limit, ...routeParams } = req.query;

    const routes = await tradeRouteService.calculateSingleHopRoutes(routeParams);

    // Apply pagination
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedRoutes = routes.slice(startIndex, endIndex);

    const totalRoutes = routes.length;
    const totalPages = Math.ceil(totalRoutes / limit);

    res.json({
      success: true,
      data: {
        routes: paginatedRoutes.map(route => ({
          ...route,
          buySystem: route.buySystem.toJSON(),
          sellSystem: route.sellSystem.toJSON(),
          item: route.item.toJSON(),
          buyPrice: route.buyPrice.toJSON(),
          sellPrice: route.sellPrice.toJSON()
        })),
        pagination: {
          page,
          limit,
          totalPages,
          totalRoutes,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1
        }
      },
      message: `Found ${totalRoutes} single-hop trade routes`
    });
  })
);

/**
 * GET /api/routes/multi-hop
 * Calculate multi-hop trade routes
 */
tradeRoutesRouter.get('/multi-hop',
  validateRequest({
    query: routeParametersSchema.merge(paginationSchema)
  }),
  asyncHandler(async (req, res) => {
    const { page, limit, ...routeParams } = req.query;

    // Ensure maxJumps is set for multi-hop routes
    const multiHopParams = {
      ...routeParams,
      maxJumps: routeParams.maxJumps || 2
    };

    const routes = await tradeRouteService.calculateMultiHopRoutes(multiHopParams);

    // Apply pagination
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedRoutes = routes.slice(startIndex, endIndex);

    const totalRoutes = routes.length;
    const totalPages = Math.ceil(totalRoutes / limit);

    res.json({
      success: true,
      data: {
        routes: paginatedRoutes.map(route => ({
          ...route,
          legs: route.legs.map(leg => ({
            ...leg,
            buySystem: leg.buySystem.toJSON(),
            sellSystem: leg.sellSystem.toJSON(),
            item: leg.item.toJSON(),
            buyPrice: leg.buyPrice.toJSON(),
            sellPrice: leg.sellPrice.toJSON()
          }))
        })),
        pagination: {
          page,
          limit,
          totalPages,
          totalRoutes,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1
        }
      },
      message: `Found ${totalRoutes} multi-hop trade routes`
    });
  })
);

/**
 * GET /api/routes/recommendations
 * Get comprehensive route recommendations
 */
tradeRoutesRouter.get('/recommendations',
  validateRequest({
    query: routeParametersSchema.merge(paginationSchema)
  }),
  asyncHandler(async (req, res) => {
    const { page, limit, ...routeParams } = req.query;

    const recommendations = await tradeRouteService.recommendAllRoutes(routeParams, limit * 2);

    // Apply pagination
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedRecommendations = recommendations.slice(startIndex, endIndex);

    const totalRecommendations = recommendations.length;
    const totalPages = Math.ceil(totalRecommendations / limit);

    res.json({
      success: true,
      data: {
        recommendations: paginatedRecommendations.map(rec => ({
          ...rec,
          route: rec.type === 'single-hop' ? {
            ...(rec.route as any),
            buySystem: (rec.route as any).buySystem.toJSON(),
            sellSystem: (rec.route as any).sellSystem.toJSON(),
            item: (rec.route as any).item.toJSON(),
            buyPrice: (rec.route as any).buyPrice.toJSON(),
            sellPrice: (rec.route as any).sellPrice.toJSON()
          } : {
            ...(rec.route as any),
            legs: (rec.route as any).legs.map((leg: any) => ({
              ...leg,
              buySystem: leg.buySystem.toJSON(),
              sellSystem: leg.sellSystem.toJSON(),
              item: leg.item.toJSON(),
              buyPrice: leg.buyPrice.toJSON(),
              sellPrice: leg.sellPrice.toJSON()
            }))
          }
        })),
        pagination: {
          page,
          limit,
          totalPages,
          totalRecommendations,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1
        }
      },
      message: `Generated ${totalRecommendations} route recommendations`
    });
  })
);

/**
 * GET /api/routes/from-system/:systemId
 * Get routes starting from a specific system
 */
tradeRoutesRouter.get('/from-system/:systemId',
  validateRequest({
    params: z.object({
      systemId: commonSchemas.id
    }),
    query: routeParametersSchema.merge(paginationSchema)
  }),
  asyncHandler(async (req, res) => {
    const { systemId } = req.params;
    const { page, limit, ...routeParams } = req.query;

    // Verify system exists
    const system = await systemRepository.findById(systemId);
    if (!system) {
      throw new NotFoundError(`System with ID ${systemId} not found`);
    }

    const routes = await tradeRouteService.findRoutesFromSystem(systemId, routeParams);

    // Apply pagination
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedRoutes = routes.slice(startIndex, endIndex);

    const totalRoutes = routes.length;
    const totalPages = Math.ceil(totalRoutes / limit);

    res.json({
      success: true,
      data: {
        startSystem: system.toJSON(),
        routes: paginatedRoutes.map(route => ({
          ...route,
          buySystem: route.buySystem.toJSON(),
          sellSystem: route.sellSystem.toJSON(),
          item: route.item.toJSON(),
          buyPrice: route.buyPrice.toJSON(),
          sellPrice: route.sellPrice.toJSON()
        })),
        pagination: {
          page,
          limit,
          totalPages,
          totalRoutes,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1
        }
      },
      message: `Found ${totalRoutes} routes from ${system.name}`
    });
  })
);

/**
 * POST /api/routes/for-items
 * Get routes for specific items
 */
tradeRoutesRouter.post('/for-items',
  validateRequest({
    body: z.object({
      itemIds: z.array(z.number().int().positive()).min(1, 'At least one item ID is required'),
      routeParameters: routeParametersSchema.optional()
    }),
    query: paginationSchema
  }),
  asyncHandler(async (req, res) => {
    const { itemIds, routeParameters = {} } = req.body;
    const { page, limit } = req.query;

    // Verify items exist
    const items = await Promise.all(itemIds.map(id => itemRepository.findById(id)));
    const existingItems = items.filter(item => item !== null);

    if (existingItems.length === 0) {
      throw new NotFoundError('No valid items found with provided IDs');
    }

    const routes = await tradeRouteService.findRoutesForItems(itemIds, routeParameters);

    // Apply pagination
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedRoutes = routes.slice(startIndex, endIndex);

    const totalRoutes = routes.length;
    const totalPages = Math.ceil(totalRoutes / limit);

    res.json({
      success: true,
      data: {
        targetItems: existingItems.map(item => item!.toJSON()),
        routes: paginatedRoutes.map(route => ({
          ...route,
          buySystem: route.buySystem.toJSON(),
          sellSystem: route.sellSystem.toJSON(),
          item: route.item.toJSON(),
          buyPrice: route.buyPrice.toJSON(),
          sellPrice: route.sellPrice.toJSON()
        })),
        pagination: {
          page,
          limit,
          totalPages,
          totalRoutes,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1
        }
      },
      message: `Found ${totalRoutes} routes for ${existingItems.length} items`
    });
  })
);

/**
 * GET /api/routes/efficiency/:routeId
 * Calculate detailed efficiency metrics for a specific route
 */
tradeRoutesRouter.get('/efficiency/:routeId',
  validateRequest({
    params: z.object({
      routeId: z.string().min(1, 'Route ID is required')
    })
  }),
  asyncHandler(async (req, res) => {
    const { routeId: _routeId } = req.params;

    // For this endpoint, we'd need to implement route storage/caching
    // For now, return a placeholder response
    res.json({
      success: false,
      error: 'Route efficiency calculation by ID not yet implemented',
      message: 'This feature requires route caching implementation'
    });
  })
);

/**
 * GET /api/routes/stats
 * Get trade route statistics
 */
tradeRoutesRouter.get('/stats',
  asyncHandler(async (req, res) => {
    try {
      // Get basic route statistics
      const sampleRoutes = await tradeRouteService.calculateSingleHopRoutes({
        maxDistance: 500,
        minProfitMargin: 10
      });

      if (sampleRoutes.length === 0) {
        return res.json({
          success: true,
          data: {
            totalRoutes: 0,
            averageDistance: 0,
            averageProfit: 0,
            averageEfficiency: 0,
            riskDistribution: { low: 0, medium: 0, high: 0 }
          },
          message: 'No routes available for statistics'
        });
      }

      const stats = {
        totalRoutes: sampleRoutes.length,
        averageDistance: sampleRoutes.reduce((sum, r) => sum + r.distance, 0) / sampleRoutes.length,
        averageProfit: sampleRoutes.reduce((sum, r) => sum + r.totalProfit, 0) / sampleRoutes.length,
        averageEfficiency: sampleRoutes.reduce((sum, r) => sum + r.efficiency, 0) / sampleRoutes.length,
        riskDistribution: {
          low: sampleRoutes.filter(r => r.risk === 'low').length,
          medium: sampleRoutes.filter(r => r.risk === 'medium').length,
          high: sampleRoutes.filter(r => r.risk === 'high').length
        },
        topEfficiencyRoute: sampleRoutes[0], // Already sorted by efficiency
        mostProfitableRoute: sampleRoutes.sort((a, b) => b.totalProfit - a.totalProfit)[0]
      };

      res.json({
        success: true,
        data: {
          ...stats,
          topEfficiencyRoute: {
            ...stats.topEfficiencyRoute,
            buySystem: stats.topEfficiencyRoute.buySystem.toJSON(),
            sellSystem: stats.topEfficiencyRoute.sellSystem.toJSON(),
            item: stats.topEfficiencyRoute.item.toJSON()
          },
          mostProfitableRoute: {
            ...stats.mostProfitableRoute,
            buySystem: stats.mostProfitableRoute.buySystem.toJSON(),
            sellSystem: stats.mostProfitableRoute.sellSystem.toJSON(),
            item: stats.mostProfitableRoute.item.toJSON()
          }
        },
        message: 'Trade route statistics calculated successfully'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to calculate route statistics',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  })
);

/**
 * POST /api/routes/bookmark
 * Bookmark a route (single-hop or multi-hop)
 */
tradeRoutesRouter.post('/bookmark',
  validateRequest({
    body: z.object({
      routeId: z.string().min(1, 'Route ID is required'),
      routeType: z.enum(['single-hop', 'multi-hop']),
      name: z.string().min(1, 'Bookmark name is required').max(255, 'Name too long'),
      description: z.string().max(1000, 'Description too long').optional(),
      tags: z.array(z.string().max(50)).max(10, 'Too many tags').optional(),
      userId: z.string().optional(),
      sessionId: z.string().optional()
    })
  }),
  asyncHandler(async (req, res) => {
    const { routeId: _routeId, routeType: _routeType, name: _name, description: _description, tags: _tags, userId: _userId, sessionId: _sessionId } = req.body;

    // For demo purposes, we'll need to reconstruct the route or store it differently
    // In a real implementation, you might cache routes or require full route data
    res.json({
      success: false,
      error: 'Route bookmarking requires route data to be provided',
      message: 'Please use the bookmark functionality from route calculation endpoints'
    });
  })
);

/**
 * GET /api/routes/bookmarks
 * Get user's bookmarked routes
 */
tradeRoutesRouter.get('/bookmarks',
  validateRequest({
    query: z.object({
      userId: z.string().optional(),
      sessionId: z.string().optional(),
      name: z.string().optional(),
      tags: z.string().optional().transform(str => str ? str.split(',') : undefined),
      routeType: z.enum(['single-hop', 'multi-hop']).optional(),
      riskLevel: z.enum(['low', 'medium', 'high']).optional(),
      minProfit: z.number().min(0).optional(),
      maxProfit: z.number().min(0).optional(),
      minDistance: z.number().min(0).optional(),
      maxDistance: z.number().min(0).optional(),
      isFavorite: z.boolean().optional(),
      sortBy: z.enum(['name', 'totalProfit', 'efficiency', 'totalDistance', 'createdAt', 'lastUsedAt', 'timesUsed']).optional(),
      sortOrder: z.enum(['asc', 'desc']).optional(),
      page: z.number().int().min(1).default(1),
      limit: z.number().int().min(1).max(100).default(10)
    })
  }),
  asyncHandler(async (req, res) => {
    const {
      userId,
      sessionId,
      page,
      limit,
      sortBy,
      sortOrder,
      ...searchOptions
    } = req.query;

    if (!userId && !sessionId) {
      return res.status(400).json({
        success: false,
        error: 'Either userId or sessionId is required',
        message: 'Please provide user identification'
      });
    }

    const bookmarks = await tradeRouteService.getBookmarkedRoutes(
      userId,
      sessionId,
      {
        searchOptions,
        sortOptions: { sortBy, sortOrder },
        paginationOptions: { page, limit }
      }
    );

    res.json({
      success: true,
      data: bookmarks,
      message: `Retrieved ${bookmarks.data.length} bookmarked routes`
    });
  })
);

/**
 * PUT /api/routes/bookmarks/:id/favorite
 * Toggle favorite status of a bookmark
 */
tradeRoutesRouter.put('/bookmarks/:id/favorite',
  validateRequest({
    params: z.object({
      id: commonSchemas.id
    })
  }),
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    const updatedBookmark = await tradeRouteService.toggleBookmarkFavorite(id);

    if (!updatedBookmark) {
      throw new NotFoundError(`Bookmark with ID ${id} not found`);
    }

    res.json({
      success: true,
      data: {
        id: updatedBookmark.id,
        isFavorite: updatedBookmark.isFavorite
      },
      message: `Bookmark ${updatedBookmark.isFavorite ? 'added to' : 'removed from'} favorites`
    });
  })
);

/**
 * POST /api/routes/bookmarks/:id/use
 * Record usage of a bookmarked route
 */
tradeRoutesRouter.post('/bookmarks/:id/use',
  validateRequest({
    params: z.object({
      id: commonSchemas.id
    })
  }),
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    const updatedBookmark = await tradeRouteService.useBookmarkedRoute(id);

    if (!updatedBookmark) {
      throw new NotFoundError(`Bookmark with ID ${id} not found`);
    }

    res.json({
      success: true,
      data: {
        id: updatedBookmark.id,
        timesUsed: updatedBookmark.timesUsed,
        lastUsedAt: updatedBookmark.lastUsedAt
      },
      message: 'Route usage recorded successfully'
    });
  })
);

/**
 * GET /api/routes/bookmarks/:id/notes
 * Get notes for a bookmarked route
 */
tradeRoutesRouter.get('/bookmarks/:id/notes',
  validateRequest({
    params: z.object({
      id: commonSchemas.id
    })
  }),
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    const notes = await tradeRouteService.getBookmarkNotes(id);

    res.json({
      success: true,
      data: { notes },
      message: `Retrieved ${notes.length} notes for bookmark`
    });
  })
);

/**
 * POST /api/routes/bookmarks/:id/notes
 * Add a note to a bookmarked route
 */
tradeRoutesRouter.post('/bookmarks/:id/notes',
  validateRequest({
    params: z.object({
      id: commonSchemas.id
    }),
    body: z.object({
      title: z.string().min(1, 'Title is required').max(255, 'Title too long'),
      content: z.string().min(1, 'Content is required').max(2000, 'Content too long'),
      noteType: z.enum(['general', 'profit', 'warning', 'route_change'])
    })
  }),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { title, content, noteType } = req.body;

    const note = await tradeRouteService.addBookmarkNote(id, { title, content, noteType });

    res.json({
      success: true,
      data: { note },
      message: 'Note added to bookmark successfully'
    });
  })
);

/**
 * GET /api/routes/bookmarks/stats
 * Get bookmark statistics for user/session
 */
tradeRoutesRouter.get('/bookmarks/stats',
  validateRequest({
    query: z.object({
      userId: z.string().optional(),
      sessionId: z.string().optional()
    })
  }),
  asyncHandler(async (req, res) => {
    const { userId, sessionId } = req.query;

    if (!userId && !sessionId) {
      return res.status(400).json({
        success: false,
        error: 'Either userId or sessionId is required',
        message: 'Please provide user identification'
      });
    }

    const stats = await tradeRouteService.getBookmarkStats(userId, sessionId);

    res.json({
      success: true,
      data: stats,
      message: 'Bookmark statistics retrieved successfully'
    });
  })
);

/**
 * DELETE /api/routes/bookmarks/:id
 * Delete a bookmarked route
 */
tradeRoutesRouter.delete('/bookmarks/:id',
  validateRequest({
    params: z.object({
      id: commonSchemas.id
    })
  }),
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    const success = await bookmarkRepository.delete(id);

    if (!success) {
      throw new NotFoundError(`Bookmark with ID ${id} not found`);
    }

    res.json({
      success: true,
      message: 'Bookmark deleted successfully'
    });
  })
);