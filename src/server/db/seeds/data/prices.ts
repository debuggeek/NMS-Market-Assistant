import { NewPrice } from '../../schema';

// Price generation utilities based on NMS market mechanics
// Sources: NMS trading analysis, community price tracking, economy research

// Economy type influences on pricing (buy/sell modifiers)
export const ECONOMY_PRICE_EFFECTS = {
  'Trading': { buyMod: [-0.30, -0.15], sellMod: [0.40, 0.80] },
  'Manufacturing': { buyMod: [-0.35, -0.20], sellMod: [0.35, 0.70] },
  'Mining': { buyMod: [-0.40, -0.25], sellMod: [0.30, 0.65] },
  'Scientific': { buyMod: [-0.30, -0.15], sellMod: [0.35, 0.75] },
  'Advanced Materials': { buyMod: [-0.45, -0.30], sellMod: [0.45, 0.80] },
  'Technology': { buyMod: [-0.35, -0.20], sellMod: [0.40, 0.75] },
  'Power Generation': { buyMod: [-0.40, -0.25], sellMod: [0.35, 0.70] }
} as const;

// Item category preferences by economy type
export const ECONOMY_ITEM_PREFERENCES = {
  'Trading': {
    high: ['Trade Commodities', 'Manufactured Products', 'General Trade Commodities', 'Smuggled Goods'],
    medium: ['Technology Components', 'Organic Products', 'Construction Trade Goods', 'Industrial Trade Goods'],
    low: ['Raw Materials', 'Gas Products', 'Energy Source Trade Goods'],
    none: ['Anomalous Materials']
  },
  'Manufacturing': {
    high: ['Raw Materials', 'Technology Components', 'Industrial Trade Goods', 'Construction Trade Goods'],
    medium: ['Manufactured Products', 'Gas Products', 'Energy Source Trade Goods'],
    low: ['Trade Commodities', 'Organic Products', 'General Trade Commodities'],
    none: ['Anomalous Materials', 'Smuggled Goods']
  },
  'Mining': {
    high: ['Raw Materials', 'Gas Products', 'Mineral Trade Goods'],
    medium: ['Technology Components', 'Industrial Trade Goods'],
    low: ['Manufactured Products', 'Trade Commodities', 'General Trade Commodities'],
    none: ['Organic Products', 'Anomalous Materials', 'Smuggled Goods']
  },
  'Scientific': {
    high: ['Technology Components', 'Anomalous Materials', 'Scientific Trade Goods', 'Technology Trade Goods'],
    medium: ['Manufactured Products', 'Organic Products', 'Energy Source Trade Goods'],
    low: ['Trade Commodities', 'Raw Materials', 'General Trade Commodities'],
    none: ['Gas Products', 'Smuggled Goods']
  },
  'Advanced Materials': {
    high: ['Technology Components', 'Manufactured Products', 'Technology Trade Goods', 'Construction Trade Goods'],
    medium: ['Anomalous Materials', 'Raw Materials', 'Industrial Trade Goods', 'Scientific Trade Goods'],
    low: ['Trade Commodities', 'Gas Products', 'General Trade Commodities'],
    none: ['Organic Products', 'Smuggled Goods']
  },
  'Technology': {
    high: ['Technology Components', 'Manufactured Products', 'Technology Trade Goods', 'Scientific Trade Goods'],
    medium: ['Anomalous Materials', 'Trade Commodities', 'Construction Trade Goods'],
    low: ['Raw Materials', 'Gas Products', 'General Trade Commodities'],
    none: ['Organic Products', 'Smuggled Goods']
  },
  'Power Generation': {
    high: ['Gas Products', 'Raw Materials', 'Energy Source Trade Goods'],
    medium: ['Technology Components', 'Manufactured Products', 'Industrial Trade Goods'],
    low: ['Trade Commodities', 'Organic Products', 'General Trade Commodities'],
    none: ['Anomalous Materials', 'Smuggled Goods']
  }
} as const;

