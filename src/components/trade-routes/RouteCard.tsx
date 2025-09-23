import React from 'react'
import {
  SingleHopRoute,
  MultiHopRoute,
} from '../../server/services/TradeRouteService'
import { Card, Button } from '../ui'
import {
  BookmarkIcon,
  ShareIcon,
  MapPinIcon,
  CurrencyDollarIcon,
  ClockIcon,
  TruckIcon,
  ExclamationTriangleIcon as _ExclamationTriangleIcon,
  ChevronRightIcon,
} from '@heroicons/react/24/outline'
import { BookmarkIcon as BookmarkIconSolid } from '@heroicons/react/24/solid'
import {
  formatNumber,
  formatDistance,
  formatTime,
} from '../../utils/formatters'

interface RouteCardProps {
  route: SingleHopRoute | MultiHopRoute
  isBookmarked?: boolean
  onBookmark?: (_route: SingleHopRoute | MultiHopRoute) => void
  onShare?: (_route: SingleHopRoute | MultiHopRoute) => void
  onCompare?: (_route: SingleHopRoute | MultiHopRoute) => void
  onSelectForExecution?: (_route: SingleHopRoute | MultiHopRoute) => void
  className?: string
}

function isMultiHopRoute(
  route: SingleHopRoute | MultiHopRoute
): route is MultiHopRoute {
  return 'legs' in route
}

function getRiskColor(risk: 'low' | 'medium' | 'high') {
  switch (risk) {
    case 'low':
      return 'text-green-600 bg-green-50 border-green-200'
    case 'medium':
      return 'text-yellow-600 bg-yellow-50 border-yellow-200'
    case 'high':
      return 'text-red-600 bg-red-50 border-red-200'
  }
}

