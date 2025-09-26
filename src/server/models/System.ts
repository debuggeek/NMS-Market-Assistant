import { z } from 'zod'
import {
  System as DbSystem,
  NewSystem as DbNewSystem,
  EconomyType,
  EconomyStrength,
} from '../db/schema'
import { validateSystem, validateNewSystem } from '../db/validation'

interface GalacticCoordinates {
  x: number
  y: number
  z: number
}

interface ParsedCoordinates {
  signalBooster?: string
  portal?: string
  galactic?: GalacticCoordinates
}

export class System {
  public readonly id?: number
  public readonly name: string
  public readonly signalBoosterCoords?: string
  public readonly portalAddress?: string
  public readonly galacticCoordX?: number
  public readonly galacticCoordY?: number
  public readonly galacticCoordZ?: number
  public readonly economyType: EconomyType
  public readonly economyStrength: EconomyStrength
  public readonly economyBuyModifier?: number
  public readonly economySellModifier?: number
  public readonly conflictLevel?: number
  public readonly galaxy: string
  public readonly region?: string
  public readonly discoveredBy?: string
  public readonly isOutlawSystem: boolean
  public readonly hasSpaceStation: boolean
  public readonly hasTradingPosts: boolean
  public readonly notes?: string
  public readonly isActive: boolean
  public readonly createdAt?: Date
  public readonly updatedAt?: Date

  constructor(data: DbSystem) {
    const validatedData = validateSystem(data)

    this.id = validatedData.id
    this.name = validatedData.name
    this.signalBoosterCoords = validatedData.signalBoosterCoords
    this.portalAddress = validatedData.portalAddress
    this.galacticCoordX = validatedData.galacticCoordX
    this.galacticCoordY = validatedData.galacticCoordY
    this.galacticCoordZ = validatedData.galacticCoordZ
    this.economyType = validatedData.economyType
    this.economyStrength = validatedData.economyStrength
    this.economyBuyModifier = validatedData.economyBuyModifier
    this.economySellModifier = validatedData.economySellModifier
    this.conflictLevel = validatedData.conflictLevel
    this.galaxy = validatedData.galaxy
    this.region = validatedData.region
    this.discoveredBy = validatedData.discoveredBy
    this.isOutlawSystem = validatedData.isOutlawSystem
    this.hasSpaceStation = validatedData.hasSpaceStation
    this.hasTradingPosts = validatedData.hasTradingPosts
    this.notes = validatedData.notes
    this.isActive = validatedData.isActive
    this.createdAt = validatedData.createdAt
    this.updatedAt = validatedData.updatedAt
  }

  /**
   * Create a new System instance from raw data with validation
   */
  static create(
    data: DbNewSystem
  ): Omit<System, 'id' | 'createdAt' | 'updatedAt'> {
    const validatedData = validateNewSystem(data)
    return new System({
      ...validatedData,
      id: undefined,
      createdAt: undefined,
      updatedAt: undefined,
    } as DbSystem)
  }

  /**
   * Parse signal booster coordinates into components
   * Format: HUKYA:046A:0081:0D6D:0038
   */
  static parseSignalBoosterCoords(coords: string): {
    prefix: string
    planetIndex: string
    x: string
    z: string
    y: string
  } | null {
    const regex =
      /^([A-Z0-9]{5}):([A-F0-9]{4}):([A-F0-9]{4}):([A-F0-9]{4}):([A-F0-9]{4})$/
    const match = coords.match(regex)

    if (!match) return null

    return {
      prefix: match[1],
      planetIndex: match[2],
      x: match[3],
      z: match[4],
      y: match[5],
    }
  }

  /**
   * Convert signal booster coordinates to galactic coordinates
   */
  static signalBoosterToGalactic(
    signalBoosterCoords: string
  ): GalacticCoordinates | null {
    const parsed = this.parseSignalBoosterCoords(signalBoosterCoords)
    if (!parsed) return null

    // Convert hex to decimal and apply NMS coordinate conversion
    const x = parseInt(parsed.x, 16) - 2048
    const y = parseInt(parsed.y, 16) - 128
    const z = parseInt(parsed.z, 16) - 2048

    return { x, y, z }
  }

  /**
   * Convert galactic coordinates to signal booster format
   */
  static galacticToSignalBooster(
    coords: GalacticCoordinates,
    prefix: string = 'HUKYA',
    planetIndex: string = '046A'
  ): string {
    const x = (coords.x + 2048).toString(16).toUpperCase().padStart(4, '0')
    const y = (coords.y + 128).toString(16).toUpperCase().padStart(4, '0')
    const z = (coords.z + 2048).toString(16).toUpperCase().padStart(4, '0')

    return `${prefix}:${planetIndex}:${x}:${z}:${y}`
  }

