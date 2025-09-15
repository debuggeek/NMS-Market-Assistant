import { sqliteTable, text, integer, real, index } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const routeBookmarks = sqliteTable('route_bookmarks', {
  id: integer('id').primaryKey({ autoIncrement: true }),

  // Route identification
  routeId: text('route_id').notNull(), // Generated ID from trade route service
  routeType: text('route_type').notNull(), // 'single-hop' | 'multi-hop'

  // User/Session identification (for future multi-user support)
  userId: text('user_id'), // Optional user identifier
  sessionId: text('session_id'), // Session-based bookmarking for anonymous users

  // Route metadata
  name: text('name').notNull(), // User-given name for the bookmark
  description: text('description'), // Optional description
  tags: text('tags'), // Comma-separated tags for organization

  // Route details (stored for quick access without recalculation)
  startSystemId: integer('start_system_id').notNull(),
  endSystemId: integer('end_system_id').notNull(),
  itemIds: text('item_ids').notNull(), // JSON array of item IDs involved

  // Performance metrics at time of bookmark
  totalProfit: real('total_profit').notNull(),
  totalDistance: real('total_distance').notNull(),
  efficiency: real('efficiency').notNull(),
  estimatedTravelTime: real('estimated_travel_time').notNull(),

  // Route configuration
  cargoCapacity: integer('cargo_capacity').notNull(),
  maxJumps: integer('max_jumps').notNull(),
  riskLevel: text('risk_level').notNull(), // 'low' | 'medium' | 'high'

  // Bookmark metadata
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  isFavorite: integer('is_favorite', { mode: 'boolean' }).notNull().default(false),
  timesUsed: integer('times_used').notNull().default(0),
  lastUsedAt: integer('last_used_at', { mode: 'timestamp' }),

  // Audit fields
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`)
}, (table) => ({
  routeIdIdx: index('idx_bookmarks_route_id').on(table.routeId),
  userIdIdx: index('idx_bookmarks_user_id').on(table.userId),
  sessionIdIdx: index('idx_bookmarks_session_id').on(table.sessionId),
  startSystemIdx: index('idx_bookmarks_start_system').on(table.startSystemId),
  endSystemIdx: index('idx_bookmarks_end_system').on(table.endSystemId),
  isActiveIdx: index('idx_bookmarks_is_active').on(table.isActive),
  isFavoriteIdx: index('idx_bookmarks_is_favorite').on(table.isFavorite),
  createdAtIdx: index('idx_bookmarks_created_at').on(table.createdAt),
}));

export const routeBookmarkNotes = sqliteTable('route_bookmark_notes', {
  id: integer('id').primaryKey({ autoIncrement: true }),

  // Reference to bookmark
  bookmarkId: integer('bookmark_id').notNull().references(() => routeBookmarks.id, { onDelete: 'cascade' }),

  // Note content
  title: text('title').notNull(),
  content: text('content').notNull(),
  noteType: text('note_type').notNull(), // 'general' | 'profit' | 'warning' | 'route_change'

  // Metadata
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`)
}, (table) => ({
  bookmarkIdIdx: index('idx_bookmark_notes_bookmark_id').on(table.bookmarkId),
  noteTypeIdx: index('idx_bookmark_notes_note_type').on(table.noteType),
  isActiveIdx: index('idx_bookmark_notes_is_active').on(table.isActive),
}));