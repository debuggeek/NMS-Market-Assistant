import { eq, like, and, or, sql, desc, SQL } from 'drizzle-orm'
import {
  BaseRepository,
  PaginatedResult,
  PaginationOptions,
} from './BaseRepository'
import { prices } from '../db/schema/prices'
import { items } from '../db/schema/items'
import { systems } from '../db/schema/systems'
import { Price as PriceModel } from '../models/Price'
import {
  Price,
  NewPrice,
  StationType,
  SupplyDemandLevel,
  DataSource,
} from '../db/schema'

export interface PriceSearchOptions {
  itemId?: number
  systemId?: number
  itemName?: string
  systemName?: string
  stationType?: StationType
  minBuyPrice?: number
  maxBuyPrice?: number
  minSellPrice?: number
  maxSellPrice?: number
  supplyLevel?: SupplyDemandLevel
  demandLevel?: SupplyDemandLevel
  dataSource?: DataSource
  minReliability?: number
  maxAgeHours?: number
  isActive?: boolean
}

export interface PriceSortOptions {
  sortBy?:
    | 'buyPrice'
    | 'sellPrice'
    | 'profitMargin'
    | 'observedAt'
    | 'reliability'
  sortOrder?: 'asc' | 'desc'
}

export interface TradeOpportunity {
  buySystem: { id: number; name: string; economyType: string }
  sellSystem: { id: number; name: string; economyType: string }
  item: { id: number; name: string; category: string }
  buyPrice: number
  sellPrice: number
  profitPerUnit: number
  profitMargin: number
  distance?: number
  buyQuantity?: number
  sellDemand?: SupplyDemandLevel
  reliability: number
}

export class PriceRepository extends BaseRepository<Price, NewPrice> {
  protected getTable() {
    return prices
  }

  /**
   * Find prices by item ID
   */
  async findByItemId(itemId: number): Promise<Price[]> {
    return await this.findByField('itemId', itemId)
  }

  /**
   * Find prices by system ID
   */
  async findBySystemId(systemId: number): Promise<Price[]> {
    return await this.findByField('systemId', systemId)
  }

  /**
   * Find price by item and system
   */
  async findByItemAndSystem(
    itemId: number,
    systemId: number
  ): Promise<Price[]> {
    return await this.findAll({
      where: and(
        eq(prices.itemId, itemId),
        eq(prices.systemId, systemId),
        eq(prices.isActive, true)
      ),
    })
  }

  /**
   * Find latest price for item in system
   */
  async findLatestPrice(
    itemId: number,
    systemId: number,
    stationType?: StationType
  ): Promise<Price | null> {
    const conditions = [
      eq(prices.itemId, itemId),
      eq(prices.systemId, systemId),
      eq(prices.isActive, true),
    ]

    if (stationType) {
      conditions.push(eq(prices.stationType, stationType))
    }

    return await this.findOne(and(...conditions))
  }

