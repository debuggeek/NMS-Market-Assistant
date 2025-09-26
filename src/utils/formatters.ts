import { format, formatDistanceToNow } from 'date-fns'

export function formatPrice(price: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'decimal',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price)
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatPercentage(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value)
}

export function formatDate(date: string | Date): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date
  return format(dateObj, 'MMM d, yyyy')
}

export function formatDateTime(date: string | Date | null | undefined): string {
  if (!date) return 'N/A'

  const dateObj = typeof date === 'string' ? new Date(date) : date

  if (isNaN(dateObj.getTime())) return 'Invalid Date'

  return format(dateObj, 'MMM d, yyyy h:mm a')
}

export function formatRelativeTime(date: string | Date): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date
  return formatDistanceToNow(dateObj, { addSuffix: true })
}

export function formatCoordinates(
  coordinates: string | null | undefined | any
): string {
  // Format coordinate string for better readability
  if (!coordinates) return 'N/A'

  if (typeof coordinates === 'object') {
    if (coordinates.signalBooster) {
      return coordinates.signalBooster
    }
    if (coordinates.portal) {
      return coordinates.portal
    }
    if (coordinates.galactic) {
      const { x, y, z } = coordinates.galactic
      return `${x}, ${y}, ${z}`
    }
  }

  // Convert to string if not already
  const coordStr =
    typeof coordinates === 'string' ? coordinates : String(coordinates)

  // Assuming format like "0123:0456:0789:0012"
  const parts = coordStr.split(':')
  if (parts.length === 4) {
    return parts.map(part => part.toUpperCase()).join(':')
  }

  return coordStr.toUpperCase()
}

export function formatStackSize(stackSize: number, quantity?: number): string {
  if (!quantity) return stackSize.toString()

  const stacks = Math.floor(quantity / stackSize)
  const remainder = quantity % stackSize

  if (stacks === 0) {
    return remainder.toString()
  }

  if (remainder === 0) {
    return `${stacks} stack${stacks > 1 ? 's' : ''}`
  }

  return `${stacks} stack${stacks > 1 ? 's' : ''} + ${remainder}`
}

export function formatProfitMargin(
  buyPrice: number,
  sellPrice: number
): string {
  if (!buyPrice || !sellPrice) return 'N/A'

  const margin = (sellPrice - buyPrice) / buyPrice
  return formatPercentage(margin)
}

export function formatRarity(rarity: string): string {
  return rarity.charAt(0).toUpperCase() + rarity.slice(1)
}

export function formatNumber(value: number): string {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1)}M`
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(1)}k`
  }
  return value.toLocaleString()
}

export function formatDistance(distance: number): string {
  if (distance < 1000) {
    return `${distance.toFixed(1)} LY`
  }
  return `${(distance / 1000).toFixed(1)}k LY`
}

export function formatTime(minutes: number): string {
  if (minutes < 60) {
    return `${Math.round(minutes)}m`
  }
  const hours = Math.floor(minutes / 60)
  const remainingMinutes = Math.round(minutes % 60)
  if (hours < 24) {
    return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`
  }
  const days = Math.floor(hours / 24)
  const remainingHours = hours % 24
  return remainingHours > 0 ? `${days}d ${remainingHours}h` : `${days}d`
}
