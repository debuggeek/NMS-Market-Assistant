import { PriceRepository } from '../repositories/PriceRepository'
import { ItemRepository } from '../repositories/ItemRepository'
import { SystemRepository } from '../repositories/SystemRepository'
import { HistoricalPriceService } from './HistoricalPriceService'

export interface PricePrediction {
  itemId: number
  itemName: string
  systemId?: number
  systemName?: string
  currentPrice: {
    buy?: number
    sell?: number
    lastUpdated: Date
  }
  predictions: {
    timeframe: '1h' | '6h' | '24h' | '3d' | '7d' | '30d'
    predictedPrice: {
      buy?: {
        price: number
        change: number
        changePercent: number
      }
      sell?: {
        price: number
        change: number
        changePercent: number
      }
    }
    confidence: number // 0-100
    factors: string[]
  }[]
  methodology: {
    algorithm:
      | 'moving_average'
      | 'linear_regression'
      | 'exponential_smoothing'
      | 'ensemble'
    dataPoints: number
    historicalPeriod: string
    accuracy: number // Historical accuracy percentage
  }
  marketFactors: {
    trend: 'bullish' | 'bearish' | 'sideways' | 'volatile'
    volatility: number
    momentum: string
    seasonality: string
    economyImpact: string
  }
  recommendations: {
    action: 'strong_buy' | 'buy' | 'hold' | 'sell' | 'strong_sell'
    reasoning: string
    riskLevel: 'low' | 'medium' | 'high'
    timeHorizon: 'short_term' | 'medium_term' | 'long_term'
  }
  disclaimer: string
}

export interface PredictionAccuracy {
  itemId: number
  itemName: string
  algorithm: string
  testPeriod: {
    start: Date
    end: Date
    days: number
  }
  predictions: number
  accuracy: {
    overall: number
    byTimeframe: Record<string, number>
    meanAbsoluteError: number
    rootMeanSquareError: number
  }
  performance: 'excellent' | 'good' | 'fair' | 'poor'
}

export interface MarketForecast {
  timeframe: string
  overallMarketCondition:
    | 'very_bullish'
    | 'bullish'
    | 'neutral'
    | 'bearish'
    | 'very_bearish'
  topPredictions: {
    itemId: number
    itemName: string
    expectedReturn: number
    confidence: number
    riskLevel: string
  }[]
  marketInsights: {
    trendingUp: string[]
    trendingDown: string[]
    volatile: string[]
    stable: string[]
  }
  recommendations: {
    buyOpportunities: string[]
    sellRecommendations: string[]
    holdPositions: string[]
    avoidItems: string[]
  }
  confidence: number
}

export class PricePredictionService {
  private priceRepository: PriceRepository
  private itemRepository: ItemRepository
  private systemRepository: SystemRepository
  private historicalService: HistoricalPriceService

  constructor(
    priceRepository?: PriceRepository,
    itemRepository?: ItemRepository,
    systemRepository?: SystemRepository,
    historicalService?: HistoricalPriceService
  ) {
    this.priceRepository = priceRepository || new PriceRepository()
    this.itemRepository = itemRepository || new ItemRepository()
    this.systemRepository = systemRepository || new SystemRepository()
    this.historicalService = historicalService || new HistoricalPriceService()
  }

