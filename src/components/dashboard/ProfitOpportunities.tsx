import React from 'react'
import { TrendingUp, ArrowRight, MapPin, Star } from 'lucide-react'
import { Card, LoadingSpinner } from '../ui'
import { usePriceAnalysis } from '../../api/prices'
import { formatPrice, formatPercentage } from '../../utils/formatters'

interface ProfitOpportunitiesProps {
  itemId?: string
  limit?: number
}

export function ProfitOpportunities({
  itemId,
  limit = 10,
}: ProfitOpportunitiesProps) {
  const {
    data: analysis,
    isLoading,
    error,
  } = usePriceAnalysis({
    ...(itemId && { itemId }),
    timeframe: '7d',
  })

  const sortedOpportunities = React.useMemo(() => {
    if (!analysis?.profitOpportunities) return []

    return [...analysis.profitOpportunities]
      .sort((a, b) => b.profit - a.profit)
      .slice(0, limit)
  }, [analysis, limit])

  const getProfitMarginColor = (margin: number) => {
    if (margin >= 20) return 'text-green-600 bg-green-50'
    if (margin >= 10) return 'text-yellow-600 bg-yellow-50'
    return 'text-red-600 bg-red-50'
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
          Error loading profit opportunities. Please try again.
        </div>
      </Card>
    )
  }

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 mb-4">
        <TrendingUp className="h-5 w-5 text-green-600" />
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          Top Profit Opportunities
        </h3>
      </div>

      <p className="text-sm text-gray-600 dark:text-gray-300 mb-6">
        Best trading opportunities based on current market prices
      </p>

      {sortedOpportunities.length === 0 ? (
        <div className="text-center text-gray-500 py-8">
          No profitable opportunities found at this time
        </div>
      ) : (
        <div className="space-y-4">
          {sortedOpportunities.map((opportunity, index) => (
            <div
              key={`${opportunity.buySystem}-${opportunity.sellSystem}`}
              className="border rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-100 text-blue-600 text-sm font-semibold">
                    {index + 1}
                  </div>
                  <div className="flex items-center gap-1">
                    {index < 3 && (
                      <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold text-green-600">
                    +{formatPrice(opportunity.profit)}
                  </div>
                  <div
                    className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getProfitMarginColor(opportunity.profitMargin)}`}
                  >
                    {formatPercentage(opportunity.profitMargin / 100)} margin
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  {/* Buy System */}
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <MapPin className="h-4 w-4 text-green-600" />
                    </div>
                    <div>
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {opportunity.buySystem}
                      </div>
                      <div className="text-xs text-gray-500">Buy location</div>
                    </div>
                  </div>

                  {/* Arrow */}
                  <ArrowRight className="h-5 w-5 text-gray-400" />

                  {/* Sell System */}
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-red-100 rounded-lg">
                      <MapPin className="h-4 w-4 text-red-600" />
                    </div>
                    <div>
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {opportunity.sellSystem}
                      </div>
                      <div className="text-xs text-gray-500">Sell location</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Additional Details */}
              <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-300">
                    Profit per unit
                  </span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {formatPrice(opportunity.profit)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Summary Stats */}
      {analysis && (
        <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
          <div className="grid grid-cols-2 gap-4 text-center">
            <div>
              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                {analysis.profitOpportunities?.length || 0}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-300">
                Opportunities Found
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold text-green-600">
                {analysis.profitOpportunities?.[0]?.profit
                  ? formatPrice(analysis.profitOpportunities[0].profit)
                  : '0'}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-300">
                Best Profit
              </div>
            </div>
          </div>
        </div>
      )}
    </Card>
  )
}
