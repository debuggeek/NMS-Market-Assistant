import React from 'react'
import { Settings, RefreshCw } from 'lucide-react'
import { Button } from '../components/ui'
import { RealTimeStatus } from '../components/ui/RealTimeStatus'
import { PriceComparisonTable } from '../components/dashboard/PriceComparisonTable'
import { SystemEconomyOverview } from '../components/dashboard/SystemEconomyOverview'
import { MarketTrends } from '../components/dashboard/MarketTrends'

export default function Dashboard() {
  const [lastUpdate, setLastUpdate] = React.useState<string>(
    new Date().toISOString()
  )
  const [isRefreshing, setIsRefreshing] = React.useState(false)
  const [showSettings, setShowSettings] = React.useState(false)

  const handleRefresh = async () => {
    setIsRefreshing(true)
    try {
      // Simulate refresh
      await new Promise(resolve => setTimeout(resolve, 1000))
      setLastUpdate(new Date().toISOString())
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
            size="sm"
            onClick={handleRefresh}
            disabled={isRefreshing}
          >
            <RefreshCw
              className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`}
            />
            Refresh
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowSettings(!showSettings)}
          >
            <Settings className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Dashboard content */}
      <div className="grid gap-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <PriceComparisonTable />
          </div>
          <div>
            <SystemEconomyOverview limit={10} />
          </div>
        </div>

        <MarketTrends timeframe="30d" />
      </div>

      {/* Settings panel placeholder */}
      {showSettings && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-4">Dashboard Settings</h3>
            <p className="text-gray-600 dark:text-gray-300 mb-4">
              Settings panel placeholder
            </p>
            <Button onClick={() => setShowSettings(false)}>Close</Button>
          </div>
        </div>
      )}
    </div>
  )
}
