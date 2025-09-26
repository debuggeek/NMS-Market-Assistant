import { Item } from '../models/Item'
import { System } from '../models/System'
import { Price } from '../models/Price'
import RepositoryContainer from '../repositories'

/**
 * Extended Item with relationship data
 */
export interface ItemWithRelations extends Item {
  prices?: Price[]
  systems?: System[]
  averagePrice?: {
    buy: number
    sell: number
  }
  bestPrices?: {
    bestBuy: { price: number; system: System }
    bestSell: { price: number; system: System }
  }
}

/**
 * Extended System with relationship data
 */
export interface SystemWithRelations extends System {
  prices?: Price[]
  items?: Item[]
  priceCount?: number
  topItems?: {
    item: Item
    priceCount: number
    avgBuyPrice?: number
    avgSellPrice?: number
  }[]
}

/**
 * Extended Price with relationship data
 */
export interface PriceWithRelations extends Price {
  item?: Item
  system?: System
  profitOpportunities?: {
    sellSystem: System
    sellPrice: number
    profitPerUnit: number
    profitMargin: number
    distance?: number
  }[]
}

/**
 * Service for managing relationships between models
 */
export class RelationshipService {
  private itemRepo = RepositoryContainer.items
  private systemRepo = RepositoryContainer.systems
  private priceRepo = RepositoryContainer.prices

  /**
   * Get Item with all related prices and systems
   */
  async getItemWithRelations(
    itemId: number
  ): Promise<ItemWithRelations | null> {
    const dbItem = await this.itemRepo.findById(itemId)
    if (!dbItem) return null

    const item = this.itemRepo.toModel(dbItem)
    const dbPrices = await this.priceRepo.findByItemId(itemId)
    const prices = this.priceRepo.toModels(dbPrices)

    // Get unique systems that have prices for this item
    const systemIds = [...new Set(prices.map(p => p.systemId))]
    const dbSystems = await this.systemRepo.findByIds(systemIds)
    const systems = this.systemRepo.toModels(dbSystems)

    // Calculate average prices
    const buyPrices = prices.filter(p => p.buyPrice).map(p => p.buyPrice!)
    const sellPrices = prices.filter(p => p.sellPrice).map(p => p.sellPrice!)

    const averagePrice = {
      buy:
        buyPrices.length > 0
          ? Math.round(buyPrices.reduce((a, b) => a + b, 0) / buyPrices.length)
          : 0,
      sell:
        sellPrices.length > 0
          ? Math.round(
              sellPrices.reduce((a, b) => a + b, 0) / sellPrices.length
            )
          : 0,
    }

    // Find best prices
    let bestPrices: ItemWithRelations['bestPrices']
    if (buyPrices.length > 0 || sellPrices.length > 0) {
      const bestBuyPrice = prices
        .filter(p => p.buyPrice)
        .sort((a, b) => a.buyPrice! - b.buyPrice!)[0]

      const bestSellPrice = prices
        .filter(p => p.sellPrice)
        .sort((a, b) => b.sellPrice! - a.sellPrice!)[0]

      bestPrices = {
        bestBuy: bestBuyPrice
          ? {
              price: bestBuyPrice.buyPrice!,
              system: systems.find(s => s.id === bestBuyPrice.systemId)!,
            }
          : { price: 0, system: systems[0] },
        bestSell: bestSellPrice
          ? {
              price: bestSellPrice.sellPrice!,
              system: systems.find(s => s.id === bestSellPrice.systemId)!,
            }
          : { price: 0, system: systems[0] },
      }
    }

    return {
      ...item,
      prices,
      systems,
      averagePrice,
      bestPrices,
    } as ItemWithRelations
  }

