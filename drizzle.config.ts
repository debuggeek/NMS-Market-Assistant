import type { Config } from 'drizzle-kit';

export default {
  schema: './src/server/db/schema/*',
  out: './src/server/db/migrations',
  driver: 'better-sqlite',
  dbCredentials: {
    url: process.env.DATABASE_URL || './data/nms-market.db'
  },
  verbose: true,
  strict: true
} satisfies Config;