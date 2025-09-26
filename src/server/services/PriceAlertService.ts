import { PriceRepository } from '../repositories/PriceRepository'
import { ItemRepository } from '../repositories/ItemRepository'
import { SystemRepository } from '../repositories/SystemRepository'

export interface PriceAlert {
  id: string
  userId?: string // For future user management
  itemId: number
  systemId?: number
  alertType:
    | 'price_drop'
    | 'price_rise'
    | 'profit_opportunity'
    | 'volatility_high'
    | 'best_buy'
    | 'best_sell'
  targetPrice?: number
  minProfitMargin?: number
  maxDistance?: number
  isActive: boolean
  triggers: {
    price?: {
      current: number
      target: number
      condition: 'above' | 'below' | 'equals'
    }
    profitMargin?: {
      current: number
      target: number
    }
    volatility?: {
      current: number
      threshold: number
    }
  }
  metadata: {
    itemName: string
    systemName?: string
    createdAt: Date
    lastChecked?: Date
    triggerCount: number
  }
}

export interface AlertTriggerResult {
  alert: PriceAlert
  triggered: boolean
  currentData: {
    price?: number
    profitMargin?: number
    volatility?: number
    systemName?: string
    lastUpdated: Date
  }
  message: string
  priority: 'low' | 'medium' | 'high' | 'critical'
}

export class PriceAlertService {
  private alerts: Map<string, PriceAlert> = new Map()
  private priceRepository: PriceRepository
  private itemRepository: ItemRepository
  private systemRepository: SystemRepository

  constructor(
    priceRepository?: PriceRepository,
    itemRepository?: ItemRepository,
    systemRepository?: SystemRepository
  ) {
    this.priceRepository = priceRepository || new PriceRepository()
    this.itemRepository = itemRepository || new ItemRepository()
    this.systemRepository = systemRepository || new SystemRepository()
  }

  /**
   * Create a new price alert
   */
  async createAlert(alertData: {
    itemId: number
    systemId?: number
    alertType: PriceAlert['alertType']
    targetPrice?: number
    minProfitMargin?: number
    maxDistance?: number
    userId?: string
  }): Promise<PriceAlert> {
    // Verify item exists
    const item = await this.itemRepository.findById(alertData.itemId)
    if (!item) {
      throw new Error(`Item with ID ${alertData.itemId} not found`)
    }

    // Verify system exists if specified
    let systemName: string | undefined
    if (alertData.systemId) {
      const system = await this.systemRepository.findById(alertData.systemId)
      if (!system) {
        throw new Error(`System with ID ${alertData.systemId} not found`)
      }
      systemName = system.name
    }

    const alertId = this.generateAlertId()
    const itemModel = this.itemRepository.toModel(item)

    const alert: PriceAlert = {
      id: alertId,
      userId: alertData.userId,
      itemId: alertData.itemId,
      systemId: alertData.systemId,
      alertType: alertData.alertType,
      targetPrice: alertData.targetPrice,
      minProfitMargin: alertData.minProfitMargin,
      maxDistance: alertData.maxDistance,
      isActive: true,
      triggers: this.initializeTriggers(alertData),
      metadata: {
        itemName: itemModel.name,
        systemName,
        createdAt: new Date(),
        triggerCount: 0,
      },
    }

    this.alerts.set(alertId, alert)
    return alert
  }

  /**
   * Update an existing alert
   */
  updateAlert(
    alertId: string,
    updates: Partial<PriceAlert>
  ): PriceAlert | null {
    const alert = this.alerts.get(alertId)
    if (!alert) {
      return null
    }

    const updatedAlert = {
      ...alert,
      ...updates,
      id: alertId, // Ensure ID cannot be changed
      metadata: {
        ...alert.metadata,
        ...updates.metadata,
      },
    }

    this.alerts.set(alertId, updatedAlert)
    return updatedAlert
  }

  /**
   * Delete an alert
   */
  deleteAlert(alertId: string): boolean {
    return this.alerts.delete(alertId)
  }

