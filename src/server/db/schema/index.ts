// Import and export all schema definitions
import { items } from './items';
import { systems } from './systems';
import { prices } from './prices';
import { routeBookmarks, routeBookmarkNotes } from './bookmarks';

export { items, systems, prices, routeBookmarks, routeBookmarkNotes };

// Export types for each table
export type Item = typeof items.$inferSelect;
export type NewItem = typeof items.$inferInsert;

export type System = typeof systems.$inferSelect;
export type NewSystem = typeof systems.$inferInsert;

export type Price = typeof prices.$inferSelect;
export type NewPrice = typeof prices.$inferInsert;

export type RouteBookmark = typeof routeBookmarks.$inferSelect;
export type NewRouteBookmark = typeof routeBookmarks.$inferInsert;

export type RouteBookmarkNote = typeof routeBookmarkNotes.$inferSelect;
export type NewRouteBookmarkNote = typeof routeBookmarkNotes.$inferInsert;

// Re-export common economy types and constants based on research
export const ECONOMY_TYPES = [
  'Trading',
  'Manufacturing', 
  'Mining',
  'Scientific',
  'Advanced Materials',
  'Technology',
  'Power Generation'
] as const;

export const ECONOMY_STRENGTHS = [1, 2, 3] as const; // Weak, Average, Strong

export const RARITY_TIERS = [1, 2, 3, 4, 5] as const; // 1 = highest rarity

export const STATION_TYPES = [
  'space_station',
  'trading_post', 
  'outpost',
  'freighter'
] as const;

export const SUPPLY_DEMAND_LEVELS = [
  'none',
  'low',
  'medium', 
  'high'
] as const;

export const DATA_SOURCES = [
  'manual_entry',
  'save_file',
  'community_api',
  'estimated'
] as const;

export type EconomyType = typeof ECONOMY_TYPES[number];
export type EconomyStrength = typeof ECONOMY_STRENGTHS[number];
export type RarityTier = typeof RARITY_TIERS[number];
export type StationType = typeof STATION_TYPES[number];
export type SupplyDemandLevel = typeof SUPPLY_DEMAND_LEVELS[number];
export type DataSource = typeof DATA_SOURCES[number];