import { eq, like, and, or, inArray, SQL, desc, asc, sql } from 'drizzle-orm'
import {
  BaseRepository,
  PaginatedResult,
  PaginationOptions,
} from './BaseRepository'
import { routeBookmarks, routeBookmarkNotes } from '../db/schema/bookmarks'
import { systems } from '../db/schema/systems'
import { items } from '../db/schema/items'
import {
  RouteBookmark,
  NewRouteBookmark,
  RouteBookmarkNote,
  NewRouteBookmarkNote,
} from '../db/schema'

export interface BookmarkSearchOptions {
  userId?: string
  sessionId?: string
  name?: string
  tags?: string[]
  startSystemId?: number
  endSystemId?: number
  itemIds?: number[]
  routeType?: 'single-hop' | 'multi-hop'
  riskLevel?: 'low' | 'medium' | 'high'
  minProfit?: number
  maxProfit?: number
  minDistance?: number
  maxDistance?: number
  isFavorite?: boolean
  isActive?: boolean
}

export interface BookmarkSortOptions {
  sortBy?:
    | 'name'
    | 'totalProfit'
    | 'efficiency'
    | 'totalDistance'
    | 'createdAt'
    | 'lastUsedAt'
    | 'timesUsed'
  sortOrder?: 'asc' | 'desc'
}

export interface BookmarkWithDetails extends RouteBookmark {
  startSystem: {
    id: number
    name: string
    galaxy: string
  }
  endSystem: {
    id: number
    name: string
    galaxy: string
  }
  items: {
    id: number
    name: string
    category: string
  }[]
  notes: RouteBookmarkNote[]
}

export class RouteBookmarkRepository extends BaseRepository<
  RouteBookmark,
  NewRouteBookmark
