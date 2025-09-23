import React from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import { TrendingUp, TrendingDown, Minus, Activity } from 'lucide-react'
import { Card, LoadingSpinner } from '../ui'
import { useItems } from '../../api/items'
import { formatPrice } from '../../utils/formatters'

interface MarketTrendsProps {
  timeframe?: '7d' | '30d' | '90d'
}

const COLORS = ['#10B981', '#EF4444', '#F59E0B', '#3B82F6', '#8B5CF6']

const TREND_ICONS = {
  up: TrendingUp,
  down: TrendingDown,
  stable: Minus,
}

const TREND_COLORS = {
  up: 'text-green-600 bg-green-50',
  down: 'text-red-600 bg-red-50',
  stable: 'text-yellow-600 bg-yellow-50',
}

export function MarketTrends({ timeframe = '30d' }: MarketTrendsProps) {
  const { data: items } = useItems()

  // Get analysis for top items
  const topItems = React.useMemo(() => {
    return items?.slice(0, 10) || []
  }, [items])

  const [trendData, setTrendData] = React.useState<
    Array<{
      name: string
      trend: 'up' | 'down' | 'stable'
      averagePrice: number
      change: number
      category: string
    }>
  >([])

  const [categoryData, setCategoryData] = React.useState<
    Array<{
      name: string
      value: number
      count: number
    }>
  >([])

  const [isLoading, setIsLoading] = React.useState(true)

  React.useEffect(() => {
    const loadTrendData = async () => {
      if (!topItems.length) return

      setIsLoading(true)

      try {
        // Simulate trend data (in real app, this would come from API)
        const trends = topItems.map(item => ({
          name: item.name,
          trend: ['up', 'down', 'stable'][Math.floor(Math.random() * 3)] as
            | 'up'
            | 'down'
            | 'stable',
          averagePrice: Math.floor(Math.random() * 100000) + 10000,
          change: (Math.random() - 0.5) * 30, // -15% to +15%
          category: item.category,
        }))

        setTrendData(trends)

        // Calculate category distribution
        const categoryMap = trends.reduce(
          (acc, item) => {
            if (!acc[item.category]) {
              acc[item.category] = { count: 0, totalValue: 0 }
            }
            acc[item.category].count += 1
            acc[item.category].totalValue += item.averagePrice
            return acc
          },
          {} as Record<string, { count: number; totalValue: number }>
        )

        const categories = Object.entries(categoryMap).map(([name, data]) => ({
          name,
          value: Math.round(data.totalValue / data.count), // average price
          count: data.count,
        }))

        setCategoryData(categories)
      } catch (error) {
        // console.error('Error loading trend data:', error);
      } finally {
        setIsLoading(false)
      }
    }

    loadTrendData()
  }, [topItems, timeframe])

  if (isLoading) {
    return (
      <Card className="p-6">
        <div className="flex items-center justify-center h-64">
          <LoadingSpinner size="lg" />
        </div>
      </Card>
    )
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Item Trends */}
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <Activity className="h-5 w-5 text-blue-600" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Item Price Trends
          </h3>
        </div>

        <div className="h-64 mb-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={trendData.slice(0, 8)}
              margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#374151"
                opacity={0.3}
              />
              <XAxis
                dataKey="name"
                stroke="#6B7280"
                fontSize={12}
                angle={-45}
                textAnchor="end"
                height={80}
              />
              <YAxis
                tickFormatter={value => formatPrice(value)}
                stroke="#6B7280"
                fontSize={12}
              />
              <Tooltip
                formatter={(value: number) => [
                  formatPrice(value),
                  'Average Price',
                ]}
                labelStyle={{ color: '#1F2937' }}
                contentStyle={{
                  backgroundColor: 'rgba(31, 41, 55, 0.9)',
                  borderColor: '#374151',
                  borderRadius: '6px',
                  color: '#F9FAFB',
                }}
              />
              <Bar
                dataKey="averagePrice"
                fill="#3B82F6"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Trend List */}
        <div className="space-y-2">
          {trendData.slice(0, 5).map(item => {
            const TrendIcon = TREND_ICONS[item.trend]
            return (
              <div
                key={item.name}
                className="flex items-center justify-between py-2 px-3 rounded-lg bg-gray-50 dark:bg-gray-800"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`p-1 rounded-full ${TREND_COLORS[item.trend]}`}
                  >
                    <TrendIcon className="h-4 w-4" />
                  </div>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {item.name}
                  </span>
                </div>
                <div className="text-right">
                  <div className="text-sm font-medium text-gray-900 dark:text-white">
                    {formatPrice(item.averagePrice)}
                  </div>
                  <div
                    className={`text-xs ${item.change >= 0 ? 'text-green-600' : 'text-red-600'}`}
                  >
                    {item.change >= 0 ? '+' : ''}
                    {item.change.toFixed(1)}%
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </Card>

      {/* Category Distribution */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Market by Category
        </h3>

        <div className="h-64 mb-4">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={categoryData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={5}
                dataKey="value"
              >
                {categoryData.map((_, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={COLORS[index % COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip
                formatter={(value: number) => [
                  formatPrice(value),
                  'Avg. Price',
                ]}
                contentStyle={{
                  backgroundColor: 'rgba(31, 41, 55, 0.9)',
                  borderColor: '#374151',
                  borderRadius: '6px',
                  color: '#F9FAFB',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Category Legend */}
        <div className="space-y-2">
          {categoryData.map((category, index) => (
            <div
              key={category.name}
              className="flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: COLORS[index % COLORS.length] }}
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">
                  {category.name}
                </span>
              </div>
              <div className="text-right">
                <div className="text-sm font-medium text-gray-900 dark:text-white">
                  {formatPrice(category.value)}
                </div>
                <div className="text-xs text-gray-500">
                  {category.count} items
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