  /**
   * Get System with all related prices and items
   */
  async getSystemWithRelations(
    systemId: number
  ): Promise<SystemWithRelations | null> {
    const dbSystem = await this.systemRepo.findById(systemId)
    if (!dbSystem) return null

    const system = this.systemRepo.toModel(dbSystem)
    const dbPrices = await this.priceRepo.findBySystemId(systemId)
    const prices = this.priceRepo.toModels(dbPrices)

    // Get unique items that have prices in this system
    const itemIds = [...new Set(prices.map(p => p.itemId))]
    const dbItems = await this.itemRepo.findByIds(itemIds)
    const items = this.itemRepo.toModels(dbItems)

    // Calculate top items by price activity
    const itemPriceMap = new Map<number, { item: Item; prices: Price[] }>()
    items.forEach(item => {
      const itemPrices = prices.filter(p => p.itemId === item.id)
      itemPriceMap.set(item.id!, { item, prices: itemPrices })
    })

    const topItems = Array.from(itemPriceMap.values())
      .map(({ item, prices }) => {
        const buyPrices = prices.filter(p => p.buyPrice).map(p => p.buyPrice!)
        const sellPrices = prices
          .filter(p => p.sellPrice)
          .map(p => p.sellPrice!)

        return {
          item,
          priceCount: prices.length,
          avgBuyPrice:
            buyPrices.length > 0
              ? Math.round(
                  buyPrices.reduce((a, b) => a + b, 0) / buyPrices.length
                )
              : undefined,
          avgSellPrice:
            sellPrices.length > 0
              ? Math.round(
                  sellPrices.reduce((a, b) => a + b, 0) / sellPrices.length
                )
              : undefined,
        }
      })
      .sort((a, b) => b.priceCount - a.priceCount)
      .slice(0, 20) // Top 20 most traded items

    return {
      ...system,
      prices,
      items,
      priceCount: prices.length,
      topItems,
    } as SystemWithRelations
  }

  /**
   * Get Price with related item and system, plus profit opportunities
   */
  async getPriceWithRelations(
    priceId: number
  ): Promise<PriceWithRelations | null> {
    const dbPrice = await this.priceRepo.findById(priceId)
    if (!dbPrice) return null

    const price = this.priceRepo.toModel(dbPrice)

    // Get related item and system
    const [dbItem, dbSystem] = await Promise.all([
      this.itemRepo.findById(price.itemId),
      this.systemRepo.findById(price.systemId),
    ])

    if (!dbItem || !dbSystem) return null

    const item = this.itemRepo.toModel(dbItem)
    const system = this.systemRepo.toModel(dbSystem)

    // Find profit opportunities if this is a buy price
    let profitOpportunities: PriceWithRelations['profitOpportunities']
    if (price.buyPrice) {
      const sellPrices = await this.priceRepo.findAll({
        where: SQL =>
          SQL.and(
            SQL.eq(this.priceRepo.getTable().itemId, price.itemId),
            SQL.ne(this.priceRepo.getTable().systemId, price.systemId),
            SQL.raw(`sell_price > ${price.buyPrice}`)
          ),
        orderBy: {
          column: 'sellPrice',
          direction: 'desc',
        },
        limit: 10,
      })

      if (sellPrices.length > 0) {
        const sellSystemIds = [...new Set(sellPrices.map(p => p.systemId))]
        const sellSystems = await this.systemRepo.findByIds(sellSystemIds)
        const sellSystemModels = this.systemRepo.toModels(sellSystems)

        profitOpportunities = sellPrices
          .map(sellPrice => {
            const sellSystem = sellSystemModels.find(
              s => s.id === sellPrice.systemId
            )!
            const profitPerUnit = sellPrice.sellPrice! - price.buyPrice!
            const profitMargin = (profitPerUnit / price.buyPrice!) * 100

            // Calculate distance if both systems have coordinates
            const distance = system.calculateDistanceTo(sellSystem)

            return {
              sellSystem,
              sellPrice: sellPrice.sellPrice!,
              profitPerUnit,
              profitMargin,
              distance: distance || undefined,
            }
          })
          .sort((a, b) => b.profitMargin - a.profitMargin)
      }
    }

    return {
      ...price,
      item,
      system,
      profitOpportunities,
    } as PriceWithRelations
  }

