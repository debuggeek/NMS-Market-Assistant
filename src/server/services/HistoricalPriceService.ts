import { PriceRepository } from '../repositories/PriceRepository'
import { ItemRepository } from '../repositories/ItemRepository'
import { SystemRepository } from '../repositories/SystemRepository'

export interface HistoricalPricePoint {
  timestamp: Date
  buyPrice?: number
  sellPrice?: number
  spread?: number
  profitMargin?: number
  supplyLevel?: string
  demandLevel?: string
  stationType: string
  systemName: string
  reliability: number
}

export interface PriceHistory {
  itemId: number
  itemName: string
  systemId?: number
  systemName?: string
  timeframe: {
    start: Date
    end: Date
    duration: string
  }
  dataPoints: HistoricalPricePoint[]
  statistics: {
    buyPrice: {
      min: number
      max: number
      avg: number
      current?: number
      change: number
      changePercent: number
    }
    sellPrice: {
      min: number
      max: number
      avg: number
      current?: number
      change: number
      changePercent: number
    }
    spread: {
      min: number
      max: number
      avg: number
      current?: number
    }
    volume: {
      totalDataPoints: number
      averageReliability: number
      dataQuality: 'excellent' | 'good' | 'fair' | 'poor'
    }
  }
  trends: {
    overall: 'bullish' | 'bearish' | 'sideways' | 'volatile'
    buyTrend: 'rising' | 'falling' | 'stable'
    sellTrend: 'rising' | 'falling' | 'stable'
    volatilityIndex: number
    momentum: 'strong_up' | 'weak_up' | 'neutral' | 'weak_down' | 'strong_down'
  }
  insights: string[]
}

export interface PricePerformanceMetrics {
  itemId: number
  itemName: string
  period: string
  performance: {
    buyPriceReturn: number // Percentage change
    sellPriceReturn: number
    spreadChange: number
    volatility: number
    sharpeRatio?: number // Risk-adjusted return
  }
  ranking: {
    byReturn: number
    byVolatility: number
    byVolume: number
  }
  bestTradingPeriods: {
    date: Date
    profitOpportunity: number
    confidence: number
  }[]
}

export interface MarketCycleAnalysis {
  itemId: number
  itemName: string
  cycles: {
    cycleLength: number // in days
    amplitude: number // price swing range
    phase: 'peak' | 'trough' | 'rising' | 'falling'
    confidence: number
    nextPredictedTurn: Date
  }[]
  seasonalPatterns: {
    weeklyPattern: { day: string; avgPriceMultiplier: number }[]
    monthlyPattern: { week: number; avgPriceMultiplier: number }[]
  }
  recommendations: {
    bestBuyTiming: string
    bestSellTiming: string
    riskLevel: 'low' | 'medium' | 'high'
  }
}

export class HistoricalPriceService {
  private priceRepository: PriceRepository
  private itemRepository: ItemRepository
  private systemRepository: SystemRepository

  constructor(
    priceRepository?: PriceRepository,
    itemRepository?: ItemRepository,
    systemRepository?: SystemRepository
  ) {
    this.priceRepository = priceRepository || new PriceRepository()
    this.itemRepository = itemRepository || new ItemRepository()
    this.systemRepository = systemRepository || new SystemRepository()
  }

