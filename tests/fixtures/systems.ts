import { NewSystem } from '../../src/server/db/schema';

export const testSystems: NewSystem[] = [
  // Trading Systems - High strength, good sell modifiers
  {
    name: 'Galactic Trade Hub Alpha',
    signalBoosterCoords: 'HUKYA:046A:0081:0D6D:0038',
    portalAddress: '204FFF046A81',
    galacticCoordX: 1130,
    galacticCoordY: -1,
    galacticCoordZ: 1133,
    economyType: 'Trading',
    economyStrength: 3,
    economyBuyModifier: -0.25,
    economySellModifier: 0.75,
    conflictLevel: 0,
    galaxy: 'Euclid',
    region: 'Yilsrussimil Expanse',
    discoveredBy: 'TraderPrime',
    hasSpaceStation: true,
    hasTradingPosts: true,
    notes: 'Excellent trading hub with high sell prices'
  },
  {
    name: 'Commerce Station Beta',
    economyType: 'Trading',
    economyStrength: 2,
    economyBuyModifier: -0.20,
    economySellModifier: 0.60,
    conflictLevel: 1,
    galaxy: 'Euclid',
    hasSpaceStation: true,
    hasTradingPosts: true
  },

  // Manufacturing Systems - Good for selling crafted items
  {
    name: 'Industrial Complex Gamma',
    signalBoosterCoords: 'DELTA:1A2B:3C4D:5E6F:7890',
    economyType: 'Manufacturing',
    economyStrength: 3,
    economyBuyModifier: -0.28,
    economySellModifier: 0.65,
    conflictLevel: 2,
    galaxy: 'Euclid',
    region: 'Manufacturing Sector',
    hasSpaceStation: true,
    hasTradingPosts: true,
    notes: 'High demand for crafted products and technology'
  },
  {
    name: 'Production Facility Delta',
    economyType: 'Manufacturing',
    economyStrength: 1,
    economyBuyModifier: -0.10,
    economySellModifier: 0.35,
    conflictLevel: 0,
    galaxy: 'Euclid'
  },

  // Mining Systems - Good for buying raw materials cheap
  {
    name: 'Ore Extraction Site Epsilon',
    portalAddress: 'ABCD12345678',
    galacticCoordX: -500,
    galacticCoordY: 75,
    galacticCoordZ: 250,
    economyType: 'Mining',
    economyStrength: 3,
    economyBuyModifier: -0.30, // Best buy prices
    economySellModifier: 0.45,
    conflictLevel: 3, // High conflict mining operation
    galaxy: 'Euclid',
    region: 'Asteroid Mining Fields',
    hasSpaceStation: true,
    hasTradingPosts: true,
    notes: 'Cheap raw materials, dangerous system'
  },
  {
    name: 'Mining Colony Zeta',
    economyType: 'Mining',
    economyStrength: 2,
    economyBuyModifier: -0.22,
    economySellModifier: 0.38,
    conflictLevel: 1,
    galaxy: 'Euclid'
  },

  // Scientific Systems - Research stations
  {
    name: 'Research Station Theta',
    economyType: 'Scientific',
    economyStrength: 3,
    economyBuyModifier: -0.18,
    economySellModifier: 0.55,
    conflictLevel: 0, // Peaceful research
    galaxy: 'Euclid',
    region: 'Science Sector',
    discoveredBy: 'Dr_Explorer',
    hasSpaceStation: true,
    hasTradingPosts: false, // Some research stations don't have trading posts
    notes: 'Advanced research facility with specialized equipment'
  },
  {
    name: 'Outlaw Research Lab',
    economyType: 'Scientific',
    economyStrength: 2,
    economyBuyModifier: -0.15,
    economySellModifier: 0.70, // High sell prices due to illegal research
    conflictLevel: 2,
    galaxy: 'Euclid',
    isOutlawSystem: true,
    hasSpaceStation: false, // Outlaw systems often lack stations
    hasTradingPosts: true,
    notes: 'Black market research, high prices but dangerous'
  },

  // Advanced Materials Systems
  {
    name: 'Materials Processing Kappa',
    economyType: 'Advanced Materials',
    economyStrength: 3,
    economyBuyModifier: -0.26,
    economySellModifier: 0.68,
    conflictLevel: 1,
    galaxy: 'Euclid',
    hasSpaceStation: true,
    hasTradingPosts: true
  },

  // Technology Systems
  {
    name: 'Tech Hub Lambda',
    economyType: 'Technology',
    economyStrength: 3,
    economyBuyModifier: -0.24,
    economySellModifier: 0.72,
    conflictLevel: 0,
    galaxy: 'Euclid',
    hasSpaceStation: true,
    hasTradingPosts: true,
    notes: 'Cutting-edge technology development center'
  },

  // Power Generation Systems
  {
    name: 'Energy Station Mu',
    economyType: 'Power Generation',
    economyStrength: 2,
    economyBuyModifier: -0.20,
    economySellModifier: 0.50,
    conflictLevel: 1,
    galaxy: 'Euclid',
    hasSpaceStation: true,
    hasTradingPosts: true
  },

  // Edge case systems for testing
  {
    name: 'Abandoned Outpost',
    economyType: 'Trading',
    economyStrength: 1, // Weak economy
    economyBuyModifier: -0.05, // Poor buy prices
    economySellModifier: 0.15, // Poor sell prices
    conflictLevel: 0,
    galaxy: 'Euclid',
    hasSpaceStation: false,
    hasTradingPosts: true,
    notes: 'Barely functioning economy, poor trading opportunities'
  }
];

export const getSystemsByEconomyType = (economyType: string) =>
  testSystems.filter(system => system.economyType === economyType);

export const getSystemsByStrength = (strength: number) =>
  testSystems.filter(system => system.economyStrength === strength);

export const getTradingSystems = () => 
  getSystemsByEconomyType('Trading');

export const getMiningSystems = () =>
  getSystemsByEconomyType('Mining');

export const getManufacturingSystems = () =>
  getSystemsByEconomyType('Manufacturing');

export const getScientificSystems = () =>
  getSystemsByEconomyType('Scientific');

export const getOutlawSystems = () =>
  testSystems.filter(system => system.isOutlawSystem);

export const getHighConflictSystems = () =>
  testSystems.filter(system => (system.conflictLevel || 0) >= 3);

export const getStrongEconomySystems = () =>
  getSystemsByStrength(3);

export const getBestBuyingSystems = () =>
  testSystems
    .filter(system => system.economyBuyModifier && system.economyBuyModifier <= -0.25)
    .sort((a, b) => (a.economyBuyModifier || 0) - (b.economyBuyModifier || 0));

export const getBestSellingSystems = () =>
  testSystems
    .filter(system => system.economySellModifier && system.economySellModifier >= 0.65)
    .sort((a, b) => (b.economySellModifier || 0) - (a.economySellModifier || 0));