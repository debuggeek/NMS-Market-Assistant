import React, { useMemo } from 'react'
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
  getFilteredRowModel,
  ColumnFiltersState,
} from '@tanstack/react-table'
import { ArrowUpDown } from 'lucide-react'
import { usePrices } from '../../api/prices'
import { LoadingSpinner, Card } from '../ui'
import type { PriceWithDetails } from '../../types/price'
import { ITEM_RARITY_LABEL_MAP } from '../../types/item'
import { formatPrice, formatDateTime } from '../../utils/formatters'

interface PriceComparisonProps {
  itemId?: string
  systemId?: string
}

export function PriceComparisonTable({
  itemId,
  systemId,
}: PriceComparisonProps) {
  const [sorting, setSorting] = React.useState<SortingState>([])
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    []
  )

  const {
    data: prices,
    isLoading,
    error,
  } = usePrices({
    ...(itemId && { itemId }),
    ...(systemId && { systemId }),
    limit: 100,
  })

  // Memoize processed data to avoid recalculation on every render
  const processedData = React.useMemo(() => {
    if (!prices) return []

    return prices.map(price => ({
      ...price,
      profitPotential:
        price.buyPrice && price.sellPrice
          ? price.sellPrice - price.buyPrice
          : null,
      profitMargin:
        price.buyPrice && price.sellPrice
          ? ((price.sellPrice - price.buyPrice) / price.buyPrice) * 100
          : null,
    }))
  }, [prices])

  const columns = useMemo<ColumnDef<PriceWithDetails>[]>(
    () => [
      {
        accessorKey: 'item.name',
        header: ({ column }) => (
          <button
            className="flex items-center space-x-2 hover:text-blue-600 dark:hover:text-blue-400"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            <span className="text-gray-900 dark:text-gray-100">Item</span>
            <ArrowUpDown className="h-4 w-4" />
          </button>
        ),
        cell: ({ row }) => (
          <div className="flex flex-col">
            <span className="font-medium text-gray-900 dark:text-gray-100">
              {row.original.item?.name || 'Unknown'}
            </span>
            <span className="text-sm text-gray-500 dark:text-gray-400">
              {row.original.item?.category} •{' '}
              {row.original.item?.rarityLabel ||
                (row.original.item
                  ? ITEM_RARITY_LABEL_MAP[
                      row.original.item
                        .rarity as keyof typeof ITEM_RARITY_LABEL_MAP
                    ] || row.original.item.rarity
                  : 'Unknown')}
            </span>
          </div>
        ),
      },
      {
        accessorKey: 'system.name',
        header: ({ column }) => (
          <button
            className="flex items-center space-x-2 hover:text-blue-600 dark:hover:text-blue-400"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            <span className="text-gray-900 dark:text-gray-100">System</span>
            <ArrowUpDown className="h-4 w-4" />
          </button>
        ),
        cell: ({ row }) => (
          <div className="flex flex-col">
            <span className="font-medium text-gray-900 dark:text-gray-100">
              {row.original.system?.name || 'Unknown'}
            </span>
            <span className="text-sm text-gray-500 dark:text-gray-400">
              {row.original.system?.economyType}
            </span>
          </div>
        ),
      },
      {
        accessorKey: 'buyPrice',
        header: ({ column }) => (
          <button
            className="flex items-center space-x-2 hover:text-blue-600 dark:hover:text-blue-400"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            <span className="text-gray-900 dark:text-gray-100">Buy Price</span>
            <ArrowUpDown className="h-4 w-4" />
          </button>
        ),
        cell: ({ row }) => (
          <span
            className={`font-mono ${row.original.buyPrice ? 'text-green-600 dark:text-green-400' : 'text-gray-400 dark:text-gray-500'}`}
          >
            {row.original.buyPrice ? formatPrice(row.original.buyPrice) : 'N/A'}
          </span>
        ),
      },
      {
        accessorKey: 'sellPrice',
        header: ({ column }) => (
          <button
            className="flex items-center space-x-2 hover:text-blue-600 dark:hover:text-blue-400"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            <span className="text-gray-900 dark:text-gray-100">Sell Price</span>
            <ArrowUpDown className="h-4 w-4" />
          </button>
        ),
        cell: ({ row }) => (
          <span
            className={`font-mono ${row.original.sellPrice ? 'text-red-600 dark:text-red-400' : 'text-gray-400 dark:text-gray-500'}`}
          >
            {row.original.sellPrice
              ? formatPrice(row.original.sellPrice)
              : 'N/A'}
          </span>
        ),
      },
      {
        accessorKey: 'stationType',
        header: 'Station',
        cell: ({ row }) => (
          <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800 dark:bg-blue-800 dark:text-blue-200">
            {row.original.stationType?.replace('_', ' ').toUpperCase() ||
              'UNKNOWN'}
          </span>
        ),
      },
      {
        accessorKey: 'timestamp',
        header: ({ column }) => (
          <button
            className="flex items-center space-x-2 hover:text-blue-600 dark:hover:text-blue-400"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            <span className="text-gray-900 dark:text-gray-100">
              Last Updated
            </span>
            <ArrowUpDown className="h-4 w-4" />
          </button>
        ),
        cell: ({ row }) => (
          <div className="flex flex-col">
            <span className="text-sm text-gray-900 dark:text-gray-100">
              {formatDateTime(row.original.timestamp)}
            </span>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {row.original.verified ? '✓ Verified' : 'Unverified'}
            </span>
          </div>
        ),
      },
      {
        id: 'profitPotential',
        header: 'Profit Potential',
        cell: ({ row }) => {
          const { buyPrice, sellPrice } = row.original
          if (!buyPrice || !sellPrice)
            return <span className="text-gray-400 dark:text-gray-500">N/A</span>

          const profit = sellPrice - buyPrice
          const profitMargin = (profit / buyPrice) * 100

          return (
            <div className="flex flex-col">
              <span
                className={`font-mono ${profit > 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}
              >
                {profit > 0 ? '+' : ''}
                {formatPrice(profit)}
              </span>
              <span
                className={`text-xs ${profitMargin > 15 ? 'text-green-600 dark:text-green-400' : profitMargin > 5 ? 'text-yellow-600 dark:text-yellow-400' : 'text-red-600 dark:text-red-400'}`}
              >
                {profitMargin.toFixed(1)}% margin
              </span>
            </div>
          )
        },
      },
    ],
    []
  )

  const table = useReactTable({
    data: processedData,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    state: {
      sorting,
      columnFilters,
    },
    // Performance optimization: enable row selection only when needed
    enableRowSelection: false,
    // Optimize sorting by pre-sorting common columns
    initialState: {
      sorting: [{ id: 'timestamp', desc: true }],
    },
  })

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
        <div className="text-center text-red-600 dark:text-red-400">
          Error loading price data. Please try again.
        </div>
      </Card>
    )
  }

  return (
    <Card className="overflow-hidden">
      <div className="p-4 border-b">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          Price Comparison
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Compare prices across systems and stations
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 dark:bg-gray-800">
            {table.getHeaderGroups().map(headerGroup => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map(header => (
                  <th
                    key={header.id}
                    className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider"
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
            {table.getRowModel().rows.map(row => (
              <tr
                key={row.id}
                className="hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                {row.getVisibleCells().map(cell => (
                  <td
                    key={cell.id}
                    className="px-4 py-3 whitespace-nowrap text-sm"
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {(!prices || prices.length === 0) && (
        <div className="p-6 text-center text-gray-500 dark:text-gray-400">
          No price data available
        </div>
      )}
    </Card>
  )
}
