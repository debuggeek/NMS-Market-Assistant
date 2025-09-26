#!/usr/bin/env tsx

import path from 'path'
import { DataImportExportService } from '../services/DataImportExportService.js'
import { ItemRepository } from '../repositories/ItemRepository.js'
import { SystemRepository } from '../repositories/SystemRepository.js'
import { PriceRepository } from '../repositories/PriceRepository.js'
import { pool } from '../db/connection.js'

function parseArgs() {
  const args = process.argv.slice(2)
  const options = {
    filePath: '' as string,
    clearExistingData: false,
    skipDuplicates: true,
  }

  for (const arg of args) {
    if (arg === '--clear') {
      options.clearExistingData = true
    } else if (arg === '--overwrite') {
      options.skipDuplicates = false
    } else if (!options.filePath) {
      options.filePath = arg
    }
  }

  return options
}

async function run() {
  const { filePath, clearExistingData, skipDuplicates } = parseArgs()

  if (!filePath) {
    console.error(
      'Usage: npm run db:import <backup-file> [--clear] [--overwrite]'
    )
    process.exitCode = 1
    return
  }

  const resolvedPath = path.resolve(process.cwd(), filePath)

  const itemRepository = new ItemRepository()
  const systemRepository = new SystemRepository()
  const priceRepository = new PriceRepository()

  const service = new DataImportExportService(
    itemRepository,
    systemRepository,
    priceRepository
  )

  try {
    const result = await service.restoreFromBackup(resolvedPath, {
      clearExistingData,
      skipDuplicates,
    })

    if (!result.success) {
      console.error('❌ Import failed:', result.message)
      if (result.errors.length > 0) {
        console.error('Errors:')
        result.errors.forEach(err => console.error(`  - ${err}`))
      }
      process.exitCode = 1
      return
    }

    console.log('✅ Import completed successfully')
    console.log('   Items:', result.importedCounts.items)
    console.log('   Systems:', result.importedCounts.systems)
    console.log('   Prices:', result.importedCounts.prices)

    if (result.warnings.length > 0) {
      console.log('⚠️  Warnings:')
      result.warnings.forEach(warning => console.log(`  - ${warning}`))
    }
  } catch (error) {
    console.error('❌ Failed to import database:', error)
    process.exitCode = 1
  } finally {
    await pool.close()
  }
}

run()
