import { eq, like, and, inArray, sql, SQL } from 'drizzle-orm'
import {
  BaseRepository,
  PaginatedResult,
  PaginationOptions,
} from './BaseRepository'
import { systems } from '../db/schema/systems'
import { System as SystemModel, GalacticCoordinates } from '../models/System'
import { System, NewSystem, EconomyType, EconomyStrength } from '../db/schema'

export interface SystemSearchOptions {
  name?: string
  economyType?: EconomyType
  economyStrength?: EconomyStrength
  minConflictLevel?: number
  maxConflictLevel?: number
  galaxy?: string
  region?: string
  isOutlawSystem?: boolean
  hasSpaceStation?: boolean
  hasTradingPosts?: boolean
  isActive?: boolean
}

export interface SystemSortOptions {
  sortBy?:
    | 'name'
    | 'economyType'
    | 'economyStrength'
    | 'conflictLevel'
    | 'galaxy'
    | 'createdAt'
  sortOrder?: 'asc' | 'desc'
}

export interface CoordinateSearchOptions {
  centerX: number
  centerY: number
  centerZ: number
  radius: number
}

export class SystemRepository extends BaseRepository<System, NewSystem> {
  protected getTable() {
    return systems
  }

  /**
   * Find system by name (exact match)
   */
  async findByName(name: string): Promise<System | null> {
    return await this.findOne(eq(systems.name, name))
  }

  /**
   * Search systems by name pattern
   */
  async searchByName(pattern: string): Promise<System[]> {
    return await this.findAll({
      where: like(systems.name, `%${pattern}%`),
    })
  }

  /**
   * Find systems by economy type
   */
  async findByEconomyType(economyType: EconomyType): Promise<System[]> {
    return await this.findByField('economyType', economyType)
  }

  /**
   * Find systems by economy strength
   */
  async findByEconomyStrength(strength: EconomyStrength): Promise<System[]> {
    return await this.findByField('economyStrength', strength)
  }

  /**
   * Find systems by galaxy
   */
  async findByGalaxy(galaxy: string): Promise<System[]> {
    return await this.findByField('galaxy', galaxy)
  }

  /**
   * Find systems by signal booster coordinates
   */
  async findBySignalBoosterCoords(coords: string): Promise<System | null> {
    return await this.findOne(eq(systems.signalBoosterCoords, coords))
  }

  /**
   * Find systems by portal address
   */
  async findByPortalAddress(address: string): Promise<System | null> {
    return await this.findOne(eq(systems.portalAddress, address))
  }

  /**
   * Find systems within coordinate radius
   */
  async findWithinRadius(options: CoordinateSearchOptions): Promise<System[]> {
    const { centerX, centerY, centerZ, radius } = options

    try {
      const result = await this.db
        .select()
        .from(systems)
        .where(
          and(
            eq(systems.isActive, true),
            sql(`
              SQRT(
                POWER(COALESCE(galactic_coord_x, 0) - ${centerX}, 2) +
                POWER(COALESCE(galactic_coord_y, 0) - ${centerY}, 2) +
                POWER(COALESCE(galactic_coord_z, 0) - ${centerZ}, 2)
              ) <= ${radius}
            `)
          )
        )
        .orderBy(
          sql(`
          SQRT(
            POWER(COALESCE(galactic_coord_x, 0) - ${centerX}, 2) +
            POWER(COALESCE(galactic_coord_y, 0) - ${centerY}, 2) +
            POWER(COALESCE(galactic_coord_z, 0) - ${centerZ}, 2)
          )
        `)
        )

      return result
    } catch (error) {
      console.error('Error finding systems within radius:', error)
      throw error
    }
  }

  /**
   * Find nearest systems to given coordinates
   */
  async findNearest(
    coords: GalacticCoordinates,
    limit: number = 10
  ): Promise<
    {
      system: System
      distance: number
    }[]
  > {
    const { x, y, z } = coords

    try {
      const result = await this.db
        .select({
          system: systems,
          distance: sql(`
            SQRT(
              POWER(COALESCE(galactic_coord_x, 0) - ${x}, 2) +
              POWER(COALESCE(galactic_coord_y, 0) - ${y}, 2) +
              POWER(COALESCE(galactic_coord_z, 0) - ${z}, 2)
            )
          `),
        })
        .from(systems)
        .where(eq(systems.isActive, true))
        .orderBy(
          sql(`
          SQRT(
            POWER(COALESCE(galactic_coord_x, 0) - ${x}, 2) +
            POWER(COALESCE(galactic_coord_y, 0) - ${y}, 2) +
            POWER(COALESCE(galactic_coord_z, 0) - ${z}, 2)
          )
        `)
        )
        .limit(limit)

      return result.map(r => ({
        system: r.system,
        distance: Number(r.distance),
      }))
    } catch (error) {
      console.error('Error finding nearest systems:', error)
      throw error
    }
  }

  /**
   * Get all unique economy types
   */
  async getEconomyTypes(): Promise<EconomyType[]> {
    try {
      const result = await this.db
        .selectDistinct({ economyType: systems.economyType })
        .from(systems)
        .where(eq(systems.isActive, true))

      return result.map(r => r.economyType).sort()
    } catch (error) {
      console.error('Error getting economy types:', error)
      throw error
    }
  }