  /**
   * Parse portal address into components
   * Format: 12-digit hex sequence representing planet and coordinates
   */
  static parsePortalAddress(address: string): {
    planet: string
    coords: GalacticCoordinates
  } | null {
    if (!/^[A-F0-9]{12}$/i.test(address)) return null

    // Portal address encodes coordinates in a specific format
    const planetGlyph = address.substring(0, 1)
    const yGlyph = address.substring(1, 4)
    const zGlyph = address.substring(4, 7)
    const xGlyph = address.substring(7, 10)
    const systemGlyph = address.substring(10, 12)

    const x = parseInt(xGlyph, 16) - 2048
    const y = parseInt(yGlyph, 16) - 128
    const z = parseInt(zGlyph, 16) - 2048

    return {
      planet: planetGlyph + systemGlyph,
      coords: { x, y, z },
    }
  }

  /**
   * Calculate distance to another system using galactic coordinates
   */
  calculateDistanceTo(otherSystem: System): number | null {
    const thisCoords = this.getGalacticCoordinates()
    const otherCoords = otherSystem.getGalacticCoordinates()

    if (!thisCoords || !otherCoords) return null

    const dx = thisCoords.x - otherCoords.x
    const dy = thisCoords.y - otherCoords.y
    const dz = thisCoords.z - otherCoords.z

    return Math.sqrt(dx * dx + dy * dy + dz * dz)
  }

  /**
   * Get galactic coordinates from any available coordinate format
   */
  getGalacticCoordinates(): GalacticCoordinates | null {
    // Direct galactic coordinates
    if (
      this.galacticCoordX !== undefined &&
      this.galacticCoordY !== undefined &&
      this.galacticCoordZ !== undefined
    ) {
      return {
        x: this.galacticCoordX,
        y: this.galacticCoordY,
        z: this.galacticCoordZ,
      }
    }

    // Convert from signal booster coordinates
    if (this.signalBoosterCoords) {
      return System.signalBoosterToGalactic(this.signalBoosterCoords)
    }

    // Convert from portal address
    if (this.portalAddress) {
      const parsed = System.parsePortalAddress(this.portalAddress)
      return parsed?.coords || null
    }

    return null
  }

  /**
   * Get all available coordinate formats
   */
  getAllCoordinates(): ParsedCoordinates {
    const galactic = this.getGalacticCoordinates()

    return {
      signalBooster: this.signalBoosterCoords,
      portal: this.portalAddress,
      galactic: galactic || undefined,
    }
  }

  /**
   * Get economy description based on type and strength
   */
  getEconomyDescription(): {
    type: string
    strength: string
    buyModifier: number
    sellModifier: number
    description: string
  } {
    const strengthNames = {
      1: 'Weak',
      2: 'Average',
      3: 'Strong',
    }

    const typeDescriptions = {
      Trading: 'Focused on commerce and trade goods',
      Manufacturing: 'Industrial production and refined materials',
      Mining: 'Resource extraction and raw materials',
      Scientific: 'Research facilities and technology',
      'Advanced Materials': 'High-tech component manufacturing',
      Technology: 'Cutting-edge technological development',
      'Power Generation': 'Energy production and distribution',
    }

    // Calculate modifiers based on economy type and strength
    const baseModifiers = {
      Trading: { buy: -0.05, sell: 0.1 },
      Manufacturing: { buy: -0.1, sell: 0.05 },
      Mining: { buy: -0.15, sell: 0.0 },
      Scientific: { buy: -0.05, sell: 0.15 },
      'Advanced Materials': { buy: -0.2, sell: 0.1 },
      Technology: { buy: -0.1, sell: 0.2 },
      'Power Generation': { buy: -0.25, sell: 0.05 },
    }

    const base = baseModifiers[this.economyType] || { buy: 0, sell: 0 }
    const strengthMultiplier = this.economyStrength * 0.5

    if (this.economyType === 'Unknown') {
      return {
        type: 'Unknown',
        strength: strengthNames[this.economyStrength] || 'Unknown',
        buyModifier: 0,
        sellModifier: 0,
        description: 'Economy type not specified',
      }
    }

    return {
      type: this.economyType,
      strength: strengthNames[this.economyStrength] || 'Unknown',
      buyModifier: this.economyBuyModifier ?? base.buy * strengthMultiplier,
      sellModifier: this.economySellModifier ?? base.sell * strengthMultiplier,
      description: typeDescriptions[this.economyType] || 'Unknown economy type',
    }
  }

  /**
   * Get conflict level description
   */
  getConflictDescription(): {
    level: number
    name: string
    description: string
  } {
    const descriptions = {
      0: { name: 'Peaceful', description: 'No hostile presence detected' },
      1: { name: 'Low Conflict', description: 'Minimal pirate activity' },
      2: { name: 'Medium Conflict', description: 'Moderate pirate presence' },
      3: { name: 'High Conflict', description: 'Dangerous pirate activity' },
    }

    if (this.conflictLevel === null || this.conflictLevel === undefined) {
      return {
        level: -1,
        name: 'Unknown',
        description: 'Conflict level not specified',
      }
    }

    const level = this.conflictLevel
    return {
      level,
      ...(descriptions[level as keyof typeof descriptions] || descriptions[1]),
    }
  }