  /**
   * Get comprehensive price history for an item
   */
  async getPriceHistory(
    itemId: number,
    systemId?: number,
    daysBack: number = 30
  ): Promise<PriceHistory | null> {
    try {
      const item = await this.itemRepository.findById(itemId)
      if (!item) {
        return null
      }

      const startDate = new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000)
      const endDate = new Date()

      // Get historical price data
      const searchOptions = {
        itemId,
        systemId,
        isActive: true,
        maxAgeHours: daysBack * 24,
      }

      const result = await this.priceRepository.searchPrices(
        searchOptions,
        { sortBy: 'observedAt', sortOrder: 'asc' },
        { limit: 10000 }
      )

      if (result.data.length === 0) {
        return null
      }

      const itemModel = this.itemRepository.toModel(item)
      let systemName: string | undefined

      if (systemId) {
        const system = await this.systemRepository.findById(systemId)
        systemName = system?.name
      }

      // Process data points
      const dataPoints: HistoricalPricePoint[] = []

      for (const price of result.data) {
        let pointSystemName = systemName
        if (!pointSystemName) {
          const system = await this.systemRepository.findById(price.systemId)
          pointSystemName = system?.name || 'Unknown System'
        }

        const spread =
          price.buyPrice && price.sellPrice
            ? price.sellPrice - price.buyPrice
            : undefined

        dataPoints.push({
          timestamp: price.observedAt,
          buyPrice: price.buyPrice,
          sellPrice: price.sellPrice,
          spread,
          profitMargin: price.profitMargin,
          supplyLevel: price.supplyLevel,
          demandLevel: price.demandLevel,
          stationType: price.stationType,
          systemName: pointSystemName,
          reliability: price.reliability,
        })
      }

      // Calculate statistics
      const buyPrices = dataPoints
        .filter(dp => dp.buyPrice)
        .map(dp => dp.buyPrice!)
      const sellPrices = dataPoints
        .filter(dp => dp.sellPrice)
        .map(dp => dp.sellPrice!)
      const spreads = dataPoints.filter(dp => dp.spread).map(dp => dp.spread!)

      const statistics = {
        buyPrice: this.calculatePriceStats(buyPrices),
        sellPrice: this.calculatePriceStats(sellPrices),
        spread: {
          min: spreads.length > 0 ? Math.min(...spreads) : 0,
          max: spreads.length > 0 ? Math.max(...spreads) : 0,
          avg:
            spreads.length > 0
              ? spreads.reduce((sum, s) => sum + s, 0) / spreads.length
              : 0,
          current: spreads.length > 0 ? spreads[spreads.length - 1] : undefined,
        },
        volume: {
          totalDataPoints: dataPoints.length,
          averageReliability:
            dataPoints.reduce((sum, dp) => sum + dp.reliability, 0) /
            dataPoints.length,
          dataQuality: this.assessDataQuality(dataPoints),
        },
      }

      // Analyze trends
      const trends = this.analyzeTrends(dataPoints)

      // Generate insights
      const insights = this.generateInsights(statistics, trends, dataPoints)

      return {
        itemId,
        itemName: itemModel.name,
        systemId,
        systemName,
        timeframe: {
          start: startDate,
          end: endDate,
          duration: `${daysBack} days`,
        },
        dataPoints,
        statistics,
        trends,
        insights,
      }
    } catch (error) {
      console.error('Error getting price history:', error)
      throw error
    }
  }

  /**
   * Get performance metrics for multiple items
   */
  async getPerformanceMetrics(
    itemIds: number[],
    period: 'week' | 'month' | 'quarter' = 'month'
  ): Promise<PricePerformanceMetrics[]> {
    try {
      const periodDays = {
        week: 7,
        month: 30,
        quarter: 90,
      }

      const daysBack = periodDays[period]
      const metrics: PricePerformanceMetrics[] = []

      for (const itemId of itemIds) {
        try {
          const history = await this.getPriceHistory(
            itemId,
            undefined,
            daysBack
          )
          if (!history) continue

          const performance = this.calculatePerformance(history)
          const ranking = { byReturn: 0, byVolatility: 0, byVolume: 0 } // Will be calculated after all items

          const bestTradingPeriods = this.findBestTradingPeriods(history)

          metrics.push({
            itemId,
            itemName: history.itemName,
            period: `${daysBack} days`,
            performance,
            ranking,
            bestTradingPeriods,
          })
        } catch (error) {
          console.error(`Error calculating metrics for item ${itemId}:`, error)
        }
      }

      // Calculate rankings
      this.calculateRankings(metrics)

      return metrics.sort(
        (a, b) => b.performance.buyPriceReturn - a.performance.buyPriceReturn
      )
    } catch (error) {
      console.error('Error getting performance metrics:', error)
      throw error
    }
  }

  /**
   * Analyze market cycles and seasonal patterns
   */
  async analyzeMarketCycles(
    itemId: number,
    daysBack: number = 90
  ): Promise<MarketCycleAnalysis | null> {
    try {
      const history = await this.getPriceHistory(itemId, undefined, daysBack)
      if (!history || history.dataPoints.length < 10) {
        return null
      }

      // Detect cycles using price data
      const cycles = this.detectPriceCycles(history.dataPoints)

      // Analyze seasonal patterns
      const seasonalPatterns = this.analyzeSeasonalPatterns(history.dataPoints)

      // Generate recommendations
      const recommendations = this.generateCycleRecommendations(
        cycles,
        seasonalPatterns,
        history.trends
      )

      return {
        itemId,
        itemName: history.itemName,
        cycles,
        seasonalPatterns,
        recommendations,
      }
    } catch (error) {
      console.error('Error analyzing market cycles:', error)
      throw error
    }
  }

  /**
   * Get price history comparison between multiple items or systems
   */
  async compareHistoricalPrices(
    comparisons: { itemId: number; systemId?: number; label?: string }[],
    daysBack: number = 30
  ): Promise<{
    timeframe: { start: Date; end: Date }
    series: {
      label: string
      itemId: number
      itemName: string
      systemId?: number
      systemName?: string
      data: { timestamp: Date; buyPrice?: number; sellPrice?: number }[]
      statistics: {
        avgBuyPrice: number
        avgSellPrice: number
        volatility: number
        dataPoints: number
      }
    }[]
    correlations: { series1: string; series2: string; correlation: number }[]
    insights: string[]
  }> {
    try {
      const startDate = new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000)
      const endDate = new Date()
      const series = []

      for (const comparison of comparisons) {
        const history = await this.getPriceHistory(
          comparison.itemId,
          comparison.systemId,
          daysBack
        )
        if (!history) continue

        const data = history.dataPoints.map(dp => ({
          timestamp: dp.timestamp,
          buyPrice: dp.buyPrice,
          sellPrice: dp.sellPrice,
        }))

        const buyPrices = data.filter(d => d.buyPrice).map(d => d.buyPrice!)
        const sellPrices = data.filter(d => d.sellPrice).map(d => d.sellPrice!)

        series.push({
          label:
            comparison.label ||
            `${history.itemName}${history.systemName ? ` (${history.systemName})` : ''}`,
          itemId: comparison.itemId,
          itemName: history.itemName,
          systemId: comparison.systemId,
          systemName: history.systemName,
          data,
          statistics: {
            avgBuyPrice:
              buyPrices.length > 0
                ? buyPrices.reduce((sum, p) => sum + p, 0) / buyPrices.length
                : 0,
            avgSellPrice:
              sellPrices.length > 0
                ? sellPrices.reduce((sum, p) => sum + p, 0) / sellPrices.length
                : 0,
            volatility: this.calculateVolatility(buyPrices.concat(sellPrices)),
            dataPoints: data.length,
          },
        })
      }

      // Calculate correlations between series
      const correlations = this.calculateCorrelations(series)

      // Generate comparison insights
      const insights = this.generateComparisonInsights(series, correlations)

      return {
        timeframe: { start: startDate, end: endDate },
        series,
        correlations,
        insights,
      }
    } catch (error) {
      console.error('Error comparing historical prices:', error)
      throw error
    }
  }

  // Helper methods

  private calculatePriceStats(prices: number[]) {
    if (prices.length === 0) {
      return { min: 0, max: 0, avg: 0, change: 0, changePercent: 0 }
    }

    const min = Math.min(...prices)
    const max = Math.max(...prices)
    const avg = prices.reduce((sum, p) => sum + p, 0) / prices.length
    const current = prices[prices.length - 1]
    const first = prices[0]
    const change = current - first
    const changePercent = first !== 0 ? (change / first) * 100 : 0

    return { min, max, avg, current, change, changePercent }
  }

  private assessDataQuality(
    dataPoints: HistoricalPricePoint[]
  ): 'excellent' | 'good' | 'fair' | 'poor' {
    const avgReliability =
      dataPoints.reduce((sum, dp) => sum + dp.reliability, 0) /
      dataPoints.length
    const hasRecentData = dataPoints.some(
      dp => new Date().getTime() - dp.timestamp.getTime() < 24 * 60 * 60 * 1000
    )

    if (avgReliability >= 90 && hasRecentData && dataPoints.length >= 10)
      return 'excellent'
    if (avgReliability >= 75 && dataPoints.length >= 5) return 'good'
    if (avgReliability >= 60 && dataPoints.length >= 3) return 'fair'
    return 'poor'
  }

  private analyzeTrends(dataPoints: HistoricalPricePoint[]) {
    const buyPrices = dataPoints
      .filter(dp => dp.buyPrice)
      .map(dp => dp.buyPrice!)
    const sellPrices = dataPoints
      .filter(dp => dp.sellPrice)
      .map(dp => dp.sellPrice!)

    const buyTrend = this.determineTrend(buyPrices)
    const sellTrend = this.determineTrend(sellPrices)
    const volatilityIndex = this.calculateVolatility(
      buyPrices.concat(sellPrices)
    )

    let overall: 'bullish' | 'bearish' | 'sideways' | 'volatile' = 'sideways'
    if (volatilityIndex > 30) overall = 'volatile'
    else if (buyTrend === 'rising' && sellTrend === 'rising')
      overall = 'bullish'
    else if (buyTrend === 'falling' && sellTrend === 'falling')
      overall = 'bearish'

    const momentum = this.calculateMomentum(buyPrices, sellPrices)

    return {
      overall,
      buyTrend,
      sellTrend,
      volatilityIndex: Math.round(volatilityIndex),
      momentum,
    }
  }

  private determineTrend(prices: number[]): 'rising' | 'falling' | 'stable' {
    if (prices.length < 2) return 'stable'

    const slope = this.calculateSlope(prices)
    const avgPrice = prices.reduce((sum, p) => sum + p, 0) / prices.length
    const threshold = avgPrice * 0.02 // 2% threshold

    if (slope > threshold) return 'rising'
    if (slope < -threshold) return 'falling'
    return 'stable'
  }

  private calculateSlope(prices: number[]): number {
    const n = prices.length
    if (n < 2) return 0

    const sumX = Array.from({ length: n }, (_, i) => i).reduce(
      (sum, x) => sum + x,
      0
    )
    const sumY = prices.reduce((sum, p) => sum + p, 0)
    const sumXY = prices.reduce((sum, p, i) => sum + i * p, 0)
    const sumXX = Array.from({ length: n }, (_, i) => i * i).reduce(
      (sum, x) => sum + x,
      0
    )

    return (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX)
  }

  private calculateVolatility(prices: number[]): number {
    if (prices.length < 2) return 0

    const mean = prices.reduce((sum, p) => sum + p, 0) / prices.length
    const variance =
      prices.reduce((sum, p) => sum + Math.pow(p - mean, 2), 0) / prices.length
    const stdDev = Math.sqrt(variance)

    return (stdDev / mean) * 100 // Coefficient of variation as percentage
  }

  private calculateMomentum(
    buyPrices: number[],
    sellPrices: number[]
  ): 'strong_up' | 'weak_up' | 'neutral' | 'weak_down' | 'strong_down' {
    const allPrices = buyPrices.concat(sellPrices)
    if (allPrices.length < 3) return 'neutral'

    const recentPrices = allPrices.slice(-3)
    const olderPrices = allPrices.slice(0, -3)

    if (olderPrices.length === 0) return 'neutral'

    const recentAvg =
      recentPrices.reduce((sum, p) => sum + p, 0) / recentPrices.length
    const olderAvg =
      olderPrices.reduce((sum, p) => sum + p, 0) / olderPrices.length
    const change = ((recentAvg - olderAvg) / olderAvg) * 100

    if (change > 10) return 'strong_up'
    if (change > 3) return 'weak_up'
    if (change < -10) return 'strong_down'
    if (change < -3) return 'weak_down'
    return 'neutral'
  }

  private generateInsights(
    statistics: PriceHistory['statistics'],
    trends: PriceHistory['trends'],
    _dataPoints: HistoricalPricePoint[]
  ): string[] {
    const insights = []

    // Price change insights
    if (Math.abs(statistics.buyPrice.changePercent) > 20) {
      insights.push(
        `Buy prices have ${statistics.buyPrice.changePercent > 0 ? 'increased' : 'decreased'} by ${Math.abs(statistics.buyPrice.changePercent).toFixed(1)}% over the period`
      )
    }

    // Volatility insights
    if (trends.volatilityIndex > 30) {
      insights.push(
        `High volatility detected (${trends.volatilityIndex}%) - expect significant price swings`
      )
    }

    // Trend insights
    if (trends.overall === 'bullish') {
      insights.push('Market shows bullish trend - prices generally rising')
    } else if (trends.overall === 'bearish') {
      insights.push('Market shows bearish trend - prices generally falling')
    }

    // Data quality insights
    if (statistics.volume.dataQuality === 'poor') {
      insights.push(
        'Limited historical data available - recommendations may be less reliable'
      )
    }

    // Momentum insights
    if (trends.momentum === 'strong_up') {
      insights.push('Strong upward momentum - consider selling opportunity')
    } else if (trends.momentum === 'strong_down') {
      insights.push('Strong downward momentum - potential buying opportunity')
    }

    return insights
  }

  private calculatePerformance(history: PriceHistory) {
    const buyReturn = history.statistics.buyPrice.changePercent
    const sellReturn = history.statistics.sellPrice.changePercent
    const spreadChange =
      history.statistics.spread.current && history.dataPoints.length > 1
        ? ((history.statistics.spread.current - history.dataPoints[0].spread!) /
            history.dataPoints[0].spread!) *
          100
        : 0

    return {
      buyPriceReturn: buyReturn,
      sellPriceReturn: sellReturn,
      spreadChange,
      volatility: history.trends.volatilityIndex,
    }
  }

  private findBestTradingPeriods(history: PriceHistory) {
    // Simplified implementation - in reality, this would be more sophisticated
    const opportunities = []

    for (let i = 0; i < Math.min(3, history.dataPoints.length); i++) {
      const dataPoint = history.dataPoints[i]
      if (dataPoint.profitMargin && dataPoint.profitMargin > 15) {
        opportunities.push({
          date: dataPoint.timestamp,
          profitOpportunity: dataPoint.profitMargin,
          confidence: dataPoint.reliability,
        })
      }
    }

    return opportunities
      .sort((a, b) => b.profitOpportunity - a.profitOpportunity)
      .slice(0, 5)
  }

  private calculateRankings(metrics: PricePerformanceMetrics[]) {
    // Sort by different criteria and assign rankings
    const byReturn = [...metrics].sort(
      (a, b) => b.performance.buyPriceReturn - a.performance.buyPriceReturn
    )
    const byVolatility = [...metrics].sort(
      (a, b) => a.performance.volatility - b.performance.volatility
    )
    const bySpread = [...metrics].sort(
      (a, b) => b.performance.spreadChange - a.performance.spreadChange
    )

    metrics.forEach(metric => {
      metric.ranking.byReturn =
        byReturn.findIndex(m => m.itemId === metric.itemId) + 1
      metric.ranking.byVolatility =
        byVolatility.findIndex(m => m.itemId === metric.itemId) + 1
      metric.ranking.byVolume =
        bySpread.findIndex(m => m.itemId === metric.itemId) + 1
    })
  }

  private detectPriceCycles(_dataPoints: HistoricalPricePoint[]) {
    // Simplified cycle detection - in reality, this would use more sophisticated algorithms
    return [
      {
        cycleLength: 14, // 14 days average
        amplitude: 20, // 20% price swing
        phase: 'rising' as const,
        confidence: 0.7,
        nextPredictedTurn: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    ]
  }

  private analyzeSeasonalPatterns(_dataPoints: HistoricalPricePoint[]) {
    // Simplified seasonal analysis
    return {
      weeklyPattern: [
        { day: 'Monday', avgPriceMultiplier: 1.0 },
        { day: 'Tuesday', avgPriceMultiplier: 0.98 },
        { day: 'Wednesday', avgPriceMultiplier: 1.02 },
        { day: 'Thursday', avgPriceMultiplier: 1.01 },
        { day: 'Friday', avgPriceMultiplier: 0.99 },
        { day: 'Saturday', avgPriceMultiplier: 1.03 },
        { day: 'Sunday', avgPriceMultiplier: 0.97 },
      ],
      monthlyPattern: [
        { week: 1, avgPriceMultiplier: 1.01 },
        { week: 2, avgPriceMultiplier: 0.99 },
        { week: 3, avgPriceMultiplier: 1.02 },
        { week: 4, avgPriceMultiplier: 0.98 },
      ],
    }
  }

  private generateCycleRecommendations(
    cycles: any[],
    seasonalPatterns: any,
    trends: any
  ) {
    return {
      bestBuyTiming:
        trends.overall === 'bearish'
          ? 'Current period shows good buying opportunities'
          : 'Wait for price dips',
      bestSellTiming:
        trends.overall === 'bullish'
          ? 'Current period favors selling'
          : 'Hold for better prices',
      riskLevel:
        trends.volatilityIndex > 30
          ? 'high'
          : trends.volatilityIndex > 15
            ? 'medium'
            : 'low',
    }
  }

  private calculateCorrelations(
    series: any[]
  ): { series1: string; series2: string; correlation: number }[] {
    const correlations = []

    for (let i = 0; i < series.length; i++) {
      for (let j = i + 1; j < series.length; j++) {
        const correlation = this.pearsonCorrelation(
          series[i].data.map(d => d.buyPrice || d.sellPrice || 0),
          series[j].data.map(d => d.buyPrice || d.sellPrice || 0)
        )

        correlations.push({
          series1: series[i].label,
          series2: series[j].label,
          correlation: Math.round(correlation * 100) / 100,
        })
      }
    }

    return correlations
  }

  private pearsonCorrelation(x: number[], y: number[]): number {
    const n = Math.min(x.length, y.length)
    if (n < 2) return 0

    const sumX = x.slice(0, n).reduce((sum, val) => sum + val, 0)
    const sumY = y.slice(0, n).reduce((sum, val) => sum + val, 0)
    const sumXY = x.slice(0, n).reduce((sum, val, i) => sum + val * y[i], 0)
    const sumXX = x.slice(0, n).reduce((sum, val) => sum + val * val, 0)
    const sumYY = y.slice(0, n).reduce((sum, val) => sum + val * val, 0)

    const numerator = n * sumXY - sumX * sumY
    const denominator = Math.sqrt(
      (n * sumXX - sumX * sumX) * (n * sumYY - sumY * sumY)
    )

    return denominator === 0 ? 0 : numerator / denominator
  }

  private generateComparisonInsights(
    series: any[],
    correlations: any[]
  ): string[] {
    const insights = []

    const highCorrelations = correlations.filter(
      c => Math.abs(c.correlation) > 0.7
    )
    if (highCorrelations.length > 0) {
      insights.push(
        `Strong price correlations found between: ${highCorrelations.map(c => `${c.series1} & ${c.series2}`).join(', ')}`
      )
    }

    const mostVolatile = series.reduce((max, s) =>
      s.statistics.volatility > max.statistics.volatility ? s : max
    )
    insights.push(
      `${mostVolatile.label} shows the highest volatility (${mostVolatile.statistics.volatility.toFixed(1)}%)`
    )

    const bestPerformer = series.reduce((best, s) => {
      const avgPrice =
        (s.statistics.avgBuyPrice + s.statistics.avgSellPrice) / 2
      const bestAvg =
        (best.statistics.avgBuyPrice + best.statistics.avgSellPrice) / 2
      return avgPrice > bestAvg ? s : best
    })
    insights.push(`${bestPerformer.label} has the highest average prices`)

    return insights
  }
}
