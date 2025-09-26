#!/usr/bin/env tsx

import { db } from '../db/connection'
import { items, systems, prices } from '../db/schema'
import {
  validateNewItem,
  validateNewSystem,
  validateNewPrice,
} from '../db/validation'

async function testDatabase() {
  try {
    console.log('🧪 Testing database operations...\n')

    // Test 1: Insert a sample item
    console.log('1. Testing item insertion...')
    const sampleItem = validateNewItem({
      name: 'Activated Copper',
      baseValue: 52500,
      category: 'Trade Commodities',
      rarityTier: 2,
      stackSize: 9999,
      description: 'Highly refined stellar metal',
    })

    const [insertedItem] = await db.insert(items).values(sampleItem).returning()
    console.log('✅ Item inserted:', insertedItem.name)

    // Test 2: Insert a sample system
    console.log('\n2. Testing system insertion...')
    const sampleSystem = validateNewSystem({
      name: 'Drogradur',
      signalBoosterCoords: 'HUKYA:046A:0081:0D6D:0038',
      portalAddress: '204FFF046A81',
      galacticCoordX: 1130,
      galacticCoordY: -1,
      galacticCoordZ: 1133,
      economyType: 'Manufacturing',
      economyStrength: 3,
      economyBuyModifier: -0.23,
      economySellModifier: 0.56,
      conflictLevel: 1,
      galaxy: 'Euclid',
    })

    const [insertedSystem] = await db
      .insert(systems)
      .values(sampleSystem)
      .returning()
    console.log('✅ System inserted:', insertedSystem.name)

    // Test 3: Insert a sample price
    console.log('\n3. Testing price insertion...')
    const samplePrice = validateNewPrice({
      itemId: insertedItem.id,
      systemId: insertedSystem.id,
      buyPrice: 45000,
      sellPrice: 58000,
      stationType: 'trading_post',
      priceModifierUsed: -0.23,
      tierEffectApplied: 0.4,
      supplyLevel: 'high',
      demandLevel: 'medium',
      quantityAvailable: 500,
      dataSource: 'manual_entry',
      reliability: 95,
      reportedBy: 'TestUser',
      observedAt: new Date(),
      profitMargin: 28.9,
      profitPerUnit: 13000,
    })

    await db.insert(prices).values(samplePrice).returning()
    console.log(
      '✅ Price inserted for item:',
      insertedItem.name,
      'in system:',
      insertedSystem.name
    )

    // Test 4: Query with joins
    console.log('\n4. Testing complex query with joins...')
    const priceData = await db
      .select({
        itemName: items.name,
        systemName: systems.name,
        buyPrice: prices.buyPrice,
        sellPrice: prices.sellPrice,
        profitMargin: prices.profitMargin,
        economyType: systems.economyType,
      })
      .from(prices)
      .innerJoin(items, eq(items.id, prices.itemId))
      .innerJoin(systems, eq(systems.id, prices.systemId))
      .limit(5)

    console.log('✅ Query result:')
    priceData.forEach(row => {
      console.log(
        `   ${row.itemName} in ${row.systemName} (${row.economyType})`
      )
      console.log(
        `   Buy: ${row.buyPrice} | Sell: ${row.sellPrice} | Profit: ${row.profitMargin}%`
      )
    })

    // Test 5: Database health check
    console.log('\n5. Testing database health...')
    const healthCheck = db.select({ count: sql`count(*)` }).from(items)
    const result = await healthCheck
    console.log(
      '✅ Database health check passed. Items count:',
      result[0].count
    )

    console.log('\n🎉 All database tests passed successfully!')
  } catch (error) {
    console.error('❌ Database test failed:', error)
    process.exit(1)
  }
}

// Import missing dependencies
import { eq, sql } from 'drizzle-orm'

testDatabase()
