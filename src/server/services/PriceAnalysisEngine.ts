import { PriceRepository } from '../repositories/PriceRepository'
import { ItemRepository } from '../repositories/ItemRepository'
import { SystemRepository } from '../repositories/SystemRepository'
import { StationType, SupplyDemandLevel } from '../db/schema'

export interface ProfitMarginCalculation {
  itemId: number
  itemName: string
  buyPrice: number
  sellPrice: number
  profitPerUnit: number
  profitMargin: number
  profitMarginCategory: 'excellent' | 'good' | 'fair' | 'poor' | 'unprofitable'
  totalProfit: number
  maxQuantity: number
  buySystem: { id: number; name: string; economyType: string }
  sellSystem: { id: number; name: string; economyType: string }
  distance?: number
  reliability: number
}

export interface PriceTrend {
  itemId: number
  systemId?: number
  timeframe: '1h' | '24h' | '7d' | '30d'
  trend: 'rising' | 'falling' | 'stable' | 'volatile'
  trendStrength: number // 0-100
  averagePrice: number
  priceChange: number
  percentageChange: number
  dataPoints: number
  reliability: number
}

export interface MarketVolatility {
  itemId: number
  systemId?: number
  volatilityScore: number // 0-100, higher = more volatile
  priceStabilityIndex: number // 0-100, higher = more stable
  standardDeviation: number
  coefficientOfVariation: number
  priceRange: { min: number; max: number; spread: number }
  averagePrice: number
  marketCondition: 'stable' | 'moderate' | 'volatile' | 'highly_volatile'
  recommendation: string
}

export interface SystemPriceComparison {
  itemId: number
  itemName: string
  systems: Array<{
    systemId: number
    systemName: string
    economyType: string
    buyPrice?: number
    sellPrice?: number
    spread?: number
    supplyLevel?: SupplyDemandLevel
    demandLevel?: SupplyDemandLevel
    lastUpdated: Date
    reliability: number
    stationType: StationType
  }>
  bestBuyOption: {
    systemId: number
    systemName: string
    price: number
    savings: number
  } | null
  bestSellOption: {
    systemId: number
    systemName: string
    price: number
    profit: number
  } | null
  priceSpread: {
    min: number
    max: number
    range: number
    averageSpread: number
  }
}

export interface BestPriceFinderResult {
  item: { id: number; name: string; category: string }
  bestBuyPrices: Array<{
    systemId: number
    systemName: string
    price: number
    quantity?: number
    reliability: number
    lastUpdated: Date
    economyType: string
    stationType: StationType
  }>
  bestSellPrices: Array<{
    systemId: number
    systemName: string
    price: number
    demandLevel?: SupplyDemandLevel
    reliability: number
    lastUpdated: Date
    economyType: string
    stationType: StationType
  }>
  profitOpportunity?: {
    maxProfit: number
    profitMargin: number
    buyFrom: string
    sellTo: string
    distance?: number
  }
}

export class PriceAnalysisEngine {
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
   * Calculate comprehensive profit margins for trade opportunities
   */
  async calculateProfitMargins(
    itemId?: number,
    minProfitMargin: number = 10,
    maxDistance?: number,
    limit: number = 50
  ): Promise<ProfitMarginCalculation[]> {
    try {
      const opportunities = await this.priceRepository.findTradeOpportunities(
        maxDistance,
        minProfitMargin,
        limit
      )

      const calculations: ProfitMarginCalculation[] = []

      for (const opportunity of opportunities) {
        const profitMargin = opportunity.profitMargin
        let profitMarginCategory: ProfitMarginCalculation['profitMarginCategory'] =
          'unprofitable'

        if (profitMargin >= 50) profitMarginCategory = 'excellent'
        else if (profitMargin >= 25) profitMarginCategory = 'good'
        else if (profitMargin >= 15) profitMarginCategory = 'fair'
        else if (profitMargin > 0) profitMarginCategory = 'poor'

        // Calculate total profit based on available quantity
        const maxQuantity = opportunity.buyQuantity || 1000 // Default cargo capacity
        const totalProfit = opportunity.profitPerUnit * maxQuantity

        calculations.push({
          itemId: opportunity.item.id,
          itemName: opportunity.item.name,
          buyPrice: opportunity.buyPrice,
          sellPrice: opportunity.sellPrice,
          profitPerUnit: opportunity.profitPerUnit,
          profitMargin: profitMargin,
          profitMarginCategory,
          totalProfit,
          maxQuantity,
          buySystem: opportunity.buySystem,
          sellSystem: opportunity.sellSystem,
          distance: opportunity.distance,
          reliability: opportunity.reliability,
        })
      }

      return calculations.sort((a, b) => b.profitMargin - a.profitMargin)
    } catch (error) {
      console.error('Error calculating profit margins:', error)
      throw error
    }
  }