// Station type modifiers
export const STATION_TYPE_MODIFIERS = {
  'space_station': { buyMod: 0.0, sellMod: 0.0 }, // Base prices
  'trading_post': { buyMod: -0.05, sellMod: 0.05 }, // Slightly better for trading
  'outpost': { buyMod: 0.02, sellMod: -0.02 }, // Slightly worse
  'freighter': { buyMod: -0.03, sellMod: 0.03 } // Moderate improvement
} as const;

// Utility functions for price generation
export function calculatePriceWithModifiers(
  basePrice: number,
  economyBuyMod: number,
  economySellMod: number,
  stationMod: { buyMod: number; sellMod: number },
  tierEffect: number = 1.0
): { buyPrice: number; sellPrice: number } {
  const adjustedBase = Math.round(basePrice * tierEffect);
  
  const buyPrice = Math.round(adjustedBase * (1 + economyBuyMod + stationMod.buyMod));
  const sellPrice = Math.round(adjustedBase * (1 + economySellMod + stationMod.sellMod));
  
  return { buyPrice: Math.max(1, buyPrice), sellPrice: Math.max(1, sellPrice) };
}

export function calculateProfitMetrics(buyPrice: number, sellPrice: number) {
  const profitPerUnit = sellPrice - buyPrice;
  const profitMargin = buyPrice > 0 ? ((profitPerUnit / buyPrice) * 100) : 0;
  
  return {
    profitPerUnit: Math.round(profitPerUnit),
    profitMargin: Math.round(profitMargin * 100) / 100
  };
}

export function getSupplyDemandForItem(itemCategory: string, economyType: string): {
  supplyLevel: string;
  demandLevel: string;
  quantityMultiplier: number;
} {
  const prefs = ECONOMY_ITEM_PREFERENCES[economyType as keyof typeof ECONOMY_ITEM_PREFERENCES];
  
  if (prefs.high.includes(itemCategory)) {
    return { supplyLevel: 'high', demandLevel: 'high', quantityMultiplier: 1.5 };
  } else if (prefs.medium.includes(itemCategory)) {
    return { supplyLevel: 'medium', demandLevel: 'medium', quantityMultiplier: 1.0 };
  } else if (prefs.low.includes(itemCategory)) {
    return { supplyLevel: 'low', demandLevel: 'low', quantityMultiplier: 0.6 };
  } else {
    return { supplyLevel: 'none', demandLevel: 'none', quantityMultiplier: 0.1 };
  }
}

export function generateRandomVariation(baseValue: number, variationPercent: number = 0.1): number {
  const variation = baseValue * variationPercent * (Math.random() - 0.5) * 2;
  return Math.round(baseValue + variation);
}

// Generate a realistic observed timestamp within the last 30 days
export function generateRecentTimestamp(): Date {
  const now = new Date();
  const daysAgo = Math.floor(Math.random() * 30); // 0-30 days ago
  const hoursAgo = Math.floor(Math.random() * 24); // 0-24 hours within that day
  const minutesAgo = Math.floor(Math.random() * 60); // 0-60 minutes within that hour
  
  const timestamp = new Date(now);
  timestamp.setDate(timestamp.getDate() - daysAgo);
  timestamp.setHours(timestamp.getHours() - hoursAgo);
  timestamp.setMinutes(timestamp.getMinutes() - minutesAgo);
  
  return timestamp;
}

// Sample reporters for realistic data
export const SAMPLE_REPORTERS = [
  'TraderPrime', 'StarMerchant', 'CosmicTrader', 'GalacticDealer', 'SpaceExplorer',
  'VoidWanderer', 'StellarNavigator', 'QuantumTrader', 'InterstellarMerchant',
  'CelestialTrader', 'DeepSpaceScout', 'NebulaCrawler', 'GalaxyRoamer',
  'StarshipCaptain', 'TradingPost42', 'MarketAnalyst', 'EconomyWatcher',
  'PriceTracker', 'CommercialPilot', 'FreighterCaptain'
];