  /**
   * Find related items (similar category, price range, etc.)
   */
  async findRelatedItems(itemId: number, limit: number = 10): Promise<Item[]> {
    const dbItem = await this.itemRepo.findById(itemId)
    if (!dbItem) return []

    // Find items in same category with similar base values
    const similar = await this.itemRepo.findSimilarItems(itemId, limit)
    return this.itemRepo.toModels(similar)
  }

  /**
   * Find related systems (same galaxy, similar economy, nearby, etc.)
   */
  async findRelatedSystems(
    systemId: number,
    limit: number = 10
  ): Promise<System[]> {
    const dbSystem = await this.systemRepo.findById(systemId)
    if (!dbSystem) return []

    const system = this.systemRepo.toModel(dbSystem)
    const coords = system.getGalacticCoordinates()

    if (coords) {
      // Find nearby systems
      const nearby = await this.systemRepo.findNearest(coords, limit)
      return nearby.map(n => this.systemRepo.toModel(n.system))
    } else {
      // Find systems with same economy type and galaxy
      const similar = await this.systemRepo.findAll({
        where: SQL =>
          SQL.and(
            SQL.eq(this.systemRepo.getTable().economyType, system.economyType),
            SQL.eq(this.systemRepo.getTable().galaxy, system.galaxy),
            SQL.ne(this.systemRepo.getTable().id, systemId)
          ),
        orderBy: {
          column: 'economyStrength',
          direction: 'desc',
        },
        limit,
      })

      return this.systemRepo.toModels(similar)
    }
  }

  /**
   * Get market overview for an item across all systems
   */
  async getItemMarketOverview(itemId: number): Promise<{
    item: Item
    totalSystems: number
    priceRange: {
      minBuy: number
      maxBuy: number
      minSell: number
      maxSell: number
    }
    bestMarkets: {
      buying: { system: System; price: number }[]
      selling: { system: System; price: number }[]
    }
    economyDistribution: {
      economyType: string
      systemCount: number
      avgBuyPrice: number
      avgSellPrice: number
    }[]
  } | null> {
    const dbItem = await this.itemRepo.findById(itemId)
    if (!dbItem) return null

    const item = this.itemRepo.toModel(dbItem)
    const pricesWithDetails = await this.priceRepo.findWithDetails({ itemId })

    if (pricesWithDetails.length === 0) return null

    // Calculate price ranges
    const buyPrices = pricesWithDetails
      .filter(p => p.price.buyPrice)
      .map(p => p.price.buyPrice!)
    const sellPrices = pricesWithDetails
      .filter(p => p.price.sellPrice)
      .map(p => p.price.sellPrice!)

    const priceRange = {
      minBuy: buyPrices.length > 0 ? Math.min(...buyPrices) : 0,
      maxBuy: buyPrices.length > 0 ? Math.max(...buyPrices) : 0,
      minSell: sellPrices.length > 0 ? Math.min(...sellPrices) : 0,
      maxSell: sellPrices.length > 0 ? Math.max(...sellPrices) : 0,
    }

    // Best markets for buying and selling
    const bestBuyMarkets = pricesWithDetails
      .filter(p => p.price.buyPrice)
      .sort((a, b) => a.price.buyPrice! - b.price.buyPrice!)
      .slice(0, 10)
      .map(p => ({
        system: this.systemRepo.toModel(p.system as any),
        price: p.price.buyPrice!,
      }))

    const bestSellMarkets = pricesWithDetails
      .filter(p => p.price.sellPrice)
      .sort((a, b) => b.price.sellPrice! - a.price.sellPrice!)
      .slice(0, 10)
      .map(p => ({
        system: this.systemRepo.toModel(p.system as any),
        price: p.price.sellPrice!,
      }))

    // Economy distribution
    const economyMap = new Map<
      string,
      { prices: any[]; systems: Set<number> }
    >()

    pricesWithDetails.forEach(p => {
      const economyType = p.system.economyType
      if (!economyMap.has(economyType)) {
        economyMap.set(economyType, { prices: [], systems: new Set() })
      }
      economyMap.get(economyType)!.prices.push(p.price)
      economyMap.get(economyType)!.systems.add(p.system.id)
    })

    const economyDistribution = Array.from(economyMap.entries()).map(
      ([economyType, data]) => {
        const buyPrices = data.prices
          .filter(p => p.buyPrice)
          .map(p => p.buyPrice)
        const sellPrices = data.prices
          .filter(p => p.sellPrice)
          .map(p => p.sellPrice)

        return {
          economyType,
          systemCount: data.systems.size,
          avgBuyPrice:
            buyPrices.length > 0
              ? Math.round(
                  buyPrices.reduce((a, b) => a + b, 0) / buyPrices.length
                )
              : 0,
          avgSellPrice:
            sellPrices.length > 0
              ? Math.round(
                  sellPrices.reduce((a, b) => a + b, 0) / sellPrices.length
                )
              : 0,
        }
      }
    )

    const uniqueSystems = new Set(pricesWithDetails.map(p => p.system.id)).size

    return {
      item,
      totalSystems: uniqueSystems,
      priceRange,
      bestMarkets: {
        buying: bestBuyMarkets,
        selling: bestSellMarkets,
      },
      economyDistribution,
    }
  }