  /**
   * Analyze price trends over time
   */
  async analyzePriceTrends(
    itemId: number,
    systemId?: number,
    timeframe: PriceTrend['timeframe'] = '24h'
  ): Promise<PriceTrend | null> {
    try {
      const timeframes = {
        '1h': 1,
        '24h': 24,
        '7d': 168,
        '30d': 720,
      }

      const hoursBack = timeframes[timeframe]
      const searchOptions = {
        itemId,
        systemId,
        maxAgeHours: hoursBack,
        isActive: true,
      }

      const result = await this.priceRepository.searchPrices(
        searchOptions,
        { sortBy: 'observedAt', sortOrder: 'asc' },
        { limit: 1000 }
      )

      if (result.data.length < 2) {
        return null // Need at least 2 data points for trend analysis
      }

      const prices = result.data
        .map(p => ({
          price: p.buyPrice || p.sellPrice || 0,
          timestamp: new Date(p.observedAt).getTime(),
        }))
        .filter(p => p.price > 0)

      if (prices.length < 2) {
        return null
      }

      // Calculate trend using linear regression
      const n = prices.length
      const sumY = prices.reduce((sum, p) => sum + p.price, 0)
      const averagePrice = sumY / n

      const firstPrice = prices[0].price
      const lastPrice = prices[prices.length - 1].price
      const priceChange = lastPrice - firstPrice
      const percentageChange = (priceChange / firstPrice) * 100

      // Determine trend direction and strength
      let trend: PriceTrend['trend'] = 'stable'
      let trendStrength = 0

      if (Math.abs(percentageChange) > 20) trend = 'volatile'
      else if (percentageChange > 5) trend = 'rising'
      else if (percentageChange < -5) trend = 'falling'

      trendStrength = Math.min(100, Math.abs(percentageChange) * 2)

      // Calculate reliability based on data points and age
      const avgAge =
        prices.reduce((sum, p) => {
          return sum + (Date.now() - p.timestamp)
        }, 0) / prices.length
      const ageHours = avgAge / (1000 * 60 * 60)
      const reliability = Math.max(20, 100 - (ageHours / 24) * 10)

      return {
        itemId,
        systemId,
        timeframe,
        trend,
        trendStrength: Math.round(trendStrength),
        averagePrice: Math.round(averagePrice),
        priceChange: Math.round(priceChange),
        percentageChange: Math.round(percentageChange * 100) / 100,
        dataPoints: prices.length,
        reliability: Math.round(reliability),
      }
    } catch (error) {
      console.error('Error analyzing price trends:', error)
      throw error
    }
  }