  /**
   * Check if system is suitable for trading
   */
  isSuitableForTrading(): boolean {
    return (
      this.isActive &&
      (this.hasSpaceStation || this.hasTradingPosts) &&
      !this.isOutlawSystem
    )
  }

  /**
   * Get trading opportunities rating (0-100)
   */
  getTradingRating(): number {
    let rating = 50 // Base rating

    // Economy strength bonus
    rating += this.economyStrength * 10

    // Economy type bonuses
    if (this.economyType === 'Trading') rating += 20
    if (this.economyType === 'Manufacturing') rating += 10

    // Station availability
    if (this.hasSpaceStation) rating += 15
    if (this.hasTradingPosts) rating += 10

    // Conflict penalty
    rating -= (this.conflictLevel || 1) * 5

    // Outlaw system penalty
    if (this.isOutlawSystem) rating -= 25

    return Math.max(0, Math.min(100, rating))
  }

  /**
   * Validate system data
   */
  validate(): { valid: boolean; errors?: z.ZodError } {
    try {
      validateSystem(this.toDbObject())
      return { valid: true }
    } catch (error) {
      if (error instanceof z.ZodError) {
        return { valid: false, errors: error }
      }
      throw error
    }
  }

  /**
   * Convert to database object format
   */
  toDbObject(): DbSystem {
    return {
      id: this.id,
      name: this.name,
      signalBoosterCoords: this.signalBoosterCoords,
      portalAddress: this.portalAddress,
      galacticCoordX: this.galacticCoordX,
      galacticCoordY: this.galacticCoordY,
      galacticCoordZ: this.galacticCoordZ,
      economyType: this.economyType,
      economyStrength: this.economyStrength,
      economyBuyModifier: this.economyBuyModifier,
      economySellModifier: this.economySellModifier,
      conflictLevel: this.conflictLevel,
      galaxy: this.galaxy,
      region: this.region,
      discoveredBy: this.discoveredBy,
      isOutlawSystem: this.isOutlawSystem,
      hasSpaceStation: this.hasSpaceStation,
      hasTradingPosts: this.hasTradingPosts,
      notes: this.notes,
      isActive: this.isActive,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    }
  }

  /**
   * Convert to JSON representation
   */
  toJSON(): Record<string, any> {
    const economyInfo = this.getEconomyDescription()
    const conflictInfo = this.getConflictDescription()
    const coordinates = this.getAllCoordinates()

    return {
      id: this.id,
      name: this.name,
      coordinates: coordinates,
      economy: economyInfo,
      conflict: conflictInfo,
      galaxy: this.galaxy,
      region: this.region,
      discoveredBy: this.discoveredBy,
      isOutlawSystem: this.isOutlawSystem,
      hasSpaceStation: this.hasSpaceStation,
      hasTradingPosts: this.hasTradingPosts,
      tradingRating: this.getTradingRating(),
      isSuitableForTrading: this.isSuitableForTrading(),
      notes: this.notes,
      isActive: this.isActive,
      createdAt: this.createdAt?.toISOString(),
      updatedAt: this.updatedAt?.toISOString(),
    }
  }

  /**
   * Create System from JSON data
   */
  static fromJSON(data: any): System {
    return new System({
      id: data.id,
      name: data.name,
      signalBoosterCoords: data.signalBoosterCoords,
      portalAddress: data.portalAddress,
      galacticCoordX: data.galacticCoordX,
      galacticCoordY: data.galacticCoordY,
      galacticCoordZ: data.galacticCoordZ,
      economyType: data.economyType,
      economyStrength: data.economyStrength,
      economyBuyModifier: data.economyBuyModifier,
      economySellModifier: data.economySellModifier,
      conflictLevel: data.conflictLevel,
      galaxy: data.galaxy || 'Euclid',
      region: data.region,
      discoveredBy: data.discoveredBy,
      isOutlawSystem: data.isOutlawSystem ?? false,
      hasSpaceStation: data.hasSpaceStation ?? true,
      hasTradingPosts: data.hasTradingPosts ?? true,
      notes: data.notes,
      isActive: data.isActive ?? true,
      createdAt: data.createdAt ? new Date(data.createdAt) : undefined,
      updatedAt: data.updatedAt ? new Date(data.updatedAt) : undefined,
    })
  }
}

export type {
  DbSystem as SystemData,
  DbNewSystem as NewSystemData,
  GalacticCoordinates,
  ParsedCoordinates,
}
