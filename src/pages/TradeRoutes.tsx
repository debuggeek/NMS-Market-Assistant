import { useState } from 'react'
import {
  SingleHopRoute,
  MultiHopRoute,
} from '../server/services/TradeRouteService'
import { RouteBookmark } from '../server/db/schema'
import {
  RouteSearchForm,
  RouteList,
  RouteComparison,
  RouteBookmarks,
  RouteExecution,
  RouteSharing,
  RouteMap,
  RouteOptimization,
  RouteSearchFilters,
  OptimizationParameters,
} from '../components/trade-routes'
import { Button } from '../components/ui'
import {
  MagnifyingGlassIcon,
  BookmarkIcon,
  PlayIcon,
  ShareIcon as _ShareIcon,
  MapIcon,
  CogIcon,
} from '@heroicons/react/24/outline'

type Route = SingleHopRoute | MultiHopRoute

type TabType = 'search' | 'bookmarks' | 'execution' | 'optimization'

// Mock data - in a real app, this would come from API calls
const MOCK_ROUTES: Route[] = []
const MOCK_BOOKMARKS: (RouteBookmark & { routeData?: Route })[] = []
const MOCK_EXECUTION_SESSION = null

const DEFAULT_OPTIMIZATION_PARAMS: OptimizationParameters = {
  priority: 'profit',
  riskTolerance: 'medium',
  timeConstraints: {
    maxTravelTime: null,
    preferShortRoutes: false,
  },
  cargoConstraints: {
    maxCargoCapacity: null,
    reserveSpace: 0,
  },
  economicConstraints: {
    minProfitMargin: null,
    maxInvestment: null,
  },
  systemPreferences: {
    avoidOutlawSystems: false,
    maxConflictLevel: null,
    preferredEconomyTypes: [],
    blacklistedSystems: [],
  },
  routeComplexity: {
    maxHops: 3,
    allowBacktracking: false,
    preferDirectRoutes: false,
  },
  realTimeFactors: {
    considerPriceAge: true,
    maxPriceAgeHours: 24,
    adjustForVolatility: true,
  },
}

