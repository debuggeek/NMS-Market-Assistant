#!/usr/bin/env tsx

import { db } from '../connection'
import { items, systems, prices } from '../schema'
import {
  validateNewItem,
  validateNewSystem,
  validateNewPrice,
} from '../validation'
import { SEED_ITEMS } from './data/items'
import { SEED_SYSTEMS } from './data/systems'
import { generatePriceData } from './data/prices'

interface SeedOptions {
  clearExisting?: boolean
  itemsOnly?: boolean
  systemsOnly?: boolean
  pricesOnly?: boolean
  maxPricesPerItem?: number
  verbose?: boolean
}

export async function seedDatabase(options: SeedOptions = {}) {
  const {
    clearExisting = false,
    itemsOnly = false,
    systemsOnly = false,
    pricesOnly = false,
    maxPricesPerItem = 5,
    verbose = true,
  } = options

  try {
    if (verbose) console.log('🌱 Starting database seeding...\n')

    // Clear existing data if requested
    if (clearExisting && !pricesOnly) {
      if (verbose) console.log('🧹 Clearing existing data...')
      await db.delete(prices) // Clear prices first due to foreign keys
      if (!systemsOnly) await db.delete(items)
      if (!itemsOnly) await db.delete(systems)
      if (verbose) console.log('✅ Existing data cleared\n')
    }

    let seededItems: any[] = []
    let seededSystems: any[] = []

    // Seed Items
    if (!systemsOnly && !pricesOnly) {
      if (verbose) console.log('📦 Seeding items...')

      for (const itemData of SEED_ITEMS) {
        try {
          const validatedItem = validateNewItem(itemData)
          const [insertedItem] = await db
            .insert(items)
            .values(validatedItem)
            .returning()
          seededItems.push(insertedItem)

          if (verbose)
            console.log(
              `  ✓ Added: ${insertedItem.name} (${insertedItem.category})`
            )
        } catch (error) {
          if (verbose)
            console.error(`  ❌ Failed to add item ${itemData.name}:`, error)
        }
      }

      if (verbose) console.log(`✅ Seeded ${seededItems.length} items\n`)
    } else if (!pricesOnly) {
      // Get existing items for price generation
      seededItems = await db.select().from(items)
      if (verbose)
        console.log(`📦 Using ${seededItems.length} existing items\n`)
    }

    // Seed Systems
    if (!itemsOnly && !pricesOnly) {
      if (verbose) console.log('🌌 Seeding systems...')

      for (const systemData of SEED_SYSTEMS) {
        try {
          const validatedSystem = validateNewSystem(systemData)
          const [insertedSystem] = await db
            .insert(systems)
            .values(validatedSystem)
            .returning()
          seededSystems.push(insertedSystem)

          if (verbose)
            console.log(
              `  ✓ Added: ${insertedSystem.name} (${insertedSystem.economyType}, Strength: ${insertedSystem.economyStrength})`
            )
        } catch (error) {
          if (verbose)
            console.error(
              `  ❌ Failed to add system ${systemData.name}:`,
              error
            )
        }
      }

      if (verbose) console.log(`✅ Seeded ${seededSystems.length} systems\n`)
    } else if (!itemsOnly) {
      // Get existing systems for price generation
      seededSystems = await db.select().from(systems)
      if (verbose)
        console.log(`🌌 Using ${seededSystems.length} existing systems\n`)
    }

    // Seed Prices
    if (!itemsOnly && !systemsOnly) {
      if (verbose) console.log('💰 Generating realistic price data...')

      let totalPricesGenerated = 0
      let pricesAddedCount = 0

      // Generate prices for each item in each system
      for (const item of seededItems) {
        let pricesForItem = 0

        for (const system of seededSystems) {
          if (pricesForItem >= maxPricesPerItem) break

          try {
            // Generate 1-3 price entries per item-system combination
            const priceEntries = generatePriceData(
              {
                id: item.id,
                name: item.name,
                baseValue: item.baseValue,
                category: item.category,
                rarityTier: item.rarityTier,
              },
              {
                id: system.id,
                name: system.name,
                economyType: system.economyType,
                economyStrength: system.economyStrength,
                economyBuyModifier: system.economyBuyModifier,
                economySellModifier: system.economySellModifier,
              }
            )

            // Insert each price entry
            for (const priceData of priceEntries) {
              try {
                const validatedPrice = validateNewPrice(priceData)
                await db.insert(prices).values(validatedPrice)
                pricesAddedCount++
                totalPricesGenerated++
              } catch (error) {
                if (verbose)
                  console.error(
                    `  ❌ Failed to add price for ${item.name} in ${system.name}:`,
                    error
                  )
              }
            }

            pricesForItem += priceEntries.length

            if (
              verbose &&
              totalPricesGenerated > 0 &&
              totalPricesGenerated % 50 === 0
            ) {
              console.log(
                `  Generated ${totalPricesGenerated} price entries...`
              )
            }
          } catch (error) {
            if (verbose)
              console.error(
                `  ❌ Failed to generate prices for ${item.name} in ${system.name}:`,
                error
              )
          }
        }
      }

      if (verbose)
        console.log(`✅ Generated ${pricesAddedCount} price entries\n`)
    }

    // Final statistics
    if (verbose) {
      console.log('📊 Seeding Summary:')

      const itemCount = await db.select({ count: sql`count(*)` }).from(items)
      const systemCount = await db
        .select({ count: sql`count(*)` })
        .from(systems)
      const priceCount = await db.select({ count: sql`count(*)` }).from(prices)

      console.log(`  Items: ${itemCount[0].count}`)
      console.log(`  Systems: ${systemCount[0].count}`)
      console.log(`  Price entries: ${priceCount[0].count}`)

      // Show some sample data
      console.log('\n🎯 Sample price data:')
      const samplePrices = await db
        .select({
          itemName: items.name,
          systemName: systems.name,
          economyType: systems.economyType,
          buyPrice: prices.buyPrice,
          sellPrice: prices.sellPrice,
          profitMargin: prices.profitMargin,
          stationType: prices.stationType,
        })
        .from(prices)
        .innerJoin(items, eq(items.id, prices.itemId))
        .innerJoin(systems, eq(systems.id, prices.systemId))
        .where(
          and(
            isNotNull(prices.buyPrice),
            isNotNull(prices.sellPrice),
            gt(prices.profitMargin, 20)
          )
        )
        .orderBy(desc(prices.profitMargin))
        .limit(5)

      samplePrices.forEach(price => {
        console.log(
          `  ${price.itemName} in ${price.systemName} (${price.economyType})`
        )
        console.log(
          `    Buy: ${price.buyPrice} → Sell: ${price.sellPrice} (${price.profitMargin}% profit) [${price.stationType}]`
        )
      })
    }

    if (verbose) console.log('\n🎉 Database seeding completed successfully!')

    return {
      success: true,
      itemsSeeded: seededItems.length,
      systemsSeeded: seededSystems.length,
      pricesGenerated: pricesOnly
        ? 0
        : await db
            .select({ count: sql`count(*)` })
            .from(prices)
            .then(r => r[0].count),
    }
  } catch (error) {
    console.error('❌ Database seeding failed:', error)
    throw error
  }
}

// Import missing dependencies
import { sql, eq, and, isNotNull, gt, desc } from 'drizzle-orm'

// CLI execution
if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2)
  const options: SeedOptions = {
    clearExisting: args.includes('--clear'),
    itemsOnly: args.includes('--items-only'),
    systemsOnly: args.includes('--systems-only'),
    pricesOnly: args.includes('--prices-only'),
    maxPricesPerItem: args.includes('--max-prices')
      ? parseInt(args[args.indexOf('--max-prices') + 1]) || 5
      : 5,
    verbose: !args.includes('--quiet'),
  }

  seedDatabase(options)
    .then(() => process.exit(0))
    .catch(() => process.exit(1))
}