  /**
   * Find prices with item and system details
   */
  async findWithDetails(options: PriceSearchOptions = {}): Promise<
    {
      price: Price
      item: { id: number; name: string; category: string; rarityTier: number }
      system: { id: number; name: string; economyType: string; galaxy: string }
    }[]
  > {
    try {
      const conditions: SQL<unknown>[] = [eq(prices.isActive, true)]

      if (options.itemId) {
        conditions.push(eq(prices.itemId, options.itemId))
      }

      if (options.systemId) {
        conditions.push(eq(prices.systemId, options.systemId))
      }

      if (options.stationType) {
        conditions.push(eq(prices.stationType, options.stationType))
      }

      if (options.minBuyPrice) {
        conditions.push(sql`${prices.buyPrice} >= ${options.minBuyPrice}`)
      }

      if (options.maxBuyPrice) {
        conditions.push(sql`${prices.buyPrice} <= ${options.maxBuyPrice}`)
      }

      if (options.minSellPrice) {
        conditions.push(sql`${prices.sellPrice} >= ${options.minSellPrice}`)
      }

      if (options.maxSellPrice) {
        conditions.push(sql`${prices.sellPrice} <= ${options.maxSellPrice}`)
      }

      if (options.supplyLevel) {
        conditions.push(eq(prices.supplyLevel, options.supplyLevel))
      }

      if (options.demandLevel) {
        conditions.push(eq(prices.demandLevel, options.demandLevel))
      }

      if (options.dataSource) {
        conditions.push(eq(prices.dataSource, options.dataSource))
      }

      if (options.minReliability) {
        conditions.push(sql`${prices.reliability} >= ${options.minReliability}`)
      }

      if (options.maxAgeHours) {
        const cutoffTime = new Date(
          Date.now() - options.maxAgeHours * 60 * 60 * 1000
        )
        conditions.push(
          sql`${prices.observedAt} >= ${cutoffTime.toISOString()}`
        )
      }

      if (options.itemName) {
        conditions.push(like(items.name, `%${options.itemName}%`))
      }

      if (options.systemName) {
        conditions.push(like(systems.name, `%${options.systemName}%`))
      }

      const result = await this.db
        .select({
          price: prices,
          item: {
            id: items.id,
            name: items.name,
            category: items.category,
            rarityTier: items.rarityTier,
          },
          system: {
            id: systems.id,
            name: systems.name,
            economyType: systems.economyType,
            galaxy: systems.galaxy,
          },
        })
        .from(prices)
        .innerJoin(items, eq(prices.itemId, items.id))
        .innerJoin(systems, eq(prices.systemId, systems.id))
        .where(and(...conditions))
        .orderBy(desc(prices.observedAt))

      return result
    } catch (error) {
      console.error('Error finding prices with details:', error)
      throw error
    }
  }

  /**
   * Find best buy prices for an item
   */
  async findBestBuyPrices(
    itemId: number,
    limit: number = 10
  ): Promise<Price[]> {
    return await this.findAll({
      where: and(
        eq(prices.itemId, itemId),
        eq(prices.isActive, true),
        sql`${prices.buyPrice} IS NOT NULL`
      ),
      orderBy: {
        column: 'buyPrice',
        direction: 'asc',
      },
      limit,
    })
  }

  /**
   * Find best sell prices for an item
   */
  async findBestSellPrices(
    itemId: number,
    limit: number = 10
  ): Promise<Price[]> {
    return await this.findAll({
      where: and(
        eq(prices.itemId, itemId),
        eq(prices.isActive, true),
        sql`${prices.sellPrice} IS NOT NULL`
      ),
      orderBy: {
        column: 'sellPrice',
        direction: 'desc',
      },
      limit,
    })
  }

