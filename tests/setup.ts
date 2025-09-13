import { beforeAll, afterAll, beforeEach } from 'vitest';
import { db, runMigrations, checkDatabaseHealth } from '../src/server/db/connection';
import { items, systems, prices } from '../src/server/db/schema';
import fs from 'fs';
import path from 'path';

// Test database configuration
const TEST_DB_PATH = './data/test-nms-market.db';

// Global test setup
beforeAll(async () => {
  console.log('🧪 Setting up test environment...');
  
  // Ensure test database directory exists
  const testDbDir = path.dirname(TEST_DB_PATH);
  if (!fs.existsSync(testDbDir)) {
    fs.mkdirSync(testDbDir, { recursive: true });
  }
  
  // Set test database URL
  process.env.DATABASE_URL = TEST_DB_PATH;
  
  try {
    // Run migrations for test database
    await runMigrations();
    
    // Verify database health
    const isHealthy = checkDatabaseHealth();
    if (!isHealthy) {
      throw new Error('Test database health check failed');
    }
    
    console.log('✅ Test database initialized successfully');
  } catch (error) {
    console.error('❌ Failed to initialize test database:', error);
    throw error;
  }
});

// Global test cleanup
afterAll(async () => {
  console.log('🧹 Cleaning up test environment...');
  
  try {
    // Clean up test database file
    if (fs.existsSync(TEST_DB_PATH)) {
      fs.unlinkSync(TEST_DB_PATH);
      console.log('✅ Test database file removed');
    }
    
    // Remove WAL and SHM files if they exist
    const walFile = TEST_DB_PATH + '-wal';
    const shmFile = TEST_DB_PATH + '-shm';
    
    if (fs.existsSync(walFile)) {
      fs.unlinkSync(walFile);
    }
    if (fs.existsSync(shmFile)) {
      fs.unlinkSync(shmFile);
    }
    
  } catch (error) {
    console.error('⚠️ Error during test cleanup:', error);
  }
});

// Helper function to clean all tables (used by individual tests)
export async function cleanDatabase() {
  try {
    // Delete in order to respect foreign key constraints
    await db.delete(prices);
    await db.delete(items);  
    await db.delete(systems);
  } catch (error) {
    console.error('Error cleaning database:', error);
    throw error;
  }
}

// Helper function to seed test data
export async function seedTestData() {
  const { testItems } = await import('./fixtures/items');
  const { testSystems } = await import('./fixtures/systems');
  
  // Insert test items
  const insertedItems = [];
  for (const item of testItems.slice(0, 5)) { // Insert first 5 items for testing
    const [inserted] = await db.insert(items).values(item).returning();
    insertedItems.push(inserted);
  }
  
  // Insert test systems
  const insertedSystems = [];
  for (const system of testSystems.slice(0, 3)) { // Insert first 3 systems for testing
    const [inserted] = await db.insert(systems).values(system).returning();
    insertedSystems.push(inserted);
  }
  
  return { insertedItems, insertedSystems };
}

// Custom matchers for better testing
declare global {
  namespace Vi {
    interface AsymmetricMatchersContaining {
      toBeValidItem(): any;
      toBeValidSystem(): any;
      toBeValidPrice(): any;
    }
  }
}

// Performance measurement helpers
export function measureTime<T>(fn: () => Promise<T>): Promise<{ result: T; time: number }> {
  return new Promise(async (resolve, reject) => {
    const start = Date.now();
    try {
      const result = await fn();
      const time = Date.now() - start;
      resolve({ result, time });
    } catch (error) {
      reject(error);
    }
  });
}

// Database state assertions
export async function assertDatabaseState(expected: {
  items?: number;
  systems?: number;
  prices?: number;
}) {
  const counts = {
    items: (await db.select().from(items)).length,
    systems: (await db.select().from(systems)).length,
    prices: (await db.select().from(prices)).length
  };
  
  if (expected.items !== undefined && counts.items !== expected.items) {
    throw new Error(`Expected ${expected.items} items, found ${counts.items}`);
  }
  if (expected.systems !== undefined && counts.systems !== expected.systems) {
    throw new Error(`Expected ${expected.systems} systems, found ${counts.systems}`);
  }
  if (expected.prices !== undefined && counts.prices !== expected.prices) {
    throw new Error(`Expected ${expected.prices} prices, found ${counts.prices}`);
  }
  
  return counts;
}

// Test data generators
export function generateRandomItem() {
  return {
    name: `Test Item ${Math.random().toString(36).substring(7)}`,
    baseValue: Math.floor(Math.random() * 100000) + 1000,
    category: 'Test Category',
    rarityTier: Math.floor(Math.random() * 5) + 1,
    stackSize: Math.floor(Math.random() * 9999) + 1,
    description: 'Generated test item'
  };
}

export function generateRandomSystem() {
  const economyTypes = ['Trading', 'Manufacturing', 'Mining', 'Scientific', 'Advanced Materials', 'Technology', 'Power Generation'] as const;
  
  return {
    name: `Test System ${Math.random().toString(36).substring(7)}`,
    economyType: economyTypes[Math.floor(Math.random() * economyTypes.length)],
    economyStrength: Math.floor(Math.random() * 3) + 1,
    economyBuyModifier: -0.30 + (Math.random() * 0.20), // -0.30 to -0.10
    economySellModifier: 0.30 + (Math.random() * 0.50), // 0.30 to 0.80
    conflictLevel: Math.floor(Math.random() * 4), // 0-3
    galaxy: 'Euclid'
  };
}

export function generateRandomPrice(itemId: number, systemId: number) {
  const stationTypes = ['space_station', 'trading_post', 'outpost', 'freighter'] as const;
  const dataSources = ['manual_entry', 'save_file', 'community_api', 'estimated'] as const;
  const supplyLevels = ['none', 'low', 'medium', 'high'] as const;
  
  return {
    itemId,
    systemId,
    buyPrice: Math.floor(Math.random() * 100000) + 100,
    sellPrice: Math.floor(Math.random() * 150000) + 150,
    stationType: stationTypes[Math.floor(Math.random() * stationTypes.length)],
    dataSource: dataSources[Math.floor(Math.random() * dataSources.length)],
    supplyLevel: supplyLevels[Math.floor(Math.random() * supplyLevels.length)],
    demandLevel: supplyLevels[Math.floor(Math.random() * supplyLevels.length)],
    reliability: Math.floor(Math.random() * 40) + 60, // 60-100
    observedAt: new Date()
  };
}

console.log('✅ Test setup configuration loaded');