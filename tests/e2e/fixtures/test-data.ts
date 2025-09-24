import { ItemDto, SystemDto, PriceDto } from '@/server/dto'

export interface TestDataSet {
  items: ItemDto[]
  systems: SystemDto[]
  prices: PriceDto[]
}

export interface WorkflowTestItem extends ItemDto {
  category: 'Minerals' | 'Trade Goods' | 'Technology' | 'Products'
  rarityTier: 1 | 2 | 3 | 4 | 5
  isActive?: boolean
}

export interface WorkflowTestSystem extends SystemDto {
  economyType: 'mining' | 'trading' | 'manufacturing' | 'technology' | 'scientific' | 'power_generation'
  economyStrength: 1 | 2 | 3
  conflictLevel: 0 | 1 | 2 | 3
}

export interface WorkflowTestPrice extends Omit<PriceDto, 'id' | 'createdAt' | 'updatedAt'> {
  stationType: 'space_station' | 'trading_post'
  dataSource: 'manual_entry' | 'save_file' | 'community_data'
  supplyLevel?: 'low' | 'medium' | 'high'
  demandLevel?: 'low' | 'medium' | 'high'
}

export const PRICE_TRACKING_ITEMS: WorkflowTestItem[] = [
  {
    name: 'Cobalt',
    baseValue: 628,
    category: 'Minerals',
    rarityTier: 4,
    stackSize: 9999,
    description: 'A common metal found throughout the galaxy. Relatively abundant in most systems.',
    isActive: true,
  },
  {
    name: 'Ionised Cobalt',
    baseValue: 401,
    category: 'Minerals',
    rarityTier: 3,
    stackSize: 9999,
    description: 'A refined cobalt product with enhanced electromagnetic properties.',
    isActive: true,
  },
  {
    name: 'Quantum Processors',
    baseValue: 4121,
    category: 'Products',
    rarityTier: 2,
    stackSize: 5,
    description: 'Advanced computational devices used in high-tech manufacturing.',
    isActive: true,
  },
  {
    name: 'Gravitino Balls',
    baseValue: 12445,
    category: 'Trade Goods',
    rarityTier: 1,
    stackSize: 5,
    description: 'Extremely rare gravitational anomaly containment devices. Highly regulated.',
    isActive: true,
  },
]

export const PRICE_TRACKING_SYSTEMS: WorkflowTestSystem[] = [
  {
    name: 'Korvax Mining Outpost',
    galacticCoordX: 1256,
    galacticCoordY: 2847,
    galacticCoordZ: 3924,
    economyType: 'mining',
    economyStrength: 3,
    conflictLevel: 1,
    galaxy: 'Euclid',
    hasSpaceStation: true,
    hasTradingPosts: true,
    description: 'High-output mining system controlled by the Korvax Convergence.',
  },
  {
    name: 'Gek Trade Hub Nexus',
    galacticCoordX: 1789,
    galacticCoordY: 2456,
    galacticCoordZ: 3157,
    economyType: 'trading',
    economyStrength: 3,
    conflictLevel: 0,
    galaxy: 'Euclid',
    hasSpaceStation: true,
    hasTradingPosts: false,
    description: 'Major commercial hub with extensive trading facilities.',
  },
  {
    name: 'VyKeen Manufacturing Complex',
    galacticCoordX: 2134,
    galacticCoordY: 1876,
    galacticCoordZ: 4235,
    economyType: 'manufacturing',
    economyStrength: 2,
    conflictLevel: 2,
    galaxy: 'Euclid',
    hasSpaceStation: true,
    hasTradingPosts: true,
    description: 'Industrial manufacturing system with moderate security concerns.',
  },
  {
    name: 'Scientific Research Station',
    galacticCoordX: 1567,
    galacticCoordY: 3124,
    galacticCoordZ: 2789,
    economyType: 'scientific',
    economyStrength: 2,
    conflictLevel: 0,
    galaxy: 'Euclid',
    hasSpaceStation: true,
    hasTradingPosts: false,
    description: 'Advanced research facility specializing in quantum technologies.',
  },
]

