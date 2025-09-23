import React, { useState } from 'react'
import {
  SingleHopRoute,
  MultiHopRoute,
} from '../../server/services/TradeRouteService'
import { Card, Button } from '../ui'
import { Modal } from '../ui/Modal'
import {
  XMarkIcon,
  ChartBarIcon,
  CurrencyDollarIcon,
  ClockIcon,
  TruckIcon as _TruckIcon,
  MapPinIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline'
import {
  formatNumber,
  formatDistance,
  formatTime,
} from '../../utils/formatters'

type Route = SingleHopRoute | MultiHopRoute

interface RouteComparisonProps {
  routes: Route[]
  onRemoveRoute: (_routeId: string) => void
  onClearAll: () => void
  onSelectRoute?: (_route: Route) => void
}

interface ComparisonMetric {
  key: string
  label: string
  icon: React.ComponentType<any>
  getValue: (_route: Route) => number
  formatter: (_value: number) => string
  higherIsBetter: boolean
}

const COMPARISON_METRICS: ComparisonMetric[] = [
  {
    key: 'totalProfit',
    label: 'Total Profit',
    icon: CurrencyDollarIcon,
    getValue: route =>
      'totalProfit' in route ? route.totalProfit : route.totalProfit,
    formatter: value => `${formatNumber(value)} units`,
    higherIsBetter: true,
  },
  {
    key: 'efficiency',
    label: 'Efficiency',
    icon: ChartBarIcon,
    getValue: route => route.efficiency,
    formatter: value => `${value.toFixed(1)}%`,
    higherIsBetter: true,
  },
  {
    key: 'distance',
    label: 'Total Distance',
    icon: MapPinIcon,
    getValue: route =>
      'totalDistance' in route ? route.totalDistance : route.distance,
    formatter: value => formatDistance(value),
    higherIsBetter: false,
  },
  {
    key: 'time',
    label: 'Travel Time',
    icon: ClockIcon,
    getValue: route =>
      'totalTime' in route ? route.totalTime : route.estimatedTravelTime,
    formatter: value => formatTime(value),
    higherIsBetter: false,
  },
  {
    key: 'reliability',
    label: 'Reliability',
    icon: ExclamationTriangleIcon,
    getValue: route => {
      if ('legs' in route) {
        return route.reliability
      }
      return route.reliability
    },
    formatter: value => `${value.toFixed(1)}%`,
    higherIsBetter: true,
  },
]

function isMultiHopRoute(route: Route): route is MultiHopRoute {
  return 'legs' in route
}

function getRiskScore(route: Route): number {
  if ('legs' in route) {
    const riskValues = route.legs.map(leg => {
      switch (leg.risk) {
        case 'low':
          return 1
        case 'medium':
          return 2
        case 'high':
          return 3
        default:
          return 2
      }
    })
    return riskValues.reduce((sum, risk) => sum + risk, 0) / riskValues.length
  } else {
    switch (route.risk) {
      case 'low':
        return 1
      case 'medium':
        return 2
      case 'high':
        return 3
      default:
        return 2
    }
  }
}

function getRiskLabel(score: number): string {
  if (score <= 1.5) return 'Low'
  if (score <= 2.5) return 'Medium'
  return 'High'
}

function getRiskColor(score: number): string {
  if (score <= 1.5) return 'text-green-600 bg-green-50'
  if (score <= 2.5) return 'text-yellow-600 bg-yellow-50'
  return 'text-red-600 bg-red-50'
}

export function RouteComparison({
  routes,
  onRemoveRoute,
  onClearAll,
  onSelectRoute,
}: RouteComparisonProps) {
  const [isOpen, setIsOpen] = useState(false)

  if (routes.length === 0) {
    return null
  }

  const getBestValue = (metric: ComparisonMetric) => {
    const values = routes.map(route => metric.getValue(route))
    return metric.higherIsBetter ? Math.max(...values) : Math.min(...values)
  }

  const getWorstValue = (metric: ComparisonMetric) => {
    const values = routes.map(route => metric.getValue(route))
    return metric.higherIsBetter ? Math.min(...values) : Math.max(...values)
  }

  return (
    <>
      {/* Floating Compare Button */}
      <div className="fixed bottom-6 right-6 z-50">
        <Button onClick={() => setIsOpen(true)} className="relative shadow-lg">
          <ChartBarIcon className="h-5 w-5 mr-2" />
          Compare Routes
          <span className="ml-2 bg-white bg-opacity-20 rounded-full px-2 py-1 text-xs">
            {routes.length}
          </span>
        </Button>
      </div>

      {/* Comparison Modal */}
      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Route Comparison"
        maxWidth="6xl"
      >
        <div className="space-y-6">
          {/* Header with Actions */}
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-600 dark:text-gray-400">
              Comparing {routes.length} route{routes.length !== 1 ? 's' : ''}
            </div>
            <Button variant="outline" size="sm" onClick={onClearAll}>
              Clear All
            </Button>
          </div>

          {/* Route Headers */}
          <div
            className="grid gap-4"
            style={{
              gridTemplateColumns: `200px repeat(${routes.length}, 1fr)`,
            }}
          >
            <div></div>
            {routes.map(route => (
              <Card key={route.routeId} className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-gray-900 dark:text-white">
                    {isMultiHopRoute(route)
                      ? `${route.legs.length}-Hop Route`
                      : 'Single Hop'}
                  </h4>
                  <button
                    onClick={() => onRemoveRoute(route.routeId)}
                    className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                  >
                    <XMarkIcon className="h-4 w-4" />
                  </button>
                </div>

                <div className="space-y-2 text-sm">
                  {isMultiHopRoute(route) ? (
                    <div>
                      <div className="font-medium">
                        {route.legs[0].buySystem.name} → ... →{' '}
                        {route.legs[route.legs.length - 1].sellSystem.name}
                      </div>
                      <div className="text-gray-500">
                        {route.legs.length} systems
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="font-medium">
                        {route.buySystem.name} → {route.sellSystem.name}
                      </div>
                      <div className="text-gray-500">{route.item.name}</div>
                    </div>
                  )}

                  <div
                    className={`inline-block px-2 py-1 rounded text-xs ${getRiskColor(getRiskScore(route))}`}
                  >
                    {getRiskLabel(getRiskScore(route))} Risk
                  </div>
                </div>

                {onSelectRoute && (
                  <Button
                    size="sm"
                    className="w-full mt-3"
                    onClick={() => onSelectRoute(route)}
                  >
                    Select Route
                  </Button>
                )}
              </Card>
            ))}
          </div>

          {/* Comparison Metrics */}
          <div className="space-y-4">
            {COMPARISON_METRICS.map(metric => {
              const bestValue = getBestValue(metric)
              const worstValue = getWorstValue(metric)

              return (
                <div
                  key={metric.key}
                  className="grid gap-4"
                  style={{
                    gridTemplateColumns: `200px repeat(${routes.length}, 1fr)`,
                  }}
                >
                  <div className="flex items-center space-x-2 py-3">
                    <metric.icon className="h-4 w-4 text-gray-500" />
                    <span className="font-medium text-gray-700 dark:text-gray-300">
                      {metric.label}
                    </span>
                  </div>

                  {routes.map(route => {
                    const value = metric.getValue(route)
                    const isBest = value === bestValue && routes.length > 1
                    const isWorst =
                      value === worstValue &&
                      routes.length > 1 &&
                      bestValue !== worstValue

                    return (
                      <div
                        key={route.routeId}
                        className={`py-3 px-4 rounded-lg ${
                          isBest
                            ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'
                            : isWorst
                              ? 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
                              : 'bg-gray-50 dark:bg-gray-800'
                        }`}
                      >
                        <div
                          className={`font-semibold ${
                            isBest
                              ? 'text-green-700 dark:text-green-300'
                              : isWorst
                                ? 'text-red-700 dark:text-red-300'
                                : 'text-gray-900 dark:text-white'
                          }`}
                        >
                          {metric.formatter(value)}
                        </div>
                        {isBest && (
                          <div className="text-xs text-green-600 dark:text-green-400 mt-1">
                            Best
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )
            })}
          </div>

          {/* Route Details Summary */}
          {routes.length <= 3 && (
            <div className="space-y-4">
              <h4 className="font-medium text-gray-900 dark:text-white">
                Route Details
              </h4>
              {routes.map(route => (
                <Card key={route.routeId} className="p-4">
                  <h5 className="font-medium mb-3">
                    {isMultiHopRoute(route)
                      ? `${route.legs.length}-Hop Route`
                      : 'Single Hop Route'}
                  </h5>

                  {isMultiHopRoute(route) ? (
                    <div className="space-y-2">
                      {route.legs.map((leg, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between text-sm"
                        >
                          <div>
                            {index + 1}. {leg.buySystem.name} →{' '}
                            {leg.sellSystem.name}
                          </div>
                          <div className="text-gray-500">
                            {leg.item.name} • +{formatNumber(leg.totalProfit)}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-sm">
                      <div className="flex justify-between">
                        <span>Buy from {route.buySystem.name}</span>
                        <span>
                          {formatNumber(route.buyPrice.buy_price || 0)} units
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Sell to {route.sellSystem.name}</span>
                        <span>
                          {formatNumber(route.sellPrice.sell_price || 0)} units
                        </span>
                      </div>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </>
  )
}
