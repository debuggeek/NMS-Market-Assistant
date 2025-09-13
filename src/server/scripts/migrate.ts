#!/usr/bin/env tsx

import { runMigrations } from '../db/connection';
import { db } from '../db/connection';

async function main() {
  try {
    console.log('🚀 Starting database migration...');
    
    await runMigrations();
    
    console.log('✅ Database migration completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

main();