function SingleHopRouteContent({ route }: { route: SingleHopRoute }) {
  return (
    <div className="space-y-3">
      {/* Route Overview */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <MapPinIcon className="h-4 w-4 text-gray-500" />
          <span className="font-medium text-gray-900 dark:text-white">
            {route.buySystem.name}
          </span>
          <ChevronRightIcon className="h-3 w-3 text-gray-400" />
          <span className="font-medium text-gray-900 dark:text-white">
            {route.sellSystem.name}
          </span>
        </div>
        <div
          className={`px-2 py-1 rounded-full text-xs font-medium border ${getRiskColor(route.risk)}`}
        >
          {route.risk} risk
        </div>
      </div>

      {/* Item and Prices */}
      <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
        <div className="flex items-center justify-between mb-2">
          <h4 className="font-medium text-gray-900 dark:text-white">
            {route.item.name}
          </h4>
          <span className="text-sm text-gray-500">
            {formatDistance(route.distance)}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-4 text-sm">
          <div>
            <div className="text-gray-500">Buy Price</div>
            <div className="font-semibold text-gray-900 dark:text-white">
              {formatNumber(route.buyPrice.buy_price || 0)} units
            </div>
          </div>
          <div>
            <div className="text-gray-500">Sell Price</div>
            <div className="font-semibold text-gray-900 dark:text-white">
              {formatNumber(route.sellPrice.sell_price || 0)} units
            </div>
          </div>
          <div>
            <div className="text-gray-500">Per Unit Profit</div>
            <div className="font-semibold text-green-600">
              +{formatNumber(route.profitPerUnit)} units
            </div>
          </div>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
        <div>
          <div className="flex items-center text-gray-500 mb-1">
            <CurrencyDollarIcon className="h-3 w-3 mr-1" />
            Total Profit
          </div>
          <div className="font-semibold text-green-600">
            {formatNumber(route.totalProfit)} units
          </div>
        </div>
        <div>
          <div className="flex items-center text-gray-500 mb-1">
            <TruckIcon className="h-3 w-3 mr-1" />
            Max Quantity
          </div>
          <div className="font-semibold text-gray-900 dark:text-white">
            {formatNumber(route.maxQuantity)}
          </div>
        </div>
        <div>
          <div className="flex items-center text-gray-500 mb-1">
            <ClockIcon className="h-3 w-3 mr-1" />
            Est. Time
          </div>
          <div className="font-semibold text-gray-900 dark:text-white">
            {formatTime(route.estimatedTravelTime)}
          </div>
        </div>
        <div>
          <div className="text-gray-500 mb-1">Efficiency</div>
          <div className="font-semibold text-blue-600">
            {route.efficiency.toFixed(1)}%
          </div>
        </div>
      </div>

      {/* Profit Margin */}
      <div className="flex items-center justify-between">
        <span className="text-sm text-gray-500">Profit Margin</span>
        <span className="font-semibold text-green-600">
          +{route.profitMargin.toFixed(1)}%
        </span>
      </div>
    </div>
  )
}

function MultiHopRouteContent({ route }: { route: MultiHopRoute }) {
  return (
    <div className="space-y-4">
      {/* Route Overview */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded">
            {route.legs.length} Hops
          </span>
          <span className="text-sm text-gray-500">
            Total Distance: {formatDistance(route.totalDistance)}
          </span>
        </div>
        <div className="text-right">
          <div className="font-semibold text-green-600">
            +{formatNumber(route.totalProfit)} units
          </div>
          <div className="text-xs text-gray-500">
            {formatTime(route.totalTime)}
          </div>
        </div>
      </div>

      {/* Route Legs */}
      <div className="space-y-2">
        {route.legs.map((leg, index) => (
          <div
            key={index}
            className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2">
                <span className="w-6 h-6 bg-blue-100 text-blue-800 text-xs font-semibold rounded-full flex items-center justify-center">
                  {index + 1}
                </span>
                <span className="font-medium text-gray-900 dark:text-white">
                  {leg.buySystem.name}
                </span>
                <ChevronRightIcon className="h-3 w-3 text-gray-400" />
                <span className="font-medium text-gray-900 dark:text-white">
                  {leg.sellSystem.name}
                </span>
              </div>
              <span className="text-sm font-semibold text-green-600">
                +{formatNumber(leg.totalProfit)}
              </span>
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-300">
              {leg.item.name} • {formatDistance(leg.distance)} •{' '}
              {formatTime(leg.estimatedTravelTime)}
            </div>
          </div>
        ))}
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
        <div>
          <div className="text-gray-500 mb-1">Efficiency</div>
          <div className="font-semibold text-blue-600">
            {route.efficiency.toFixed(1)}%
          </div>
        </div>
        <div>
          <div className="text-gray-500 mb-1">Complexity</div>
          <div className="font-semibold text-gray-900 dark:text-white">
            {route.complexity.toFixed(1)}
          </div>
        </div>
        <div>
          <div className="text-gray-500 mb-1">Reliability</div>
          <div className="font-semibold text-gray-900 dark:text-white">
            {route.reliability.toFixed(1)}%
          </div>
        </div>
      </div>
    </div>
  )
}

export function RouteCard({
  route,
  isBookmarked = false,
  onBookmark,
  onShare,
  onCompare,
  onSelectForExecution,
  className = '',
}: RouteCardProps) {
  const handleBookmark = () => {
    onBookmark?.(route)
  }

  const handleShare = () => {
    onShare?.(route)
  }

  const handleCompare = () => {
    onCompare?.(route)
  }

  const handleSelectForExecution = () => {
    onSelectForExecution?.(route)
  }

  return (
    <Card className={`p-4 hover:shadow-md transition-shadow ${className}`}>
      <div className="space-y-4">
        {/* Header with Actions */}
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            {isMultiHopRoute(route) ? 'Multi-Hop Route' : 'Trade Route'}
          </h3>
          <div className="flex items-center space-x-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleBookmark}
              className="p-2"
              title={isBookmarked ? 'Remove bookmark' : 'Bookmark route'}
            >
              {isBookmarked ? (
                <BookmarkIconSolid className="h-4 w-4 text-yellow-500" />
              ) : (
                <BookmarkIcon className="h-4 w-4" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleShare}
              className="p-2"
              title="Share route"
            >
              <ShareIcon className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Route Content */}
        {isMultiHopRoute(route) ? (
          <MultiHopRouteContent route={route} />
        ) : (
          <SingleHopRouteContent route={route} />
        )}

        {/* Action Buttons */}
        <div className="flex gap-2 pt-2 border-t border-gray-200 dark:border-gray-600">
          <Button
            variant="outline"
            size="sm"
            onClick={handleCompare}
            className="flex-1"
          >
            Add to Compare
          </Button>
          <Button
            size="sm"
            onClick={handleSelectForExecution}
            className="flex-1"
          >
            Execute Route
          </Button>
        </div>
      </div>
    </Card>
  )
}
