import { eq, like, and, sql, SQL } from 'drizzle-orm'
import {
  BaseRepository,
  PaginatedResult,
  PaginationOptions,
} from './BaseRepository'
import { items } from '../db/schema/items'
import { Item as ItemModel } from '../models/Item'
import { Item, NewItem } from '../db/schema'

export interface ItemSearchOptions {
  name?: string
  category?: string
  rarityTier?: number
  minBaseValue?: number
  maxBaseValue?: number
  minStackSize?: number
  maxStackSize?: number
  isActive?: boolean
}

export interface ItemSortOptions {
  sortBy?:
    | 'name'
    | 'baseValue'
    | 'rarityTier'
    | 'stackSize'
    | 'category'
    | 'createdAt'
  sortOrder?: 'asc' | 'desc'
}

export class ItemRepository extends BaseRepository<Item, NewItem> {
  protected getTable() {
    return items
  }

  /**
   * Find item by name (exact match)
   */
  async findByName(name: string): Promise<Item | null> {
    return await this.findOne(eq(items.name, name))
  }

  /**
   * Search items by name pattern
   */
  async searchByName(pattern: string): Promise<Item[]> {
    return await this.findAll({
      where: like(items.name, `%${pattern}%`),
    })
  }

  /**
   * Find items by category
   */
  async findByCategory(category: string): Promise<Item[]> {
    return await this.findByField('category', category)
  }

  /**
   * Find items by rarity tier
   */
  async findByRarityTier(tier: number): Promise<Item[]> {
    return await this.findByField('rarityTier', tier)
  }

  /**
   * Find items within base value range
   */
  async findByValueRange(minValue: number, maxValue: number): Promise<Item[]> {
    return await this.findAll({
      where: and(
        sql(`${items.baseValue.name} >= ${minValue}`),
        sql(`${items.baseValue.name} <= ${maxValue}`)
      ),
    })
  }

  /**
   * Get all unique categories
   */
  async getCategories(): Promise<string[]> {
    try {
      const result = await this.db
        .selectDistinct({ category: items.category })
        .from(items)
        .where(eq(items.isActive, true))

      return result.map(r => r.category).sort()
    } catch (error) {
      console.error('Error getting categories:', error)
      throw error
    }
  }

  /**
   * Get items statistics by category
   */
  async getCategoryStats(): Promise<
    {
      category: string
      count: number
      avgValue: number
      minValue: number
      maxValue: number
    }[]
  > {
    try {
      const result = await this.db
        .select({
          category: items.category,
          count: sql('COUNT(*)'),
          avgValue: sql('AVG(base_value)'),
          minValue: sql('MIN(base_value)'),
          maxValue: sql('MAX(base_value)'),
        })
        .from(items)
        .where(eq(items.isActive, true))
        .groupBy(items.category)

      return result.map(r => ({
        category: r.category,
        count: Number(r.count),
        avgValue: Math.round(Number(r.avgValue)),
        minValue: Number(r.minValue),
        maxValue: Number(r.maxValue),
      }))
    } catch (error) {
      console.error('Error getting category stats:', error)
      throw error
    }
  }

  /**
   * Get rarity distribution
   */
  async getRarityDistribution(): Promise<
    {
      tier: number
      name: string
      count: number
      percentage: number
    }[]
  > {
    try {
      const result = await this.db
        .select({
          tier: items.rarityTier,
          count: sql('COUNT(*)'),
        })
        .from(items)
        .where(eq(items.isActive, true))
        .groupBy(items.rarityTier)

      const total = result.reduce((sum, r) => sum + Number(r.count), 0)

      const rarityNames = {
        1: 'Legendary',
        2: 'Epic',
        3: 'Rare',
        4: 'Common',
        5: 'Abundant',
      }

      return result
        .map(r => ({
          tier: r.tier,
          name: rarityNames[r.tier as keyof typeof rarityNames] || 'Unknown',
          count: Number(r.count),
          percentage: Math.round((Number(r.count) / total) * 100),
        }))
        .sort((a, b) => a.tier - b.tier)
    } catch (error) {
      console.error('Error getting rarity distribution:', error)
      throw error
    }
  }

  /**
   * Find most valuable items by category
   */
  async findMostValuableByCategory(
    category: string,
    limit: number = 10
  ): Promise<Item[]> {
    return await this.findAll({
      where: and(eq(items.category, category), eq(items.isActive, true)),
      orderBy: {
        column: 'baseValue',
        direction: 'desc',
      },
      limit,
    })
  }

