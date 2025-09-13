import { NewSystem } from '../../schema';

// Based on No Man's Sky galaxy structure and economy research
// Sources: NMS Coordinate Exchange, community mapping projects, economy analysis
export const SEED_SYSTEMS: Omit<NewSystem, 'id' | 'createdAt' | 'updatedAt'>[] = [
  // TRADING ECONOMIES - Best for buying/selling commodities
  {
    name: 'Drogradur',
    signalBoosterCoords: 'HUKYA:046A:0081:0D6D:0038',
    portalAddress: '204FFF046A81',
    galacticCoordX: 1130,
    galacticCoordY: -1,
    galacticCoordZ: 1133,
    economyType: 'Trading',
    economyStrength: 3,
    economyBuyModifier: -0.23,
    economySellModifier: 0.56,
    conflictLevel: 1,
    galaxy: 'Euclid',
    region: 'Uzhel Adjunct',
    discoveredBy: 'CommunityMapper',
    isOutlawSystem: false,
    hasSpaceStation: true,
    hasTradingPosts: true,
    notes: 'Strong trading hub, excellent for commodity trading'
  },
  {
    name: 'Kepler-442',
    signalBoosterCoords: 'ATLAS:0A2C:0075:0E4B:0052',
    portalAddress: '105E7F0A2C75',
    galacticCoordX: 652,
    galacticCoordY: 85,
    galacticCoordZ: 3659,
    economyType: 'Trading',
    economyStrength: 2,
    economyBuyModifier: -0.18,
    economySellModifier: 0.42,
    conflictLevel: 0,
    galaxy: 'Euclid',
    region: 'Nonshan Nebula',
    discoveredBy: 'StarSeeker',
    isOutlawSystem: false,
    hasSpaceStation: true,
    hasTradingPosts: true,
    notes: 'Peaceful trading system, good for new players'
  },

  // MANUFACTURING ECONOMIES - Industrial production focus
  {
    name: 'Steelport Prime',
    signalBoosterCoords: 'STEEL:0B5F:008A:0F2C:006D',
    portalAddress: '306A7F0B5F8A',
    galacticCoordX: 2911,
    galacticCoordY: -138,
    galacticCoordZ: 3884,
    economyType: 'Manufacturing',
    economyStrength: 3,
    economyBuyModifier: -0.26,
    economySellModifier: 0.62,
    conflictLevel: 2,
    galaxy: 'Euclid',
    region: 'Iucam Nebula',
    discoveredBy: 'IndustrialX',
    isOutlawSystem: false,
    hasSpaceStation: true,
    hasTradingPosts: true,
    notes: 'Major manufacturing hub, high demand for raw materials'
  },
  {
    name: 'Forge of Tellus',
    signalBoosterCoords: 'FORGE:0C12:0092:1045:0078',
    portalAddress: '407B8F0C1292',
    galacticCoordX: 3090,
    galacticCoordY: -146,
    galacticCoordZ: 4165,
    economyType: 'Manufacturing',
    economyStrength: 2,
    economyBuyModifier: -0.21,
    economySellModifier: 0.48,
    conflictLevel: 1,
    galaxy: 'Euclid',
    region: 'Manufacturing Cluster Alpha',
    discoveredBy: 'FactoryFinder',
    isOutlawSystem: false,
    hasSpaceStation: true,
    hasTradingPosts: true,
    notes: 'Specialized in technology component manufacturing'
  },

  // MINING ECONOMIES - Resource extraction focused
  {
    name: 'Asteroid Haven',
    signalBoosterCoords: 'MINER:0D89:00B4:114A:0085',
    portalAddress: '508C9F0D89B4',
    galacticCoordX: 3465,
    galacticCoordY: -180,
    galacticCoordZ: 4426,
    economyType: 'Mining',
    economyStrength: 3,
    economyBuyModifier: -0.28,
    economySellModifier: 0.68,
    conflictLevel: 3,
    galaxy: 'Euclid',
    region: 'Excavation Zone',
    discoveredBy: 'RockHound',
    isOutlawSystem: false,
    hasSpaceStation: true,
    hasTradingPosts: true,
    notes: 'Rich in rare minerals, high pirate activity'
  },
  {
    name: 'Crystal Fields',
    signalBoosterCoords: 'CRYSTAL:0E2A:00C7:1258:0091',
    portalAddress: '609D8F0E2AC7',
    galacticCoordX: 3626,
    galacticCoordY: -199,
    galacticCoordZ: 4696,
    economyType: 'Mining', 
    economyStrength: 2,
    economyBuyModifier: -0.22,
    economySellModifier: 0.51,
    conflictLevel: 1,
    galaxy: 'Euclid',
    region: 'Crystal Belt',
    discoveredBy: 'GemSeeker',
    isOutlawSystem: false,
    hasSpaceStation: true,
    hasTradingPosts: false,
    notes: 'Specializes in rare crystal extraction, limited trading posts'
  },

  // SCIENTIFIC ECONOMIES - Research and development
  {
    name: 'Helios Research',
    signalBoosterCoords: 'SCIENCE:0F45:00DA:1367:009E',
    portalAddress: '70AE9F0F45DA',
    galacticCoordX: 3909,
    galacticCoordY: -218,
    galacticCoordZ: 4967,
    economyType: 'Scientific',
    economyStrength: 3,
    economyBuyModifier: -0.24,
    economySellModifier: 0.58,
    conflictLevel: 0,
    galaxy: 'Euclid',
    region: 'Research Sector',
    discoveredBy: 'LabTech',
    isOutlawSystem: false,
    hasSpaceStation: true,
    hasTradingPosts: true,
    notes: 'Advanced research facility, high tech component demand'
  },
  {
    name: 'Academy Station',
    signalBoosterCoords: 'ACADEMY:1067:00ED:1476:00AB',
    portalAddress: '80BF7F1067ED',
    galacticCoordX: 4199,
    galacticCoordY: -237,
    galacticCoordZ: 5238,
    economyType: 'Scientific',
    economyStrength: 2,
    economyBuyModifier: -0.19,
    economySellModifier: 0.45,
    conflictLevel: 0,
    galaxy: 'Euclid',
    region: 'Educational Hub',
    discoveredBy: 'Professor',
    isOutlawSystem: false,
    hasSpaceStation: true,
    hasTradingPosts: true,
    notes: 'Educational research hub, peaceful scientific community'
  },

  // ADVANCED MATERIALS ECONOMIES - High-tech production
  {
    name: 'Nanotech Valley',
    signalBoosterCoords: 'NANOT:1189:0100:1585:00B8',
    portalAddress: '90C08F118910',
    galacticCoordX: 4489,
    galacticCoordY: -256,
    galacticCoordZ: 5509,
    economyType: 'Advanced Materials',
    economyStrength: 3,
    economyBuyModifier: -0.29,
    economySellModifier: 0.71,
    conflictLevel: 2,
    galaxy: 'Euclid',
    region: 'Materials District',
    discoveredBy: 'NanoEngineer',
    isOutlawSystem: false,
    hasSpaceStation: true,
    hasTradingPosts: true,
    notes: 'Cutting-edge materials research, high security presence'
  },

  // TECHNOLOGY ECONOMIES - High-tech focused
  {
    name: 'Silicon Dreams',
    signalBoosterCoords: 'TECHY:12AB:0113:1694:00C5',
    portalAddress: 'A0D19F12AB13',
    galacticCoordX: 4779,
    galacticCoordY: -275,
    galacticCoordZ: 5780,
    economyType: 'Technology',
    economyStrength: 3,
    economyBuyModifier: -0.25,
    economySellModifier: 0.60,
    conflictLevel: 1,
    galaxy: 'Euclid',
    region: 'Tech Corridor',
    discoveredBy: 'CodeMaster',
    isOutlawSystem: false,
    hasSpaceStation: true,
    hasTradingPosts: true,
    notes: 'Major technology hub, excellent for tech component trading'
  },
  {
    name: 'Digital Nexus',
    signalBoosterCoords: 'NEXUS:13CD:0126:17A3:00D2',
    portalAddress: 'B0E2AF13CD26',
    galacticCoordX: 5069,
    galacticCoordY: -294,
    galacticCoordZ: 6051,
    economyType: 'Technology',
    economyStrength: 2,
    economyBuyModifier: -0.20,
    economySellModifier: 0.46,
    conflictLevel: 0,
    galaxy: 'Euclid',
    region: 'Digital District',
    discoveredBy: 'NetRunner',
    isOutlawSystem: false,
    hasSpaceStation: true,
    hasTradingPosts: true,
    notes: 'Information technology focus, peaceful trading environment'
  },

  // POWER GENERATION ECONOMIES - Energy production
  {
    name: 'Fusion Central',
    signalBoosterCoords: 'POWER:14EF:0139:18B2:00DF',
    portalAddress: 'C0F3BF14EF39',
    galacticCoordX: 5359,
    galacticCoordY: -313,
    galacticCoordZ: 6322,
    economyType: 'Power Generation',
    economyStrength: 3,
    economyBuyModifier: -0.27,
    economySellModifier: 0.65,
    conflictLevel: 2,
    galaxy: 'Euclid',
    region: 'Energy Sector',
    discoveredBy: 'PowerTrader',
    isOutlawSystem: false,
    hasSpaceStation: true,
    hasTradingPosts: true,
    notes: 'Major power generation hub, high demand for fuel materials'
  },

  // OUTLAW SYSTEMS - Special black market economies
  {
    name: 'Blackmarket Prime',
    signalBoosterCoords: 'OUTLAW:1611:014C:19C1:00EC',
    portalAddress: 'D0048F16114C',
    galacticCoordX: 5649,
    galacticCoordY: -332,
    galacticCoordZ: 6593,
    economyType: 'Trading',
    economyStrength: 2,
    economyBuyModifier: -0.15, // Better buy prices in outlaw systems
    economySellModifier: 0.75, // Much better sell prices
    conflictLevel: 3,
    galaxy: 'Euclid',
    region: 'Contested Space',
    discoveredBy: 'SmugglerPrime',
    isOutlawSystem: true,
    hasSpaceStation: false, // Outlaw systems don't have traditional stations
    hasTradingPosts: true,
    notes: 'Outlaw system with black market trading, high risk/reward'
  },

  // DISTANT GALAXIES - Other galaxy examples
  {
    name: 'Hilbert Gateway',
    signalBoosterCoords: 'HILBERT:0123:0045:0567:0089',
    portalAddress: '108E3F012345',
    galacticCoordX: 291,
    galacticCoordY: 69,
    galacticCoordZ: 1383,
    economyType: 'Trading',
    economyStrength: 3,
    economyBuyModifier: -0.22,
    economySellModifier: 0.54,
    conflictLevel: 1,
    galaxy: 'Hilbert Dimension',
    region: 'Gateway Cluster',
    discoveredBy: 'GalaxyHopper',
    isOutlawSystem: false,
    hasSpaceStation: true,
    hasTradingPosts: true,
    notes: 'Major trading hub in Hilbert Dimension'
  },

  // WEAK ECONOMY EXAMPLES - Lower tier systems
  {
    name: 'Frontier Outpost',
    signalBoosterCoords: 'FRONTIER:0234:0056:0678:009A',
    portalAddress: '209F4F023456',
    galacticCoordX: 564,
    galacticCoordY: 86,
    galacticCoordZ: 1656,
    economyType: 'Mining',
    economyStrength: 1, // Weak economy
    economyBuyModifier: -0.12,
    economySellModifier: 0.25,
    conflictLevel: 2,
    galaxy: 'Euclid',
    region: 'Frontier Region',
    discoveredBy: 'Pioneer',
    isOutlawSystem: false,
    hasSpaceStation: true,
    hasTradingPosts: false,
    notes: 'Struggling frontier mining operation, limited trading opportunities'
  },
  {
    name: 'Remote Research',
    signalBoosterCoords: 'REMOTE:0345:0067:0789:00AB',
    portalAddress: '30A05F034567',
    galacticCoordX: 837,
    galacticCoordY: 103,
    galacticCoordZ: 1929,
    economyType: 'Scientific',
    economyStrength: 1, // Weak economy
    economyBuyModifier: -0.10,
    economySellModifier: 0.22,
    conflictLevel: 0,
    galaxy: 'Euclid',
    region: 'Isolated Sector',
    discoveredBy: 'LoneResearcher',
    isOutlawSystem: false,
    hasSpaceStation: true,
    hasTradingPosts: true,
    notes: 'Small research outpost, minimal economic activity'
  }
];

// Helper functions for filtering systems
export const getSystemsByEconomy = (economyType: string) =>
  SEED_SYSTEMS.filter(system => system.economyType === economyType);

export const getSystemsByStrength = (strength: number) =>
  SEED_SYSTEMS.filter(system => system.economyStrength === strength);

export const getSystemsByGalaxy = (galaxy: string) =>
  SEED_SYSTEMS.filter(system => system.galaxy === galaxy);

export const getOutlawSystems = () =>
  SEED_SYSTEMS.filter(system => system.isOutlawSystem);

// Economy type distribution for reference
export const ECONOMY_DISTRIBUTION = {
  'Trading': 3,
  'Manufacturing': 2, 
  'Mining': 2,
  'Scientific': 2,
  'Advanced Materials': 1,
  'Technology': 2,
  'Power Generation': 1
} as const;