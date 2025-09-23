import React from 'react'
import { Settings, RefreshCw } from 'lucide-react'
import {
  PriceComparisonTable,
  PriceHistoryChart,
  ProfitOpportunities,
  MarketTrends,
  SystemEconomyOverview,
  DashboardSettings,
} from '../components/dashboard'
import { Button } from '../components/ui'
import { RealTimeStatus } from '../components/ui/RealTimeStatus'
import { useRealTimeUpdates } from '../hooks/useRealTimeUpdates'

export default function Dashboard() {
  const [_refreshKey, setRefreshKey] = React.useState(0)
  const [selectedItem, _setSelectedItem] = React.useState<string>()
  const [selectedSystem, _setSelectedSystem] = React.useState<string>()
  const [lastUpdate, setLastUpdate] = React.useState<string>(
    new Date().toISOString()
  )
  const [isRefreshing, setIsRefreshing] = React.useState(false)
  const [showSettings, setShowSettings] = React.useState(false)

  const { refreshAll } = useRealTimeUpdates(true)

  const handleRefresh = async () => {
    setIsRefreshing(true)
    try {
      await refreshAll()
      setLastUpdate(new Date().toISOString())
      setRefreshKey(prev => prev + 1)
    } finally {
      setIsRefreshing(false)
    }
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Market Dashboard
          </h1>
          <p className="text-gray-600 dark:text-gray-300 mt-1">
            Monitor prices, trends, and trading opportunities across the galaxy
          </p>
        </div>

        <div className="flex items-center gap-3">
          <RealTimeStatus lastUpdate={lastUpdate} isUpdating={isRefreshing} />
          <Button
            variant="outline"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-2"
          >
            <RefreshCw
              className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`}
            />
            {isRefreshing ? 'Refreshing...' : 'Refresh Data'}
          </Button>
          <Button
            variant="outline"
            onClick={() => setShowSettings(true)}
            className="flex items-center gap-2"
          >
            <Settings className="h-4 w-4" />
            Settings
          </Button>
        </div>
      </div>

      {/* Key Metrics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ProfitOpportunities itemId={selectedItem} limit={8} />
        <MarketTrends timeframe="30d" />
      </div>

      {/* Price History Chart */}
      <div className="grid grid-cols-1 gap-6">
        <PriceHistoryChart
          itemId={selectedItem}
          systemId={selectedSystem}
          timeRange="30d"
        />
      </div>

      {/* Main Data Tables */}
      <div className="grid grid-cols-1 gap-6">
        <PriceComparisonTable itemId={selectedItem} systemId={selectedSystem} />
      </div>

      {/* System Overview */}
      <div className="grid grid-cols-1 gap-6">
        <SystemEconomyOverview limit={15} />
      </div>

      {/* Settings Modal */}
      <DashboardSettings
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
      />
    </div>
  )
}
