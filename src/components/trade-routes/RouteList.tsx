import React, { useState } from 'react'
import {
  SingleHopRoute,
  MultiHopRoute,
} from '../../server/services/TradeRouteService'
import { RouteCard } from './RouteCard'
import { LoadingState, ErrorState, EmptyState, Button } from '../ui'
import {
  AdjustmentsHorizontalIcon,
  ArrowsUpDownIcon,
} from '@heroicons/react/24/outline'

type Route = SingleHopRoute | MultiHopRoute

interface RouteListProps {
  routes: Route[]
  loading?: boolean
  error?: string | null
  onRefresh?: () => void
  bookmarkedRoutes?: Set<string>
  onBookmarkRoute?: (_route: Route) => void
  onShareRoute?: (_route: Route) => void
  onCompareRoute?: (_route: Route) => void
  onSelectRouteForExecution?: (_route: Route) => void
  comparedRoutes?: Set<string>
  className?: string
}

type SortOption = 'profit' | 'efficiency' | 'distance' | 'time' | 'risk'
type SortDirection = 'asc' | 'desc'

const SORT_OPTIONS = [
  { value: 'profit', label: 'Total Profit' },
  { value: 'efficiency', label: 'Efficiency' },
  { value: 'distance', label: 'Distance' },
  { value: 'time', label: 'Travel Time' },
  { value: 'risk', label: 'Risk Level' },
]

function getSortValue(route: Route, sortBy: SortOption): number {
  switch (sortBy) {
    case 'profit':
      return 'totalProfit' in route ? route.totalProfit : route.totalProfit
    case 'efficiency':
      return route.efficiency
    case 'distance':
      return 'totalDistance' in route ? route.totalDistance : route.distance
    case 'time':
      return 'totalTime' in route ? route.totalTime : route.estimatedTravelTime
    case 'risk':
      if ('legs' in route) {
        // For multi-hop routes, use average risk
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
        return (
          riskValues.reduce((sum, risk) => sum + risk, 0) / riskValues.length
        )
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
    default:
      return 0
  }
}

export function RouteList({
  routes,
  loading = false,
  error = null,
  onRefresh,
  bookmarkedRoutes = new Set(),
  onBookmarkRoute,
  onShareRoute,
  onCompareRoute,
  onSelectRouteForExecution,
  comparedRoutes = new Set(),
  className = '',
}: RouteListProps) {
  const [sortBy, setSortBy] = useState<SortOption>('profit')
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc')
  const [showSortOptions, setShowSortOptions] = useState(false)

  const sortedRoutes = [...routes].sort((a, b) => {
    const aValue = getSortValue(a, sortBy)
    const bValue = getSortValue(b, sortBy)

    if (sortDirection === 'asc') {
      return aValue - bValue
    } else {
      return bValue - aValue
    }
  })

  const handleSort = (option: SortOption) => {
    if (sortBy === option) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(option)
      setSortDirection('desc')
    }
    setShowSortOptions(false)
  }

  if (loading) {
    return (
      <div className={className}>
        <LoadingState message="Searching for optimal trade routes..." />
      </div>
    )
  }

  if (error) {
    return (
      <div className={className}>
        <ErrorState
          title="Failed to load routes"
          message={error}
          onRetry={onRefresh}
        />
      </div>
    )
  }

  if (routes.length === 0) {
    return (
      <div className={className}>
        <EmptyState
          title="No routes found"
          message="Try adjusting your search filters to find more trade routes."
          actionLabel="Adjust Filters"
          onAction={onRefresh}
        />
      </div>
    )
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Header with Sort Options */}
      <div className="flex items-center justify-between">
        <div className="text-sm text-gray-600 dark:text-gray-400">
          Found {routes.length} route{routes.length !== 1 ? 's' : ''}
        </div>

        <div className="relative">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowSortOptions(!showSortOptions)}
            className="flex items-center gap-2"
          >
            <AdjustmentsHorizontalIcon className="h-4 w-4" />
            Sort by {SORT_OPTIONS.find(opt => opt.value === sortBy)?.label}
            <ArrowsUpDownIcon className="h-3 w-3" />
          </Button>

          {showSortOptions && (
            <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-md shadow-lg border border-gray-200 dark:border-gray-600 z-10">
              <div className="py-1">
                {SORT_OPTIONS.map(option => (
                  <button
                    key={option.value}
                    onClick={() => handleSort(option.value as SortOption)}
                    className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 ${
                      sortBy === option.value
                        ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300'
                        : 'text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      {option.label}
                      {sortBy === option.value && (
                        <span className="text-xs">
                          {sortDirection === 'desc' ? '↓' : '↑'}
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Route Cards */}
      <div className="space-y-3">
        {sortedRoutes.map(route => (
          <RouteCard
            key={route.routeId}
            route={route}
            isBookmarked={bookmarkedRoutes.has(route.routeId)}
            onBookmark={onBookmarkRoute}
            onShare={onShareRoute}
            onCompare={onCompareRoute}
            onSelectForExecution={onSelectRouteForExecution}
            className={
              comparedRoutes.has(route.routeId) ? 'ring-2 ring-blue-500' : ''
            }
          />
        ))}
      </div>

      {/* Load More or Pagination could go here if needed */}
    </div>
  )
}

// Click outside handler hook for closing dropdowns
function _useClickOutside(
  _ref: React.RefObject<HTMLElement>,
  _handler: () => void
) {
  // React.useEffect(() => {
  //   const handleClickOutside = (event: MouseEvent) => {
  //     if (ref.current && !ref.current.contains(event.target as Node)) {
  //       handler();
  //     }
  //   };
  //   document.addEventListener('mousedown', handleClickOutside);
  //   return () => {
  //     document.removeEventListener('mousedown', handleClickOutside);
  //   };
  // }, [ref, handler]);
}