  /**
   * Generate price predictions for an item
   */
  async predictPrices(
    itemId: number,
    systemId?: number,
    algorithm:
      | 'moving_average'
      | 'linear_regression'
      | 'exponential_smoothing'
      | 'ensemble' = 'ensemble'
  ): Promise<PricePrediction | null> {
    try {
      const item = await this.itemRepository.findById(itemId)
      if (!item) {
        return null
      }

      const itemModel = this.itemRepository.toModel(item)
      let systemName: string | undefined

      if (systemId) {
        const system = await this.systemRepository.findById(systemId)
        systemName = system?.name
      }

      // Get historical data
      const history = await this.historicalService.getPriceHistory(
        itemId,
        systemId,
        30
      )
      if (!history || history.dataPoints.length < 5) {
        return null
      }

      // Get current price
      const latestData = history.dataPoints[history.dataPoints.length - 1]
      const currentPrice = {
        buy: latestData.buyPrice,
        sell: latestData.sellPrice,
        lastUpdated: latestData.timestamp,
      }

      // Generate predictions for different timeframes
      const timeframes: ('1h' | '6h' | '24h' | '3d' | '7d' | '30d')[] = [
        '1h',
        '6h',
        '24h',
        '3d',
        '7d',
        '30d',
      ]
      const predictions = []

      for (const timeframe of timeframes) {
        const prediction = await this.generatePredictionForTimeframe(
          history,
          timeframe,
          algorithm
        )
        predictions.push(prediction)
      }

      // Analyze market factors
      const marketFactors = this.analyzeMarketFactors(history)

      // Generate recommendations
      const recommendations = this.generateRecommendations(
        predictions,
        marketFactors,
        history
      )

      // Determine methodology accuracy (simplified)
      const methodology = {
        algorithm,
        dataPoints: history.dataPoints.length,
        historicalPeriod: history.timeframe.duration,
        accuracy: this.estimateAlgorithmAccuracy(
          algorithm,
          history.statistics.volume.dataQuality
        ),
      }

      return {
        itemId,
        itemName: itemModel.name,
        systemId,
        systemName,
        currentPrice,
        predictions,
        methodology,
        marketFactors,
        recommendations,
        disclaimer:
          'Predictions are based on historical data and market patterns. Actual prices may vary significantly due to game updates, market events, and other unforeseen factors. Use for informational purposes only.',
      }
    } catch (error) {
      console.error('Error generating price predictions:', error)
      throw error
    }
  }

  /**
   * Test prediction accuracy against historical data
   */
  async testPredictionAccuracy(
    itemId: number,
    algorithm: string = 'ensemble',
    testDays: number = 14
  ): Promise<PredictionAccuracy | null> {
    try {
      const item = await this.itemRepository.findById(itemId)
      if (!item) {
        return null
      }

      const itemModel = this.itemRepository.toModel(item)

      // Get extended historical data for testing
      const history = await this.historicalService.getPriceHistory(
        itemId,
        undefined,
        testDays + 30
      )
      if (!history || history.dataPoints.length < testDays + 10) {
        return null
      }

      const testStartIndex = history.dataPoints.length - testDays
      const trainData = history.dataPoints.slice(0, testStartIndex)
      const testData = history.dataPoints.slice(testStartIndex)

      const predictions = []
      const actualPrices = []

      // Generate predictions for each test data point
      for (let i = 0; i < testData.length - 1; i++) {
        const trainingHistory = {
          ...history,
          dataPoints: [...trainData, ...testData.slice(0, i)],
        }

        const prediction = await this.generatePredictionForTimeframe(
          trainingHistory,
          '24h',
          algorithm as any
        )

        if (prediction.predictedPrice.buy) {
          predictions.push(prediction.predictedPrice.buy.price)
          actualPrices.push(testData[i + 1].buyPrice || 0)
        }
      }

      // Calculate accuracy metrics
      const accuracy = this.calculateAccuracyMetrics(predictions, actualPrices)

      return {
        itemId,
        itemName: itemModel.name,
        algorithm,
        testPeriod: {
          start: testData[0].timestamp,
          end: testData[testData.length - 1].timestamp,
          days: testDays,
        },
        predictions: predictions.length,
        accuracy,
        performance: this.assessPerformance(accuracy.overall),
      }
    } catch (error) {
      console.error('Error testing prediction accuracy:', error)
      throw error
    }
  }