  /**
   * Get economy distribution statistics
   */
  async getEconomyStats(): Promise<
    {
      economyType: EconomyType
      totalSystems: number
      averageStrength: number
      strengthDistribution: { strength: number; count: number }[]
    }[]
  > {
    try {
      const result = await this.db
        .select({
          economyType: systems.economyType,
          totalSystems: sql('COUNT(*)'),
          averageStrength: sql('AVG(economy_strength)'),
          strengthDistribution: sql('GROUP_CONCAT(economy_strength)'),
        })
        .from(systems)
        .where(eq(systems.isActive, true))
        .groupBy(systems.economyType)

      return result.map(r => {
        const strengths = (r.strengthDistribution as string)
          .split(',')
          .map(Number)
        const strengthCounts = [1, 2, 3].map(strength => ({
          strength,
          count: strengths.filter(s => s === strength).length,
        }))

        return {
          economyType: r.economyType,
          totalSystems: Number(r.totalSystems),
          averageStrength: Math.round(Number(r.averageStrength) * 10) / 10,
          strengthDistribution: strengthCounts,
        }
      })
    } catch (error) {
      console.error('Error getting economy stats:', error)
      throw error
    }
  }

  /**
   * Get conflict level distribution
   */
  async getConflictStats(): Promise<
    {
      level: number
      name: string
      count: number
      percentage: number
    }[]
  > {
    try {
      const result = await this.db
        .select({
          conflictLevel: systems.conflictLevel,
          count: sql('COUNT(*)'),
        })
        .from(systems)
        .where(eq(systems.isActive, true))
        .groupBy(systems.conflictLevel)

      const total = result.reduce((sum, r) => sum + Number(r.count), 0)

      const conflictNames = {
        0: 'Peaceful',
        1: 'Low Conflict',
        2: 'Medium Conflict',
        3: 'High Conflict',
      }

      return result
        .map(r => ({
          level: r.conflictLevel || 0,
          name:
            conflictNames[
              (r.conflictLevel || 0) as keyof typeof conflictNames
            ] || 'Unknown',
          count: Number(r.count),
          percentage: Math.round((Number(r.count) / total) * 100),
        }))
        .sort((a, b) => a.level - b.level)
    } catch (error) {
      console.error('Error getting conflict stats:', error)
      throw error
    }
  }

  /**
   * Find best trading systems (high economy strength, has stations)
   */
  async findBestTradingSystems(
    economyTypes?: EconomyType[],
    limit: number = 20
  ): Promise<System[]> {
    const conditions = [
      eq(systems.isActive, true),
      eq(systems.hasSpaceStation, true),
      sql(`${systems.economyStrength.name} >= 2`), // Average or strong economy
    ]

    if (economyTypes && economyTypes.length > 0) {
      conditions.push(inArray(systems.economyType, economyTypes))
    }

    return await this.findAll({
      where: and(...conditions),
      orderBy: {
        column: 'economyStrength',
        direction: 'desc',
      },
      limit,
    })
  }

  /**
   * Find safe systems (low conflict, not outlaw)
   */
  async findSafeSystems(limit: number = 50): Promise<System[]> {
    return await this.findAll({
      where: and(
        eq(systems.isActive, true),
        eq(systems.isOutlawSystem, false),
        sql(`COALESCE(${systems.conflictLevel.name}, 1) <= 1`)
      ),
      orderBy: {
        column: 'economyStrength',
        direction: 'desc',
      },
      limit,
    })
  }

