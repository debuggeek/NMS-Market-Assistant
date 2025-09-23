import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { pricesKeys } from '../api/prices'
import { itemsKeys } from '../api/items'
import { systemsKeys } from '../api/systems'

export function useRealTimeUpdates(enabled = true) {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!enabled) return

    // Set up periodic refresh for price data (every 30 seconds)
    const priceInterval = setInterval(() => {
      // Invalidate price queries to trigger refresh
      queryClient.invalidateQueries({ queryKey: pricesKeys.lists() })
      queryClient.invalidateQueries({ queryKey: pricesKeys.analysis() })
    }, 30000) // 30 seconds

    // Set up less frequent refresh for items and systems (every 5 minutes)
    const dataInterval = setInterval(() => {
      queryClient.invalidateQueries({ queryKey: itemsKeys.lists() })
      queryClient.invalidateQueries({ queryKey: systemsKeys.lists() })
    }, 300000) // 5 minutes

    return () => {
      clearInterval(priceInterval)
      clearInterval(dataInterval)
    }
  }, [enabled, queryClient])

  const refreshAll = () => {
    queryClient.invalidateQueries({ queryKey: pricesKeys.all })
    queryClient.invalidateQueries({ queryKey: itemsKeys.all })
    queryClient.invalidateQueries({ queryKey: systemsKeys.all })
  }

  const refreshPrices = () => {
    queryClient.invalidateQueries({ queryKey: pricesKeys.all })
  }

  return {
    refreshAll,
    refreshPrices,
  }
}

// Hook for enabling/disabling real-time updates based on user preference
export function useRealTimePreferences() {
  // In a real app, this would come from user settings/localStorage
  // For now, we'll just return a default enabled state
  return {
    enabled: true,
    interval: 30000, // 30 seconds
    toggle: () => {
      // Toggle implementation would go here
    },
  }
}