export const generatePriceData = (
  itemIds: string[],
  systemIds: string[],
  hoursAgo: number = 0
): WorkflowTestPrice[] => {
  const prices: WorkflowTestPrice[] = []
  const observedAt = new Date(Date.now() - hoursAgo * 60 * 60 * 1000).toISOString()

  for (const itemId of itemIds) {
    for (const systemId of systemIds) {
      const isMiningSys = systemIds.indexOf(systemId) === 0
      const isTradingSys = systemIds.indexOf(systemId) === 1
      const isManufacturingSys = systemIds.indexOf(systemId) === 2
      const isScientificSys = systemIds.indexOf(systemId) === 3

      let buyPrice: number | null = null
      let sellPrice: number | null = null
      let supplyLevel: 'low' | 'medium' | 'high' = 'medium'
      let demandLevel: 'low' | 'medium' | 'high' = 'medium'

      // Generate realistic price patterns based on system economy
      const itemIndex = itemIds.indexOf(itemId)
      const basePrice = [628, 401, 4121, 12445][itemIndex] || 1000

      if (isMiningSys) {
        // Mining systems: cheap raw materials, expensive manufactured goods
        if (itemIndex === 0 || itemIndex === 1) { // Cobalt, Ionised Cobalt
          buyPrice = Math.round(basePrice * 0.7)
          supplyLevel = 'high'
          demandLevel = 'low'
        } else {
          sellPrice = Math.round(basePrice * 1.4)
          supplyLevel = 'low'
          demandLevel = 'high'
        }
      } else if (isTradingSys) {
        // Trading systems: moderate prices for everything
        buyPrice = Math.round(basePrice * 0.9)
        sellPrice = Math.round(basePrice * 1.1)
        supplyLevel = 'medium'
        demandLevel = 'medium'
      } else if (isManufacturingSys) {
        // Manufacturing systems: cheap manufactured goods, expensive raw materials
        if (itemIndex >= 2) { // Quantum Processors, Gravitino Balls
          buyPrice = Math.round(basePrice * 0.8)
          supplyLevel = 'high'
          demandLevel = 'low'
        } else {
          sellPrice = Math.round(basePrice * 1.3)
          supplyLevel = 'low'
          demandLevel = 'high'
        }
      } else if (isScientificSys) {
        // Scientific systems: high demand for tech items
        if (itemIndex >= 2) {
          sellPrice = Math.round(basePrice * 1.5)
          supplyLevel = 'low'
          demandLevel = 'high'
        }
      }

      if (buyPrice || sellPrice) {
        prices.push({
          itemId,
          systemId,
          buyPrice,
          sellPrice,
          stationType: Math.random() > 0.5 ? 'space_station' : 'trading_post',
          dataSource: 'manual_entry',
          supplyLevel,
          demandLevel,
          reliability: Math.round(85 + Math.random() * 10), // 85-95%
          observedAt,
        })
      }
    }
  }

  return prices
}

export const MARKET_ANALYSIS_HISTORICAL_DATA = {
  items: PRICE_TRACKING_ITEMS,
  systems: PRICE_TRACKING_SYSTEMS,
  generateHistoricalPrices: (itemIds: string[], systemIds: string[]) => {
    const historicalPrices: WorkflowTestPrice[] = []

    // Generate prices for the last 30 days
    for (let daysAgo = 30; daysAgo >= 0; daysAgo--) {
      const hoursAgo = daysAgo * 24 + Math.random() * 24
      const dayPrices = generatePriceData(itemIds, systemIds, hoursAgo)

      // Add some price volatility
      const volatilityFactor = 0.1 + Math.random() * 0.1 // 10-20% price variance
      dayPrices.forEach(price => {
        if (price.buyPrice) {
          price.buyPrice = Math.round(price.buyPrice * (1 + (Math.random() - 0.5) * volatilityFactor))
        }
        if (price.sellPrice) {
          price.sellPrice = Math.round(price.sellPrice * (1 + (Math.random() - 0.5) * volatilityFactor))
        }
      })

      historicalPrices.push(...dayPrices)
    }

    return historicalPrices
  }
}