  /**
   * Get alert by ID
   */
  getAlert(alertId: string): PriceAlert | null {
    return this.alerts.get(alertId) || null
  }

  /**
   * Get all alerts for a user
   */
  getUserAlerts(userId?: string): PriceAlert[] {
    return Array.from(this.alerts.values()).filter(alert =>
      userId ? alert.userId === userId : !alert.userId
    )
  }

  /**
   * Get active alerts
   */
  getActiveAlerts(userId?: string): PriceAlert[] {
    return this.getUserAlerts(userId).filter(alert => alert.isActive)
  }

  /**
   * Check all active alerts and return triggered ones
   */
  async checkAlerts(userId?: string): Promise<AlertTriggerResult[]> {
    const activeAlerts = this.getActiveAlerts(userId)
    const results: AlertTriggerResult[] = []

    for (const alert of activeAlerts) {
      try {
        const result = await this.checkSingleAlert(alert)
        results.push(result)

        if (result.triggered) {
          // Update alert metadata
          alert.metadata.lastChecked = new Date()
          alert.metadata.triggerCount += 1
          this.alerts.set(alert.id, alert)
        }
      } catch (error) {
        console.error(`Error checking alert ${alert.id}:`, error)
        results.push({
          alert,
          triggered: false,
          currentData: {
            lastUpdated: new Date(),
          },
          message: `Error checking alert: ${error.message}`,
          priority: 'low',
        })
      }
    }

    return results
  }

  /**
   * Check a single alert
   */
  private async checkSingleAlert(
    alert: PriceAlert
  ): Promise<AlertTriggerResult> {
    let triggered = false
    let message = ''
    let priority: AlertTriggerResult['priority'] = 'low'
    const currentData: AlertTriggerResult['currentData'] = {
      lastUpdated: new Date(),
    }

    switch (alert.alertType) {
      case 'price_drop':
      case 'price_rise': {
        const priceResult = await this.checkPriceAlert(alert)
        triggered = priceResult.triggered
        message = priceResult.message
        priority = priceResult.priority
        currentData.price = priceResult.currentPrice
        currentData.systemName = priceResult.systemName
        break
      }

      case 'profit_opportunity': {
        const profitResult = await this.checkProfitAlert(alert)
        triggered = profitResult.triggered
        message = profitResult.message
        priority = profitResult.priority
        currentData.profitMargin = profitResult.profitMargin
        break
      }

      case 'volatility_high': {
        const volatilityResult = await this.checkVolatilityAlert(alert)
        triggered = volatilityResult.triggered
        message = volatilityResult.message
        priority = volatilityResult.priority
        currentData.volatility = volatilityResult.volatility
        break
      }

      case 'best_buy':
      case 'best_sell': {
        const bestPriceResult = await this.checkBestPriceAlert(alert)
        triggered = bestPriceResult.triggered
        message = bestPriceResult.message
        priority = bestPriceResult.priority
        currentData.price = bestPriceResult.price
        currentData.systemName = bestPriceResult.systemName
        break
      }

      default:
        message = `Unknown alert type: ${alert.alertType}`
    }

    return {
      alert,
      triggered,
      currentData,
      message,
      priority,
    }
  }