  /**
   * Calculate market volatility indicators
   */
  async calculateMarketVolatility(
    itemId: number,
    systemId?: number,
    timeframe: number = 168 // 7 days in hours
  ): Promise<MarketVolatility | null> {
    try {
      const searchOptions = {
        itemId,
        systemId,
        maxAgeHours: timeframe,
        isActive: true,
      }

      const result = await this.priceRepository.searchPrices(
        searchOptions,
        { sortBy: 'observedAt', sortOrder: 'asc' },
        { limit: 1000 }
      )

      if (result.data.length < 3) {
        return null // Need at least 3 data points for volatility analysis
      }

      const prices = result.data
        .map(p => p.buyPrice || p.sellPrice || 0)
        .filter(p => p > 0)

      if (prices.length < 3) {
        return null
      }

      // Calculate statistical measures
      const averagePrice = prices.reduce((sum, p) => sum + p, 0) / prices.length
      const variance =
        prices.reduce((sum, p) => sum + Math.pow(p - averagePrice, 2), 0) /
        prices.length
      const standardDeviation = Math.sqrt(variance)
      const coefficientOfVariation = (standardDeviation / averagePrice) * 100

      const minPrice = Math.min(...prices)
      const maxPrice = Math.max(...prices)
      const priceSpread = maxPrice - minPrice

      // Calculate volatility score (0-100)
      const volatilityScore = Math.min(100, coefficientOfVariation * 2)
      const priceStabilityIndex = Math.max(0, 100 - volatilityScore)

      // Determine market condition
      let marketCondition: MarketVolatility['marketCondition'] = 'stable'
      if (coefficientOfVariation > 30) marketCondition = 'highly_volatile'
      else if (coefficientOfVariation > 20) marketCondition = 'volatile'
      else if (coefficientOfVariation > 10) marketCondition = 'moderate'

      // Generate recommendation
      let recommendation =
        'Market conditions are stable - normal trading expected.'
      if (marketCondition === 'highly_volatile') {
        recommendation =
          'High volatility detected - expect significant price swings. Use caution.'
      } else if (marketCondition === 'volatile') {
        recommendation =
          'Moderate volatility - prices may fluctuate. Monitor closely.'
      }

      return {
        itemId,
        systemId,
        volatilityScore: Math.round(volatilityScore),
        priceStabilityIndex: Math.round(priceStabilityIndex),
        standardDeviation: Math.round(standardDeviation),
        coefficientOfVariation: Math.round(coefficientOfVariation * 100) / 100,
        priceRange: {
          min: minPrice,
          max: maxPrice,
          spread: priceSpread,
        },
        averagePrice: Math.round(averagePrice),
        marketCondition,
        recommendation,
      }
    } catch (error) {
      console.error('Error calculating market volatility:', error)
      throw error
    }
  }