// Generate comprehensive price data function
export function generatePriceData(
  itemData: { id: number; name: string; baseValue: number; category: string; rarityTier: number },
  systemData: { 
    id: number; 
    name: string; 
    economyType: string; 
    economyStrength: number;
    economyBuyModifier: number;
    economySellModifier: number;
  }
): NewPrice[] {
  const prices: NewPrice[] = [];
  const stationTypes = ['space_station', 'trading_post', 'outpost'] as const;
  
  // Generate 1-3 price entries per system (different stations)
  const numEntries = Math.min(Math.floor(Math.random() * 3) + 1, stationTypes.length);
  
  for (let i = 0; i < numEntries; i++) {
    const stationType = stationTypes[i % stationTypes.length];
    const stationMod = STATION_TYPE_MODIFIERS[stationType];
    
    // Calculate tier effect (affects item availability and pricing)
    const tierEffect = 0.2 + (itemData.rarityTier - 1) * 0.2; // 0.2 to 1.0
    
    // Calculate prices with modifiers
    const { buyPrice, sellPrice } = calculatePriceWithModifiers(
      itemData.baseValue,
      systemData.economyBuyModifier,
      systemData.economySellModifier,
      stationMod,
      tierEffect
    );
    
    // Get supply/demand info
    const { supplyLevel, demandLevel, quantityMultiplier } = getSupplyDemandForItem(
      itemData.category,
      systemData.economyType
    );
    
    // Calculate quantity available based on item stack size and demand
    const baseQuantity = Math.min(itemData.rarityTier <= 2 ? 50 : 500, Math.floor(9999 / 10));
    const quantityAvailable = Math.round(baseQuantity * quantityMultiplier);
    
    // Calculate profit metrics
    const { profitPerUnit, profitMargin } = calculateProfitMetrics(buyPrice, sellPrice);
    
    // Determine if item is available for buying/selling based on economy preferences
    const actualBuyPrice = supplyLevel !== 'none' ? buyPrice : null;
    const actualSellPrice = demandLevel !== 'none' ? sellPrice : null;
    
    // Generate realistic timestamp and expiry
    const observedAt = generateRecentTimestamp();
    const expiresAt = new Date(observedAt);
    expiresAt.setHours(expiresAt.getHours() + 24 + Math.floor(Math.random() * 48)); // 24-72 hours
    
    // Determine reliability based on data age and economy strength
    const dataAge = (Date.now() - observedAt.getTime()) / (1000 * 60 * 60); // hours
    const baseReliability = 100 - (dataAge * 2); // Decrease 2% per hour
    const strengthBonus = systemData.economyStrength * 5; // Higher strength = more reliable
    const reliability = Math.max(60, Math.min(100, Math.round(baseReliability + strengthBonus)));
    
    const priceEntry: NewPrice = {
      itemId: itemData.id,
      systemId: systemData.id,
      buyPrice: actualBuyPrice,
      sellPrice: actualSellPrice,
      stationType,
      priceModifierUsed: systemData.economySellModifier,
      tierEffectApplied: tierEffect,
      supplyLevel,
      demandLevel,
      quantityAvailable: supplyLevel !== 'none' ? quantityAvailable : 0,
      dataSource: 'manual_entry',
      reliability,
      reportedBy: SAMPLE_REPORTERS[Math.floor(Math.random() * SAMPLE_REPORTERS.length)],
      observedAt,
      expiresAt,
      profitMargin,
      profitPerUnit,
      notes: supplyLevel === 'none' ? 'Item not available for purchase' : 
             demandLevel === 'none' ? 'No demand in this economy' : null,
      isActive: true
    };
    
    prices.push(priceEntry);
  }
  
  return prices;
}

// Helper function to generate prices for specific item/system combinations
export function generateSpecificPrices(_itemIds: number[], _systemIds: number[]): NewPrice[] {
  // This would need actual item and system data to work
  // Implementation would be done in the seeding script
  return [];
}

// Export sample data structure for reference
export const PRICE_GENERATION_CONFIG = {
  minEntriesPerSystem: 1,
  maxEntriesPerSystem: 3,
  priceVariationPercent: 0.1,
  reliabilityDecayPerHour: 2,
  maxDataAgeHours: 720, // 30 days
  tierEffectRange: [0.2, 1.0]
} as const;