import { Router } from 'express'
import { z } from 'zod'
import { PriceAnalysisEngine } from '../services/PriceAnalysisEngine.js'
import { HistoricalPriceService } from '../services/HistoricalPriceService.js'
import { PricePredictionService } from '../services/PricePredictionService.js'
import { validateRequest } from '../middleware/validation.js'
import { asyncHandler } from '../middleware/errorHandler.js'
import { NotFoundError } from '../middleware/errorHandler.js'

export const priceAnalysisRouter = Router()
const priceAnalysisEngine = new PriceAnalysisEngine()
const historicalService = new HistoricalPriceService()
const predictionService = new PricePredictionService()

// Validation schemas
const profitMarginQuerySchema = z.object({
  itemId: z
    .string()
    .transform(val => (val ? parseInt(val, 10) : undefined))
    .optional(),
  minProfitMargin: z
    .string()
    .transform(val => (val ? parseFloat(val) : 10))
    .optional(),
  maxDistance: z
    .string()
    .transform(val => (val ? parseFloat(val) : undefined))
    .optional(),
  limit: z
    .string()
    .transform(val => (val ? parseInt(val, 10) : 50))
    .optional(),
})

const trendAnalysisQuerySchema = z.object({
  systemId: z
    .string()
    .transform(val => (val ? parseInt(val, 10) : undefined))
    .optional(),
  timeframe: z.enum(['1h', '24h', '7d', '30d']).optional(),
})

const volatilityQuerySchema = z.object({
  systemId: z
    .string()
    .transform(val => (val ? parseInt(val, 10) : undefined))
    .optional(),
  timeframe: z
    .string()
    .transform(val => (val ? parseInt(val, 10) : 168))
    .optional(), // hours
})

const bestPricesQuerySchema = z.object({
  limit: z
    .string()
    .transform(val => (val ? parseInt(val, 10) : 10))
    .optional(),
})

// GET /api/v1/analysis/profit-margins - Calculate profit margins for trade opportunities
priceAnalysisRouter.get(
  '/profit-margins',
  validateRequest({ query: profitMarginQuerySchema }),
  asyncHandler(async (req, res) => {
    const { itemId, minProfitMargin, maxDistance, limit } = req.query

    const profitMargins = await priceAnalysisEngine.calculateProfitMargins(
      itemId as number | undefined,
      minProfitMargin as number,
      maxDistance as number | undefined,
      limit as number
    )

    res.json({
      data: profitMargins,
      count: profitMargins.length,
      filters: {
        itemId,
        minProfitMargin: minProfitMargin as number,
        maxDistance,
        limit: limit as number,
      },
      summary: {
        excellentOpportunities: profitMargins.filter(
          p => p.profitMarginCategory === 'excellent'
        ).length,
        goodOpportunities: profitMargins.filter(
          p => p.profitMarginCategory === 'good'
        ).length,
        fairOpportunities: profitMargins.filter(
          p => p.profitMarginCategory === 'fair'
        ).length,
        totalPotentialProfit: profitMargins.reduce(
          (sum, p) => sum + p.totalProfit,
          0
        ),
        averageProfitMargin:
          profitMargins.length > 0
            ? Math.round(
                (profitMargins.reduce((sum, p) => sum + p.profitMargin, 0) /
                  profitMargins.length) *
                  100
              ) / 100
            : 0,
      },
      timestamp: new Date().toISOString(),
    })
  })
)

// GET /api/v1/analysis/trends/:itemId - Get price trend analysis for an item
priceAnalysisRouter.get(
  '/trends/:itemId',
  validateRequest({
    params: z.object({
      itemId: z.string().transform(val => parseInt(val, 10)),
    }),
    query: trendAnalysisQuerySchema,
  }),
  asyncHandler(async (req, res) => {
    const { itemId } = req.params
    const { systemId, timeframe } = req.query

    const trend = await priceAnalysisEngine.analyzePriceTrends(
      itemId,
      systemId as number | undefined,
      (timeframe as any) || '24h'
    )

    if (!trend) {
      throw new NotFoundError(
        'Price trend data',
        `item ${itemId}${systemId ? ` in system ${systemId}` : ''}`
      )
    }

    res.json({
      data: trend,
      interpretation: {
        direction: trend.trend,
        strength:
          trend.trendStrength >= 70
            ? 'strong'
            : trend.trendStrength >= 40
              ? 'moderate'
              : 'weak',
        reliability:
          trend.reliability >= 80
            ? 'high'
            : trend.reliability >= 60
              ? 'medium'
              : 'low',
        recommendation:
          trend.trend === 'rising' && trend.trendStrength > 50
            ? 'Consider buying - prices are trending upward'
            : trend.trend === 'falling' && trend.trendStrength > 50
              ? 'Consider selling - prices are trending downward'
              : trend.trend === 'volatile'
                ? 'Caution advised - high price volatility detected'
                : 'Stable conditions - normal trading expected',
      },
      timestamp: new Date().toISOString(),
    })
  })
)

