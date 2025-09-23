import React from 'react'
import { Wifi, WifiOff, Clock } from 'lucide-react'
import { useRealTimePreferences } from '../../hooks/useRealTimeUpdates'
import { formatRelativeTime } from '../../utils/formatters'

interface RealTimeStatusProps {
  lastUpdate?: string
  isUpdating?: boolean
  className?: string
}

export function RealTimeStatus({
  lastUpdate,
  isUpdating = false,
  className = '',
}: RealTimeStatusProps) {
  const { enabled } = useRealTimePreferences()
  const [nextUpdate, setNextUpdate] = React.useState(30)

  React.useEffect(() => {
    if (!enabled) return

    const interval = setInterval(() => {
      setNextUpdate(prev => {
        if (prev <= 1) {
          return 30 // Reset counter
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(interval)
  }, [enabled])

  return (
    <div className={`flex items-center gap-2 text-sm ${className}`}>
      <div className="flex items-center gap-1">
        {enabled ? (
          <div className="flex items-center gap-1">
            <div className="relative">
              <Wifi className="h-4 w-4 text-green-500" />
              {isUpdating && (
                <div className="absolute -inset-1">
                  <div className="w-6 h-6 border-2 border-green-500 border-t-transparent rounded-full animate-spin"></div>
                </div>
              )}
            </div>
            <span className="text-green-600 font-medium">Live</span>
          </div>
        ) : (
          <div className="flex items-center gap-1">
            <WifiOff className="h-4 w-4 text-gray-400" />
            <span className="text-gray-500">Offline</span>
          </div>
        )}
      </div>

      {enabled && (
        <div className="flex items-center gap-1 text-gray-500">
          <Clock className="h-3 w-3" />
          <span className="text-xs">
            {isUpdating ? 'Updating...' : `Next: ${nextUpdate}s`}
          </span>
        </div>
      )}

      {lastUpdate && (
        <span className="text-xs text-gray-500 ml-2">
          Updated {formatRelativeTime(lastUpdate)}
        </span>
      )}
    </div>
  )
}
