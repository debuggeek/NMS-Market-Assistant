import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core'
import { sql } from 'drizzle-orm'

export const items = sqliteTable(
  'items',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull().unique(),
    baseValue: integer('base_value').notNull(), // Base game value in units
    category: text('category').notNull(), // e.g., 'Trade Commodities', 'Raw Materials', etc.
    rarityTier: integer('rarity_tier').notNull(), // 1-5 (1 = highest rarity)
    stackSize: integer('stack_size').notNull().default(1), // Max stack size
    description: text('description'), // Item description
    gameId: text('game_id'), // Internal game identifier if available
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
    createdAt: integer('created_at', { mode: 'timestamp' })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer('updated_at', { mode: 'timestamp' })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  table => ({
    nameIdx: index('items_name_idx').on(table.name),
    categoryIdx: index('items_category_idx').on(table.category),
    rarityIdx: index('items_rarity_idx').on(table.rarityTier),
    activeIdx: index('items_active_idx').on(table.isActive),
  })
)