  /**
   * Check price-based alert (price_drop/price_rise)
   */
  private async checkPriceAlert(alert: PriceAlert): Promise<{
    triggered: boolean
    message: string
    priority: AlertTriggerResult['priority']
    currentPrice?: number
    systemName?: string
  }> {
    if (!alert.targetPrice) {
      return {
        triggered: false,
        message: 'No target price specified',
        priority: 'low',
      }
    }

    // Get latest price
    const searchOptions = {
      itemId: alert.itemId,
      systemId: alert.systemId,
      isActive: true,
      maxAgeHours: 24,
    }

    const result = await this.priceRepository.searchPrices(
      searchOptions,
      { sortBy: 'observedAt', sortOrder: 'desc' },
      { limit: 1 }
    )

    if (result.data.length === 0) {
      return {
        triggered: false,
        message: 'No recent price data available',
        priority: 'low',
      }
    }

    const latestPrice = result.data[0]
    const currentPrice =
      alert.alertType === 'price_drop'
        ? latestPrice.buyPrice
        : latestPrice.sellPrice

    if (!currentPrice) {
      return {
        triggered: false,
        message: `No ${alert.alertType === 'price_drop' ? 'buy' : 'sell'} price available`,
        priority: 'low',
      }
    }

    let triggered = false
    let priority: AlertTriggerResult['priority'] = 'low'

    if (alert.alertType === 'price_drop' && currentPrice <= alert.targetPrice) {
      triggered = true
      priority = currentPrice <= alert.targetPrice * 0.9 ? 'high' : 'medium'
    } else if (
      alert.alertType === 'price_rise' &&
      currentPrice >= alert.targetPrice
    ) {
      triggered = true
      priority = currentPrice >= alert.targetPrice * 1.1 ? 'high' : 'medium'
    }

    const systemName = alert.systemId ? alert.metadata.systemName : 'any system'
    const message = triggered
      ? `${alert.alertType === 'price_drop' ? 'Buy' : 'Sell'} price for ${alert.metadata.itemName} ${alert.alertType === 'price_drop' ? 'dropped to' : 'rose to'} ${currentPrice} units (target: ${alert.targetPrice}) in ${systemName}`
      : `Current ${alert.alertType === 'price_drop' ? 'buy' : 'sell'} price: ${currentPrice} units (target: ${alert.targetPrice})`

    return {
      triggered,
      message,
      priority,
      currentPrice,
      systemName,
    }
  }

  /**
   * Check profit opportunity alert
   */
  private async checkProfitAlert(alert: PriceAlert): Promise<{
    triggered: boolean
    message: string
    priority: AlertTriggerResult['priority']
    profitMargin?: number
  }> {
    const minMargin = alert.minProfitMargin || 20

    // Use the existing trade opportunity finder
    const opportunities = await this.priceRepository.findTradeOpportunities(
      alert.maxDistance,
      minMargin,
      10
    )

    const relevantOpportunities = opportunities.filter(
      opp =>
        opp.item.id === alert.itemId &&
        (!alert.systemId ||
          opp.buySystem.id === alert.systemId ||
          opp.sellSystem.id === alert.systemId)
    )

    if (relevantOpportunities.length === 0) {
      return {
        triggered: false,
        message: `No profit opportunities found with ${minMargin}% margin for ${alert.metadata.itemName}`,
        priority: 'low',
      }
    }

    const bestOpportunity = relevantOpportunities[0]
    const triggered = true
    const priority: AlertTriggerResult['priority'] =
      bestOpportunity.profitMargin >= 50
        ? 'critical'
        : bestOpportunity.profitMargin >= 30
          ? 'high'
          : 'medium'

    const message = `Profit opportunity found for ${alert.metadata.itemName}: ${bestOpportunity.profitMargin.toFixed(1)}% margin (${bestOpportunity.profitPerUnit} units profit) - Buy from ${bestOpportunity.buySystem.name}, sell to ${bestOpportunity.sellSystem.name}`

    return {
      triggered,
      message,
      priority,
      profitMargin: bestOpportunity.profitMargin,
    }
  }