  /**
   * Find trade opportunities (buy low, sell high)
   */
  async findTradeOpportunities(
    maxDistance?: number,
    minProfitMargin?: number,
    limit: number = 50
  ): Promise<TradeOpportunity[]> {
    try {
      const minMargin = minProfitMargin || 15 // 15% minimum profit margin

      const query = `
        WITH buy_prices AS (
          SELECT 
            p.item_id,
            p.system_id,
            p.buy_price,
            p.quantity_available,
            CASE
              WHEN p.reliability <= 1 THEN p.reliability * 100
              ELSE p.reliability
            END as reliability,
            i.name as item_name,
            i.category,
            s.name as system_name,
            s.economy_type,
            s.galactic_coord_x,
            s.galactic_coord_y,
            s.galactic_coord_z
          FROM prices p
          JOIN items i ON p.item_id = i.id
          JOIN systems s ON p.system_id = s.id
          WHERE p.buy_price IS NOT NULL 
            AND p.is_active = 1 
            AND i.is_active = 1 
            AND s.is_active = 1
            AND (
              CASE
                WHEN p.reliability <= 1 THEN p.reliability * 100
                ELSE p.reliability
              END
            ) >= 70
        ),
        sell_prices AS (
          SELECT 
            p.item_id,
            p.system_id,
            p.sell_price,
            p.demand_level,
            CASE
              WHEN p.reliability <= 1 THEN p.reliability * 100
              ELSE p.reliability
            END as reliability,
            s.name as system_name,
            s.economy_type,
            s.galactic_coord_x,
            s.galactic_coord_y,
            s.galactic_coord_z
          FROM prices p
          JOIN systems s ON p.system_id = s.id
          WHERE p.sell_price IS NOT NULL 
            AND p.is_active = 1 
            AND s.is_active = 1
            AND (
              CASE
                WHEN p.reliability <= 1 THEN p.reliability * 100
                ELSE p.reliability
              END
            ) >= 70
        )
        SELECT 
          bp.item_id,
          bp.item_name,
          bp.category,
          bp.system_id as buy_system_id,
          bp.system_name as buy_system_name,
          bp.economy_type as buy_economy_type,
          bp.buy_price,
          bp.quantity_available,
          bp.galactic_coord_x as buy_x,
          bp.galactic_coord_y as buy_y,
          bp.galactic_coord_z as buy_z,
          sp.system_id as sell_system_id,
          sp.system_name as sell_system_name,
          sp.economy_type as sell_economy_type,
          sp.sell_price,
          sp.demand_level,
          sp.galactic_coord_x as sell_x,
          sp.galactic_coord_y as sell_y,
          sp.galactic_coord_z as sell_z,
          (sp.sell_price - bp.buy_price) as profit_per_unit,
          ((sp.sell_price - bp.buy_price) * 100.0 / bp.buy_price) as profit_margin,
          (bp.reliability + sp.reliability) / 2 as avg_reliability,
          CASE WHEN bp.galactic_coord_x IS NOT NULL AND bp.galactic_coord_y IS NOT NULL 
                AND bp.galactic_coord_z IS NOT NULL AND sp.galactic_coord_x IS NOT NULL
                AND sp.galactic_coord_y IS NOT NULL AND sp.galactic_coord_z IS NOT NULL
          THEN SQRT(
            POWER(COALESCE(sp.galactic_coord_x, 0) - COALESCE(bp.galactic_coord_x, 0), 2) +
            POWER(COALESCE(sp.galactic_coord_y, 0) - COALESCE(bp.galactic_coord_y, 0), 2) +
            POWER(COALESCE(sp.galactic_coord_z, 0) - COALESCE(bp.galactic_coord_z, 0), 2)
          )
          ELSE NULL
          END as distance
        FROM buy_prices bp
        JOIN sell_prices sp ON bp.item_id = sp.item_id AND bp.system_id != sp.system_id
        WHERE sp.sell_price > bp.buy_price
          AND ((sp.sell_price - bp.buy_price) * 100.0 / bp.buy_price) >= ${minMargin}
          ${
            maxDistance
              ? `AND (
            bp.galactic_coord_x IS NULL OR sp.galactic_coord_x IS NULL OR
            SQRT(
              POWER(COALESCE(sp.galactic_coord_x, 0) - COALESCE(bp.galactic_coord_x, 0), 2) +
              POWER(COALESCE(sp.galactic_coord_y, 0) - COALESCE(bp.galactic_coord_y, 0), 2) +
              POWER(COALESCE(sp.galactic_coord_z, 0) - COALESCE(bp.galactic_coord_z, 0), 2)
            ) <= ${maxDistance}
          )`
              : ''
          }
        ORDER BY profit_margin DESC, avg_reliability DESC
        LIMIT ${limit}
      `

      const results = await this.raw<any>(query)

      return results.map(r => ({
        buySystem: {
          id: r.buy_system_id,
          name: r.buy_system_name,
          economyType: r.buy_economy_type,
        },
        sellSystem: {
          id: r.sell_system_id,
          name: r.sell_system_name,
          economyType: r.sell_economy_type,
        },
        item: {
          id: r.item_id,
          name: r.item_name,
          category: r.category,
        },
        buyPrice: r.buy_price,
        sellPrice: r.sell_price,
        profitPerUnit: r.profit_per_unit,
        profitMargin: r.profit_margin,
        distance: r.distance,
        buyQuantity: r.quantity_available,
        sellDemand: r.demand_level,
        reliability: r.avg_reliability,
      }))
    } catch (error) {
      console.error('Error finding trade opportunities:', error)
      throw error
    }
  }

