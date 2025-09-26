import { Price } from '../models/Price'
import { PriceWithRelations } from '../services/RelationshipService'
import {
  PriceResponse,
  PriceWithDetailsResponse,
  PriceStatsResponse,
  TradeOpportunityResponse,
  TradeAnalysisResponse,
  MarketOverviewResponse,
  CreatePriceRequest,
  UpdatePriceRequest,
  PriceValidationResponse,
} from '../dto/PriceDto'
export class PriceSerializer {
  /**
   * Convert Price model to response DTO
   */
  static toResponse(price: Price): PriceResponse {
    const supplyDemandInfo = price.getSupplyDemandInfo()
    const recommendation = price.getRecommendation()
    const qualityScore = price.getDataQualityScore()

    return {
      id: price.id!,
      itemId: price.itemId,
      systemId: price.systemId,
      prices: {
        buy: price.buyPrice,
        sell: price.sellPrice,
      },
      station: {
        type: price.stationType,
        typeDescription: this.getStationTypeDescription(price.stationType),
      },
      market: {
        supply: supplyDemandInfo.supply,
        demand: supplyDemandInfo.demand,
        marketCondition: supplyDemandInfo.marketCondition,
      },
      quantity: {
        available: price.quantityAvailable,
        unlimited: price.quantityAvailable === undefined,
      },
      quality: {
        score: qualityScore,
        source: price.dataSource,
        reliability: price.reliability,
        reportedBy: price.reportedBy,
        isFresh: price.isFresh(),
        observedAt: price.observedAt.toISOString(),
        expiresAt: price.expiresAt?.toISOString(),
      },
      profit: {
        margin: price.profitMargin,
        perUnit: price.profitPerUnit,
      },
      recommendation: {
        action: recommendation.action,
        reason: recommendation.reason,
        confidence: recommendation.confidence,
      },
      metadata: {
        priceModifier: price.priceModifierUsed,
        tierEffect: price.tierEffectApplied,
        notes: price.notes,
        isActive: price.isActive,
        createdAt: price.createdAt?.toISOString(),
        updatedAt: price.updatedAt?.toISOString(),
      },
    }
  }

  /**
   * Convert PriceWithRelations to detailed response DTO
   */
  static toWithDetailsResponse(
    priceWithRelations: PriceWithRelations
  ): PriceWithDetailsResponse {
    const baseResponse = this.toResponse(priceWithRelations)

    const coordinateString = (() => {
      if (!priceWithRelations.system) {
        return null
      }

      const coordinates = priceWithRelations.system.getAllCoordinates()

      if (coordinates.signalBooster) {
        return coordinates.signalBooster
      }

      if (coordinates.portal) {
        return coordinates.portal
      }

      if (coordinates.galactic) {
        const { x, y, z } = coordinates.galactic
        return `${x}, ${y}, ${z}`
      }

      return null
    })()

    return {
      price: baseResponse,
      item: priceWithRelations.item
        ? {
            id: priceWithRelations.item.id!,
            name: priceWithRelations.item.name,
            category: priceWithRelations.item.category,
            rarityTier: priceWithRelations.item.rarityTier,
          }
        : {
            id: priceWithRelations.itemId,
            name: 'Unknown Item',
            category: 'Unknown',
            rarityTier: 1,
          },
      system: priceWithRelations.system
        ? {
            id: priceWithRelations.system.id!,
            name: priceWithRelations.system.name,
            economyType: priceWithRelations.system.economyType,
            galaxy: priceWithRelations.system.galaxy,
            coordinates: coordinateString,
          }
        : {
            id: priceWithRelations.systemId,
            name: 'Unknown System',
            economyType: 'Trading',
            galaxy: 'Unknown',
            coordinates: null,
          },
    }
  }

  /**
   * Convert multiple Prices to response DTOs
   */
  static toResponseArray(prices: Price[]): PriceResponse[] {
    return prices.map(price => this.toResponse(price))
  }

  /**
   * Convert create request DTO to Price model data
   */
  static fromCreateRequest(
    dto: CreatePriceRequest
  ): Parameters<typeof Price.create>[0] {
    return {
      itemId: dto.itemId,
      systemId: dto.systemId,
      buyPrice: dto.buyPrice,
      sellPrice: dto.sellPrice,
      stationType: dto.stationType,
      supplyLevel: dto.supplyLevel,
      demandLevel: dto.demandLevel,
      quantityAvailable: dto.quantityAvailable,
      dataSource: dto.dataSource,
      reliability: dto.reliability,
      reportedBy: dto.reportedBy,
      observedAt: dto.observedAt ? new Date(dto.observedAt) : new Date(),
      expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : undefined,
      notes: dto.notes,
      isActive: true,
    }
  }

