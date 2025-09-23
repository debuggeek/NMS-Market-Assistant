import { Router } from 'express'
import { itemsRouter } from './items.js'
import { systemsRouter } from './systems.js'
import { pricesRouter } from './prices.js'
import { priceAnalysisRouter } from './priceAnalysis.js'
import { priceAlertsRouter } from './priceAlerts.js'
import { tradeRoutesRouter } from './tradeRoutes.js'
import { dataImportExportRouter } from './dataImportExport.js'

export const apiRouter = Router()

// API status endpoint
apiRouter.get('/', (req, res) => {
  res.json({
    message: "No Man's Sky Market Assistant API v1",
    version: '1.0.0',
    endpoints: {
      items: '/items',
      systems: '/systems',
      prices: '/prices',
      analysis: '/analysis',
      alerts: '/alerts',
      routes: '/routes',
      data: '/data',
    },
    docs: '/docs',
    timestamp: new Date().toISOString(),
  })
})

// Mount resource routers
apiRouter.use('/items', itemsRouter)
apiRouter.use('/systems', systemsRouter)
apiRouter.use('/prices', pricesRouter)
apiRouter.use('/analysis', priceAnalysisRouter)
apiRouter.use('/alerts', priceAlertsRouter)
apiRouter.use('/routes', tradeRoutesRouter)
apiRouter.use('/data', dataImportExportRouter)
