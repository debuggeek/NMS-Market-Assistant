#!/usr/bin/env tsx

import { SEED_ITEMS, ITEM_CATEGORIES } from './data/items';
import { SEED_SYSTEMS, ECONOMY_DISTRIBUTION } from './data/systems';
import { ECONOMY_TYPES, ECONOMY_STRENGTHS, STATION_TYPES, RARITY_TIERS } from '../schema';

interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  summary: {
    itemsValidated: number;
    systemsValidated: number;
    categoriesFound: string[];
    economyTypesFound: string[];
  };
}

export function validateSeedData(): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const categoriesFound = new Set<string>();
  const economyTypesFound = new Set<string>();

  console.log('🔍 Validating seed data...\n');

  // Validate Items
  console.log('📦 Validating items...');
  
  const itemNames = new Set<string>();
  const itemGameIds = new Set<string>();
  
  SEED_ITEMS.forEach((item, index) => {
    const prefix = `Item ${index + 1} (${item.name})`;
    
    // Required fields
    if (!item.name?.trim()) {
      errors.push(`${prefix}: Missing or empty name`);
    }
    if (typeof item.baseValue !== 'number' || item.baseValue <= 0) {
      errors.push(`${prefix}: Invalid baseValue (must be positive number)`);
    }
    if (!item.category?.trim()) {
      errors.push(`${prefix}: Missing category`);
    }
    if (!RARITY_TIERS.includes(item.rarityTier as any)) {
      errors.push(`${prefix}: Invalid rarityTier (must be 1-5)`);
    }
    if (typeof item.stackSize !== 'number' || item.stackSize <= 0) {
      errors.push(`${prefix}: Invalid stackSize (must be positive number)`);
    }
    
    // Uniqueness checks
    if (itemNames.has(item.name)) {
      errors.push(`${prefix}: Duplicate item name`);
    } else {
      itemNames.add(item.name);
    }
    
    if (item.gameId && itemGameIds.has(item.gameId)) {
      errors.push(`${prefix}: Duplicate gameId`);
    } else if (item.gameId) {
      itemGameIds.add(item.gameId);
    }
    
    // Category validation
    if (item.category && !ITEM_CATEGORIES.includes(item.category as any)) {
      warnings.push(`${prefix}: Unknown category '${item.category}'`);
    }
    categoriesFound.add(item.category);
    
    // Stack size validation
    if (item.rarityTier <= 2 && item.stackSize > 5) {
      warnings.push(`${prefix}: High rarity item with large stack size (${item.stackSize})`);
    }
    
    // Base value validation by rarity
    const expectedValueRanges = {
      1: [100000, 5000000], // Legendary
      2: [10000, 500000],   // Rare
      3: [1000, 50000],     // Uncommon
      4: [100, 5000],       // Common
      5: [1, 500]           // Very Common
    };
    
    const [minVal, maxVal] = expectedValueRanges[item.rarityTier as keyof typeof expectedValueRanges];
    if (item.baseValue < minVal || item.baseValue > maxVal) {
      warnings.push(`${prefix}: Base value ${item.baseValue} seems unusual for rarity tier ${item.rarityTier} (expected ${minVal}-${maxVal})`);
    }
  });
  
  console.log(`  ✓ Validated ${SEED_ITEMS.length} items`);

  // Validate Systems
  console.log('🌌 Validating systems...');
  
  const systemNames = new Set<string>();
  const coordinates = new Set<string>();
  
  SEED_SYSTEMS.forEach((system, index) => {
    const prefix = `System ${index + 1} (${system.name})`;
    
    // Required fields
    if (!system.name?.trim()) {
      errors.push(`${prefix}: Missing or empty name`);
    }
    if (!system.economyType?.trim()) {
      errors.push(`${prefix}: Missing economy type`);
    }
    if (!ECONOMY_STRENGTHS.includes(system.economyStrength as any)) {
      errors.push(`${prefix}: Invalid economy strength (must be 1-3)`);
    }
    
    // Uniqueness checks
    if (systemNames.has(system.name)) {
      errors.push(`${prefix}: Duplicate system name`);
    } else {
      systemNames.add(system.name);
    }
    
    // Coordinate validation
    if (system.signalBoosterCoords) {
      const coordKey = `${system.galacticCoordX},${system.galacticCoordY},${system.galacticCoordZ}`;
      if (coordinates.has(coordKey)) {
        warnings.push(`${prefix}: Duplicate galactic coordinates`);
      } else {
        coordinates.add(coordKey);
      }
      
      // Validate coordinate format
      const coordPattern = /^[A-Z]+:[0-9A-F]{4}:[0-9A-F]{4}:[0-9A-F]{4}:[0-9A-F]{4}$/;
      if (!coordPattern.test(system.signalBoosterCoords)) {
        warnings.push(`${prefix}: Invalid signal booster coordinate format`);
      }
    }
    
    // Portal address validation
    if (system.portalAddress) {
      const portalPattern = /^[0-9A-F]{12}$/;
      if (!portalPattern.test(system.portalAddress)) {
        warnings.push(`${prefix}: Invalid portal address format (should be 12 hex digits)`);
      }
    }
    
    // Economy type validation
    if (system.economyType && !ECONOMY_TYPES.includes(system.economyType as any)) {
      warnings.push(`${prefix}: Unknown economy type '${system.economyType}'`);
    }
    economyTypesFound.add(system.economyType);
    
    // Modifier validation
    if (system.economyBuyModifier !== undefined) {
      if (system.economyBuyModifier > 0 || system.economyBuyModifier < -0.5) {
        warnings.push(`${prefix}: Buy modifier ${system.economyBuyModifier} outside typical range (-0.5 to 0.0)`);
      }
    }
    
    if (system.economySellModifier !== undefined) {
      if (system.economySellModifier < 0 || system.economySellModifier > 1.0) {
        warnings.push(`${prefix}: Sell modifier ${system.economySellModifier} outside typical range (0.0 to 1.0)`);
      }
    }
    
    // Conflict level validation
    if (system.conflictLevel !== undefined && (system.conflictLevel < 0 || system.conflictLevel > 3)) {
      errors.push(`${prefix}: Invalid conflict level (must be 0-3)`);
    }
    
    // Outlaw system validation
    if (system.isOutlawSystem && system.hasSpaceStation) {
      warnings.push(`${prefix}: Outlaw system with space station (unusual)`);
    }
  });
  
  console.log(`  ✓ Validated ${SEED_SYSTEMS.length} systems`);

  // Data distribution analysis
  console.log('\n📊 Analyzing data distribution...');
  
  // Category distribution
  const categoryCount = Array.from(categoriesFound).reduce((acc, cat) => {
    acc[cat] = SEED_ITEMS.filter(item => item.category === cat).length;
    return acc;
  }, {} as Record<string, number>);
  
  console.log('  Item categories:');
  Object.entries(categoryCount).forEach(([cat, count]) => {
    console.log(`    ${cat}: ${count} items`);
  });
  
  // Economy type distribution
  const economyCount = Array.from(economyTypesFound).reduce((acc, eco) => {
    acc[eco] = SEED_SYSTEMS.filter(sys => sys.economyType === eco).length;
    return acc;
  }, {} as Record<string, number>);
  
  console.log('  Economy types:');
  Object.entries(economyCount).forEach(([eco, count]) => {
    console.log(`    ${eco}: ${count} systems`);
  });
  
  // Check for missing economy types
  ECONOMY_TYPES.forEach(ecoType => {
    if (!economyTypesFound.has(ecoType)) {
      warnings.push(`Missing economy type in seed data: ${ecoType}`);
    }
  });
  
  // Check for missing item categories
  ITEM_CATEGORIES.forEach(category => {
    if (!categoriesFound.has(category)) {
      warnings.push(`Missing item category in seed data: ${category}`);
    }
  });

  // Data quality checks
  console.log('\n🎯 Quality checks...');
  
  const rarityDistribution = RARITY_TIERS.map(tier => ({
    tier,
    count: SEED_ITEMS.filter(item => item.rarityTier === tier).length
  }));
  
  console.log('  Rarity distribution:');
  rarityDistribution.forEach(({ tier, count }) => {
    console.log(`    Tier ${tier}: ${count} items`);
    if (tier === 1 && count > 10) {
      warnings.push(`Many legendary items (${count}) - consider reducing for realism`);
    }
    if (tier === 5 && count < 5) {
      warnings.push(`Few common items (${count}) - consider adding more basic resources`);
    }
  });

  // Final validation
  const isValid = errors.length === 0;
  
  console.log('\n📋 Validation Summary:');
  console.log(`  Items validated: ${SEED_ITEMS.length}`);
  console.log(`  Systems validated: ${SEED_SYSTEMS.length}`);
  console.log(`  Categories found: ${categoriesFound.size}`);
  console.log(`  Economy types found: ${economyTypesFound.size}`);
  console.log(`  Errors: ${errors.length}`);
  console.log(`  Warnings: ${warnings.length}`);
  
  if (errors.length > 0) {
    console.log('\n❌ Validation Errors:');
    errors.forEach(error => console.log(`  ${error}`));
  }
  
  if (warnings.length > 0) {
    console.log('\n⚠️  Validation Warnings:');
    warnings.forEach(warning => console.log(`  ${warning}`));
  }
  
  if (isValid) {
    console.log('\n✅ Seed data validation passed!');
  } else {
    console.log('\n❌ Seed data validation failed!');
  }

  return {
    isValid,
    errors,
    warnings,
    summary: {
      itemsValidated: SEED_ITEMS.length,
      systemsValidated: SEED_SYSTEMS.length,
      categoriesFound: Array.from(categoriesFound),
      economyTypesFound: Array.from(economyTypesFound)
    }
  };
}

// CLI execution
if (import.meta.url === `file://${process.argv[1]}`) {
  const result = validateSeedData();
  process.exit(result.isValid ? 0 : 1);
}