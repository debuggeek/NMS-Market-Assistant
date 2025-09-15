export interface System {
  id: string;
  name: string;
  coordinates: string;
  economyType: EconomyType;
  conflictLevel: ConflictLevel;
  galaxy: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSystemRequest {
  name: string;
  coordinates: string;
  economyType: EconomyType;
  conflictLevel: ConflictLevel;
  galaxy: string;
  description?: string;
}

export interface UpdateSystemRequest {
  name?: string;
  coordinates?: string;
  economyType?: EconomyType;
  conflictLevel?: ConflictLevel;
  galaxy?: string;
  description?: string;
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
  | 'ore_processing';

export type ConflictLevel = 'peaceful' | 'low' | 'medium' | 'high' | 'aggressive';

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
};

export const CONFLICT_LEVELS: Record<ConflictLevel, string> = {
  peaceful: 'Peaceful',
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  aggressive: 'Aggressive',
};