// GET /api/v1/analysis/volatility/:itemId - Get market volatility analysis for an item
priceAnalysisRouter.get(
  '/volatility/:itemId',
  validateRequest({
    params: z.object({
      itemId: z.string().transform(val => parseInt(val, 10)),
    }),
    query: volatilityQuerySchema,
  }),
  asyncHandler(async (req, res) => {
    const { itemId } = req.params
    const { systemId, timeframe } = req.query

    const volatility = await priceAnalysisEngine.calculateMarketVolatility(
      itemId,
      systemId as number | undefined,
      timeframe as number
    )

    if (!volatility) {
      throw new NotFoundError(
        'Volatility data',
        `item ${itemId}${systemId ? ` in system ${systemId}` : ''}`
      )
    }

    res.json({
      data: volatility,
      riskAssessment: {
        level:
          volatility.volatilityScore >= 75
            ? 'high'
            : volatility.volatilityScore >= 50
              ? 'moderate'
              : volatility.volatilityScore >= 25
                ? 'low'
                : 'minimal',
        tradingStrategy:
          volatility.volatilityScore >= 75
            ? 'High-risk, high-reward. Monitor closely and be prepared for rapid price changes.'
            : volatility.volatilityScore >= 50
              ? 'Moderate risk. Watch for opportunities but maintain caution.'
              : 'Low risk. Stable trading conditions with predictable price movements.',
        stabilityRating:
          volatility.priceStabilityIndex >= 80
            ? 'excellent'
            : volatility.priceStabilityIndex >= 60
              ? 'good'
              : volatility.priceStabilityIndex >= 40
                ? 'fair'
                : 'poor',
      },
      timestamp: new Date().toISOString(),
    })
  })
)

// GET /api/v1/analysis/compare-systems/:itemId - Compare prices across systems
priceAnalysisRouter.get(
  '/compare-systems/:itemId',
  validateRequest({
    params: z.object({
      itemId: z.string().transform(val => parseInt(val, 10)),
    }),
  }),
  asyncHandler(async (req, res) => {
    const { itemId } = req.params

    const comparison =
      await priceAnalysisEngine.comparePricesAcrossSystems(itemId)

    if (!comparison) {
      throw new NotFoundError('Price comparison data', `item ${itemId}`)
    }

    res.json({
      data: comparison,
      insights: {
        totalSystems: comparison.systems.length,
        systemsWithBuyPrices: comparison.systems.filter(s => s.buyPrice).length,
        systemsWithSellPrices: comparison.systems.filter(s => s.sellPrice)
          .length,
        priceVariation:
          comparison.priceSpread.range > 0
            ? `${Math.round((comparison.priceSpread.range / ((comparison.priceSpread.min + comparison.priceSpread.max) / 2)) * 100)}%`
            : 'No variation',
        arbitrageOpportunity:
          comparison.bestBuyOption && comparison.bestSellOption
            ? {
                exists: true,
                potentialProfit:
                  comparison.bestSellOption.price -
                  comparison.bestBuyOption.price,
                profitMargin:
                  Math.round(
                    ((comparison.bestSellOption.price -
                      comparison.bestBuyOption.price) /
                      comparison.bestBuyOption.price) *
                      100 *
                      100
                  ) / 100,
              }
            : { exists: false },
      },
      timestamp: new Date().toISOString(),
    })
  })
)

