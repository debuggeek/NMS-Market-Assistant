#!/usr/bin/env tsx

import path from 'path'
import { DataImportExportService } from '../services/DataImportExportService.js'
import { ItemRepository } from '../repositories/ItemRepository.js'
import { SystemRepository } from '../repositories/SystemRepository.js'
import { PriceRepository } from '../repositories/PriceRepository.js'
import { pool } from '../db/connection.js'

async function run() {
  const args = process.argv.slice(2)
  const targetDirArg = args.find(arg => !arg.startsWith('--'))
  const resolvedDir = targetDirArg
    ? path.resolve(process.cwd(), targetDirArg)
    : path.resolve(process.cwd(), 'data/backups')

  const itemRepository = new ItemRepository()
  const systemRepository = new SystemRepository()
  const priceRepository = new PriceRepository()

  const service = new DataImportExportService(
    itemRepository,
    systemRepository,
    priceRepository
  )

  try {
    const result = await service.createBackup(resolvedDir)
    console.log('✅ Database export completed successfully')
    console.log(`   File: ${result.filePath}`)
    console.log(`   Size: ${(result.size / 1024).toFixed(2)} KB`)
  } catch (error) {
    console.error('❌ Failed to export database:', error)
    process.exitCode = 1
  } finally {
    await pool.close()
  }
}

run()
