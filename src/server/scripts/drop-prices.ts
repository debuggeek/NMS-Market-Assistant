import { db, pool } from '../db/connection'
import { prices } from '../db/schema/prices'

async function dropAllPrices() {
  console.log('Removing all price entries...')

  const result = await db.delete(prices)
  const removedCount =
    typeof result === 'object' && result !== null && 'changes' in result
      ? (result as { changes: number }).changes
      : undefined

  if (removedCount !== undefined) {
    console.log(
      `Removed ${removedCount} price record${removedCount === 1 ? '' : 's'}.`
    )
  } else {
    console.log('Removed all price records.')
  }
}

dropAllPrices()
  .catch(error => {
    console.error('Failed to remove price records:', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await pool.close()
  })