// GET /api/v1/analysis/best-prices/:itemId - Find best buy and sell prices for an item
priceAnalysisRouter.get(
  '/best-prices/:itemId',
  validateRequest({
    params: z.object({
      itemId: z.string().transform(val => parseInt(val, 10)),
    }),
    query: bestPricesQuerySchema,
  }),
  asyncHandler(async (req, res) => {
    const { itemId } = req.params
    const { limit } = req.query

    const bestPrices = await priceAnalysisEngine.findBestPrices(
      itemId,
      limit as number
    )

    if (!bestPrices) {
      throw new NotFoundError('Best prices data', `item ${itemId}`)
    }

    res.json({
      data: bestPrices,
      summary: {
        bestBuyPrice:
          bestPrices.bestBuyPrices.length > 0
            ? bestPrices.bestBuyPrices[0].price
            : null,
        bestSellPrice:
          bestPrices.bestSellPrices.length > 0
            ? bestPrices.bestSellPrices[0].price
            : null,
        buyOptionsCount: bestPrices.bestBuyPrices.length,
        sellOptionsCount: bestPrices.bestSellPrices.length,
        profitOpportunityExists: !!bestPrices.profitOpportunity,
        averageBuyReliability:
          bestPrices.bestBuyPrices.length > 0
            ? Math.round(
                bestPrices.bestBuyPrices.reduce(
                  (sum, p) => sum + p.reliability,
                  0
                ) / bestPrices.bestBuyPrices.length
              )
            : 0,
        averageSellReliability:
          bestPrices.bestSellPrices.length > 0
            ? Math.round(
                bestPrices.bestSellPrices.reduce(
                  (sum, p) => sum + p.reliability,
                  0
                ) / bestPrices.bestSellPrices.length
              )
            : 0,
      },
      timestamp: new Date().toISOString(),
    })
  })
)

// GET /api/v1/analysis/market-overview - Get overall market analysis
priceAnalysisRouter.get(
  '/market-overview',
  validateRequest({
    query: z.object({
      limit: z
        .string()
        .transform(val => (val ? parseInt(val, 10) : 20))
        .optional(),
      minProfitMargin: z
        .string()
        .transform(val => (val ? parseFloat(val) : 15))
        .optional(),
    }),
  }),
  asyncHandler(async (req, res) => {
    const { limit, minProfitMargin } = req.query

    // Get top profit opportunities
    const profitOpportunities =
      await priceAnalysisEngine.calculateProfitMargins(
        undefined,
        minProfitMargin as number,
        undefined,
        limit as number
      )

    // Calculate market statistics
    const marketStats = {
      totalOpportunities: profitOpportunities.length,
      excellentOpportunities: profitOpportunities.filter(
        p => p.profitMarginCategory === 'excellent'
      ).length,
      goodOpportunities: profitOpportunities.filter(
        p => p.profitMarginCategory === 'good'
      ).length,
      fairOpportunities: profitOpportunities.filter(
        p => p.profitMarginCategory === 'fair'
      ).length,
      averageProfitMargin:
        profitOpportunities.length > 0
          ? Math.round(
              (profitOpportunities.reduce((sum, p) => sum + p.profitMargin, 0) /
                profitOpportunities.length) *
                100
            ) / 100
          : 0,
      totalPotentialProfit: profitOpportunities.reduce(
        (sum, p) => sum + p.totalProfit,
        0
      ),
      averageReliability:
        profitOpportunities.length > 0
          ? Math.round(
              profitOpportunities.reduce((sum, p) => sum + p.reliability, 0) /
                profitOpportunities.length
            )
          : 0,
      topCategories: getTopCategories(profitOpportunities),
      marketCondition: getOverallMarketCondition(profitOpportunities),
    }

    res.json({
      opportunities: profitOpportunities.slice(0, 10), // Top 10 opportunities
      marketStats,
      recommendations: generateMarketRecommendations(
        marketStats,
        profitOpportunities
      ),
      timestamp: new Date().toISOString(),
    })
  })
)

// Helper functions
function getTopCategories(opportunities: any[]) {
  const categoryMap = new Map<
    string,
    { count: number; avgMargin: number; totalProfit: number }
  >()

  opportunities.forEach(op => {
    const key = op.itemName // Using item name as category for now
    if (!categoryMap.has(key)) {
      categoryMap.set(key, { count: 0, avgMargin: 0, totalProfit: 0 })
    }
    const category = categoryMap.get(key)!
    category.count += 1
    category.avgMargin += op.profitMargin
    category.totalProfit += op.totalProfit
  })

  return Array.from(categoryMap.entries())
    .map(([name, data]) => ({
      name,
      opportunities: data.count,
      averageMargin: Math.round((data.avgMargin / data.count) * 100) / 100,
      totalProfit: Math.round(data.totalProfit),
    }))
    .sort((a, b) => b.totalProfit - a.totalProfit)
    .slice(0, 5)
}

