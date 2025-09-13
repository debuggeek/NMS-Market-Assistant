import { NewPrice } from '../../src/server/db/schema';

// Helper function to create realistic price data based on system modifiers and item tiers
export const createRealisticPrice = (
  itemId: number, 
  systemId: number, 
  baseValue: number, 
  rarityTier: number,
  buyModifier: number = -0.15,
  sellModifier: number = 0.45,
  stationType: 'space_station' | 'trading_post' | 'outpost' | 'freighter' = 'trading_post'
): Omit<NewPrice, 'observedAt'> & { observedAt: Date } => {
  
  // Calculate tier effect (higher tier = less affected by modifiers)
  const tierEffect = rarityTier === 1 ? 0.2 : 
                    rarityTier === 2 ? 0.4 :
                    rarityTier === 3 ? 0.6 :
                    rarityTier === 4 ? 0.8 : 1.0;

  // Apply modifiers with tier effect
  const actualBuyModifier = buyModifier * tierEffect;
  const actualSellModifier = sellModifier * tierEffect;

  // Calculate prices
  const buyPrice = Math.round(baseValue * (1 + actualBuyModifier));
  const sellPrice = Math.round(baseValue * (1 + actualSellModifier));

  // Trading posts have better prices (from research)
  const tradingPostMultiplier = stationType === 'trading_post' ? 1.125 : 1.0;
  const finalBuyPrice = Math.round(buyPrice * (2 - tradingPostMultiplier)); // Better buy price = lower cost
  const finalSellPrice = Math.round(sellPrice * tradingPostMultiplier);

  const profitPerUnit = finalSellPrice - finalBuyPrice;
  const profitMargin = ((profitPerUnit / finalBuyPrice) * 100);

  return {
    itemId,
    systemId,
    buyPrice: finalBuyPrice,
    sellPrice: finalSellPrice,
    stationType,
    priceModifierUsed: stationType === 'trading_post' ? buyModifier : buyModifier * 0.875,
    tierEffectApplied: tierEffect,
    supplyLevel: rarityTier >= 4 ? 'high' as const : rarityTier >= 2 ? 'medium' as const : 'low' as const,
    demandLevel: rarityTier <= 2 ? 'high' as const : rarityTier <= 4 ? 'medium' as const : 'low' as const,
    quantityAvailable: rarityTier >= 4 ? Math.floor(Math.random() * 1000) + 500 : Math.floor(Math.random() * 100) + 10,
    dataSource: 'manual_entry' as const,
    reliability: Math.floor(Math.random() * 20) + 80, // 80-100% reliability
    reportedBy: `Trader${Math.floor(Math.random() * 1000)}`,
    observedAt: new Date(),
    profitMargin: Math.round(profitMargin * 100) / 100,
    profitPerUnit,
    notes: `Generated test data for ${stationType}`
  };
};

// Generate price scenarios for testing
export const generatePriceScenarios = () => {
  const scenarios = [];
  
  // Scenario 1: High-value item across different economy types
  // Activated Copper (itemId: 1, baseValue: 52500, tier: 2)
  scenarios.push(
    createRealisticPrice(1, 1, 52500, 2, -0.25, 0.75, 'trading_post'), // Trading system
    createRealisticPrice(1, 3, 52500, 2, -0.28, 0.65, 'space_station'), // Manufacturing system  
    createRealisticPrice(1, 5, 52500, 2, -0.30, 0.45, 'trading_post'), // Mining system
  );

  // Scenario 2: Common item with different supply/demand
  // Copper (itemId: 12, baseValue: 1000, tier: 5)
  scenarios.push(
    createRealisticPrice(12, 1, 1000, 5, -0.25, 0.75, 'trading_post'), // High demand trading
    createRealisticPrice(12, 5, 1000, 5, -0.30, 0.45, 'trading_post'), // Low demand mining
    createRealisticPrice(12, 6, 1000, 5, -0.22, 0.38, 'outpost'), // Medium demand
  );

  // Scenario 3: Stasis Device luxury trading
  // Stasis Device (itemId: 1, baseValue: 15600000, tier: 1)
  scenarios.push(
    createRealisticPrice(1, 1, 15600000, 1, -0.25, 0.75, 'trading_post'), // Best trading hub
    createRealisticPrice(1, 9, 15600000, 1, -0.24, 0.72, 'space_station'), // Tech hub
    createRealisticPrice(1, 8, 15600000, 1, -0.15, 0.70, 'trading_post'), // Outlaw system
  );

  return scenarios;
};

