import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '../lib/api-client'
import type { Item, CreateItemRequest, UpdateItemRequest } from '../types/item'
import { ITEM_RARITY_TIER_MAP, getRarityKeyFromTier } from '../types/item'

type ItemApiResponse = {
  id: number
  name: string
  baseValue: number
  adjustedBaseValue?: number
  category: string
  rarityTier: number
  rarityName: string
  stackSize: number
  maxStackValue?: number
  description?: string
  iconUrl?: string
  createdAt?: string
  updatedAt?: string
}

type CreateItemApiRequest = {
  name: string
  baseValue: number
  category: string
  rarityTier: number
  stackSize: number
  description?: string
  iconUrl?: string
  isActive?: boolean
}

type UpdateItemApiRequest = Partial<CreateItemApiRequest>

const mapItemFromApi = (item: ItemApiResponse): Item => {
  const rarity = getRarityKeyFromTier(item.rarityTier)

  return {
    id: String(item.id),
    name: item.name,
    category: item.category,
    baseValue: item.baseValue,
    adjustedBaseValue: item.adjustedBaseValue,
    rarityTier: item.rarityTier,
    rarity,
    stackSize: item.stackSize,
    maxStackValue: item.maxStackValue,
    averagePrice: item.baseValue,
    description: item.description,
    iconUrl: item.iconUrl,
    createdAt: item.createdAt ?? '',
    updatedAt: item.updatedAt ?? '',
  }
}

const mapCreateRequest = (data: CreateItemRequest): CreateItemApiRequest => ({
  name: data.name,
  category: data.category,
  baseValue: data.baseValue,
  rarityTier: ITEM_RARITY_TIER_MAP[data.rarity],
  stackSize: data.stackSize,
  description: data.description,
  iconUrl: data.iconUrl,
  isActive: true,
})

const mapUpdateRequest = (data: UpdateItemRequest): UpdateItemApiRequest => {
  const payload: UpdateItemApiRequest = {}

  if (data.name !== undefined) payload.name = data.name
  if (data.category !== undefined) payload.category = data.category
  if (data.baseValue !== undefined) payload.baseValue = data.baseValue
  if (data.rarity !== undefined)
    payload.rarityTier = ITEM_RARITY_TIER_MAP[data.rarity]
  if (data.stackSize !== undefined) payload.stackSize = data.stackSize
  if (data.description !== undefined) payload.description = data.description
  if (data.iconUrl !== undefined) payload.iconUrl = data.iconUrl

  return payload
}

// Query keys
export const itemsKeys = {
  all: ['items'] as const,
  lists: () => [...itemsKeys.all, 'list'] as const,
  list: (params?: Record<string, any>) =>
    [...itemsKeys.lists(), { params }] as const,
  details: () => [...itemsKeys.all, 'detail'] as const,
  detail: (id: string) => [...itemsKeys.details(), id] as const,
}

// API functions
export const itemsApi = {
  getAll: async (params?: {
    search?: string
    category?: string
    rarityTier?: number
    limit?: number
    sortBy?: string
    sortOrder?: 'asc' | 'desc'
  }) => {
    const response = await apiClient.get<ItemApiResponse[]>('/items', params)
    return response.data.map(mapItemFromApi)
  },

  getById: async (id: string) => {
    const response = await apiClient.get<ItemApiResponse>(`/items/${id}`)
    return mapItemFromApi(response.data)
  },

  create: async (data: CreateItemRequest) => {
    const response = await apiClient.post<ItemApiResponse>(
      '/items',
      mapCreateRequest(data)
    )
    return mapItemFromApi(response.data)
  },

  update: async (id: string, data: UpdateItemRequest) => {
    const response = await apiClient.patch<ItemApiResponse>(
      `/items/${id}`,
      mapUpdateRequest(data)
    )
    return mapItemFromApi(response.data)
  },

  delete: async (id: string) => {
    const response = await apiClient.delete<void>(`/items/${id}`)
    return response.data
  },
}

// React Query hooks
type UseItemsParams = {
  search?: string
  category?: string
  rarityTier?: number
  limit?: number
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

export function useItems(params?: UseItemsParams) {
  return useQuery({
    queryKey: itemsKeys.list(params),
    queryFn: () => itemsApi.getAll(params),
  })
}

export function useItem(id: string) {
  return useQuery({
    queryKey: itemsKeys.detail(id),
    queryFn: () => itemsApi.getById(id),
    enabled: !!id,
  })
}

export function useCreateItem() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: itemsApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: itemsKeys.lists() })
    },
  })
}

export function useUpdateItem() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateItemRequest }) =>
      itemsApi.update(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: itemsKeys.lists() })
      queryClient.invalidateQueries({ queryKey: itemsKeys.detail(id) })
    },
  })
}

export function useDeleteItem() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: itemsApi.delete,
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: itemsKeys.lists() })
      queryClient.removeQueries({ queryKey: itemsKeys.detail(id) })
    },
  })
}