function getOverallMarketCondition(opportunities: any[]) {
  if (opportunities.length === 0) return 'inactive'

  const avgMargin =
    opportunities.reduce((sum, p) => sum + p.profitMargin, 0) /
    opportunities.length
  const excellentCount = opportunities.filter(
    p => p.profitMarginCategory === 'excellent'
  ).length
  const excellentRatio = excellentCount / opportunities.length

  if (avgMargin >= 40 && excellentRatio >= 0.3) return 'highly_favorable'
  if (avgMargin >= 25 && excellentRatio >= 0.2) return 'favorable'
  if (avgMargin >= 15) return 'stable'
  return 'challenging'
}

function generateMarketRecommendations(stats: any, _opportunities: any[]) {
  const recommendations = []

  if (stats.excellentOpportunities > 0) {
    recommendations.push({
      type: 'opportunity',
      message: `${stats.excellentOpportunities} excellent trading opportunities available with >50% profit margins`,
      priority: 'high',
    })
  }

  if (stats.averageProfitMargin < 15) {
    recommendations.push({
      type: 'caution',
      message:
        'Below-average profit margins detected. Consider waiting for better market conditions.',
      priority: 'medium',
    })
  }

  if (stats.averageReliability < 70) {
    recommendations.push({
      type: 'warning',
      message:
        'Data reliability is below optimal levels. Verify prices before making large trades.',
      priority: 'medium',
    })
  }

  if (stats.topCategories.length > 0) {
    const topCategory = stats.topCategories[0]
    recommendations.push({
      type: 'insight',
      message: `${topCategory.name} shows the highest profit potential with ${topCategory.opportunities} opportunities`,
      priority: 'low',
    })
  }

  return recommendations
}

// Historical Price Tracking Routes

const historyQuerySchema = z.object({
  systemId: z
    .string()
    .transform(val => (val ? parseInt(val, 10) : undefined))
    .optional(),
  daysBack: z
    .string()
    .transform(val => (val ? parseInt(val, 10) : 30))
    .optional(),
})

const performanceQuerySchema = z.object({
  itemIds: z
    .string()
    .transform(val => val.split(',').map(id => parseInt(id.trim(), 10))),
  period: z.enum(['week', 'month', 'quarter']).optional(),
})

const cycleQuerySchema = z.object({
  daysBack: z
    .string()
    .transform(val => (val ? parseInt(val, 10) : 90))
    .optional(),
})

const comparisonSchema = z.object({
  comparisons: z
    .array(
      z.object({
        itemId: z.number().int().positive(),
        systemId: z.number().int().positive().optional(),
        label: z.string().optional(),
      })
    )
    .min(1, 'At least one comparison required'),
  daysBack: z.number().int().min(1).max(365).optional(),
})

// GET /api/v1/analysis/history/:itemId - Get comprehensive price history
priceAnalysisRouter.get(
  '/history/:itemId',
  validateRequest({
    params: z.object({
      itemId: z.string().transform(val => parseInt(val, 10)),
    }),
    query: historyQuerySchema,
  }),
  asyncHandler(async (req, res) => {
    const { itemId } = req.params
    const { systemId, daysBack } = req.query

    const history = await historicalService.getPriceHistory(
      itemId,
      systemId as number | undefined,
      daysBack as number
    )

    if (!history) {
      throw new NotFoundError(
        'Price history',
        `item ${itemId}${systemId ? ` in system ${systemId}` : ''}`
      )
    }

    res.json({
      data: history,
      summary: {
        timeframe: history.timeframe.duration,
        dataPoints: history.dataPoints.length,
        overallTrend: history.trends.overall,
        volatility: history.trends.volatilityIndex,
        dataQuality: history.statistics.volume.dataQuality,
        priceChangePercent: {
          buy: history.statistics.buyPrice.changePercent,
          sell: history.statistics.sellPrice.changePercent,
        },
      },
      timestamp: new Date().toISOString(),
    })
  })
)