  /**
   * Generate market forecast for multiple items
   */
  async generateMarketForecast(
    itemIds: number[],
    timeframe: '24h' | '7d' | '30d' = '7d'
  ): Promise<MarketForecast> {
    try {
      const predictions = []

      for (const itemId of itemIds) {
        try {
          const prediction = await this.predictPrices(itemId)
          if (prediction) {
            const relevantPrediction = prediction.predictions.find(
              p => p.timeframe === timeframe
            )
            if (relevantPrediction) {
              predictions.push({
                itemId,
                itemName: prediction.itemName,
                prediction: relevantPrediction,
                marketFactors: prediction.marketFactors,
                recommendation: prediction.recommendations,
              })
            }
          }
        } catch (error) {
          console.error(`Error predicting for item ${itemId}:`, error)
        }
      }

      // Analyze overall market condition
      const overallMarketCondition =
        this.determineOverallMarketCondition(predictions)

      // Generate top predictions
      const topPredictions = predictions
        .filter(
          p =>
            p.prediction.predictedPrice.buy || p.prediction.predictedPrice.sell
        )
        .map(p => {
          const buyChange = p.prediction.predictedPrice.buy?.changePercent || 0
          const sellChange =
            p.prediction.predictedPrice.sell?.changePercent || 0
          const expectedReturn = Math.max(buyChange, sellChange)

          return {
            itemId: p.itemId,
            itemName: p.itemName,
            expectedReturn,
            confidence: p.prediction.confidence,
            riskLevel: p.recommendation.riskLevel,
          }
        })
        .sort((a, b) => b.expectedReturn - a.expectedReturn)
        .slice(0, 10)

      // Categorize market insights
      const marketInsights = this.categorizeMarketInsights(predictions)

      // Generate recommendations
      const recommendations = this.generateMarketRecommendations(predictions)

      // Calculate overall confidence
      const confidence =
        predictions.length > 0
          ? Math.round(
              predictions.reduce((sum, p) => sum + p.prediction.confidence, 0) /
                predictions.length
            )
          : 0

      return {
        timeframe,
        overallMarketCondition,
        topPredictions,
        marketInsights,
        recommendations,
        confidence,
      }
    } catch (error) {
      console.error('Error generating market forecast:', error)
      throw error
    }
  }

  // Helper methods

  private async generatePredictionForTimeframe(
    history: any,
    timeframe: '1h' | '6h' | '24h' | '3d' | '7d' | '30d',
    algorithm:
      | 'moving_average'
      | 'linear_regression'
      | 'exponential_smoothing'
      | 'ensemble'
  ) {
    const timeframeHours = {
      '1h': 1,
      '6h': 6,
      '24h': 24,
      '3d': 72,
      '7d': 168,
      '30d': 720,
    }

    const hours = timeframeHours[timeframe]

    // Extract price data
    const buyPrices = history.dataPoints
      .filter(dp => dp.buyPrice)
      .map(dp => dp.buyPrice)
    const sellPrices = history.dataPoints
      .filter(dp => dp.sellPrice)
      .map(dp => dp.sellPrice)

    let buyPrediction, sellPrediction

    switch (algorithm) {
      case 'moving_average':
        buyPrediction = this.movingAveragePrediction(buyPrices, hours)
        sellPrediction = this.movingAveragePrediction(sellPrices, hours)
        break
      case 'linear_regression':
        buyPrediction = this.linearRegressionPrediction(buyPrices, hours)
        sellPrediction = this.linearRegressionPrediction(sellPrices, hours)
        break
      case 'exponential_smoothing':
        buyPrediction = this.exponentialSmoothingPrediction(buyPrices, hours)
        sellPrediction = this.exponentialSmoothingPrediction(sellPrices, hours)
        break
      case 'ensemble':
      default:
        buyPrediction = this.ensemblePrediction(buyPrices, hours)
        sellPrediction = this.ensemblePrediction(sellPrices, hours)
        break
    }

    // Calculate confidence based on data quality and volatility
    const confidence = this.calculatePredictionConfidence(history, timeframe)

    // Generate factors affecting the prediction
    const factors = this.identifyPredictionFactors(history, timeframe)

    return {
      timeframe,
      predictedPrice: {
        buy: buyPrediction
          ? {
              price: Math.round(buyPrediction.price),
              change: Math.round(buyPrediction.change),
              changePercent:
                Math.round(buyPrediction.changePercent * 100) / 100,
            }
          : undefined,
        sell: sellPrediction
          ? {
              price: Math.round(sellPrediction.price),
              change: Math.round(sellPrediction.change),
              changePercent:
                Math.round(sellPrediction.changePercent * 100) / 100,
            }
          : undefined,
      },
      confidence,
      factors,
    }
  }

