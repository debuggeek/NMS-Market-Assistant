import React from 'react'
import { Globe, MapPin, TrendingUp, Users, Zap, Shield } from 'lucide-react'
import { Card, LoadingSpinner } from '../ui'
import { useSystems } from '../../api/systems'
import { formatCoordinates } from '../../utils/formatters'

interface SystemEconomyOverviewProps {
  limit?: number
}

interface EconomyStats {
  type: string
  count: number
  percentage: number
  color: string
  icon: React.ReactNode
}

const ECONOMY_COLORS = {
  'High Tech': '#3B82F6',
  Industrial: '#6B7280',
  Trading: '#10B981',
  Mining: '#F59E0B',
  Scientific: '#8B5CF6',
  'Power Generation': '#EF4444',
  Manufacturing: '#14B8A6',
  Agricultural: '#84CC16',
}

const ECONOMY_ICONS = {
  'High Tech': <Zap className="h-4 w-4" />,
  Industrial: <Users className="h-4 w-4" />,
  Trading: <TrendingUp className="h-4 w-4" />,
  Mining: <MapPin className="h-4 w-4" />,
  Scientific: <Globe className="h-4 w-4" />,
  'Power Generation': <Zap className="h-4 w-4" />,
  Manufacturing: <Users className="h-4 w-4" />,
  Agricultural: <Globe className="h-4 w-4" />,
}

const CONFLICT_LEVELS = {
  Low: {
    color: 'bg-green-100 text-green-800',
    icon: <Shield className="h-3 w-3" />,
  },
  Medium: {
    color: 'bg-yellow-100 text-yellow-800',
    icon: <Shield className="h-3 w-3" />,
  },
  High: {
    color: 'bg-red-100 text-red-800',
    icon: <Shield className="h-3 w-3" />,
  },
}

export function SystemEconomyOverview({
  limit = 20,
}: SystemEconomyOverviewProps) {
  const { data: systems, isLoading, error } = useSystems()

  const economyStats = React.useMemo((): EconomyStats[] => {
    if (!systems || systems.length === 0) return []

    const economyCount = systems.reduce(
      (acc, system) => {
        const economy = system.economyType || 'Unknown'
        acc[economy] = (acc[economy] || 0) + 1
        return acc
      },
      {} as Record<string, number>
    )

    const total = systems.length

    return Object.entries(economyCount)
      .map(([type, count]) => ({
        type,
        count,
        percentage: (count / total) * 100,
        color: ECONOMY_COLORS[type as keyof typeof ECONOMY_COLORS] || '#6B7280',
        icon: ECONOMY_ICONS[type as keyof typeof ECONOMY_ICONS] || (
          <Globe className="h-4 w-4" />
        ),
      }))
      .sort((a, b) => b.count - a.count)
  }, [systems])

  const topSystems = React.useMemo(() => {
    return systems?.slice(0, limit) || []
  }, [systems, limit])

  if (isLoading) {
    return (
      <Card className="p-6">
        <div className="flex items-center justify-center h-64">
          <LoadingSpinner size="lg" />
        </div>
      </Card>
    )
  }

  if (error) {
    return (
      <Card className="p-6">
        <div className="text-center text-red-600">
          Error loading system data. Please try again.
        </div>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Economy Distribution */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Economy Type Distribution
        </h3>

        <div className="space-y-4">
          {economyStats.map(stat => (
            <div key={stat.type} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className="p-2 rounded-lg"
                  style={{
                    backgroundColor: stat.color + '20',
                    color: stat.color,
                  }}
                >
                  {stat.icon}
                </div>
                <div>
                  <div className="font-medium text-gray-900 dark:text-white">
                    {stat.type}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-300">
                    {stat.count} systems
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="font-semibold text-gray-900 dark:text-white">
                  {stat.percentage.toFixed(1)}%
                </div>
                <div className="w-16 bg-gray-200 rounded-full h-2">
                  <div
                    className="h-2 rounded-full"
                    style={{
                      width: `${stat.percentage}%`,
                      backgroundColor: stat.color,
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* System List */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          System Overview
        </h3>

        <div className="space-y-3">
          {topSystems.map(system => (
            <div
              key={system.id}
              className="flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              <div className="flex items-center gap-4">
                <div
                  className="p-2 rounded-lg"
                  style={{
                    backgroundColor:
                      (ECONOMY_COLORS[
                        system.economyType as keyof typeof ECONOMY_COLORS
                      ] || '#6B7280') + '20',
                    color:
                      ECONOMY_COLORS[
                        system.economyType as keyof typeof ECONOMY_COLORS
                      ] || '#6B7280',
                  }}
                >
                  {ECONOMY_ICONS[
                    system.economyType as keyof typeof ECONOMY_ICONS
                  ] || <Globe className="h-4 w-4" />}
                </div>

                <div>
                  <div className="font-medium text-gray-900 dark:text-white">
                    {system.name}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                    <span>{system.economyType}</span>
                    <span>•</span>
                    <span className="font-mono text-xs">
                      {formatCoordinates(system.coordinates)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="text-right">
                <div className="text-sm font-medium text-gray-900 dark:text-white">
                  Galaxy {system.galaxy || 1}
                </div>
                <div className="flex items-center gap-1">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                      CONFLICT_LEVELS[
                        system.conflictLevel as keyof typeof CONFLICT_LEVELS
                      ]?.color || 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    {
                      CONFLICT_LEVELS[
                        system.conflictLevel as keyof typeof CONFLICT_LEVELS
                      ]?.icon
                    }
                    {system.conflictLevel}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {systems && systems.length === 0 && (
          <div className="text-center text-gray-500 py-8">
            No system data available
          </div>
        )}
      </Card>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4 text-center">
          <div className="text-2xl font-bold text-gray-900 dark:text-white">
            {systems?.length || 0}
          </div>
          <div className="text-sm text-gray-600 dark:text-gray-300">
            Total Systems
          </div>
        </Card>

        <Card className="p-4 text-center">
          <div className="text-2xl font-bold text-gray-900 dark:text-white">
            {economyStats.length}
          </div>
          <div className="text-sm text-gray-600 dark:text-gray-300">
            Economy Types
          </div>
        </Card>

        <Card className="p-4 text-center">
          <div className="text-2xl font-bold text-gray-900 dark:text-white">
            {economyStats[0]?.type || 'N/A'}
          </div>
          <div className="text-sm text-gray-600 dark:text-gray-300">
            Most Common
          </div>
        </Card>
      </div>
    </div>
  )
}