// GET /api/v1/analysis/performance - Get performance metrics for multiple items
priceAnalysisRouter.get(
  '/performance',
  validateRequest({ query: performanceQuerySchema }),
  asyncHandler(async (req, res) => {
    const { itemIds, period } = req.query

    const metrics = await historicalService.getPerformanceMetrics(
      itemIds as number[],
      (period as any) || 'month'
    )

    const summary = {
      totalItems: metrics.length,
      period: period || 'month',
      topPerformers: metrics.slice(0, 5).map(m => ({
        itemName: m.itemName,
        return: m.performance.buyPriceReturn,
        volatility: m.performance.volatility,
      })),
      averageReturn:
        metrics.length > 0
          ? Math.round(
              (metrics.reduce(
                (sum, m) => sum + m.performance.buyPriceReturn,
                0
              ) /
                metrics.length) *
                100
            ) / 100
          : 0,
      averageVolatility:
        metrics.length > 0
          ? Math.round(
              (metrics.reduce((sum, m) => sum + m.performance.volatility, 0) /
                metrics.length) *
                100
            ) / 100
          : 0,
    }

    res.json({
      data: metrics,
      summary,
      timestamp: new Date().toISOString(),
    })
  })
)

// GET /api/v1/analysis/cycles/:itemId - Analyze market cycles and seasonal patterns
priceAnalysisRouter.get(
  '/cycles/:itemId',
  validateRequest({
    params: z.object({
      itemId: z.string().transform(val => parseInt(val, 10)),
    }),
    query: cycleQuerySchema,
  }),
  asyncHandler(async (req, res) => {
    const { itemId } = req.params
    const { daysBack } = req.query

    const analysis = await historicalService.analyzeMarketCycles(
      itemId,
      daysBack as number
    )

    if (!analysis) {
      throw new NotFoundError(
        'Market cycle analysis',
        `item ${itemId} (insufficient data)`
      )
    }

    res.json({
      data: analysis,
      insights: {
        dominantCycle: analysis.cycles.length > 0 ? analysis.cycles[0] : null,
        riskLevel: analysis.recommendations.riskLevel,
        optimalTiming: {
          buy: analysis.recommendations.bestBuyTiming,
          sell: analysis.recommendations.bestSellTiming,
        },
      },
      timestamp: new Date().toISOString(),
    })
  })
)

// POST /api/v1/analysis/compare-history - Compare historical prices across items/systems
priceAnalysisRouter.post(
  '/compare-history',
  validateRequest({ body: comparisonSchema }),
  asyncHandler(async (req, res) => {
    const { comparisons, daysBack } = req.body

    const comparison = await historicalService.compareHistoricalPrices(
      comparisons,
      daysBack || 30
    )

    const summary = {
      seriesCount: comparison.series.length,
      timeframe: comparison.timeframe,
      strongCorrelations: comparison.correlations.filter(
        c => Math.abs(c.correlation) > 0.7
      ).length,
      mostVolatile: comparison.series.reduce((max, s) =>
        s.statistics.volatility > max.statistics.volatility ? s : max
      ).label,
      bestPerformer: comparison.series.reduce((best, s) => {
        const avgPrice =
          (s.statistics.avgBuyPrice + s.statistics.avgSellPrice) / 2
        const bestAvg =
          (best.statistics.avgBuyPrice + best.statistics.avgSellPrice) / 2
        return avgPrice > bestAvg ? s : best
      }).label,
    }

    res.json({
      data: comparison,
      summary,
      timestamp: new Date().toISOString(),
    })
  })
)

// GET /api/v1/analysis/trends-summary - Get trends summary across all tracked items
priceAnalysisRouter.get(
  '/trends-summary',
  validateRequest({
    query: z.object({
      daysBack: z
        .string()
        .transform(val => (val ? parseInt(val, 10) : 7))
        .optional(),
      limit: z
        .string()
        .transform(val => (val ? parseInt(val, 10) : 20))
        .optional(),
    }),
  }),
  asyncHandler(async (req, res) => {
    const { daysBack, limit } = req.query

    // This would typically get a list of popular/tracked items
    // For now, we'll use a placeholder implementation
    const popularItemIds = [1, 2, 3, 4, 5] // This should come from actual data

    const trendsPromises = popularItemIds
      .slice(0, limit as number)
      .map(async itemId => {
        try {
          const history = await historicalService.getPriceHistory(
            itemId,
            undefined,
            daysBack as number
          )
          return history
            ? {
                itemId,
                itemName: history.itemName,
                trend: history.trends.overall,
                volatility: history.trends.volatilityIndex,
                momentum: history.trends.momentum,
                priceChange: history.statistics.buyPrice.changePercent,
                dataQuality: history.statistics.volume.dataQuality,
              }
            : null
        } catch (error) {
          return null
        }
      })

    const trends = (await Promise.all(trendsPromises)).filter(t => t !== null)

    const summary = {
      totalItems: trends.length,
      timeframe: `${daysBack} days`,
      marketCondition: getOverallMarketCondition(trends),
      trendDistribution: {
        bullish: trends.filter(t => t.trend === 'bullish').length,
        bearish: trends.filter(t => t.trend === 'bearish').length,
        sideways: trends.filter(t => t.trend === 'sideways').length,
        volatile: trends.filter(t => t.trend === 'volatile').length,
      },
      averageVolatility:
        trends.length > 0
          ? Math.round(
              trends.reduce((sum, t) => sum + t.volatility, 0) / trends.length
            )
          : 0,
      topMovers: {
        gainers: trends
          .filter(t => t.priceChange > 0)
          .sort((a, b) => b.priceChange - a.priceChange)
          .slice(0, 3),
        losers: trends
          .filter(t => t.priceChange < 0)
          .sort((a, b) => a.priceChange - b.priceChange)
          .slice(0, 3),
      },
    }

    res.json({
      data: trends,
      summary,
      timestamp: new Date().toISOString(),
    })
  })
)