export default function TradeRoutes() {
  // Tab state
  const [activeTab, setActiveTab] = useState<TabType>('search')

  // Search state
  const [searchFilters, setSearchFilters] = useState<RouteSearchFilters>({
    searchTerm: '',
    routeType: 'recommendations',
  })
  const [routes, setRoutes] = useState<Route[]>(MOCK_ROUTES)
  const [searchLoading, setSearchLoading] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)

  // Comparison state
  const [comparedRoutes, setComparedRoutes] = useState<Route[]>([])

  // Bookmarks state
  const [bookmarks, setBookmarks] = useState(MOCK_BOOKMARKS)
  const [bookmarkedRouteIds, setBookmarkedRouteIds] = useState<Set<string>>(
    new Set()
  )

  // Execution state
  const [executionSession, _setExecutionSession] = useState(
    MOCK_EXECUTION_SESSION
  )

  // Sharing & Map state
  const [shareRoute, setShareRoute] = useState<Route | null>(null)
  const [mapRoute, setMapRoute] = useState<Route | null>(null)
  const [showSharing, setShowSharing] = useState(false)
  const [showMap, setShowMap] = useState(false)

  // Optimization state
  const [optimizationParams, setOptimizationParams] =
    useState<OptimizationParameters>(DEFAULT_OPTIMIZATION_PARAMS)
  const [optimizationPresets, setOptimizationPresets] = useState<
    Array<{ name: string; parameters: OptimizationParameters }>
  >([])

  // Handle route search
  const handleSearch = async () => {
    setSearchLoading(true)
    setSearchError(null)

    try {
      // In a real app, this would be an API call
      // const response = await fetch('/api/routes/search', { ... });
      // const data = await response.json();

      // Mock delay
      await new Promise(resolve => setTimeout(resolve, 1000))

      // For now, keep existing routes
      setRoutes(MOCK_ROUTES)
    } catch (error) {
      setSearchError('Failed to search routes. Please try again.')
    } finally {
      setSearchLoading(false)
    }
  }

  // Route actions
  const handleBookmarkRoute = (route: Route) => {
    const isBookmarked = bookmarkedRouteIds.has(route.routeId)
    if (isBookmarked) {
      // Remove bookmark
      setBookmarkedRouteIds(prev => {
        const next = new Set(prev)
        next.delete(route.routeId)
        return next
      })
      setBookmarks(prev => prev.filter(b => b.routeId !== route.routeId))
    } else {
      // Add bookmark
      setBookmarkedRouteIds(prev => new Set(prev).add(route.routeId))
      const newBookmark: RouteBookmark & { routeData?: Route } = {
        id: `bookmark-${Date.now()}`,
        routeId: route.routeId,
        name: `Route: ${isMultiHopRoute(route) ? 'Multi-Hop' : getSingleHopName(route)}`,
        description: `Profit: ${formatNumber(getTotalProfit(route))} units`,
        isFavorite: false,
        usageCount: 0,
        lastUsed: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        routeData: route,
      }
      setBookmarks(prev => [...prev, newBookmark])
    }
  }

  const handleShareRoute = (route: Route) => {
    setShareRoute(route)
    setShowSharing(true)
  }

  const handleCompareRoute = (route: Route) => {
    setComparedRoutes(prev => {
      const exists = prev.find(r => r.routeId === route.routeId)
      if (exists) {
        return prev.filter(r => r.routeId !== route.routeId)
      } else {
        return [...prev, route]
      }
    })
  }

  const handleSelectRouteForExecution = (_route: Route) => {
    // This would start the execution flow
    setActiveTab('execution')
  }

  const handleShowRouteMap = (route: Route) => {
    setMapRoute(route)
    setShowMap(true)
  }

  // Execution handlers
  const handleStartExecution = (_route: Route, _cargoCapacity: number) => {
    // In a real app, this would create an execution session
    // console.log('Starting execution:', route, cargoCapacity);
  }

  const handleOptimize = () => {
    // Run optimization with current parameters
    handleSearch()
  }

  // Helper functions
  const isMultiHopRoute = (route: Route): route is MultiHopRoute => {
    return 'legs' in route
  }

  const getSingleHopName = (route: SingleHopRoute): string => {
    return `${route.buySystem.name} → ${route.sellSystem.name}`
  }

  const getTotalProfit = (route: Route): number => {
    return 'totalProfit' in route ? route.totalProfit : route.totalProfit
  }

  const formatNumber = (value: number): string => {
    if (value >= 1_000_000) {
      return `${(value / 1_000_000).toFixed(1)}M`
    }
    if (value >= 1_000) {
      return `${(value / 1_000).toFixed(1)}k`
    }
    return value.toLocaleString()
  }

  const tabs = [
    { id: 'search', label: 'Search Routes', icon: MagnifyingGlassIcon },
    { id: 'bookmarks', label: 'Bookmarks', icon: BookmarkIcon },
    { id: 'execution', label: 'Execute', icon: PlayIcon },
    { id: 'optimization', label: 'Optimization', icon: CogIcon },
  ]

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          Trade Route Optimization
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Find, analyze, and execute the most profitable trade routes in No
          Man's Sky
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="mb-6">
        <div className="border-b border-gray-200 dark:border-gray-700">
          <nav className="-mb-px flex space-x-8">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as TabType)}
                className={`flex items-center space-x-2 py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300 hover:border-gray-300'
                }`}
              >
                <tab.icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'search' && (
        <div className="space-y-6">
          <RouteSearchForm
            filters={searchFilters}
            onFiltersChange={setSearchFilters}
            onSearch={handleSearch}
            loading={searchLoading}
          />

          <RouteList
            routes={routes}
            loading={searchLoading}
            error={searchError}
            onRefresh={handleSearch}
            bookmarkedRoutes={bookmarkedRouteIds}
            onBookmarkRoute={handleBookmarkRoute}
            onShareRoute={handleShareRoute}
            onCompareRoute={handleCompareRoute}
            onSelectRouteForExecution={handleSelectRouteForExecution}
            comparedRoutes={new Set(comparedRoutes.map(r => r.routeId))}
          />
        </div>
      )}

      {activeTab === 'bookmarks' && (
        <RouteBookmarks
          bookmarks={bookmarks}
          onToggleFavorite={id => {
            setBookmarks(prev =>
              prev.map(b =>
                b.id === id ? { ...b, isFavorite: !b.isFavorite } : b
              )
            )
          }}
          onDeleteBookmark={id => {
            setBookmarks(prev => prev.filter(b => b.id !== id))
            const bookmark = bookmarks.find(b => b.id === id)
            if (bookmark) {
              setBookmarkedRouteIds(prev => {
                const next = new Set(prev)
                next.delete(bookmark.routeId)
                return next
              })
            }
          }}
          onAddNote={(_id, _note) => {
            // console.log('Add note to bookmark:', id, note);
          }}
          onExecuteBookmark={bookmark => {
            if (bookmark.routeData) {
              handleSelectRouteForExecution(bookmark.routeData)
            }
          }}
          onShareBookmark={bookmark => {
            if (bookmark.routeData) {
              handleShareRoute(bookmark.routeData)
            }
          }}
        />
      )}

      {activeTab === 'execution' && (
        <RouteExecution
          session={executionSession}
          onStartExecution={handleStartExecution}
          onPauseExecution={() => {
            /* console.log('Pause execution') */
          }}
          onResumeExecution={() => {
            /* console.log('Resume execution') */
          }}
          onStopExecution={() => {
            /* console.log('Stop execution') */
          }}
          onCompleteStep={(_stepId, _actualData) => {
            /* console.log('Complete step:', stepId, actualData) */
          }}
          onAddNote={_note => {
            /* console.log('Add note:', note) */
          }}
          onUpdateCargoCapacity={_capacity => {
            /* console.log('Update cargo:', capacity) */
          }}
        />
      )}

      {activeTab === 'optimization' && (
        <RouteOptimization
          parameters={optimizationParams}
          onParametersChange={setOptimizationParams}
          onOptimize={handleOptimize}
          onSavePreset={(name, params) => {
            setOptimizationPresets(prev => [
              ...prev,
              { name, parameters: params },
            ])
          }}
          onLoadPreset={params => setOptimizationParams(params)}
          presets={optimizationPresets}
          isOptimizing={searchLoading}
        />
      )}

      {/* Floating Action Buttons */}
      <div className="fixed bottom-6 right-6 flex flex-col space-y-2">
        {routes.length > 0 && (
          <Button
            onClick={() => handleShowRouteMap(routes[0])}
            className="rounded-full p-3 shadow-lg"
            title="View Route Map"
          >
            <MapIcon className="h-5 w-5" />
          </Button>
        )}
      </div>

      {/* Modals */}
      <RouteComparison
        routes={comparedRoutes}
        onRemoveRoute={routeId => {
          setComparedRoutes(prev => prev.filter(r => r.routeId !== routeId))
        }}
        onClearAll={() => setComparedRoutes([])}
        onSelectRoute={handleSelectRouteForExecution}
      />

      <RouteSharing
        route={shareRoute}
        isOpen={showSharing}
        onClose={() => {
          setShowSharing(false)
          setShareRoute(null)
        }}
        onShare={(_method, _data) => {
          // console.log('Share route:', method, data);
        }}
      />

      <RouteMap
        route={mapRoute}
        isOpen={showMap}
        onClose={() => {
          setShowMap(false)
          setMapRoute(null)
        }}
      />
    </div>
  )
}
