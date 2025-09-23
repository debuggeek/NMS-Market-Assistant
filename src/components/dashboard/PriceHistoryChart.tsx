import React from 'react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { Card, LoadingSpinner } from '../ui'
import { usePrices } from '../../api/prices'
import { formatPrice, formatDateTime } from '../../utils/formatters'
interface PriceHistoryChartProps {
  itemId?: string
  systemId?: string
  timeRange?: '7d' | '30d' | '90d'
}

export function PriceHistoryChart({
  itemId,
  systemId,
  timeRange = '30d',
}: PriceHistoryChartProps) {
  const {
    data: prices,
    isLoading,
    error,
  } = usePrices({
    ...(itemId && { itemId }),
    ...(systemId && { systemId }),
    limit: 200,
  })

  // Memoize chart data processing for better performance
  const chartData = React.useMemo(() => {
    if (!prices || prices.length === 0) return []

    // Group prices by date and calculate averages
    const groupedByDate = prices.reduce(
      (acc, price) => {
        const date = new Date(price.timestamp).toDateString()

        if (!acc[date]) {
          acc[date] = {
            timestamp: price.timestamp,
            date,
            buyPrices: [],
            sellPrices: [],
          }
        }

        if (price.buyPrice) acc[date].buyPrices.push(price.buyPrice)
        if (price.sellPrice) acc[date].sellPrices.push(price.sellPrice)

        return acc
      },
      {} as Record<
        string,
        {
          timestamp: string
          date: string
          buyPrices: number[]
          sellPrices: number[]
        }
      >
    )

    // Convert to chart data format
    const chartData = Object.values(groupedByDate)
      .map(group => ({
        timestamp: group.timestamp,
        date: group.date,
        buyPrice:
          group.buyPrices.length > 0
            ? group.buyPrices.reduce((sum, price) => sum + price, 0) /
              group.buyPrices.length
            : undefined,
        sellPrice:
          group.sellPrices.length > 0
            ? group.sellPrices.reduce((sum, price) => sum + price, 0) /
              group.sellPrices.length
            : undefined,
        averagePrice: undefined, // Will calculate below
      }))
      .sort(
        (a, b) =>
          new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
      )

    // Calculate average price (midpoint of buy/sell when both available)
    return chartData.map(point => ({
      ...point,
      averagePrice:
        point.buyPrice && point.sellPrice
          ? (point.buyPrice + point.sellPrice) / 2
          : point.buyPrice || point.sellPrice,
    }))
  }, [prices])

  const formatTooltip = (value: number, name: string) => {
    const formattedValue = formatPrice(value)
    const label =
      name === 'buyPrice'
        ? 'Buy Price'
        : name === 'sellPrice'
          ? 'Sell Price'
          : 'Average Price'
    return [formattedValue, label]
  }

  const formatXAxisLabel = (tickItem: string) => {
    return new Date(tickItem).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    })
  }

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
          Error loading price history. Please try again.
        </div>
      </Card>
    )
  }

  return (
    <Card className="p-6">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          Price History
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Price trends over time ({timeRange})
        </p>
      </div>

      {chartData.length === 0 ? (
        <div className="flex items-center justify-center h-64 text-gray-500">
          No price history data available
        </div>
      ) : (
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#374151"
                opacity={0.3}
              />
              <XAxis
                dataKey="timestamp"
                tickFormatter={formatXAxisLabel}
                stroke="#6B7280"
                fontSize={12}
              />
              <YAxis
                tickFormatter={value => formatPrice(value)}
                stroke="#6B7280"
                fontSize={12}
              />
              <Tooltip
                formatter={formatTooltip}
                labelFormatter={value => formatDateTime(value)}
                contentStyle={{
                  backgroundColor: 'rgba(31, 41, 55, 0.9)',
                  borderColor: '#374151',
                  borderRadius: '6px',
                  color: '#F9FAFB',
                }}
              />

              {chartData.some(d => d.buyPrice) && (
                <Line
                  type="monotone"
                  dataKey="buyPrice"
                  stroke="#10B981"
                  strokeWidth={2}
                  dot={{ fill: '#10B981', strokeWidth: 2, r: 3 }}
                  connectNulls={false}
                  name="buyPrice"
                />
              )}

              {chartData.some(d => d.sellPrice) && (
                <Line
                  type="monotone"
                  dataKey="sellPrice"
                  stroke="#EF4444"
                  strokeWidth={2}
                  dot={{ fill: '#EF4444', strokeWidth: 2, r: 3 }}
                  connectNulls={false}
                  name="sellPrice"
                />
              )}

              {chartData.some(d => d.averagePrice) && (
                <Line
                  type="monotone"
                  dataKey="averagePrice"
                  stroke="#3B82F6"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={{ fill: '#3B82F6', strokeWidth: 2, r: 3 }}
                  connectNulls={false}
                  name="averagePrice"
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-0.5 bg-green-500"></div>
          <span className="text-gray-600 dark:text-gray-300">Buy Price</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-0.5 bg-red-500"></div>
          <span className="text-gray-600 dark:text-gray-300">Sell Price</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-0.5 bg-blue-500 border-dashed"></div>
          <span className="text-gray-600 dark:text-gray-300">
            Average Price
          </span>
        </div>
      </div>
    </Card>
  )
}
