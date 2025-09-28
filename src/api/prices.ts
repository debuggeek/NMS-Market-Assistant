import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '../lib/api-client'
import type {
  Price,
  CreatePriceRequest,
  UpdatePriceRequest,
  PriceWithDetails,
  PriceWithDetailsApiResponse,
  StationType,
} from '../types/price'
import { getRarityKeyFromTier, ITEM_RARITY_LABEL_MAP } from '../types/item'

const RARITY_LABELS: Record<number, string> = {
  1: 'Legendary',
  2: 'Epic',
  3: 'Rare',
  4: 'Common',
  5: 'Abundant',
}

const mapStationType = (type: string): StationType => {
  if (type === 'space_station' || type === 'trading_post') return type
  if (type === 'freighter' || type === 'outpost') return type
  return 'space_station'
}

const mapPriceWithDetails = (
  apiPrice: PriceWithDetailsApiResponse
): PriceWithDetails => {
  const { price, item, system } = apiPrice

  const stationType = mapStationType(price.station.type)
  const observedAt = price.quality.observedAt
  const createdAt = price.metadata.createdAt ?? observedAt
  const updatedAt = price.metadata.updatedAt ?? observedAt

  const rarityKey = getRarityKeyFromTier(item.rarityTier)

  return {
    id: price.id.toString(),
    itemId: price.itemId,
    systemId: price.systemId,
    buyPrice: price.prices.buy ?? undefined,
    sellPrice: price.prices.sell ?? undefined,
    stationType,
    timestamp: observedAt,
    verified: price.quality.reliability >= 70,
    verifiedBy: price.quality.reportedBy,
    createdAt,
    updatedAt,
    item: {
      id: item.id.toString(),
      name: item.name,
      category: item.category,
      rarity: rarityKey,
      rarityLabel:
        ITEM_RARITY_LABEL_MAP[rarityKey] ||
        RARITY_LABELS[item.rarityTier] ||
        `Tier ${item.rarityTier}`,
      rarityTier: item.rarityTier,
    },
    system: {
      id: system.id.toString(),
      name: system.name,
      coordinates:
        system.coordinates && system.coordinates.trim().length > 0
          ? system.coordinates
          : system.galaxy || 'Unknown',
      economyType: system.economyType,
    },
  }
}

// Query keys
export const pricesKeys = {
  all: ['prices'] as const,
  lists: () => [...pricesKeys.all, 'list'] as const,
  list: (params?: Record<string, any>) =>
    [...pricesKeys.lists(), { params }] as const,
  details: () => [...pricesKeys.all, 'detail'] as const,
  detail: (id: string) => [...pricesKeys.details(), id] as const,
  analysis: () => [...pricesKeys.all, 'analysis'] as const,
}

// API functions
export const pricesApi = {
  getAll: async (params?: {
    itemId?: string
    systemId?: string
    stationType?: string
    limit?: number
    offset?: number
  }) => {
    const response = await apiClient.get<PriceWithDetailsApiResponse[]>(
      '/prices',
      params
    )
    return response.data.map(mapPriceWithDetails)
  },

  getById: async (id: string) => {
    const response = await apiClient.get<PriceWithDetailsApiResponse>(
      `/prices/${id}`
    )
    return mapPriceWithDetails(response.data)
  },

  create: async (data: CreatePriceRequest) => {
    const response = await apiClient.post<Price>('/prices', data)
    return response.data
  },

  update: async (id: string, data: UpdatePriceRequest) => {
    const response = await apiClient.patch<Price>(`/prices/${id}`, data)
    return response.data
  },

  delete: async (id: string) => {
    const response = await apiClient.delete<void>(`/prices/${id}`)
    return response.data
  },

  getAnalysis: async (params?: {
    itemId?: string
    systemId?: string
    timeframe?: string
  }) => {
    const response = await apiClient.get<{
      averagePrice: number
      priceRange: { min: number; max: number }
      profitOpportunities: Array<{
        buySystem: string
        sellSystem: string
        profit: number
        profitMargin: number
      }>
      trend: 'up' | 'down' | 'stable'
    }>('/price-analysis', params)
    return response.data
  },
}

// React Query hooks
export function usePrices(params?: {
  itemId?: string
  systemId?: string
  stationType?: string
  limit?: number
  offset?: number
}) {
  return useQuery({
    queryKey: pricesKeys.list(params),
    queryFn: () => pricesApi.getAll(params),
  })
}

export function usePrice(id: string) {
  return useQuery({
    queryKey: pricesKeys.detail(id),
    queryFn: () => pricesApi.getById(id),
    enabled: !!id,
  })
}

export function usePriceAnalysis(params?: {
  itemId?: string
  systemId?: string
  timeframe?: string
}) {
  return useQuery({
    queryKey: [...pricesKeys.analysis(), params],
    queryFn: () => pricesApi.getAnalysis(params),
    enabled: !!(params?.itemId || params?.systemId),
  })
}

export function useCreatePrice() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: pricesApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: pricesKeys.lists() })
      queryClient.invalidateQueries({ queryKey: pricesKeys.analysis() })
    },
  })
}

export function useUpdatePrice() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdatePriceRequest }) =>
      pricesApi.update(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: pricesKeys.lists() })
      queryClient.invalidateQueries({ queryKey: pricesKeys.detail(id) })
      queryClient.invalidateQueries({ queryKey: pricesKeys.analysis() })
    },
  })
}

export function useDeletePrice() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: pricesApi.delete,
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: pricesKeys.lists() })
      queryClient.removeQueries({ queryKey: pricesKeys.detail(id) })
      queryClient.invalidateQueries({ queryKey: pricesKeys.analysis() })
    },
  })
}