  /**
   * Check volatility alert
   */
  private async checkVolatilityAlert(alert: PriceAlert): Promise<{
    triggered: boolean
    message: string
    priority: AlertTriggerResult['priority']
    volatility?: number
  }> {
    const searchOptions = {
      itemId: alert.itemId,
      systemId: alert.systemId,
      isActive: true,
      maxAgeHours: 168, // 7 days
    }

    const result = await this.priceRepository.searchPrices(
      searchOptions,
      { sortBy: 'observedAt', sortOrder: 'asc' },
      { limit: 100 }
    )

    if (result.data.length < 3) {
      return {
        triggered: false,
        message: 'Insufficient data for volatility analysis',
        priority: 'low',
      }
    }

    const prices = result.data
      .map(p => p.buyPrice || p.sellPrice || 0)
      .filter(p => p > 0)
    const avgPrice = prices.reduce((sum, p) => sum + p, 0) / prices.length
    const variance =
      prices.reduce((sum, p) => sum + Math.pow(p - avgPrice, 2), 0) /
      prices.length
    const stdDev = Math.sqrt(variance)
    const coefficientOfVariation = (stdDev / avgPrice) * 100

    const volatilityThreshold = 20 // 20% coefficient of variation
    const triggered = coefficientOfVariation > volatilityThreshold

    let priority: AlertTriggerResult['priority'] = 'low'
    if (coefficientOfVariation > 40) priority = 'critical'
    else if (coefficientOfVariation > 30) priority = 'high'
    else if (coefficientOfVariation > 20) priority = 'medium'

    const systemName = alert.systemId
      ? alert.metadata.systemName
      : 'monitored systems'
    const message = triggered
      ? `High volatility detected for ${alert.metadata.itemName} in ${systemName}: ${coefficientOfVariation.toFixed(1)}% coefficient of variation`
      : `Current volatility for ${alert.metadata.itemName}: ${coefficientOfVariation.toFixed(1)}%`

    return {
      triggered,
      message,
      priority,
      volatility: coefficientOfVariation,
    }
  }

  /**
   * Check best price alert
   */
  private async checkBestPriceAlert(alert: PriceAlert): Promise<{
    triggered: boolean
    message: string
    priority: AlertTriggerResult['priority']
    price?: number
    systemName?: string
  }> {
    const isBuyAlert = alert.alertType === 'best_buy'
    const prices = isBuyAlert
      ? await this.priceRepository.findBestBuyPrices(alert.itemId, 1)
      : await this.priceRepository.findBestSellPrices(alert.itemId, 1)

    if (prices.length === 0) {
      return {
        triggered: false,
        message: `No ${isBuyAlert ? 'buy' : 'sell'} prices available for ${alert.metadata.itemName}`,
        priority: 'low',
      }
    }

    const bestPrice = prices[0]
    const price = isBuyAlert ? bestPrice.buyPrice! : bestPrice.sellPrice!
    const system = await this.systemRepository.findById(bestPrice.systemId)
    const systemName = system?.name || 'Unknown System'

    // Always trigger for best price alerts (they're informational)
    const triggered = true
    const priority: AlertTriggerResult['priority'] = 'medium'

    const message = `Best ${isBuyAlert ? 'buy' : 'sell'} price for ${alert.metadata.itemName}: ${price} units in ${systemName}`

    return {
      triggered,
      message,
      priority,
      price,
      systemName,
    }
  }

  /**
   * Initialize alert triggers based on alert data
   */
  private initializeTriggers(alertData: any): PriceAlert['triggers'] {
    const triggers: PriceAlert['triggers'] = {}

    if (alertData.targetPrice) {
      triggers.price = {
        current: 0,
        target: alertData.targetPrice,
        condition: alertData.alertType === 'price_drop' ? 'below' : 'above',
      }
    }

    if (alertData.minProfitMargin) {
      triggers.profitMargin = {
        current: 0,
        target: alertData.minProfitMargin,
      }
    }

    return triggers
  }

  /**
   * Generate unique alert ID
   */
  private generateAlertId(): string {
    return `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  /**
   * Get alert statistics
   */
  getAlertStats(userId?: string): {
    total: number
    active: number
    byType: Record<string, number>
    recentTriggers: number
  } {
    const userAlerts = this.getUserAlerts(userId)
    const activeAlerts = userAlerts.filter(a => a.isActive)
    const byType: Record<string, number> = {}
    const recentTriggers = userAlerts.filter(
      a =>
        a.metadata.lastChecked &&
        a.metadata.lastChecked > new Date(Date.now() - 24 * 60 * 60 * 1000)
    ).length

    userAlerts.forEach(alert => {
      byType[alert.alertType] = (byType[alert.alertType] || 0) + 1
    })

    return {
      total: userAlerts.length,
      active: activeAlerts.length,
      byType,
      recentTriggers,
    }
  }
}