// Price Prediction Routes

const predictionQuerySchema = z.object({
  systemId: z
    .string()
    .transform(val => (val ? parseInt(val, 10) : undefined))
    .optional(),
  algorithm: z
    .enum([
      'moving_average',
      'linear_regression',
      'exponential_smoothing',
      'ensemble',
    ])
    .optional(),
})

const accuracyTestSchema = z.object({
  algorithm: z.string().optional(),
  testDays: z
    .string()
    .transform(val => (val ? parseInt(val, 10) : 14))
    .optional(),
})

const forecastSchema = z.object({
  itemIds: z
    .string()
    .transform(val => val.split(',').map(id => parseInt(id.trim(), 10))),
  timeframe: z.enum(['24h', '7d', '30d']).optional(),
})

// GET /api/v1/analysis/predict/:itemId - Generate price predictions for an item
priceAnalysisRouter.get(
  '/predict/:itemId',
  validateRequest({
    params: z.object({
      itemId: z.string().transform(val => parseInt(val, 10)),
    }),
    query: predictionQuerySchema,
  }),
  asyncHandler(async (req, res) => {
    const { itemId } = req.params
    const { systemId, algorithm } = req.query

    const prediction = await predictionService.predictPrices(
      itemId,
      systemId as number | undefined,
      (algorithm as any) || 'ensemble'
    )

    if (!prediction) {
      throw new NotFoundError(
        'Price prediction',
        `item ${itemId} (insufficient historical data)`
      )
    }

    res.json({
      data: prediction,
      summary: {
        algorithm: prediction.methodology.algorithm,
        overallRecommendation: prediction.recommendations.action,
        highestConfidencePrediction: prediction.predictions.reduce((max, p) =>
          p.confidence > max.confidence ? p : max
        ),
        riskLevel: prediction.recommendations.riskLevel,
        dataQuality: prediction.methodology.accuracy,
      },
      timestamp: new Date().toISOString(),
    })
  })
)

// GET /api/v1/analysis/predict/:itemId/accuracy - Test prediction accuracy for an item
priceAnalysisRouter.get(
  '/predict/:itemId/accuracy',
  validateRequest({
    params: z.object({
      itemId: z.string().transform(val => parseInt(val, 10)),
    }),
    query: accuracyTestSchema,
  }),
  asyncHandler(async (req, res) => {
    const { itemId } = req.params
    const { algorithm, testDays } = req.query

    const accuracy = await predictionService.testPredictionAccuracy(
      itemId,
      (algorithm as string) || 'ensemble',
      testDays as number
    )

    if (!accuracy) {
      throw new NotFoundError(
        'Prediction accuracy test',
        `item ${itemId} (insufficient data)`
      )
    }

    res.json({
      data: accuracy,
      insights: {
        performance: accuracy.performance,
        recommendation:
          accuracy.accuracy.overall >= 70
            ? 'Algorithm shows good predictive accuracy'
            : accuracy.accuracy.overall >= 50
              ? 'Algorithm shows moderate accuracy - use with caution'
              : 'Algorithm shows poor accuracy - not recommended for trading decisions',
        reliability:
          accuracy.accuracy.overall >= 80
            ? 'high'
            : accuracy.accuracy.overall >= 60
              ? 'medium'
              : 'low',
      },
      timestamp: new Date().toISOString(),
    })
  })
)

