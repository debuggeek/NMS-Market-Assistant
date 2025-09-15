import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../lib/api-client';
import type { Item, CreateItemRequest, UpdateItemRequest } from '../types/item';

// Query keys
export const itemsKeys = {
  all: ['items'] as const,
  lists: () => [...itemsKeys.all, 'list'] as const,
  list: (params?: Record<string, any>) => [...itemsKeys.lists(), { params }] as const,
  details: () => [...itemsKeys.all, 'detail'] as const,
  detail: (id: string) => [...itemsKeys.details(), id] as const,
};

// API functions
export const itemsApi = {
  getAll: async (params?: { search?: string; category?: string; rarity?: string }) => {
    const response = await apiClient.get<Item[]>('/items', params);
    return response.data;
  },

  getById: async (id: string) => {
    const response = await apiClient.get<Item>(`/items/${id}`);
    return response.data;
  },

  create: async (data: CreateItemRequest) => {
    const response = await apiClient.post<Item>('/items', data);
    return response.data;
  },

  update: async (id: string, data: UpdateItemRequest) => {
    const response = await apiClient.patch<Item>(`/items/${id}`, data);
    return response.data;
  },

  delete: async (id: string) => {
    const response = await apiClient.delete<void>(`/items/${id}`);
    return response.data;
  },
};

// React Query hooks
export function useItems(params?: { search?: string; category?: string; rarity?: string }) {
  return useQuery({
    queryKey: itemsKeys.list(params),
    queryFn: () => itemsApi.getAll(params),
  });
}

export function useItem(id: string) {
  return useQuery({
    queryKey: itemsKeys.detail(id),
    queryFn: () => itemsApi.getById(id),
    enabled: !!id,
  });
}

export function useCreateItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: itemsApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: itemsKeys.lists() });
    },
  });
}

export function useUpdateItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateItemRequest }) =>
      itemsApi.update(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: itemsKeys.lists() });
      queryClient.invalidateQueries({ queryKey: itemsKeys.detail(id) });
    },
  });
}

export function useDeleteItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: itemsApi.delete,
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: itemsKeys.lists() });
      queryClient.removeQueries({ queryKey: itemsKeys.detail(id) });
    },
  });
}