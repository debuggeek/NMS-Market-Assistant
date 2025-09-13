import { NewItem } from '../../schema';

// Based on No Man's Sky market mechanics research and community data
// Sources: NMS Wiki, community trading guides, and in-game observations
export const SEED_ITEMS: Omit<NewItem, 'id' | 'createdAt' | 'updatedAt'>[] = [
  // TRADE COMMODITIES - High value manufactured items (Tier 1-2)
  {
    name: 'Activated Copper',
    baseValue: 52500,
    category: 'Trade Commodities',
    rarityTier: 2,
    stackSize: 9999,
    description: 'Highly refined stellar metal with increased trade value. Highly sought after by traders.',
    gameId: 'STELLAR_METAL_RED',
    isActive: true
  },
  {
    name: 'Activated Cadmium', 
    baseValue: 72500,
    category: 'Trade Commodities',
    rarityTier: 2,
    stackSize: 9999,
    description: 'Highly refined stellar metal with increased trade value. Highly sought after by traders.',
    gameId: 'STELLAR_METAL_YELLOW',
    isActive: true
  },
  {
    name: 'Activated Emeril',
    baseValue: 102500,
    category: 'Trade Commodities', 
    rarityTier: 2,
    stackSize: 9999,
    description: 'Highly refined stellar metal with increased trade value. Highly sought after by traders.',
    gameId: 'STELLAR_METAL_GREEN',
    isActive: true
  },
  {
    name: 'Activated Indium',
    baseValue: 125000,
    category: 'Trade Commodities',
    rarityTier: 1,
    stackSize: 9999,
    description: 'Highly refined stellar metal with increased trade value. Highly sought after by traders.',
    gameId: 'STELLAR_METAL_BLUE',
    isActive: true
  },
  {
    name: 'Fusion Ignitor',
    baseValue: 1800000,
    category: 'Trade Commodities',
    rarityTier: 1,
    stackSize: 5,
    description: 'Highly complex, multi-stage ignition device crafted from advanced materials.',
    gameId: 'FRIG_TOKEN',
    isActive: true
  },
  {
    name: 'Stasis Device',
    baseValue: 1800000,
    category: 'Trade Commodities',
    rarityTier: 1,
    stackSize: 5,
    description: 'Highly advanced technology that can slow the flow of time in a localized field.',
    gameId: 'PRODFUEL2',
    isActive: true
  },

  // RAW MATERIALS - Basic resources (Tier 3-5)
  {
    name: 'Ferrite Dust',
    baseValue: 14,
    category: 'Raw Materials',
    rarityTier: 5,
    stackSize: 9999,
    description: 'Metallic dust, created when stellar formation condenses and cools in the vacuum.',
    gameId: 'DUST1',
    isActive: true
  },
  {
    name: 'Pure Ferrite',
    baseValue: 28,
    category: 'Raw Materials', 
    rarityTier: 4,
    stackSize: 9999,
    description: 'Processed metallic mineral, free from dust and debris.',
    gameId: 'DUST2',
    isActive: true
  },
  {
    name: 'Magnetised Ferrite',
    baseValue: 82,
    category: 'Raw Materials',
    rarityTier: 4,
    stackSize: 9999,
    description: 'Highly processed metallic element, refined from Pure Ferrite.',
    gameId: 'DUST3',
    isActive: true
  },
  {
    name: 'Copper',
    baseValue: 121,
    category: 'Raw Materials',
    rarityTier: 4,
    stackSize: 9999,
    description: 'Chromatic metal found on planets orbiting yellow stars.',
    gameId: 'STELLAR_METAL_COMMON_RED',
    isActive: true
  },
  {
    name: 'Cadmium',
    baseValue: 234,
    category: 'Raw Materials',
    rarityTier: 3,
    stackSize: 9999,
    description: 'Chromatic metal found on planets orbiting red stars.',
    gameId: 'STELLAR_METAL_COMMON_YELLOW', 
    isActive: true
  },
  {
    name: 'Emeril',
    baseValue: 275,
    category: 'Raw Materials',
    rarityTier: 3,
    stackSize: 9999,
    description: 'Chromatic metal found on planets orbiting green stars.',
    gameId: 'STELLAR_METAL_COMMON_GREEN',
    isActive: true
  },
  {
    name: 'Indium',
    baseValue: 446,
    category: 'Raw Materials',
    rarityTier: 2,
    stackSize: 9999,
    description: 'Chromatic metal found on planets orbiting blue stars.',
    gameId: 'STELLAR_METAL_COMMON_BLUE',
    isActive: true
  },

  // MANUFACTURED PRODUCTS - Mid-tier crafted items (Tier 2-3)
  {
    name: 'Crafted Glass',
    baseValue: 125000,
    category: 'Manufactured Products',
    rarityTier: 2,
    stackSize: 5,
    description: 'Advanced manufactured glass product with wide industrial applications.',
    gameId: 'TECH_COMP',
    isActive: true
  },
  {
    name: 'Living Glass',
    baseValue: 566000,
    category: 'Manufactured Products',
    rarityTier: 2,
    stackSize: 5,
    description: 'A pane of glass grown rather than formed, this organic technology is prized by traders.',
    gameId: 'COMPOUND6',
    isActive: true
  },
  {
    name: 'Circuit Board',
    baseValue: 916250,
    category: 'Manufactured Products',
    rarityTier: 1,
    stackSize: 5,
    description: 'Advanced technology component combining multiple rare elements.',
    gameId: 'COMPOUND1',
    isActive: true
  },
  {
    name: 'Quantum Processor',
    baseValue: 4400000,
    category: 'Manufactured Products',
    rarityTier: 1,
    stackSize: 5,
    description: 'High-end computational matrix combining multiple complex technologies.',
    gameId: 'COMPOUND2',
    isActive: true
  },

  // ORGANIC PRODUCTS - Agricultural/biological items (Tier 3-4)
  {
    name: 'Mordite',
    baseValue: 25,
    category: 'Organic Products',
    rarityTier: 4,
    stackSize: 9999,
    description: 'Harvested from the bodies of dead creatures, this organic compound has many industrial uses.',
    gameId: 'ROBOT1',
    isActive: true
  },
  {
    name: 'Faecium',
    baseValue: 58,
    category: 'Organic Products',
    rarityTier: 4,
    stackSize: 9999,
    description: 'Organic waste matter from creatures. Used as fertiliser in agricultural systems.',
    gameId: 'CREATURE1',
    isActive: true
  },
  {
    name: 'Condensed Carbon',
    baseValue: 24,
    category: 'Organic Products',
    rarityTier: 4,
    stackSize: 9999,
    description: 'Compacted carbon with a high energy density, created in the refiner.',
    gameId: 'FUEL1',
    isActive: true
  },
  {
    name: 'Living Pearl',
    baseValue: 190200,
    category: 'Organic Products',
    rarityTier: 2,
    stackSize: 5,
    description: 'A living organism encased in protective resin. Highly sought after.',
    gameId: 'FISHCORE',
    isActive: true
  },

  // GAS PRODUCTS - Atmospheric harvesting (Tier 3-4)
  {
    name: 'Oxygen',
    baseValue: 34,
    category: 'Gas Products',
    rarityTier: 4,
    stackSize: 9999,
    description: 'Essential for life support systems. Can be harvested from suitable atmospheres.',
    gameId: 'OXYGEN',
    isActive: true
  },
  {
    name: 'Sulphurine',
    baseValue: 20,
    category: 'Gas Products',
    rarityTier: 4,
    stackSize: 9999,
    description: 'A highly reactive atmospheric gas. Handle with extreme care.',
    gameId: 'TOXIC1',
    isActive: true
  },
  {
    name: 'Radon',
    baseValue: 20,
    category: 'Gas Products',
    rarityTier: 4,
    stackSize: 9999,
    description: 'Noble gas with many technological applications.',
    gameId: 'RADIO1',
    isActive: true
  },
  {
    name: 'Nitrogen',
    baseValue: 20,
    category: 'Gas Products',
    rarityTier: 4,
    stackSize: 9999,
    description: 'Unreactive atmospheric gas with many industrial uses.',
    gameId: 'COLD1',
    isActive: true
  },

  // ANOMALOUS MATERIALS - Special/rare items (Tier 1-2)
  {
    name: 'Nanites',
    baseValue: 1,
    category: 'Anomalous Materials',
    rarityTier: 3,
    stackSize: 99999,
    description: 'Self-replicating nanotechnology used as alternative currency.',
    gameId: 'SPECIALS',
    isActive: true
  },
  {
    name: 'Runaway Mould',
    baseValue: 25000,
    category: 'Anomalous Materials',
    rarityTier: 2,
    stackSize: 5,
    description: 'Exotic matter with curious self-replicating properties.',
    gameId: 'CLAMPEARL',
    isActive: true
  },
  {
    name: 'Activated Stella',
    baseValue: 250000,
    category: 'Anomalous Materials', 
    rarityTier: 1,
    stackSize: 5,
    description: 'Mysterious substance that seems to defy conventional physics.',
    gameId: 'ASTEROID1',
    isActive: true
  },

  // TECHNOLOGY COMPONENTS - Tech crafting materials (Tier 2-3)
  {
    name: 'Wiring Loom',
    baseValue: 47250,
    category: 'Technology Components',
    rarityTier: 3,
    stackSize: 5,
    description: 'Advanced component used in the construction of many technologies.',
    gameId: 'TECH_COMP_WIRING',
    isActive: true
  },
  {
    name: 'Ion Battery',
    baseValue: 60000,
    category: 'Technology Components',
    rarityTier: 3,
    stackSize: 5,
    description: 'Advanced power cell with extended capacity and durability.',
    gameId: 'POWERCELL',
    isActive: true
  },
  {
    name: 'Superconductor',
    baseValue: 150000,
    category: 'Technology Components',
    rarityTier: 2,
    stackSize: 5,
    description: 'Advanced material with zero electrical resistance at normal temperatures.',
    gameId: 'COMPOUND4',
    isActive: true
  }
];

// Helper function to get items by category
export const getItemsByCategory = (category: string) => 
  SEED_ITEMS.filter(item => item.category === category);

// Helper function to get items by rarity tier
export const getItemsByRarity = (rarityTier: number) =>
  SEED_ITEMS.filter(item => item.rarityTier === rarityTier);

// Export category constants for reference
export const ITEM_CATEGORIES = [
  'Trade Commodities',
  'Raw Materials', 
  'Manufactured Products',
  'Organic Products',
  'Gas Products',
  'Anomalous Materials',
  'Technology Components'
] as const;