  /**
   * Convert update request DTO to partial Price model data
   */
  static fromUpdateRequest(
    dto: UpdatePriceRequest
  ): Partial<Parameters<typeof Price.create>[0]> {
    const update: Partial<Parameters<typeof Price.create>[0]> = {}

    if (dto.buyPrice !== undefined) update.buyPrice = dto.buyPrice
    if (dto.sellPrice !== undefined) update.sellPrice = dto.sellPrice
    if (dto.stationType !== undefined) update.stationType = dto.stationType
    if (dto.supplyLevel !== undefined) update.supplyLevel = dto.supplyLevel
    if (dto.demandLevel !== undefined) update.demandLevel = dto.demandLevel
    if (dto.quantityAvailable !== undefined)
      update.quantityAvailable = dto.quantityAvailable
    if (dto.dataSource !== undefined) update.dataSource = dto.dataSource
    if (dto.reliability !== undefined) update.reliability = dto.reliability
    if (dto.reportedBy !== undefined) update.reportedBy = dto.reportedBy
    if (dto.observedAt !== undefined)
      update.observedAt = new Date(dto.observedAt)
    if (dto.expiresAt !== undefined) update.expiresAt = new Date(dto.expiresAt)
    if (dto.notes !== undefined) update.notes = dto.notes

    return update
  }

  /**
   * Convert price statistics to response DTO
   */
  static toPriceStatsResponse(stats: {
    buyPrices: {
      min: number
      max: number
      avg: number
      count: number
    }
    sellPrices: {
      min: number
      max: number
      avg: number
      count: number
    }
    bestProfitMargin: number
    dataQuality: {
      totalEntries: number
      avgReliability: number
      freshDataCount: number
    }
  }): PriceStatsResponse {
    return {
      buyPrices: stats.buyPrices,
      sellPrices: stats.sellPrices,
      bestProfitMargin: stats.bestProfitMargin,
      dataQuality: stats.dataQuality,
    }
  }

  /**
   * Convert trade opportunity to response DTO
   */
  static toTradeOpportunityResponse(opportunity: {
    buySystem: { id: number; name: string; economyType: string }
    sellSystem: { id: number; name: string; economyType: string }
    item: { id: number; name: string; category: string }
    buyPrice: number
    sellPrice: number
    profitPerUnit: number
    profitMargin: number
    distance?: number
    buyQuantity?: number
    sellDemand?: string
    reliability: number
  }): TradeOpportunityResponse {
    return {
      buySystem: opportunity.buySystem,
      sellSystem: opportunity.sellSystem,
      item: opportunity.item,
      buyPrice: opportunity.buyPrice,
      sellPrice: opportunity.sellPrice,
      profitPerUnit: opportunity.profitPerUnit,
      profitMargin: opportunity.profitMargin,
      distance: opportunity.distance,
      buyQuantity: opportunity.buyQuantity,
      sellDemand: opportunity.sellDemand,
      reliability: opportunity.reliability,
    }
  }

  /**
   * Convert trade analysis to response DTO
   */
  static toTradeAnalysisResponse(analysis: {
    fromSystem: any
    toSystem: any
    distance?: number
    opportunities: any[]
    summary: {
      totalOpportunities: number
      avgProfitMargin: number
      bestProfitMargin: number
      estimatedProfit: number
    }
  }): TradeAnalysisResponse {
    return {
      fromSystem: {
        id: analysis.fromSystem.id,
        name: analysis.fromSystem.name,
        economyType: analysis.fromSystem.economyType,
      },
      toSystem: {
        id: analysis.toSystem.id,
        name: analysis.toSystem.name,
        economyType: analysis.toSystem.economyType,
      },
      distance: analysis.distance,
      opportunities: analysis.opportunities.map(op => ({
        item: {
          id: op.item.id,
          name: op.item.name,
          category: op.item.category,
        },
        buyPrice: op.buyPrice,
        sellPrice: op.sellPrice,
        profitPerUnit: op.profitPerUnit,
        profitMargin: op.profitMargin,
        maxQuantity: op.maxQuantity,
      })),
      summary: analysis.summary,
    }
  }

  /**
   * Convert market overview to response DTO
   */
  static toMarketOverviewResponse(overview: {
    item: any
    totalSystems: number
    priceRange: {
      minBuy: number
      maxBuy: number
      minSell: number
      maxSell: number
    }
    bestMarkets: {
      buying: { system: any; price: number }[]
      selling: { system: any; price: number }[]
    }
    economyDistribution: {
      economyType: string
      systemCount: number
      avgBuyPrice: number
      avgSellPrice: number
    }[]
  }): MarketOverviewResponse {
    return {
      item: {
        id: overview.item.id,
        name: overview.item.name,
        category: overview.item.category,
      },
      totalSystems: overview.totalSystems,
      priceRange: overview.priceRange,
      bestMarkets: {
        buying: overview.bestMarkets.buying.map(market => ({
          system: {
            id: market.system.id,
            name: market.system.name,
          },
          price: market.price,
        })),
        selling: overview.bestMarkets.selling.map(market => ({
          system: {
            id: market.system.id,
            name: market.system.name,
          },
          price: market.price,
        })),
      },
      economyDistribution: overview.economyDistribution,
    }
  }