  /**
   * Get price statistics for an item
   */
  async getItemPriceStats(itemId: number): Promise<{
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
  } | null> {
    try {
      const result = await this.db
        .select({
          minBuyPrice: sql`MIN(buy_price)`,
          maxBuyPrice: sql`MAX(buy_price)`,
          avgBuyPrice: sql`AVG(buy_price)`,
          buyCount: sql`COUNT(CASE WHEN buy_price IS NOT NULL THEN 1 END)`,
          minSellPrice: sql`MIN(sell_price)`,
          maxSellPrice: sql`MAX(sell_price)`,
          avgSellPrice: sql`AVG(sell_price)`,
          sellCount: sql`COUNT(CASE WHEN sell_price IS NOT NULL THEN 1 END)`,
          maxProfitMargin: sql`MAX(profit_margin)`,
          totalEntries: sql`COUNT(*)`,
          avgReliability: sql`AVG(reliability)`,
          freshDataCount: sql`COUNT(CASE WHEN datetime(observed_at) > datetime('now', '-24 hours') THEN 1 END)`,
        })
        .from(prices)
        .where(and(eq(prices.itemId, itemId), eq(prices.isActive, true)))

      if (result.length === 0 || result[0].totalEntries === 0) {
        return null
      }

      const stats = result[0]

      return {
        buyPrices: {
          min: Number(stats.minBuyPrice) || 0,
          max: Number(stats.maxBuyPrice) || 0,
          avg: Math.round(Number(stats.avgBuyPrice) || 0),
          count: Number(stats.buyCount),
        },
        sellPrices: {
          min: Number(stats.minSellPrice) || 0,
          max: Number(stats.maxSellPrice) || 0,
          avg: Math.round(Number(stats.avgSellPrice) || 0),
          count: Number(stats.sellCount),
        },
        bestProfitMargin: Number(stats.maxProfitMargin) || 0,
        dataQuality: {
          totalEntries: Number(stats.totalEntries),
          avgReliability: Math.round(Number(stats.avgReliability)),
          freshDataCount: Number(stats.freshDataCount),
        },
      }
    } catch (error) {
      console.error('Error getting item price stats:', error)
      throw error
    }
  }

  /**
   * Find expired prices that need updating
   */
  async findExpiredPrices(maxAgeHours: number = 48): Promise<Price[]> {
    const cutoffTime = new Date(Date.now() - maxAgeHours * 60 * 60 * 1000)

    return await this.findAll({
      where: and(
        eq(prices.isActive, true),
        or(
          sql`${prices.expiresAt} < ${new Date().toISOString()}`,
          sql`${prices.observedAt} < ${cutoffTime.toISOString()}`
        )
      ),
    })
  }

  /**
   * Clean up old price data
   */
  async cleanupOldPrices(daysOld: number = 30): Promise<number> {
    const cutoffTime = new Date(Date.now() - daysOld * 24 * 60 * 60 * 1000)

    try {
      const result = await this.db
        .delete(prices)
        .where(
          and(
            eq(prices.isActive, false),
            sql`${prices.updatedAt} < ${cutoffTime.toISOString()}`
          )
        )

      return result.changes
    } catch (error) {
      console.error('Error cleaning up old prices:', error)
      throw error
    }
  }

