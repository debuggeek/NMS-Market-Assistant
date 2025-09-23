import React, { useState, useCallback } from 'react'
import { Button, Input, Select, Card } from '../ui'
import { SearchBar } from '../ui/SearchBar'
import { MagnifyingGlassIcon, FunnelIcon } from '@heroicons/react/24/outline'

export interface RouteSearchFilters {
  searchTerm: string
  maxDistance?: number
  cargoCapacity?: number
  minProfitMargin?: number
  maxJumps?: number
  startSystemId?: number
  targetItemIds?: number[]
  economyTypes?: string[]
  avoidOutlawSystems?: boolean
  maxConflictLevel?: number
  routeType: 'single-hop' | 'multi-hop' | 'recommendations'
}

interface RouteSearchFormProps {
  filters: RouteSearchFilters
  onFiltersChange: (_filters: RouteSearchFilters) => void
  onSearch: () => void
  loading?: boolean
}

const ECONOMY_TYPES = [
  { value: 'manufacturing', label: 'Manufacturing' },
  { value: 'trading', label: 'Trading' },
  { value: 'mining', label: 'Mining' },
  { value: 'technology', label: 'Technology' },
  { value: 'scientific', label: 'Scientific' },
  { value: 'power_generation', label: 'Power Generation' },
  { value: 'commercial', label: 'Commercial' },
]

const CONFLICT_LEVELS = [
  { value: '0', label: 'Peaceful' },
  { value: '1', label: 'Low Conflict' },
  { value: '2', label: 'Medium Conflict' },
  { value: '3', label: 'High Conflict' },
]

const ROUTE_TYPES = [
  { value: 'single-hop', label: 'Single Hop Routes' },
  { value: 'multi-hop', label: 'Multi Hop Routes' },
  { value: 'recommendations', label: 'Best Recommendations' },
]

export function RouteSearchForm({
  filters,
  onFiltersChange,
  onSearch,
  loading = false,
}: RouteSearchFormProps) {
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false)

  const updateFilter = useCallback(
    <K extends keyof RouteSearchFilters>(
      key: K,
      value: RouteSearchFilters[K]
    ) => {
      onFiltersChange({
        ...filters,
        [key]: value,
      })
    },
    [filters, onFiltersChange]
  )

  const handleNumberInput = useCallback(
    (key: keyof RouteSearchFilters, value: string) => {
      const numValue = value === '' ? undefined : Number(value)
      updateFilter(key, numValue)
    },
    [updateFilter]
  )

  return (
    <Card className="p-6">
      <div className="space-y-6">
        {/* Main Search Bar */}
        <div className="flex gap-4">
          <div className="flex-1">
            <SearchBar
              value={filters.searchTerm}
              onChange={value => updateFilter('searchTerm', value)}
              placeholder="Search by system name, item, or coordinates..."
              size="lg"
            />
          </div>
          <Select
            options={ROUTE_TYPES}
            value={filters.routeType}
            onChange={e =>
              updateFilter(
                'routeType',
                e.target.value as RouteSearchFilters['routeType']
              )
            }
            className="w-48"
          />
          <Button
            onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
            variant="outline"
            className="flex items-center gap-2"
          >
            <FunnelIcon className="h-4 w-4" />
            Filters
          </Button>
        </div>

        {/* Advanced Filters */}
        {showAdvancedFilters && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <Input
              type="number"
              label="Max Distance (LY)"
              value={filters.maxDistance?.toString() || ''}
              onChange={e => handleNumberInput('maxDistance', e.target.value)}
              placeholder="e.g., 500"
              min="1"
            />

            <Input
              type="number"
              label="Cargo Capacity"
              value={filters.cargoCapacity?.toString() || ''}
              onChange={e => handleNumberInput('cargoCapacity', e.target.value)}
              placeholder="e.g., 9999"
              min="1"
            />

            <Input
              type="number"
              label="Min Profit Margin (%)"
              value={filters.minProfitMargin?.toString() || ''}
              onChange={e =>
                handleNumberInput('minProfitMargin', e.target.value)
              }
              placeholder="e.g., 15"
              min="0"
              max="100"
            />

            {filters.routeType === 'multi-hop' && (
              <Input
                type="number"
                label="Max Jumps"
                value={filters.maxJumps?.toString() || ''}
                onChange={e => handleNumberInput('maxJumps', e.target.value)}
                placeholder="e.g., 3"
                min="2"
                max="5"
              />
            )}

            <Select
              label="Economy Types"
              options={[
                { value: '', label: 'All Economy Types' },
                ...ECONOMY_TYPES,
              ]}
              value={filters.economyTypes?.[0] || ''}
              onChange={e => {
                const value = e.target.value
                updateFilter('economyTypes', value ? [value] : undefined)
              }}
            />

            <Select
              label="Max Conflict Level"
              options={[
                { value: '', label: 'Any Conflict Level' },
                ...CONFLICT_LEVELS,
              ]}
              value={filters.maxConflictLevel?.toString() || ''}
              onChange={e => {
                const value = e.target.value
                updateFilter(
                  'maxConflictLevel',
                  value ? Number(value) : undefined
                )
              }}
            />

            <div className="flex items-center">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={filters.avoidOutlawSystems || false}
                  onChange={e =>
                    updateFilter('avoidOutlawSystems', e.target.checked)
                  }
                  className="mr-2 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">
                  Avoid Outlaw Systems
                </span>
              </label>
            </div>
          </div>
        )}

        {/* Search Button */}
        <div className="flex justify-end">
          <Button
            onClick={onSearch}
            loading={loading}
            className="flex items-center gap-2 min-w-[120px]"
          >
            <MagnifyingGlassIcon className="h-4 w-4" />
            Search Routes
          </Button>
        </div>
      </div>
    </Card>
  )
}