export const DATA_MANAGEMENT_SAMPLE_DATA = {
  duplicateItems: [
    ...PRICE_TRACKING_ITEMS,
    // Duplicate entries with slight variations
    {
      name: 'Cobalt',
      baseValue: 625, // Slightly different value
      category: 'Minerals' as const,
      rarityTier: 4 as const,
      stackSize: 9999,
      description: 'Common metal found throughout galaxy.', // Different description
      isActive: true,
    },
    {
      name: 'cobalt', // Different case
      baseValue: 628,
      category: 'Minerals' as const,
      rarityTier: 4 as const,
      stackSize: 9999,
      description: 'A common metal found throughout the galaxy.',
      isActive: true,
    },
  ],
  duplicateSystems: [
    ...PRICE_TRACKING_SYSTEMS,
    // Duplicate system with same coordinates but different name
    {
      name: 'Korvax Mining Station', // Different name
      galacticCoordX: 1256,
      galacticCoordY: 2847,
      galacticCoordZ: 3924,
      economyType: 'mining' as const,
      economyStrength: 3 as const,
      conflictLevel: 1 as const,
      galaxy: 'Euclid',
      hasSpaceStation: true,
      hasTradingPosts: true,
      description: 'Mining outpost managed by Korvax entities.',
    },
  ],
  outdatedPrices: (itemIds: string[], systemIds: string[]) => {
    // Generate prices from 2+ weeks ago
    return generatePriceData(itemIds, systemIds, 15 * 24) // 15 days old
  }
}

export const CSV_IMPORT_DATA = `name,baseValue,category,rarityTier,stackSize,description
"Ferrite Dust",14,"Minerals",5,9999,"Iron-rich dust extracted from ferrite deposits"
"Pure Ferrite",28,"Minerals",4,9999,"Refined ferrite with higher iron content"
"Magnetised Ferrite",82,"Minerals",3,9999,"Ferrite enhanced with magnetic properties"
"Chromatic Metal",245,"Minerals",3,9999,"Processed stellar metal with unique properties"`

export const JSON_IMPORT_DATA = {
  systems: [
    {
      name: "Import Test System Alpha",
      galacticCoordX: 5000,
      galacticCoordY: 6000,
      galacticCoordZ: 7000,
      economyType: "technology",
      economyStrength: 2,
      conflictLevel: 1,
      galaxy: "Euclid",
      hasSpaceStation: true,
      hasTradingPosts: true,
      description: "System imported via JSON data"
    },
    {
      name: "Import Test System Beta",
      galacticCoordX: 5100,
      galacticCoordY: 6100,
      galacticCoordZ: 7100,
      economyType: "power_generation",
      economyStrength: 1,
      conflictLevel: 0,
      galaxy: "Euclid",
      hasSpaceStation: false,
      hasTradingPosts: true,
      description: "Second system for import testing"
    }
  ]
}

export const createTestDataSet = (
  includeHistorical: boolean = false,
  includeDuplicates: boolean = false
): TestDataSet => {
  const items = includeDuplicates ? DATA_MANAGEMENT_SAMPLE_DATA.duplicateItems : PRICE_TRACKING_ITEMS
  const systems = includeDuplicates ? DATA_MANAGEMENT_SAMPLE_DATA.duplicateSystems : PRICE_TRACKING_SYSTEMS

  // For the test, we'll need actual IDs - these would be populated after creation
  const itemIds = items.map((_, i) => `item-${i + 1}`)
  const systemIds = systems.map((_, i) => `system-${i + 1}`)

  const prices = includeHistorical
    ? MARKET_ANALYSIS_HISTORICAL_DATA.generateHistoricalPrices(itemIds, systemIds)
    : generatePriceData(itemIds, systemIds)

  return {
    items: items as ItemDto[],
    systems: systems as SystemDto[],
    prices: prices as PriceDto[],
  }
}