  /**
   * Compare prices across multiple systems
   */
  async comparePricesAcrossSystems(
    itemId: number
  ): Promise<SystemPriceComparison | null> {
    try {
      const item = await this.itemRepository.findById(itemId)
      if (!item) {
        return null
      }

      const pricesWithDetails = await this.priceRepository.findWithDetails({
        itemId,
      })

      if (pricesWithDetails.length === 0) {
        return null
      }

      const systemsMap = new Map<number, any>()

      // Group prices by system
      pricesWithDetails.forEach(({ price, system }) => {
        if (!systemsMap.has(system.id)) {
          systemsMap.set(system.id, {
            systemId: system.id,
            systemName: system.name,
            economyType: system.economyType,
            prices: [],
          })
        }

        systemsMap.get(system.id).prices.push({
          buyPrice: price.buyPrice,
          sellPrice: price.sellPrice,
          spread:
            price.sellPrice && price.buyPrice
              ? price.sellPrice - price.buyPrice
              : undefined,
          supplyLevel: price.supplyLevel,
          demandLevel: price.demandLevel,
          lastUpdated: price.observedAt,
          reliability: price.reliability,
          stationType: price.stationType,
        })
      })

      // Process system data
      const systems = Array.from(systemsMap.values()).map(systemData => {
        const prices = systemData.prices
        const avgBuyPrice = prices
          .filter(p => p.buyPrice)
          .reduce((sum, p, _, arr) => sum + p.buyPrice / arr.length, 0)
        const avgSellPrice = prices
          .filter(p => p.sellPrice)
          .reduce((sum, p, _, arr) => sum + p.sellPrice / arr.length, 0)
        const avgSpread = prices
          .filter(p => p.spread)
          .reduce((sum, p, _, arr) => sum + p.spread / arr.length, 0)
        const avgReliability = prices.reduce(
          (sum, p, _, arr) => sum + p.reliability / arr.length,
          0
        )
        const latestPrice = prices.reduce((latest, p) =>
          new Date(p.lastUpdated) > new Date(latest.lastUpdated) ? p : latest
        )

        return {
          systemId: systemData.systemId,
          systemName: systemData.systemName,
          economyType: systemData.economyType,
          buyPrice: avgBuyPrice > 0 ? Math.round(avgBuyPrice) : undefined,
          sellPrice: avgSellPrice > 0 ? Math.round(avgSellPrice) : undefined,
          spread: avgSpread > 0 ? Math.round(avgSpread) : undefined,
          supplyLevel: latestPrice.supplyLevel,
          demandLevel: latestPrice.demandLevel,
          lastUpdated: latestPrice.lastUpdated,
          reliability: Math.round(avgReliability),
          stationType: latestPrice.stationType,
        }
      })

      // Find best options
      const systemsWithBuyPrices = systems.filter(s => s.buyPrice)
      const systemsWithSellPrices = systems.filter(s => s.sellPrice)

      const bestBuyOption =
        systemsWithBuyPrices.length > 0
          ? systemsWithBuyPrices.reduce((best, current) =>
              current.buyPrice! < best.buyPrice! ? current : best
            )
          : null

      const bestSellOption =
        systemsWithSellPrices.length > 0
          ? systemsWithSellPrices.reduce((best, current) =>
              current.sellPrice! > best.sellPrice! ? current : best
            )
          : null

      // Calculate price spreads
      const allBuyPrices = systemsWithBuyPrices.map(s => s.buyPrice!)
      const allSellPrices = systemsWithSellPrices.map(s => s.sellPrice!)
      const allSpreads = systems.filter(s => s.spread).map(s => s.spread!)

      const priceSpread = {
        min: allBuyPrices.length > 0 ? Math.min(...allBuyPrices) : 0,
        max: allSellPrices.length > 0 ? Math.max(...allSellPrices) : 0,
        range:
          allSellPrices.length > 0 && allBuyPrices.length > 0
            ? Math.max(...allSellPrices) - Math.min(...allBuyPrices)
            : 0,
        averageSpread:
          allSpreads.length > 0
            ? Math.round(
                allSpreads.reduce((sum, s) => sum + s, 0) / allSpreads.length
              )
            : 0,
      }

      return {
        itemId,
        itemName: itemModel.name,
        systems,
        bestBuyOption: bestBuyOption
          ? {
              systemId: bestBuyOption.systemId,
              systemName: bestBuyOption.systemName,
              price: bestBuyOption.buyPrice!,
              savings:
                systemsWithBuyPrices.length > 1
                  ? systemsWithBuyPrices
                      .filter(s => s.systemId !== bestBuyOption.systemId)
                      .reduce(
                        (max, s) =>
                          Math.max(max, s.buyPrice! - bestBuyOption.buyPrice!),
                        0
                      )
                  : 0,
            }
          : null,
        bestSellOption: bestSellOption
          ? {
              systemId: bestSellOption.systemId,
              systemName: bestSellOption.systemName,
              price: bestSellOption.sellPrice!,
              profit:
                systemsWithSellPrices.length > 1
                  ? bestSellOption.sellPrice! -
                    systemsWithSellPrices
                      .filter(s => s.systemId !== bestSellOption.systemId)
                      .reduce(
                        (min, s) => Math.min(min, s.sellPrice!),
                        Number.MAX_VALUE
                      )
                  : 0,
            }
          : null,
        priceSpread,
      }
    } catch (error) {
      console.error('Error comparing prices across systems:', error)
      throw error
    }
  }