> {
  protected getTable() {
    return routeBookmarks
  }

  /**
   * Create a new route bookmark
   */
  async createBookmark(
    routeData: {
      routeId: string
      routeType: 'single-hop' | 'multi-hop'
      name: string
      description?: string
      tags?: string[]
      startSystemId: number
      endSystemId: number
      itemIds: number[]
      totalProfit: number
      totalDistance: number
      efficiency: number
      estimatedTravelTime: number
      cargoCapacity: number
      maxJumps: number
      riskLevel: 'low' | 'medium' | 'high'
    },
    userId?: string,
    sessionId?: string
  ): Promise<RouteBookmark> {
    const bookmarkData: NewRouteBookmark = {
      routeId: routeData.routeId,
      routeType: routeData.routeType,
      userId,
      sessionId,
      name: routeData.name,
      description: routeData.description,
      tags: routeData.tags ? routeData.tags.join(',') : undefined,
      startSystemId: routeData.startSystemId,
      endSystemId: routeData.endSystemId,
      itemIds: JSON.stringify(routeData.itemIds),
      totalProfit: routeData.totalProfit,
      totalDistance: routeData.totalDistance,
      efficiency: routeData.efficiency,
      estimatedTravelTime: routeData.estimatedTravelTime,
      cargoCapacity: routeData.cargoCapacity,
      maxJumps: routeData.maxJumps,
      riskLevel: routeData.riskLevel,
    }

    return await this.create(bookmarkData)
  }

  /**
   * Find bookmarks with full details
   */
  async findBookmarksWithDetails(
    searchOptions: BookmarkSearchOptions = {},
    sortOptions: BookmarkSortOptions = {},
    paginationOptions: PaginationOptions = {}
  ): Promise<PaginatedResult<BookmarkWithDetails>> {
    try {
      const conditions: SQL<unknown>[] = [eq(routeBookmarks.isActive, true)]

      // Apply search filters
      if (searchOptions.userId) {
        conditions.push(eq(routeBookmarks.userId, searchOptions.userId))
      }

      if (searchOptions.sessionId) {
        conditions.push(eq(routeBookmarks.sessionId, searchOptions.sessionId))
      }

      if (searchOptions.name) {
        conditions.push(like(routeBookmarks.name, `%${searchOptions.name}%`))
      }

      if (searchOptions.tags && searchOptions.tags.length > 0) {
        const tagConditions = searchOptions.tags.map(tag =>
          like(routeBookmarks.tags, `%${tag}%`)
        )
        conditions.push(or(...tagConditions))
      }

      if (searchOptions.startSystemId) {
        conditions.push(
          eq(routeBookmarks.startSystemId, searchOptions.startSystemId)
        )
      }

      if (searchOptions.endSystemId) {
        conditions.push(
          eq(routeBookmarks.endSystemId, searchOptions.endSystemId)
        )
      }

      if (searchOptions.routeType) {
        conditions.push(eq(routeBookmarks.routeType, searchOptions.routeType))
      }

      if (searchOptions.riskLevel) {
        conditions.push(eq(routeBookmarks.riskLevel, searchOptions.riskLevel))
      }

      if (searchOptions.minProfit) {
        conditions.push(
          sql.raw(
            `${routeBookmarks.totalProfit.name} >= ${searchOptions.minProfit}`
          )
        )
      }

      if (searchOptions.maxProfit) {
        conditions.push(
          sql.raw(
            `${routeBookmarks.totalProfit.name} <= ${searchOptions.maxProfit}`
          )
        )
      }

      if (searchOptions.minDistance) {
        conditions.push(
          sql.raw(
            `${routeBookmarks.totalDistance.name} >= ${searchOptions.minDistance}`
          )
        )
      }

      if (searchOptions.maxDistance) {
        conditions.push(
          sql.raw(
            `${routeBookmarks.totalDistance.name} <= ${searchOptions.maxDistance}`
          )
        )
      }

      if (searchOptions.isFavorite !== undefined) {
        conditions.push(eq(routeBookmarks.isFavorite, searchOptions.isFavorite))
      }

      // Get bookmarks with system details
      const query = this.db
        .select({
          bookmark: routeBookmarks,
          startSystem: {
            id: systems.id,
            name: systems.name,
            galaxy: systems.galaxy,
          },
        })
        .from(routeBookmarks)
        .leftJoin(systems, eq(routeBookmarks.startSystemId, systems.id))
        .where(and(...conditions))

      // Apply sorting
      const orderBy = sortOptions.sortBy
        ? {
            column: sortOptions.sortBy,
            direction: sortOptions.sortOrder || 'desc',
          }
        : {
            column: 'createdAt',
            direction: 'desc' as const,
          }

      if (orderBy.direction === 'desc') {
        query.orderBy(
          desc(routeBookmarks[orderBy.column as keyof typeof routeBookmarks])
        )
      } else {
        query.orderBy(
          asc(routeBookmarks[orderBy.column as keyof typeof routeBookmarks])
        )
      }

      // Apply pagination
      const { page = 1, limit = 10 } = paginationOptions
      const offset = (page - 1) * limit

      const results = await query.limit(limit).offset(offset)

      // Get total count for pagination
      const countQuery = await this.db
        .select({ count: sql.raw('COUNT(*)') })
        .from(routeBookmarks)
        .where(and(...conditions))

      const totalItems = Number(countQuery[0].count)
      const totalPages = Math.ceil(totalItems / limit)

      // Enrich results with end system, items, and notes
      const enrichedResults: BookmarkWithDetails[] = []

      for (const result of results) {
        try {
          const endSystem = await this.db
            .select({
              id: systems.id,
              name: systems.name,
              galaxy: systems.galaxy,
            })
            .from(systems)
            .where(eq(systems.id, result.bookmark.endSystemId))
            .limit(1)

          const itemIds = JSON.parse(result.bookmark.itemIds) as number[]
          const itemsData = await this.db
            .select({
              id: items.id,
              name: items.name,
              category: items.category,
            })
            .from(items)
            .where(inArray(items.id, itemIds))

          const notes = await this.db
            .select()
            .from(routeBookmarkNotes)
            .where(
              and(
                eq(routeBookmarkNotes.bookmarkId, result.bookmark.id!),
                eq(routeBookmarkNotes.isActive, true)
              )
            )
            .orderBy(desc(routeBookmarkNotes.createdAt))

          enrichedResults.push({
            ...result.bookmark,
            startSystem: result.startSystem || {
              id: 0,
              name: 'Unknown',
              galaxy: 'Unknown',
            },
            endSystem: endSystem[0] || {
              id: 0,
              name: 'Unknown',
              galaxy: 'Unknown',
            },
            items: itemsData,
            notes,
          })
        } catch (error) {
          console.error('Error enriching bookmark result:', error)
          continue
        }
      }

      return {
        data: enrichedResults,
        pagination: {
          page,
          limit,
          totalPages,
          totalItems,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
      }
    } catch (error) {
      console.error('Error finding bookmarks with details:', error)
      throw error
    }
  }

  /**
   * Find bookmarks by user or session
   */
  async findByUserOrSession(
    userId?: string,
    sessionId?: string
  ): Promise<RouteBookmark[]> {
    const conditions = [eq(routeBookmarks.isActive, true)]

    if (userId) {
      conditions.push(eq(routeBookmarks.userId, userId))
    } else if (sessionId) {
      conditions.push(eq(routeBookmarks.sessionId, sessionId))
    } else {
      return []
    }

    return await this.findAll({
      where: and(...conditions),
      orderBy: { column: 'createdAt', direction: 'desc' },
    })
  }

  /**
   * Find favorite bookmarks
   */
  async findFavorites(
    userId?: string,
    sessionId?: string
  ): Promise<RouteBookmark[]> {
    const conditions = [
      eq(routeBookmarks.isActive, true),
      eq(routeBookmarks.isFavorite, true),
    ]

    if (userId) {
      conditions.push(eq(routeBookmarks.userId, userId))
    } else if (sessionId) {
      conditions.push(eq(routeBookmarks.sessionId, sessionId))
    }

    return await this.findAll({
      where: and(...conditions),
      orderBy: { column: 'lastUsedAt', direction: 'desc' },
    })
  }

  /**
   * Update bookmark usage statistics
   */
  async recordUsage(bookmarkId: number): Promise<RouteBookmark | null> {
    const bookmark = await this.findById(bookmarkId)
    if (!bookmark) return null

    return await this.update(bookmarkId, {
      timesUsed: (bookmark.timesUsed || 0) + 1,
      lastUsedAt: new Date(),
    })
  }

  /**
   * Toggle favorite status
   */
  async toggleFavorite(bookmarkId: number): Promise<RouteBookmark | null> {
    const bookmark = await this.findById(bookmarkId)
    if (!bookmark) return null

    return await this.update(bookmarkId, {
      isFavorite: !bookmark.isFavorite,
    })
  }

  /**
   * Find bookmarks by tags
   */
  async findByTags(tags: string[]): Promise<RouteBookmark[]> {
    if (tags.length === 0) return []

    const tagConditions = tags.map(tag => like(routeBookmarks.tags, `%${tag}%`))

    return await this.findAll({
      where: and(eq(routeBookmarks.isActive, true), or(...tagConditions)),
      orderBy: { column: 'createdAt', direction: 'desc' },
    })
  }

  /**
   * Get popular bookmarks (most used)
   */
  async getPopularBookmarks(limit: number = 10): Promise<RouteBookmark[]> {
    return await this.findAll({
      where: eq(routeBookmarks.isActive, true),
      orderBy: { column: 'timesUsed', direction: 'desc' },
      limit,
    })
  }

  /**
   * Add a note to a bookmark
   */
  async addNote(
    bookmarkId: number,
    noteData: {
      title: string
      content: string
      noteType: 'general' | 'profit' | 'warning' | 'route_change'
    }
  ): Promise<RouteBookmarkNote> {
    try {
      const result = await this.db
        .insert(routeBookmarkNotes)
        .values({
          bookmarkId,
          ...noteData,
        })
        .returning()

      return result[0]
    } catch (error) {
      console.error('Error adding bookmark note:', error)
      throw error
    }
  }

  /**
   * Get notes for a bookmark
   */
  async getNotes(bookmarkId: number): Promise<RouteBookmarkNote[]> {
    return await this.db
      .select()
      .from(routeBookmarkNotes)
      .where(
        and(
          eq(routeBookmarkNotes.bookmarkId, bookmarkId),
          eq(routeBookmarkNotes.isActive, true)
        )
      )
      .orderBy(desc(routeBookmarkNotes.createdAt))
  }

  /**
   * Update a note
   */
  async updateNote(
    noteId: number,
    updates: Partial<NewRouteBookmarkNote>
  ): Promise<RouteBookmarkNote | null> {
    try {
      const result = await this.db
        .update(routeBookmarkNotes)
        .set({
          ...updates,
          updatedAt: new Date(),
        })
        .where(eq(routeBookmarkNotes.id, noteId))
        .returning()

      return result[0] || null
    } catch (error) {
      console.error('Error updating bookmark note:', error)
      throw error
    }
  }

  /**
   * Delete a note (soft delete)
   */
  async deleteNote(noteId: number): Promise<boolean> {
    try {
      const result = await this.db
        .update(routeBookmarkNotes)
        .set({
          isActive: false,
          updatedAt: new Date(),
        })
        .where(eq(routeBookmarkNotes.id, noteId))

      return result.changes > 0
    } catch (error) {
      console.error('Error deleting bookmark note:', error)
      throw error
    }
  }

  /**
   * Get bookmark statistics
   */
  async getBookmarkStats(
    userId?: string,
    sessionId?: string
  ): Promise<{
    totalBookmarks: number
    favoriteBookmarks: number
    totalUsage: number
    routeTypeDistribution: { type: string; count: number }[]
    riskDistribution: { level: string; count: number }[]
    averageProfit: number
    averageDistance: number
  }> {
    try {
      const conditions = [eq(routeBookmarks.isActive, true)]

      if (userId) {
        conditions.push(eq(routeBookmarks.userId, userId))
      } else if (sessionId) {
        conditions.push(eq(routeBookmarks.sessionId, sessionId))
      }

      const whereClause = and(...conditions)

      const [stats] = await this.db
        .select({
          totalBookmarks: sql.raw('COUNT(*)'),
          favoriteBookmarks: sql.raw(
            'SUM(CASE WHEN is_favorite = 1 THEN 1 ELSE 0 END)'
          ),
          totalUsage: sql.raw('SUM(times_used)'),
          averageProfit: sql.raw('AVG(total_profit)'),
          averageDistance: sql.raw('AVG(total_distance)'),
          routeTypes: sql.raw('GROUP_CONCAT(route_type)'),
          riskLevels: sql.raw('GROUP_CONCAT(risk_level)'),
        })
        .from(routeBookmarks)
        .where(whereClause)

      // Process route type distribution
      const routeTypes = (stats.routeTypes as string)?.split(',') || []
      const routeTypeDistribution = routeTypes.reduce(
        (acc, type) => {
          const existing = acc.find(item => item.type === type)
          if (existing) {
            existing.count++
          } else {
            acc.push({ type, count: 1 })
          }
          return acc
        },
        [] as { type: string; count: number }[]
      )

      // Process risk distribution
      const riskLevels = (stats.riskLevels as string)?.split(',') || []
      const riskDistribution = riskLevels.reduce(
        (acc, level) => {
          const existing = acc.find(item => item.level === level)
          if (existing) {
            existing.count++
          } else {
            acc.push({ level, count: 1 })
          }
          return acc
        },
        [] as { level: string; count: number }[]
      )

      return {
        totalBookmarks: Number(stats.totalBookmarks) || 0,
        favoriteBookmarks: Number(stats.favoriteBookmarks) || 0,
        totalUsage: Number(stats.totalUsage) || 0,
        routeTypeDistribution,
        riskDistribution,
        averageProfit: Math.round(Number(stats.averageProfit) || 0),
        averageDistance: Math.round(Number(stats.averageDistance) || 0),
      }
    } catch (error) {
      console.error('Error getting bookmark stats:', error)
      throw error
    }
  }
}