  /**
   * Update price reliability based on age and source
   */
  async updateReliabilityScores(): Promise<number> {
    try {
      const result = await this.db
        .update(prices)
        .set({
          reliability: sql`
            COALESCE(
              CASE
                WHEN data_source = 'save_file' AND observed_at IS NOT NULL THEN
                  MAX(50, 100 - (julianday('now') - julianday(observed_at)) * 24 * 2)
                WHEN data_source = 'manual_entry' AND observed_at IS NOT NULL THEN
                  MAX(30, 80 - (julianday('now') - julianday(observed_at)) * 24 * 3)
                WHEN data_source = 'community_api' AND observed_at IS NOT NULL THEN
                  MAX(20, 70 - (julianday('now') - julianday(observed_at)) * 24 * 4)
                WHEN observed_at IS NOT NULL THEN
                  MAX(10, 50 - (julianday('now') - julianday(observed_at)) * 24 * 5)
                ELSE NULL
              END,
              50
            )
          `,
          updatedAt: new Date(),
        })
        .where(eq(prices.isActive, true))

      return result.changes
    } catch (error) {
      console.error('Error updating reliability scores:', error)
      throw error
    }
  }

  /**
   * Search prices with complex filters
   */
  async searchPrices(
    searchOptions: PriceSearchOptions = {},
    sortOptions: PriceSortOptions = {},
    paginationOptions: PaginationOptions = {}
  ): Promise<PaginatedResult<Price>> {
    const conditions: SQL<unknown>[] = [eq(prices.isActive, true)]

    if (searchOptions.itemId) {
      conditions.push(eq(prices.itemId, searchOptions.itemId))
    }

    if (searchOptions.systemId) {
      conditions.push(eq(prices.systemId, searchOptions.systemId))
    }

    if (searchOptions.stationType) {
      conditions.push(eq(prices.stationType, searchOptions.stationType))
    }

    if (searchOptions.minBuyPrice) {
      conditions.push(sql`${prices.buyPrice} >= ${searchOptions.minBuyPrice}`)
    }

    if (searchOptions.maxBuyPrice) {
      conditions.push(sql`${prices.buyPrice} <= ${searchOptions.maxBuyPrice}`)
    }

    if (searchOptions.minSellPrice) {
      conditions.push(sql`${prices.sellPrice} >= ${searchOptions.minSellPrice}`)
    }

    if (searchOptions.maxSellPrice) {
      conditions.push(sql`${prices.sellPrice} <= ${searchOptions.maxSellPrice}`)
    }

    if (searchOptions.supplyLevel) {
      conditions.push(eq(prices.supplyLevel, searchOptions.supplyLevel))
    }

    if (searchOptions.demandLevel) {
      conditions.push(eq(prices.demandLevel, searchOptions.demandLevel))
    }

    if (searchOptions.dataSource) {
      conditions.push(eq(prices.dataSource, searchOptions.dataSource))
    }

    if (searchOptions.minReliability) {
      conditions.push(
        sql`${prices.reliability} >= ${searchOptions.minReliability}`
      )
    }

    if (searchOptions.maxAgeHours) {
      const cutoffTime = new Date(
        Date.now() - searchOptions.maxAgeHours * 60 * 60 * 1000
      )
      conditions.push(sql`${prices.observedAt} >= ${cutoffTime.toISOString()}`)
    }

    const whereClause = and(...conditions)

    const orderBy = sortOptions.sortBy
      ? {
          column: sortOptions.sortBy,
          direction: sortOptions.sortOrder || 'desc',
        }
      : {
          column: 'observedAt',
          direction: 'desc' as const,
        }

    return await this.findPaginated(paginationOptions, {
      where: whereClause,
      orderBy: orderBy as any,
    })
  }

  /**
   * Convert database price to Price model
   */
  toModel(dbPrice: Price): PriceModel {
    return new PriceModel(dbPrice)
  }

  /**
   * Convert database prices to Price models
   */
  toModels(dbPrices: Price[]): PriceModel[] {
    return dbPrices.map(price => this.toModel(price))
  }
}