  /**
   * Find best buy and sell prices for an item
   */
  async findBestPrices(
    itemId: number,
    limit: number = 10
  ): Promise<BestPriceFinderResult | null> {
    try {
      const item = await this.itemRepository.findById(itemId)
      if (!item) {
        return null
      }

      const [bestBuyPrices, bestSellPrices] = await Promise.all([
        this.priceRepository.findBestBuyPrices(itemId, limit),
        this.priceRepository.findBestSellPrices(itemId, limit),
      ])

      const [buyPricesWithDetails, sellPricesWithDetails] = await Promise.all([
        Promise.all(
          bestBuyPrices.map(async price => {
            const system = await this.systemRepository.findById(price.systemId)
            return { price, system }
          })
        ),
        Promise.all(
          bestSellPrices.map(async price => {
            const system = await this.systemRepository.findById(price.systemId)
            return { price, system }
          })
        ),
      ])

      const itemModel = this.itemRepository.toModel(item)

      const bestBuyResults = buyPricesWithDetails
        .filter(({ system }) => system !== null)
        .map(({ price, system }) => {
          const systemModel = this.systemRepository.toModel(system!)
          return {
            systemId: price.systemId,
            systemName: systemModel.name,
            price: price.buyPrice!,
            quantity: price.quantityAvailable,
            reliability: price.reliability,
            lastUpdated: price.observedAt,
            economyType: systemModel.economyType,
            stationType: price.stationType,
          }
        })

      const bestSellResults = sellPricesWithDetails
        .filter(({ system }) => system !== null)
        .map(({ price, system }) => {
          const systemModel = this.systemRepository.toModel(system!)
          return {
            systemId: price.systemId,
            systemName: systemModel.name,
            price: price.sellPrice!,
            demandLevel: price.demandLevel,
            reliability: price.reliability,
            lastUpdated: price.observedAt,
            economyType: systemModel.economyType,
            stationType: price.stationType,
          }
        })

      // Calculate profit opportunity
      let profitOpportunity: BestPriceFinderResult['profitOpportunity']
      if (bestBuyResults.length > 0 && bestSellResults.length > 0) {
        const bestBuy = bestBuyResults[0]
        const bestSell = bestSellResults[0]
        const profit = bestSell.price - bestBuy.price
        const profitMargin = (profit / bestBuy.price) * 100

        if (profit > 0) {
          // Calculate distance if coordinates are available
          const buySystem = await this.systemRepository.findById(
            bestBuy.systemId
          )
          const sellSystem = await this.systemRepository.findById(
            bestSell.systemId
          )

          let distance: number | undefined
          if (buySystem && sellSystem) {
            const buyCoords =
              buySystem.galacticCoordX !== null
                ? {
                    x: buySystem.galacticCoordX,
                    y: buySystem.galacticCoordY!,
                    z: buySystem.galacticCoordZ!,
                  }
                : null

            const sellCoords =
              sellSystem.galacticCoordX !== null
                ? {
                    x: sellSystem.galacticCoordX,
                    y: sellSystem.galacticCoordY!,
                    z: sellSystem.galacticCoordZ!,
                  }
                : null

            if (buyCoords && sellCoords) {
              distance = Math.sqrt(
                Math.pow(sellCoords.x - buyCoords.x, 2) +
                  Math.pow(sellCoords.y - buyCoords.y, 2) +
                  Math.pow(sellCoords.z - buyCoords.z, 2)
              )
            }
          }

          profitOpportunity = {
            maxProfit: profit,
            profitMargin: Math.round(profitMargin * 100) / 100,
            buyFrom: bestBuy.systemName,
            sellTo: bestSell.systemName,
            distance: distance ? Math.round(distance * 100) / 100 : undefined,
          }
        }
      }

      return {
        item: {
          id: itemModel.id!,
          name: itemModel.name,
          category: itemModel.category,
        },
        bestBuyPrices: bestBuyResults,
        bestSellPrices: bestSellResults,
        profitOpportunity,
      }
    } catch (error) {
      console.error('Error finding best prices:', error)
      throw error
    }
  }
}