  /**
   * Find best items for trading (high value, good stack size)
   */
  async findBestTradingItems(limit: number = 20): Promise<Item[]> {
    return await this.findAll({
      where: and(
        eq(items.isActive, true),
        sql(`${items.baseValue.name} > 1000`) // Only items worth more than 1000 units
      ),
      orderBy: {
        column: 'baseValue',
        direction: 'desc',
      },
      limit,
    })
  }

  /**
   * Search items with complex filters
   */
  async searchItems(
    searchOptions: ItemSearchOptions = {},
    sortOptions: ItemSortOptions = {},
    paginationOptions: PaginationOptions = {}
  ): Promise<PaginatedResult<Item>> {
    const conditions: SQL<unknown>[] = []

    // Build where conditions
    if (searchOptions.name) {
      conditions.push(like(items.name, `%${searchOptions.name}%`))
    }

    if (searchOptions.category) {
      conditions.push(eq(items.category, searchOptions.category))
    }

    if (searchOptions.rarityTier !== undefined) {
      conditions.push(eq(items.rarityTier, searchOptions.rarityTier))
    }

    if (searchOptions.minBaseValue !== undefined) {
      conditions.push(
        sql(`${items.baseValue.name} >= ${searchOptions.minBaseValue}`)
      )
    }

    if (searchOptions.maxBaseValue !== undefined) {
      conditions.push(
        sql(`${items.baseValue.name} <= ${searchOptions.maxBaseValue}`)
      )
    }

    if (searchOptions.minStackSize !== undefined) {
      conditions.push(
        sql(`${items.stackSize.name} >= ${searchOptions.minStackSize}`)
      )
    }

    if (searchOptions.maxStackSize !== undefined) {
      conditions.push(
        sql(`${items.stackSize.name} <= ${searchOptions.maxStackSize}`)
      )
    }

    if (searchOptions.isActive !== undefined) {
      conditions.push(eq(items.isActive, searchOptions.isActive))
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined

    // Build order by clause
    const orderBy = sortOptions.sortBy
      ? {
          column: sortOptions.sortBy,
          direction: sortOptions.sortOrder || 'asc',
        }
      : undefined

    return await this.findPaginated(paginationOptions, {
      where: whereClause,
      orderBy: orderBy as any,
    })
  }

  /**
   * Find similar items (same category and similar value range)
   */
  async findSimilarItems(itemId: number, limit: number = 5): Promise<Item[]> {
    const item = await this.findById(itemId)
    if (!item) return []

    const valueRange = item.baseValue * 0.2 // 20% range

    return await this.findAll({
      where: and(
        eq(items.category, item.category),
        eq(items.isActive, true),
        sql(`${items.id.name} != ${itemId}`),
        sql(
          `${items.baseValue.name} BETWEEN ${item.baseValue - valueRange} AND ${item.baseValue + valueRange}`
        )
      ),
      orderBy: {
        column: 'baseValue',
        direction: 'desc',
      },
      limit,
    })
  }

  /**
   * Get items with highest profit potential (high value, small stack)
   */
  async findHighProfitPotentialItems(limit: number = 20): Promise<Item[]> {
    try {
      // Items with high value-to-stack ratio
      const result = await this.db
        .select()
        .from(items)
        .where(
          and(eq(items.isActive, true), sql(`${items.baseValue.name} > 500`))
        )
        .orderBy(
          sql(`(${items.baseValue.name} * 1.0 / ${items.stackSize.name}) DESC`)
        )
        .limit(limit)

      return result
    } catch (error) {
      console.error('Error finding high profit potential items:', error)
      throw error
    }
  }

  /**
   * Bulk update items by category
   */
  async updateByCategory(
    category: string,
    updates: Partial<NewItem>
  ): Promise<number> {
    return await this.updateMany(eq(items.category, category), updates)
  }

  /**
   * Find duplicate items (same name, different IDs)
   */
  async findDuplicates(): Promise<
    { name: string; count: number; ids: number[] }[]
  > {
    try {
      const duplicates = await this.db
        .select({
          name: items.name,
          count: sql('COUNT(*)'),
          ids: sql('GROUP_CONCAT(id)'),
        })
        .from(items)
        .groupBy(items.name)
        .having(sql('COUNT(*) > 1'))

      return duplicates.map(d => ({
        name: d.name,
        count: Number(d.count),
        ids: (d.ids as string).split(',').map(Number),
      }))
    } catch (error) {
      console.error('Error finding duplicates:', error)
      throw error
    }
  }

  /**
   * Convert database item to Item model
   */
  toModel(dbItem: Item): ItemModel {
    return new ItemModel(dbItem)
  }

  /**
   * Convert database items to Item models
   */
  toModels(dbItems: Item[]): ItemModel[] {
    return dbItems.map(item => this.toModel(item))
  }
}