  /**
   * Convert price validation result to response DTO
   */
  static toPriceValidationResponse(validation: {
    isRealistic: boolean
    confidence: number
    warnings: string[]
    estimatedRange: { min: number; max: number }
  }): PriceValidationResponse {
    return {
      isRealistic: validation.isRealistic,
      confidence: validation.confidence,
      warnings: validation.warnings,
      estimatedRange: validation.estimatedRange,
    }
  }

  /**
   * Get station type description
   */
  private static getStationTypeDescription(stationType: string): string {
    const descriptions = {
      space_station: 'Space Station - Primary trading hub with full services',
      trading_post: 'Trading Post - Planetary trading facility',
      outpost: 'Outpost - Small trading post with limited inventory',
      freighter: 'Freighter - Mobile trading vessel',
    }

    return (
      descriptions[stationType as keyof typeof descriptions] ||
      'Unknown station type'
    )
  }

  /**
   * Serialize Price to JSON (for export/storage)
   */
  static toJson(price: Price): string {
    return JSON.stringify(price.toJSON())
  }

  /**
   * Deserialize Price from JSON
   */
  static fromJson(json: string): Price {
    const data = JSON.parse(json)
    return Price.fromJSON(data)
  }

  /**
   * Convert to CSV-friendly format
   */
  static toCsvRow(
    price: Price,
    itemName?: string,
    systemName?: string
  ): Record<string, any> {
    const supplyDemandInfo = price.getSupplyDemandInfo()
    const recommendation = price.getRecommendation()
    const qualityScore = price.getDataQualityScore()

    return {
      id: price.id,
      itemId: price.itemId,
      itemName: itemName || '',
      systemId: price.systemId,
      systemName: systemName || '',
      buyPrice: price.buyPrice || '',
      sellPrice: price.sellPrice || '',
      stationType: price.stationType,
      supplyLevel: price.supplyLevel || '',
      demandLevel: price.demandLevel || '',
      quantityAvailable: price.quantityAvailable || '',
      dataSource: price.dataSource,
      reliability: price.reliability,
      qualityScore: qualityScore,
      reportedBy: price.reportedBy || '',
      observedAt: price.observedAt.toISOString(),
      expiresAt: price.expiresAt?.toISOString() || '',
      profitMargin: price.profitMargin || '',
      profitPerUnit: price.profitPerUnit || '',
      marketCondition: supplyDemandInfo.marketCondition,
      recommendation: recommendation.action,
      recommendationReason: recommendation.reason,
      notes: price.notes || '',
      isActive: price.isActive,
      createdAt: price.createdAt?.toISOString() || '',
      updatedAt: price.updatedAt?.toISOString() || '',
    }
  }

  /**
   * Convert CSV row to Price creation data
   */
  static fromCsvRow(
    row: Record<string, any>
  ): Parameters<typeof Price.create>[0] {
    return {
      itemId: parseInt(row.itemId),
      systemId: parseInt(row.systemId),
      buyPrice: row.buyPrice ? parseInt(row.buyPrice) : undefined,
      sellPrice: row.sellPrice ? parseInt(row.sellPrice) : undefined,
      stationType: String(row.stationType) as any,
      supplyLevel: row.supplyLevel
        ? (String(row.supplyLevel) as any)
        : undefined,
      demandLevel: row.demandLevel
        ? (String(row.demandLevel) as any)
        : undefined,
      quantityAvailable: row.quantityAvailable
        ? parseInt(row.quantityAvailable)
        : undefined,
      dataSource: String(row.dataSource) as any,
      reliability: parseInt(row.reliability) || 100,
      reportedBy: row.reportedBy ? String(row.reportedBy) : undefined,
      observedAt: new Date(row.observedAt),
      expiresAt: row.expiresAt ? new Date(row.expiresAt) : undefined,
      notes: row.notes ? String(row.notes) : undefined,
      isActive: Boolean(row.isActive !== undefined ? row.isActive : true),
    }
  }

  /**
   * Bulk serialize prices for API responses
   */
  static bulkToResponse(prices: Price[]): PriceResponse[] {
    return this.toResponseArray(prices)
  }

  /**
   * Convert trade opportunities to response array
   */
  static toTradeOpportunityResponseArray(
    opportunities: any[]
  ): TradeOpportunityResponse[] {
    return opportunities.map(op => this.toTradeOpportunityResponse(op))
  }
}