  /**
   * Search systems with complex filters
   */
  async searchSystems(
    searchOptions: SystemSearchOptions = {},
    sortOptions: SystemSortOptions = {},
    paginationOptions: PaginationOptions = {}
  ): Promise<PaginatedResult<System>> {
    const conditions: SQL<unknown>[] = []

    if (searchOptions.name) {
      conditions.push(like(systems.name, `%${searchOptions.name}%`))
    }

    if (searchOptions.economyType) {
      conditions.push(eq(systems.economyType, searchOptions.economyType))
    }

    if (searchOptions.economyStrength) {
      conditions.push(
        eq(systems.economyStrength, searchOptions.economyStrength)
      )
    }

    if (searchOptions.minConflictLevel !== undefined) {
      conditions.push(
        sql(
          `COALESCE(${systems.conflictLevel.name}, 0) >= ${searchOptions.minConflictLevel}`
        )
      )
    }

    if (searchOptions.maxConflictLevel !== undefined) {
      conditions.push(
        sql(
          `COALESCE(${systems.conflictLevel.name}, 0) <= ${searchOptions.maxConflictLevel}`
        )
      )
    }

    if (searchOptions.galaxy) {
      conditions.push(eq(systems.galaxy, searchOptions.galaxy))
    }

    if (searchOptions.region) {
      conditions.push(like(systems.region, `%${searchOptions.region}%`))
    }

    if (searchOptions.isOutlawSystem !== undefined) {
      conditions.push(eq(systems.isOutlawSystem, searchOptions.isOutlawSystem))
    }

    if (searchOptions.hasSpaceStation !== undefined) {
      conditions.push(
        eq(systems.hasSpaceStation, searchOptions.hasSpaceStation)
      )
    }

    if (searchOptions.hasTradingPosts !== undefined) {
      conditions.push(
        eq(systems.hasTradingPosts, searchOptions.hasTradingPosts)
      )
    }

    if (searchOptions.isActive !== undefined) {
      conditions.push(eq(systems.isActive, searchOptions.isActive))
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined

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
   * Find duplicate systems (same coordinates or name)
   */
  async findDuplicates(): Promise<
    {
      type: 'name' | 'coordinates'
      value: string
      systems: System[]
    }[]
  > {
    try {
      // Find name duplicates
      const nameDuplicates = await this.db
        .select({
          name: systems.name,
          count: sql('COUNT(*)'),
          ids: sql('GROUP_CONCAT(id)'),
        })
        .from(systems)
        .groupBy(systems.name)
        .having(sql('COUNT(*) > 1'))

      // Find coordinate duplicates
      const coordDuplicates = await this.db
        .select({
          coords: sql(
            'galactic_coord_x || "," || galactic_coord_y || "," || galactic_coord_z'
          ),
          count: sql('COUNT(*)'),
          ids: sql('GROUP_CONCAT(id)'),
        })
        .from(systems)
        .where(
          and(
            sql('galactic_coord_x IS NOT NULL'),
            sql('galactic_coord_y IS NOT NULL'),
            sql('galactic_coord_z IS NOT NULL')
          )
        )
        .groupBy(sql('galactic_coord_x, galactic_coord_y, galactic_coord_z'))
        .having(sql('COUNT(*) > 1'))

      const duplicates: {
        type: 'name' | 'coordinates'
        value: string
        systems: System[]
      }[] = []

      // Process name duplicates
      for (const dup of nameDuplicates) {
        const ids = (dup.ids as string).split(',').map(Number)
        const systemList = await this.findByIds(ids)
        duplicates.push({
          type: 'name',
          value: dup.name,
          systems: systemList,
        })
      }

      // Process coordinate duplicates
      for (const dup of coordDuplicates) {
        const ids = (dup.ids as string).split(',').map(Number)
        const systemList = await this.findByIds(ids)
        duplicates.push({
          type: 'coordinates',
          value: dup.coords as string,
          systems: systemList,
        })
      }

      return duplicates
    } catch (error) {
      console.error('Error finding duplicates:', error)
      throw error
    }
  }

  /**
   * Get systems by galaxy with statistics
   */
  async getGalaxyStats(): Promise<
    {
      galaxy: string
      systemCount: number
      economyDistribution: { type: EconomyType; count: number }[]
      averageConflictLevel: number
    }[]
  > {
    try {
      const result = await this.db
        .select({
          galaxy: systems.galaxy,
          systemCount: sql('COUNT(*)'),
          economyTypes: sql('GROUP_CONCAT(economy_type)'),
          averageConflict: sql('AVG(COALESCE(conflict_level, 0))'),
        })
        .from(systems)
        .where(eq(systems.isActive, true))
        .groupBy(systems.galaxy)

      return result.map(r => {
        const economies = (r.economyTypes as string).split(',')
        const economyDistribution = economies.reduce(
          (acc, type) => {
            const existing = acc.find(e => e.type === type)
            if (existing) {
              existing.count++
            } else {
              acc.push({ type: type as EconomyType, count: 1 })
            }
            return acc
          },
          [] as { type: EconomyType; count: number }[]
        )

        return {
          galaxy: r.galaxy,
          systemCount: Number(r.systemCount),
          economyDistribution,
          averageConflictLevel: Math.round(Number(r.averageConflict) * 10) / 10,
        }
      })
    } catch (error) {
      console.error('Error getting galaxy stats:', error)
      throw error
    }
  }

  /**
   * Update system coordinates
   */
  async updateCoordinates(
    systemId: number,
    coordinates: {
      signalBoosterCoords?: string
      portalAddress?: string
      galacticCoords?: GalacticCoordinates
    }
  ): Promise<System | null> {
    const updates: Partial<NewSystem> = {}

    if (coordinates.signalBoosterCoords) {
      updates.signalBoosterCoords = coordinates.signalBoosterCoords
    }

    if (coordinates.portalAddress) {
      updates.portalAddress = coordinates.portalAddress
    }

    if (coordinates.galacticCoords) {
      updates.galacticCoordX = coordinates.galacticCoords.x
      updates.galacticCoordY = coordinates.galacticCoords.y
      updates.galacticCoordZ = coordinates.galacticCoords.z
    }

    return await this.update(systemId, updates)
  }

  /**
   * Convert database system to System model
   */
  toModel(dbSystem: System): SystemModel {
    return new SystemModel(dbSystem)
  }

  /**
   * Convert database systems to System models
   */
  toModels(dbSystems: System[]): SystemModel[] {
    return dbSystems.map(system => this.toModel(system))
  }
}
