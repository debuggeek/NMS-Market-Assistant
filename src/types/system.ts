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

interface EconomyInfo {
  type: string
  strength: string
  buyModifier: number
  sellModifier: number
  description: string
}

interface ConflictInfo {
  level: number
  name: string
  description: string
}

export interface System {
  id: string
  name: string
  coordinates?: ParsedCoordinates | string
  economy: EconomyInfo
  conflict: ConflictInfo
  galaxy: string
  region?: string
  discoveredBy?: string
  isOutlawSystem: boolean
  hasSpaceStation: boolean
  hasTradingPosts: boolean
  tradingRating: number
  isSuitableForTrading: boolean
  notes?: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface CreateSystemRequest {
  name: string
  coordinates?: string
  economyType: string
  economyStrength?: number
  conflictLevel?: number | null
  galaxy: string
  description?: string
}

export interface UpdateSystemRequest {
  name?: string
  coordinates?: string
  economyType?: string
  economyStrength?: number
  conflictLevel?: number | null
  galaxy?: string
  description?: string
}

export type EconomyType =
  | 'trading'
  | 'manufacturing'
  | 'technology'
  | 'mining'
  | 'power_generation'
  | 'scientific'
  | 'experimental'
  | 'mercantile'
  | 'shipping'
  | 'material_fusion'
  | 'metal_processing'
  | 'construction'
  | 'advanced_materials'
  | 'ore_processing'
  | 'unknown'

export type ConflictLevel =
  | 'peaceful'
  | 'low'
  | 'medium'
  | 'high'
  | 'aggressive'
  | 'unknown'

export const ECONOMY_TYPES: Record<EconomyType, string> = {
  trading: 'Trading',
  manufacturing: 'Manufacturing',
  technology: 'Technology',
  mining: 'Mining',
  power_generation: 'Power Generation',
  scientific: 'Scientific',
  experimental: 'Experimental',
  mercantile: 'Mercantile',
  shipping: 'Shipping',
  material_fusion: 'Material Fusion',
  metal_processing: 'Metal Processing',
  construction: 'Construction',
  advanced_materials: 'Advanced Materials',
  ore_processing: 'Ore Processing',
  unknown: 'Unknown',
}

export const CONFLICT_LEVELS: Record<ConflictLevel, string> = {
  peaceful: 'Peaceful',
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  aggressive: 'Aggressive',
  unknown: 'Unknown',
}
