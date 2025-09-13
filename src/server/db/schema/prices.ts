import { sqliteTable, text, integer, real, index } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { items } from './items';
import { systems } from './systems';

export const prices = sqliteTable('prices', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  
  // Foreign keys
  itemId: integer('item_id').notNull().references(() => items.id, { onDelete: 'cascade' }),
  systemId: integer('system_id').notNull().references(() => systems.id, { onDelete: 'cascade' }),
  
  // Price data
  buyPrice: integer('buy_price'), // Price when buying from NPCs/stations (null if not available for purchase)
  sellPrice: integer('sell_price'), // Price when selling to NPCs/stations (null if not sellable)
  
  // Trading location
  stationType: text('station_type').notNull(), // 'space_station', 'trading_post', 'outpost', 'freighter'
  
  // Price calculation metadata
  priceModifierUsed: real('price_modifier_used'), // The system modifier that was applied
  tierEffectApplied: real('tier_effect_applied'), // The tier effect that was applied (0.2-1.0)
  
  // Supply/demand indicators
  supplyLevel: text('supply_level'), // 'high', 'medium', 'low', 'none'
  demandLevel: text('demand_level'), // 'high', 'medium', 'low', 'none'
  quantityAvailable: integer('quantity_available'), // How many units available to buy
  
  // Data quality and source
  dataSource: text('data_source').notNull(), // 'manual_entry', 'save_file', 'community_api', 'estimated'
  reliability: integer('reliability').notNull().default(100), // 0-100, confidence in price accuracy
  reportedBy: text('reported_by'), // Player who reported this price
  
  // Temporal data
  observedAt: integer('observed_at', { mode: 'timestamp' }).notNull(), // When price was observed in-game
  expiresAt: integer('expires_at', { mode: 'timestamp' }), // When price data becomes stale
  
  // Profit calculations (denormalized for performance)
  profitMargin: real('profit_margin'), // Calculated profit margin percentage
  profitPerUnit: integer('profit_per_unit'), // Absolute profit per unit
  
  // Metadata
  notes: text('notes'), // Additional notes about this price entry
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`)
}, (table) => ({
  itemSystemIdx: index('prices_item_system_idx').on(table.itemId, table.systemId),
  itemIdx: index('prices_item_idx').on(table.itemId),
  systemIdx: index('prices_system_idx').on(table.systemId),
  observedAtIdx: index('prices_observed_at_idx').on(table.observedAt),
  stationTypeIdx: index('prices_station_type_idx').on(table.stationType),
  buyPriceIdx: index('prices_buy_price_idx').on(table.buyPrice),
  sellPriceIdx: index('prices_sell_price_idx').on(table.sellPrice),
  profitMarginIdx: index('prices_profit_margin_idx').on(table.profitMargin),
  activeIdx: index('prices_active_idx').on(table.isActive),
  dataSourceIdx: index('prices_data_source_idx').on(table.dataSource)
}));