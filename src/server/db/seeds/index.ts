// Export main seeding functionality for programmatic access
export { seedDatabase } from './seed';
export { validateSeedData } from './validate';

// Export seed data for external access
export { SEED_ITEMS, getItemsByCategory, getItemsByRarity } from './data/items';
export { SEED_SYSTEMS, getSystemsByEconomy, getSystemsByStrength, getSystemsByGalaxy } from './data/systems';
export { generatePriceData, calculateProfitMetrics } from './data/prices';

// Export types and constants
export type { ValidationResult } from './validate';

// Helper functions for common seeding operations
import { seedDatabase } from './seed';
import { validateSeedData } from './validate';

/**
 * Quick seed with validation - recommended for development
 */
export async function quickSeed() {
  console.log('🚀 Running quick seed with validation...');
  
  const validation = validateSeedData();
  if (!validation.isValid) {
    throw new Error('Seed data validation failed. Please fix errors before seeding.');
  }
  
  return await seedDatabase({
    clearExisting: true,
    maxPricesPerItem: 3,
    verbose: true
  });
}

/**
 * Production seed - full dataset with all price combinations
 */
export async function productionSeed() {
  console.log('🏭 Running production seed...');
  
  const validation = validateSeedData();
  if (!validation.isValid) {
    throw new Error('Seed data validation failed. Please fix errors before seeding.');
  }
  
  return await seedDatabase({
    clearExisting: true,
    maxPricesPerItem: 10,
    verbose: true
  });
}

/**
 * Test seed - minimal dataset for testing
 */
export async function testSeed() {
  console.log('🧪 Running test seed...');
  
  return await seedDatabase({
    clearExisting: true,
    maxPricesPerItem: 1,
    verbose: false
  });
}