// GET /api/v1/analysis/forecast - Generate market forecast for multiple items
priceAnalysisRouter.get(
  '/forecast',
  validateRequest({ query: forecastSchema }),
  asyncHandler(async (req, res) => {
    const { itemIds, timeframe } = req.query

    const forecast = await predictionService.generateMarketForecast(
      itemIds as number[],
      (timeframe as any) || '7d'
    )

    const summary = {
      timeframe: timeframe || '7d',
      overallCondition: forecast.overallMarketCondition,
      topOpportunities: forecast.topPredictions.slice(0, 3),
      marketSentiment: forecast.overallMarketCondition.includes('bullish')
        ? 'positive'
        : forecast.overallMarketCondition.includes('bearish')
          ? 'negative'
          : 'neutral',
      riskLevel:
        forecast.confidence >= 70
          ? 'low'
          : forecast.confidence >= 50
            ? 'medium'
            : 'high',
      totalItemsAnalyzed: itemIds.length,
    }

    res.json({
      data: forecast,
      summary,
      timestamp: new Date().toISOString(),
    })
  })
)

// GET /api/v1/analysis/predictions-overview - Get overview of all prediction capabilities
priceAnalysisRouter.get(
  '/predictions-overview',
  asyncHandler(async (req, res) => {
    const overview = {
      availableAlgorithms: [
        {
          name: 'moving_average',
          description: 'Simple moving average based on recent price history',
          bestFor: 'Stable markets with consistent trends',
          accuracy: 'Medium',
          speed: 'Fast',
        },
        {
          name: 'linear_regression',
          description: 'Linear trend projection using historical price points',
          bestFor: 'Markets with clear directional trends',
          accuracy: 'Medium-High',
          speed: 'Fast',
        },
        {
          name: 'exponential_smoothing',
          description:
            'Weighted average giving more importance to recent prices',
          bestFor: 'Markets with changing trends',
          accuracy: 'High',
          speed: 'Medium',
        },
        {
          name: 'ensemble',
          description:
            'Combination of multiple algorithms for balanced predictions',
          bestFor:
            'General purpose with good accuracy across various market conditions',
          accuracy: 'Highest',
          speed: 'Medium',
          recommended: true,
        },
      ],
      predictionTimeframes: [
        {
          timeframe: '1h',
          description: 'Very short-term',
          confidence: 'Low',
          use_case: 'Rapid trading',
        },
        {
          timeframe: '6h',
          description: 'Short-term',
          confidence: 'Medium-Low',
          use_case: 'Day trading',
        },
        {
          timeframe: '24h',
          description: 'Daily',
          confidence: 'Medium',
          use_case: 'Regular trading',
        },
        {
          timeframe: '3d',
          description: 'Short-term trend',
          confidence: 'Medium-High',
          use_case: 'Short-term investment',
        },
        {
          timeframe: '7d',
          description: 'Weekly trend',
          confidence: 'High',
          use_case: 'Medium-term planning',
        },
        {
          timeframe: '30d',
          description: 'Long-term trend',
          confidence: 'Medium',
          use_case: 'Long-term investment',
        },
      ],
      factors: {
        affecting_accuracy: [
          'Historical data quality and quantity',
          'Market volatility levels',
          'Recent price trend stability',
          'Economic factors within game systems',
          'Supply and demand balance',
        ],
        improving_predictions: [
          'Use ensemble algorithm for best results',
          'Focus on items with consistent trading history',
          'Consider multiple timeframes for complete picture',
          'Combine with market analysis and alerts',
          'Regularly test and validate accuracy',
        ],
      },
      limitations: [
        'Predictions are based on historical patterns and may not account for game updates',
        'Accuracy decreases for very short-term predictions (< 6 hours)',
        'Market events and player behavior can cause unexpected price movements',
        'Limited data for rarely traded items reduces prediction quality',
        'Predictions should be used as guidance, not definitive trading advice',
      ],
      recommendations: {
        beginners: 'Start with 24h and 7d predictions using ensemble algorithm',
        experienced:
          'Use multiple algorithms and timeframes, validate with accuracy testing',
        risk_averse:
          'Focus on longer timeframes (7d, 30d) with high-confidence predictions',
        active_traders:
          'Combine short-term predictions with real-time alerts and analysis',
      },
    }

    res.json({
      data: overview,
      message: 'Price prediction system overview and usage guidelines',
      timestamp: new Date().toISOString(),
    })
  })
)