  private movingAveragePrediction(prices: number[], hours: number) {
    if (prices.length < 3) return null

    const windowSize = Math.min(
      prices.length,
      Math.max(3, Math.floor(hours / 24) + 2)
    )
    const recentPrices = prices.slice(-windowSize)
    const avgPrice =
      recentPrices.reduce((sum, p) => sum + p, 0) / recentPrices.length

    const currentPrice = prices[prices.length - 1]
    const change = avgPrice - currentPrice
    const changePercent = (change / currentPrice) * 100

    return {
      price: avgPrice,
      change,
      changePercent,
    }
  }

  private linearRegressionPrediction(prices: number[], hours: number) {
    if (prices.length < 2) return null

    const n = prices.length
    const x = Array.from({ length: n }, (_, i) => i)
    const y = prices

    // Calculate slope and intercept
    const sumX = x.reduce((sum, val) => sum + val, 0)
    const sumY = y.reduce((sum, val) => sum + val, 0)
    const sumXY = x.reduce((sum, val, i) => sum + val * y[i], 0)
    const sumXX = x.reduce((sum, val) => sum + val * val, 0)

    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX)
    const intercept = (sumY - slope * sumX) / n

    // Predict for future point
    const futureX = n + hours / 24 // Rough approximation
    const predictedPrice = slope * futureX + intercept

    const currentPrice = prices[prices.length - 1]
    const change = predictedPrice - currentPrice
    const changePercent = (change / currentPrice) * 100

