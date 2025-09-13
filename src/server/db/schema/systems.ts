import { sqliteTable, text, integer, real, index } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const systems = sqliteTable('systems', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  
  // Coordinate data - supporting multiple formats
  signalBoosterCoords: text('signal_booster_coords'), // Format: HUKYA:046A:0081:0D6D:0038
  portalAddress: text('portal_address'), // 12-digit glyph sequence
  galacticCoordX: integer('galactic_coord_x'), // X coordinate in galactic grid
  galacticCoordY: integer('galactic_coord_y'), // Y coordinate in galactic grid  
  galacticCoordZ: integer('galactic_coord_z'), // Z coordinate in galactic grid
  
  // Economy data
  economyType: text('economy_type').notNull(), // Trading, Manufacturing, Mining, etc.
  economyStrength: integer('economy_strength').notNull(), // 1=Weak, 2=Average, 3=Strong
  economyBuyModifier: real('economy_buy_modifier'), // Buy price modifier (-0.30 to 0.0)
  economySellModifier: real('economy_sell_modifier'), // Sell price modifier (0.0 to +0.80)
  
  // System characteristics
  conflictLevel: integer('conflict_level'), // 0=Peaceful, 1=Low, 2=Medium, 3=High
  galaxy: text('galaxy').notNull().default('Euclid'), // Galaxy name
  region: text('region'), // Region name if known
  
  // Discovery data
  discoveredBy: text('discovered_by'), // Player who discovered/reported
  isOutlawSystem: integer('is_outlaw_system', { mode: 'boolean' }).notNull().default(false),
  hasSpaceStation: integer('has_space_station', { mode: 'boolean' }).notNull().default(true),
  hasTradingPosts: integer('has_trading_posts', { mode: 'boolean' }).notNull().default(true),
  
  // Metadata
  notes: text('notes'), // Additional notes about the system
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`)
}, (table) => ({
  nameIdx: index('systems_name_idx').on(table.name),
  economyTypeIdx: index('systems_economy_type_idx').on(table.economyType),
  economyStrengthIdx: index('systems_economy_strength_idx').on(table.economyStrength),
  galaxyIdx: index('systems_galaxy_idx').on(table.galaxy),
  outlawIdx: index('systems_outlaw_idx').on(table.isOutlawSystem),
  coordsIdx: index('systems_coords_idx').on(table.galacticCoordX, table.galacticCoordY, table.galacticCoordZ),
  activeIdx: index('systems_active_idx').on(table.isActive)
}));