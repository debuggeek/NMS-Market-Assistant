import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import * as schema from './schema';
import path from 'path';
import fs from 'fs';

// Database configuration
const DB_PATH = process.env.DATABASE_URL || './data/nms-market.db';
const MIGRATIONS_PATH = './src/server/db/migrations';

// Ensure data directory exists
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Create SQLite connection with optimizations
const sqlite = new Database(DB_PATH, {
  verbose: process.env.NODE_ENV === 'development' ? console.log : undefined
});

// Enable WAL mode for better concurrency
sqlite.pragma('journal_mode = WAL');
sqlite.pragma('synchronous = NORMAL');
sqlite.pragma('cache_size = 1000000');
sqlite.pragma('foreign_keys = ON');
sqlite.pragma('temp_store = MEMORY');

// Create Drizzle instance with schema
export const db = drizzle(sqlite, { 
  schema,
  logger: process.env.NODE_ENV === 'development'
});

// Connection pool simulation (SQLite doesn't need real pooling)
class ConnectionPool {
  private connections: typeof db[] = [];
  private maxConnections = 10;
  
  getConnection(): typeof db {
    // For SQLite, we just return the same connection
    // In production with PostgreSQL, this would manage actual connections
    return db;
  }
  
  releaseConnection(connection: typeof db): void {
    // No-op for SQLite
  }
  
  async close(): Promise<void> {
    sqlite.close();
  }
}

export const pool = new ConnectionPool();

// Auto-migration function
export async function runMigrations(): Promise<void> {
  try {
    console.log('Running database migrations...');
    migrate(db, { migrationsFolder: MIGRATIONS_PATH });
    console.log('Migrations completed successfully');
  } catch (error) {
    console.error('Migration failed:', error);
    throw error;
  }
}

// Health check function
export function checkDatabaseHealth(): boolean {
  try {
    const result = sqlite.prepare('SELECT 1 as health').get();
    return result?.health === 1;
  } catch (error) {
    console.error('Database health check failed:', error);
    return false;
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('Closing database connection...');
  await pool.close();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('Closing database connection...');
  await pool.close();
  process.exit(0);
});