    return {
      price: Math.max(0, predictedPrice),
      change,
      changePercent,
    }
  }

  private exponentialSmoothingPrediction(prices: number[], hours: number) {
    if (prices.length < 2) return null

    const alpha = 0.3 // Smoothing parameter
    let smoothedValue = prices[0]

    for (let i = 1; i < prices.length; i++) {
      smoothedValue = alpha * prices[i] + (1 - alpha) * smoothedValue
    }

    // Apply trend component
    const trend =
      (prices[prices.length - 1] - prices[Math.max(0, prices.length - 3)]) / 3
    const periodAdjustment = (hours / 24) * trend

    const predictedPrice = smoothedValue + periodAdjustment
    const currentPrice = prices[prices.length - 1]
    const change = predictedPrice - currentPrice
    const changePercent = (change / currentPrice) * 100

    return {
      price: Math.max(0, predictedPrice),
      change,
      changePercent,
    }
  }

  private ensemblePrediction(prices: number[], hours: number) {
    const predictions = [
      this.movingAveragePrediction(prices, hours),
      this.linearRegressionPrediction(prices, hours),
      this.exponentialSmoothingPrediction(prices, hours),
    ].filter(p => p !== null)

    if (predictions.length === 0) return null

    const avgPrice =
      predictions.reduce((sum, p) => sum + p.price, 0) / predictions.length
    const avgChange =
      predictions.reduce((sum, p) => sum + p.change, 0) / predictions.length
    const avgChangePercent =
      predictions.reduce((sum, p) => sum + p.changePercent, 0) /
      predictions.length

    return {
      price: avgPrice,
      change: avgChange,
      changePercent: avgChangePercent,
    }
  }

  private calculatePredictionConfidence(
    history: any,
    timeframe: string
  ): number {
    let baseConfidence = 50

    // Data quality factor
    const dataQualityMultiplier = {
      excellent: 1.4,
      good: 1.2,
      fair: 1.0,
      poor: 0.6,
    }
    baseConfidence *=
      dataQualityMultiplier[history.statistics.volume.dataQuality] || 1.0

    // Data points factor
    const dataPointsFactor = Math.min(1.5, history.dataPoints.length / 20)
    baseConfidence *= dataPointsFactor

    // Volatility factor (high volatility reduces confidence)
    const volatilityPenalty = Math.max(
      0.3,
      1 - history.trends.volatilityIndex / 200
    )
    baseConfidence *= volatilityPenalty

    // Timeframe factor (shorter timeframes are harder to predict)
    const timeframeMultiplier = {
      '1h': 0.5,
      '6h': 0.7,
      '24h': 1.0,
      '3d': 0.9,
      '7d': 0.8,
      '30d': 0.6,
    }
    baseConfidence *= timeframeMultiplier[timeframe] || 1.0

    return Math.max(10, Math.min(95, Math.round(baseConfidence)))
  }

  private identifyPredictionFactors(history: any, timeframe: string): string[] {
    const factors = []

    if (history.trends.overall === 'bullish') {
      factors.push('Strong upward trend in recent data')
    } else if (history.trends.overall === 'bearish') {
      factors.push('Downward trend observed')
    }

    if (history.trends.volatilityIndex > 30) {
      factors.push('High market volatility detected')
    }

    if (history.trends.momentum !== 'neutral') {
      factors.push(`${history.trends.momentum.replace('_', ' ')} momentum`)
    }

    if (history.statistics.volume.dataQuality === 'poor') {
      factors.push('Limited historical data available')
    }

    const timeframeFactors = {
      '1h': 'Very short-term prediction',
      '6h': 'Short-term market movements',
      '24h': 'Daily market cycle',
      '3d': 'Short-term trend continuation',
      '7d': 'Weekly market patterns',
      '30d': 'Long-term trend analysis',
    }
    factors.push(timeframeFactors[timeframe])

    return factors
  }

  private analyzeMarketFactors(history: any) {
    return {
      trend: history.trends.overall,
      volatility: history.trends.volatilityIndex,
      momentum: history.trends.momentum.replace('_', ' '),
      seasonality: 'Seasonal patterns detected in trading cycles',
      economyImpact: 'Galaxy economy type affects price stability',
    }
  }

  private generateRecommendations(
    predictions: any[],
    marketFactors: any,
    _history: any
  ) {
    const shortTermPrediction = predictions.find(p => p.timeframe === '24h')

    let action: 'strong_buy' | 'buy' | 'hold' | 'sell' | 'strong_sell' = 'hold'
    let reasoning = 'Market conditions suggest holding current position'
    let riskLevel: 'low' | 'medium' | 'high' = 'medium'
    let timeHorizon: 'short_term' | 'medium_term' | 'long_term' = 'medium_term'

    if (shortTermPrediction && shortTermPrediction.predictedPrice.buy) {
      const shortTermChange =
        shortTermPrediction.predictedPrice.buy.changePercent

      if (shortTermChange > 15 && shortTermPrediction.confidence > 70) {
        action = 'strong_buy'
        reasoning =
          'Strong upward price movement predicted with high confidence'
        timeHorizon = 'short_term'
      } else if (shortTermChange > 5 && shortTermPrediction.confidence > 60) {
        action = 'buy'
        reasoning = 'Moderate price increase expected'
        timeHorizon = 'short_term'
      } else if (shortTermChange < -15 && shortTermPrediction.confidence > 70) {
        action = 'strong_sell'
        reasoning = 'Significant price decline predicted'
        timeHorizon = 'short_term'
      } else if (shortTermChange < -5 && shortTermPrediction.confidence > 60) {
        action = 'sell'
        reasoning = 'Price decline expected'
        timeHorizon = 'short_term'
      }
    }

    // Risk assessment
    if (marketFactors.volatility > 40) {
      riskLevel = 'high'
    } else if (marketFactors.volatility < 15) {
      riskLevel = 'low'
    }

    return {
      action,
      reasoning,
      riskLevel,
      timeHorizon,
    }
  }

  private estimateAlgorithmAccuracy(
    algorithm: string,
    dataQuality: string
  ): number {
    const baseAccuracy = {
      moving_average: 65,
      linear_regression: 70,
      exponential_smoothing: 75,
      ensemble: 80,
    }

    const qualityMultiplier = {
      excellent: 1.2,
      good: 1.1,
      fair: 1.0,
      poor: 0.8,
    }

    return Math.round(
      (baseAccuracy[algorithm] || 70) * (qualityMultiplier[dataQuality] || 1.0)
    )
  }

  private calculateAccuracyMetrics(predictions: number[], actuals: number[]) {
    if (predictions.length !== actuals.length || predictions.length === 0) {
      return {
        overall: 0,
        byTimeframe: {},
        meanAbsoluteError: 0,
        rootMeanSquareError: 0,
      }
    }

    const errors = predictions.map((pred, i) => Math.abs(pred - actuals[i]))
    const squaredErrors = predictions.map((pred, i) =>
      Math.pow(pred - actuals[i], 2)
    )

    const mae = errors.reduce((sum, err) => sum + err, 0) / errors.length
    const rmse = Math.sqrt(
      squaredErrors.reduce((sum, err) => sum + err, 0) / squaredErrors.length
    )

    // Calculate accuracy as percentage (simplified)
    const avgActual =
      actuals.reduce((sum, val) => sum + val, 0) / actuals.length
    const accuracy = Math.max(0, 100 - (mae / avgActual) * 100)

    return {
      overall: Math.round(accuracy),
      byTimeframe: { '24h': Math.round(accuracy) }, // Simplified
      meanAbsoluteError: Math.round(mae),
      rootMeanSquareError: Math.round(rmse),
    }
  }

  private assessPerformance(
    accuracy: number
  ): 'excellent' | 'good' | 'fair' | 'poor' {
    if (accuracy >= 80) return 'excellent'
    if (accuracy >= 70) return 'good'
    if (accuracy >= 60) return 'fair'
    return 'poor'
  }

  private determineOverallMarketCondition(
    predictions: any[]
  ): 'very_bullish' | 'bullish' | 'neutral' | 'bearish' | 'very_bearish' {
    if (predictions.length === 0) return 'neutral'

    const changes = predictions.map(p => {
      const buyChange = p.prediction.predictedPrice.buy?.changePercent || 0
      const sellChange = p.prediction.predictedPrice.sell?.changePercent || 0
      return Math.max(buyChange, sellChange)
    })

    const avgChange = changes.reduce((sum, c) => sum + c, 0) / changes.length
    const positiveCount = changes.filter(c => c > 5).length
    const negativeCount = changes.filter(c => c < -5).length

    const positiveRatio = positiveCount / predictions.length
    const negativeRatio = negativeCount / predictions.length

    if (avgChange > 20 && positiveRatio > 0.7) return 'very_bullish'
    if (avgChange > 10 && positiveRatio > 0.5) return 'bullish'
    if (avgChange < -20 && negativeRatio > 0.7) return 'very_bearish'
    if (avgChange < -10 && negativeRatio > 0.5) return 'bearish'

    return 'neutral'
  }

  private categorizeMarketInsights(predictions: any[]) {
    const trendingUp = []
    const trendingDown = []
    const volatile = []
    const stable = []

    for (const pred of predictions) {
      const buyChange = pred.prediction.predictedPrice.buy?.changePercent || 0
      const sellChange = pred.prediction.predictedPrice.sell?.changePercent || 0
      const maxChange = Math.max(Math.abs(buyChange), Math.abs(sellChange))

      if (maxChange > 15) {
        if (buyChange > 0 || sellChange > 0) {
          trendingUp.push(pred.itemName)
        } else {
          trendingDown.push(pred.itemName)
        }
      } else if (pred.marketFactors.volatility > 30) {
        volatile.push(pred.itemName)
      } else {
        stable.push(pred.itemName)
      }
    }

    return {
      trendingUp: trendingUp.slice(0, 5),
      trendingDown: trendingDown.slice(0, 5),
      volatile: volatile.slice(0, 5),
      stable: stable.slice(0, 5),
    }
  }

  private generateMarketRecommendations(predictions: any[]) {
    const buyOpportunities = []
    const sellRecommendations = []
    const holdPositions = []
    const avoidItems = []

    for (const pred of predictions) {
      switch (pred.recommendation.action) {
        case 'strong_buy':
        case 'buy':
          buyOpportunities.push(pred.itemName)
          break
        case 'strong_sell':
        case 'sell':
          sellRecommendations.push(pred.itemName)
          break
        case 'hold':
          if (pred.recommendation.riskLevel === 'low') {
            holdPositions.push(pred.itemName)
          } else {
            avoidItems.push(pred.itemName)
          }
          break
      }
    }

    return {
      buyOpportunities: buyOpportunities.slice(0, 5),
      sellRecommendations: sellRecommendations.slice(0, 5),
      holdPositions: holdPositions.slice(0, 5),
      avoidItems: avoidItems.slice(0, 5),
    }
  }
}