// Price data for specific test cases
export const testPrices = {
  // Profitable trade routes
  profitableRoutes: [
    // Buy cheap copper at mining system, sell at trading hub
    createRealisticPrice(12, 5, 1000, 5, -0.30, 0.45, 'trading_post'), // Buy at 700 units
    createRealisticPrice(12, 1, 1000, 5, -0.25, 0.75, 'trading_post'), // Sell at 1969 units
  ],
  
  // Historical price data (different dates)
  historical: [
    { ...createRealisticPrice(3, 1, 6000, 4, -0.20, 0.60, 'trading_post'), observedAt: new Date('2024-01-01') },
    { ...createRealisticPrice(3, 1, 6000, 4, -0.18, 0.65, 'trading_post'), observedAt: new Date('2024-01-15') },
    { ...createRealisticPrice(3, 1, 6000, 4, -0.25, 0.70, 'trading_post'), observedAt: new Date() },
  ],

  // Different reliability levels
  reliabilityTest: [
    { ...createRealisticPrice(4, 1, 6000, 4, -0.20, 0.60, 'trading_post'), reliability: 95, dataSource: 'manual_entry' as const },
    { ...createRealisticPrice(4, 1, 6000, 4, -0.22, 0.58, 'space_station'), reliability: 85, dataSource: 'save_file' as const },
    { ...createRealisticPrice(4, 1, 6000, 4, -0.25, 0.55, 'outpost'), reliability: 70, dataSource: 'estimated' as const },
  ],

  // Station type comparisons
  stationComparison: [
    createRealisticPrice(5, 1, 15000, 3, -0.25, 0.75, 'trading_post'),
    createRealisticPrice(5, 1, 15000, 3, -0.25, 0.75, 'space_station'),
    createRealisticPrice(5, 1, 15000, 3, -0.25, 0.75, 'outpost'),
  ]
};

export const createPriceHistory = (
  itemId: number,
  systemId: number,
  baseValue: number,
  rarityTier: number,
  days: number = 30
) => {
  const history = [];
  const today = new Date();
  
  for (let i = 0; i < days; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    
    // Add some realistic price fluctuation
    const fluctuation = (Math.random() - 0.5) * 0.1; // ±5% fluctuation
    const buyModifier = -0.20 + fluctuation;
    const sellModifier = 0.60 + fluctuation;
    
    const price = createRealisticPrice(
      itemId,
      systemId,
      baseValue,
      rarityTier,
      buyModifier,
      sellModifier
    );
    
    history.push({
      ...price,
      observedAt: date,
      reliability: Math.max(60, 100 - i * 2) // Older data less reliable
    });
  }
  
  return history;
};

export const createMarketSnapshot = (itemIds: number[], systemIds: number[]) => {
  const snapshot = [];
  
  for (const itemId of itemIds) {
    for (const systemId of systemIds) {
      // Simulate different base values and rarity tiers
      const baseValue = Math.floor(Math.random() * 100000) + 1000;
      const rarityTier = Math.floor(Math.random() * 5) + 1;
      const buyModifier = -0.30 + (Math.random() * 0.20); // -0.30 to -0.10
      const sellModifier = 0.30 + (Math.random() * 0.50); // 0.30 to 0.80
      
      snapshot.push(createRealisticPrice(
        itemId,
        systemId,
        baseValue,
        rarityTier,
        buyModifier,
        sellModifier
      ));
    }
  }
  
  return snapshot;
};