import { NewItem } from '../../src/server/db/schema';

export const testItems: NewItem[] = [
  // Tier 1 - Highest Value Items
  {
    name: 'Stasis Device',
    baseValue: 15600000,
    category: 'Crafted Products',
    rarityTier: 1,
    stackSize: 1,
    description: 'Cutting-edge technology that creates a localized stasis field'
  },
  {
    name: 'Fusion Ignitor',
    baseValue: 15600000,
    category: 'Crafted Products',
    rarityTier: 1,
    stackSize: 1,
    description: 'Advanced ignition system for starship engines'
  },

  // Tier 2 - High Value Trade Commodities
  {
    name: 'Activated Copper',
    baseValue: 52500,
    category: 'Trade Commodities',
    rarityTier: 2,
    stackSize: 9999,
    description: 'Highly refined stellar metal. Used in the creation of advanced technologies'
  },
  {
    name: 'Activated Cadmium',
    baseValue: 52500,
    category: 'Trade Commodities',
    rarityTier: 2,
    stackSize: 9999,
    description: 'Highly refined stellar metal. Formed in the heart of a star'
  },
  {
    name: 'Activated Emeril',
    baseValue: 52500,
    category: 'Trade Commodities',
    rarityTier: 2,
    stackSize: 9999,
    description: 'Highly refined stellar metal. Emeril that has been activated by solar energy'
  },

  // Tier 3 - Medium Value Items
  {
    name: 'Cobalt',
    baseValue: 15000,
    category: 'Raw Materials',
    rarityTier: 3,
    stackSize: 9999,
    description: 'Abundant mineral found in underground caves'
  },
  {
    name: 'Salt',
    baseValue: 15000,
    category: 'Raw Materials',
    rarityTier: 3,
    stackSize: 9999,
    description: 'Common mineral found on most planets'
  },
  {
    name: 'Chlorine',
    baseValue: 15000,
    category: 'Raw Materials',
    rarityTier: 3,
    stackSize: 9999,
    description: 'Reactive gas. Handle with care'
  },

  // Tier 4 - Low-Medium Value Items
  {
    name: 'Gold',
    baseValue: 6000,
    category: 'Raw Materials',
    rarityTier: 4,
    stackSize: 9999,
    description: 'Valuable mineral used in advanced technology construction'
  },
  {
    name: 'Silver',
    baseValue: 6000,
    category: 'Raw Materials',
    rarityTier: 4,
    stackSize: 9999,
    description: 'Precious metal with high conductivity'
  },
  {
    name: 'Platinum',
    baseValue: 6000,
    category: 'Raw Materials',
    rarityTier: 4,
    stackSize: 9999,
    description: 'Extremely valuable and rare metal'
  },

  // Tier 5 - Common Items
  {
    name: 'Copper',
    baseValue: 1000,
    category: 'Raw Materials',
    rarityTier: 5,
    stackSize: 9999,
    description: 'Common metal used in electrical circuits'
  },
  {
    name: 'Iron',
    baseValue: 1000,
    category: 'Raw Materials',
    rarityTier: 5,
    stackSize: 9999,
    description: 'Abundant metal used in basic construction'
  },
  {
    name: 'Carbon',
    baseValue: 1000,
    category: 'Raw Materials',
    rarityTier: 5,
    stackSize: 9999,
    description: 'Basic element essential for all organic compounds'
  },

  // Consumables
  {
    name: 'Pilgrimberry',
    baseValue: 300,
    category: 'Consumables',
    rarityTier: 5,
    stackSize: 100,
    description: 'Sweet berry that provides nutrition and restores health'
  },
  {
    name: 'Processed Meat',
    baseValue: 450,
    category: 'Consumables',
    rarityTier: 4,
    stackSize: 100,
    description: 'Nutritious cooked meat from local fauna'
  }
];

export const getItemsByCategory = (category: string) => 
  testItems.filter(item => item.category === category);

export const getItemsByRarity = (rarityTier: number) => 
  testItems.filter(item => item.rarityTier === rarityTier);

export const getHighValueItems = (minValue: number = 50000) =>
  testItems.filter(item => item.baseValue >= minValue);

export const getTradingCommodities = () => 
  getItemsByCategory('Trade Commodities');

export const getRawMaterials = () =>
  getItemsByCategory('Raw Materials');

export const getCraftedProducts = () =>
  getItemsByCategory('Crafted Products');