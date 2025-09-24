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
    stackSize: 9999,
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
  },

  // TRADE GOODS - 2024 Update (Tiered trading system)
  // TIER 1 - Highest Value (50,000 base) - High Wealth Systems Only
  {
    name: 'Five Dimensional Torus',
    baseValue: 50000,
    category: 'Construction Trade Goods',
    rarityTier: 1,
    stackSize: 50,
    description: 'Complex mathematical construct with practical construction applications.',
    gameId: 'TRADE_ITEM_1_1',
    isActive: true
  },
  {
    name: 'Superconducting Fibre',
    baseValue: 50000,
    category: 'Construction Trade Goods',
    rarityTier: 1,
    stackSize: 50,
    description: 'Advanced material combining nanotechnology with superconducting properties.',
    gameId: 'TRADE_ITEM_1_2',
    isActive: true
  },
  {
    name: 'Vector Compressors',
    baseValue: 50000,
    category: 'Industrial Trade Goods',
    rarityTier: 1,
    stackSize: 50,
    description: 'Sophisticated compression technology for industrial applications.',
    gameId: 'TRADE_ITEM_1_3',
    isActive: true
  },
  {
    name: 'Experimental Power Fluid',
    baseValue: 50000,
    category: 'Energy Source Trade Goods',
    rarityTier: 1,
    stackSize: 50,
    description: 'Highly volatile energy-dense liquid with experimental applications.',
    gameId: 'TRADE_ITEM_1_4',
    isActive: true
  },
  {
    name: 'Quantum Accelerator',
    baseValue: 50000,
    category: 'Technology Trade Goods',
    rarityTier: 1,
    stackSize: 50,
    description: 'Advanced quantum mechanics device for particle acceleration.',
    gameId: 'TRADE_ITEM_1_5',
    isActive: true
  },

  // TIER 2 - High Value (30,000 base) - High Wealth Always, Medium Sometimes
  {
    name: 'Self-Repairing Heridium',
    baseValue: 30000,
    category: 'Construction Trade Goods',
    rarityTier: 2,
    stackSize: 50,
    description: 'Nanotechnology-enhanced construction material with self-repair capabilities.',
    gameId: 'TRADE_ITEM_2_1',
    isActive: true
  },
  {
    name: 'Holographic Crankshaft',
    baseValue: 30000,
    category: 'Industrial Trade Goods',
    rarityTier: 2,
    stackSize: 50,
    description: 'Precision industrial component utilizing holographic manufacturing.',
    gameId: 'TRADE_ITEM_2_2',
    isActive: true
  },
  {
    name: 'Fusion Core',
    baseValue: 30000,
    category: 'Energy Source Trade Goods',
    rarityTier: 2,
    stackSize: 50,
    description: 'Compact fusion reactor core for high-energy applications.',
    gameId: 'TRADE_ITEM_2_3',
    isActive: true
  },
  {
    name: 'Organic Piping',
    baseValue: 30000,
    category: 'Scientific Trade Goods',
    rarityTier: 2,
    stackSize: 50,
    description: 'Biological conduit systems grown rather than manufactured.',
    gameId: 'TRADE_ITEM_2_4',
    isActive: true
  },
  {
    name: 'Re-latticed Arc Crystal',
    baseValue: 30000,
    category: 'Mineral Trade Goods',
    rarityTier: 2,
    stackSize: 50,
    description: 'Restructured crystalline matrix with enhanced conductive properties.',
    gameId: 'TRADE_ITEM_2_5',
    isActive: true
  },
  {
    name: 'Autonomous Positioning Unit',
    baseValue: 30000,
    category: 'Technology Trade Goods',
    rarityTier: 2,
    stackSize: 50,
    description: 'Self-navigating technology for precise spatial positioning.',
    gameId: 'TRADE_ITEM_2_6',
    isActive: true
  },

  // TIER 3 - Medium Value (15,000 base) - High/Medium Wealth Systems
  {
    name: 'Optical Solvent',
    baseValue: 15000,
    category: 'Construction Trade Goods',
    rarityTier: 2,
    stackSize: 50,
    description: 'Specialized chemical compound for optical construction applications.',
    gameId: 'TRADE_ITEM_3_1',
    isActive: true
  },
  {
    name: 'Mesh Decouplers',
    baseValue: 15000,
    category: 'Industrial Trade Goods',
    rarityTier: 2,
    stackSize: 50,
    description: 'Advanced separation technology for industrial mesh systems.',
    gameId: 'TRADE_ITEM_3_2',
    isActive: true
  },
  {
    name: 'Ohmic Gel',
    baseValue: 15000,
    category: 'Energy Source Trade Goods',
    rarityTier: 2,
    stackSize: 50,
    description: 'Conductive gel substance used in energy transmission systems.',
    gameId: 'TRADE_ITEM_3_3',
    isActive: true
  },
  {
    name: 'Instability Injector',
    baseValue: 15000,
    category: 'Scientific Trade Goods',
    rarityTier: 2,
    stackSize: 50,
    description: 'Precision instrument for introducing controlled instabilities.',
    gameId: 'TRADE_ITEM_3_4',
    isActive: true
  },
  {
    name: 'Polychromatic Zirconium',
    baseValue: 15000,
    category: 'Mineral Trade Goods',
    rarityTier: 2,
    stackSize: 50,
    description: 'Multi-spectral refined mineral with diverse applications.',
    gameId: 'TRADE_ITEM_3_5',
    isActive: true
  },
  {
    name: 'Ion Capacitor',
    baseValue: 15000,
    category: 'Technology Trade Goods',
    rarityTier: 2,
    stackSize: 50,
    description: 'High-capacity energy storage device using ionic principles.',
    gameId: 'TRADE_ITEM_3_6',
    isActive: true
  },

  // TIER 4 - Lower Value (6,000 base) - High/Medium Always, Low Sometimes
  {
    name: 'Nanotube Crate',
    baseValue: 6000,
    category: 'Construction Trade Goods',
    rarityTier: 3,
    stackSize: 50,
    description: 'Container of carbon nanotubes for construction reinforcement.',
    gameId: 'TRADE_ITEM_4_1',
    isActive: true
  },
  {
    name: 'Non-Stick Piston',
    baseValue: 6000,
    category: 'Industrial Trade Goods',
    rarityTier: 3,
    stackSize: 50,
    description: 'Friction-resistant mechanical component for industrial machinery.',
    gameId: 'TRADE_ITEM_4_2',
    isActive: true
  },
  {
    name: 'Industrial-Grade Battery',
    baseValue: 6000,
    category: 'Energy Source Trade Goods',
    rarityTier: 3,
    stackSize: 50,
    description: 'Heavy-duty power cell designed for industrial applications.',
    gameId: 'TRADE_ITEM_4_3',
    isActive: true
  },
  {
    name: 'Neutron Microscope',
    baseValue: 6000,
    category: 'Scientific Trade Goods',
    rarityTier: 3,
    stackSize: 50,
    description: 'Advanced imaging device utilizing neutron particle beams.',
    gameId: 'TRADE_ITEM_4_4',
    isActive: true
  },
  {
    name: 'Bromide Salt',
    baseValue: 6000,
    category: 'Mineral Trade Goods',
    rarityTier: 3,
    stackSize: 50,
    description: 'Refined halide mineral with industrial chemical applications.',
    gameId: 'TRADE_ITEM_4_5',
    isActive: true
  },
  {
    name: 'Welding Soap',
    baseValue: 6000,
    category: 'Technology Trade Goods',
    rarityTier: 3,
    stackSize: 50,
    description: 'Specialized cleaning compound for precision welding operations.',
    gameId: 'TRADE_ITEM_4_6',
    isActive: true
  },

  // TIER 5 - Lowest Value - Available in All Systems
  {
    name: 'Star Silk',
    baseValue: 2000,
    category: 'General Trade Commodities',
    rarityTier: 4,
    stackSize: 100,
    description: 'Luxurious fabric woven from stellar radiation-exposed fibers.',
    gameId: 'TRADE_ITEM_5_1',
    isActive: true
  },
  {
    name: 'Comet Droplets',
    baseValue: 2000,
    category: 'General Trade Commodities',
    rarityTier: 4,
    stackSize: 100,
    description: 'Crystallized water droplets harvested from comet tails.',
    gameId: 'TRADE_ITEM_5_2',
    isActive: true
  },
  {
    name: 'Ion Sphere',
    baseValue: 2000,
    category: 'General Trade Commodities',
    rarityTier: 4,
    stackSize: 100,
    description: 'Spherical containment device for ionized particles.',
    gameId: 'TRADE_ITEM_5_3',
    isActive: true
  },
  {
    name: 'Teleport Coordinators',
    baseValue: 2000,
    category: 'General Trade Commodities',
    rarityTier: 4,
    stackSize: 100,
    description: 'Navigation aids for teleportation technology.',
    gameId: 'TRADE_ITEM_5_4',
    isActive: true
  },
  {
    name: 'Enormous Metal Cog',
    baseValue: 2000,
    category: 'Industrial Trade Goods',
    rarityTier: 4,
    stackSize: 100,
    description: 'Oversized mechanical component for large-scale machinery.',
    gameId: 'TRADE_ITEM_5_5',
    isActive: true
  },
  {
    name: 'Spark Canister',
    baseValue: 2000,
    category: 'Energy Source Trade Goods',
    rarityTier: 4,
    stackSize: 100,
    description: 'Container for storing electrical discharge energy.',
    gameId: 'TRADE_ITEM_5_6',
    isActive: true
  },
  {
    name: 'De-Scented Bottles',
    baseValue: 2000,
    category: 'Scientific Trade Goods',
    rarityTier: 4,
    stackSize: 100,
    description: 'Sterile containers free from olfactory contamination.',
    gameId: 'TRADE_ITEM_5_7',
    isActive: true
  },
  {
    name: 'Unrefined Pyrite Grease',
    baseValue: 2000,
    category: 'Mineral Trade Goods',
    rarityTier: 4,
    stackSize: 100,
    description: 'Crude lubricant extracted from pyrite mineral deposits.',
    gameId: 'TRADE_ITEM_5_8',
    isActive: true
  },
  {
    name: 'Decommissioned Circuits',
    baseValue: 2000,
    category: 'Technology Trade Goods',
    rarityTier: 4,
    stackSize: 100,
    description: 'Obsolete electronic components suitable for recycling.',
    gameId: 'TRADE_ITEM_5_9',
    isActive: true
  },

  // SMUGGLED GOODS - Special black market items for Outlaw Systems
  {
    name: 'Contraband',
    baseValue: 75000,
    category: 'Smuggled Goods',
    rarityTier: 1,
    stackSize: 5,
    description: 'Illegal goods that fetch high prices in outlaw systems.',
    gameId: 'CONTRABAND_1',
    isActive: true
  },
  {
    name: 'Stolen DNA Samples',
    baseValue: 45000,
    category: 'Smuggled Goods',
    rarityTier: 2,
    stackSize: 10,
    description: 'Illegally obtained genetic material from unknown species.',
    gameId: 'STOLEN_DNA',
    isActive: true
  },
  {
    name: 'Banned Weapons',
    baseValue: 35000,
    category: 'Smuggled Goods',
    rarityTier: 2,
    stackSize: 10,
    description: 'Prohibited weaponry banned by galactic authorities.',
    gameId: 'BANNED_WEAPONS',
    isActive: true
  },
  {
    name: 'Counterfeit Circuits',
    baseValue: 25000,
    category: 'Smuggled Goods',
    rarityTier: 3,
    stackSize: 20,
    description: 'Fake electronic components that violate patent laws.',
    gameId: 'COUNTERFEIT_CIRCUITS',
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
  'Technology Components',
  'Construction Trade Goods',
  'Industrial Trade Goods',
  'Energy Source Trade Goods',
  'Scientific Trade Goods',
  'Mineral Trade Goods',
  'Technology Trade Goods',
  'General Trade Commodities',
  'Smuggled Goods'
] as const;