  /**
   * Get comprehensive trade analysis between two systems
   */
  async getTradeAnalysis(
    fromSystemId: number,
    toSystemId: number
  ): Promise<{
    fromSystem: System
    toSystem: System
    distance?: number
    opportunities: {
      item: Item
      buyPrice: number
      sellPrice: number
      profitPerUnit: number
      profitMargin: number
      maxQuantity?: number
    }[]
    summary: {
      totalOpportunities: number
      avgProfitMargin: number
      bestProfitMargin: number
      estimatedProfit: number
    }
  } | null> {
    const [dbFromSystem, dbToSystem] = await Promise.all([
      this.systemRepo.findById(fromSystemId),
      this.systemRepo.findById(toSystemId),
    ])

    if (!dbFromSystem || !dbToSystem) return null

    const fromSystem = this.systemRepo.toModel(dbFromSystem)
    const toSystem = this.systemRepo.toModel(dbToSystem)

    // Calculate distance
    const distance = fromSystem.calculateDistanceTo(toSystem)

    // Find trade opportunities
    const opportunities = await this.priceRepo.findTradeOpportunities(
      distance ? Math.ceil(distance * 1.5) : undefined, // Allow 50% extra distance
      10, // Minimum 10% profit margin
      100 // Up to 100 opportunities
    )

    const filteredOpportunities = opportunities
      .filter(
        op =>
          op.buySystem.id === fromSystemId && op.sellSystem.id === toSystemId
      )
      .map(async op => {
        const dbItem = await this.itemRepo.findById(op.item.id)
        return {
          item: this.itemRepo.toModel(dbItem!),
          buyPrice: op.buyPrice,
          sellPrice: op.sellPrice,
          profitPerUnit: op.profitPerUnit,
          profitMargin: op.profitMargin,
          maxQuantity: op.buyQuantity,
        }
      })

    const resolvedOpportunities = await Promise.all(filteredOpportunities)

    // Calculate summary
    const summary = {
      totalOpportunities: resolvedOpportunities.length,
      avgProfitMargin:
        resolvedOpportunities.length > 0
          ? Math.round(
              resolvedOpportunities.reduce(
                (sum, op) => sum + op.profitMargin,
                0
              ) / resolvedOpportunities.length
            )
          : 0,
      bestProfitMargin:
        resolvedOpportunities.length > 0
          ? Math.max(...resolvedOpportunities.map(op => op.profitMargin))
          : 0,
      estimatedProfit: resolvedOpportunities.reduce((sum, op) => {
        const quantity = Math.min(op.maxQuantity || 1000, 1000) // Assume 1000 cargo capacity
        return sum + op.profitPerUnit * quantity
      }, 0),
    }

    return {
      fromSystem,
      toSystem,
      distance,
      opportunities: resolvedOpportunities,
      summary,
    }
  }
}
