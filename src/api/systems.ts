import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../lib/api-client';
import type { System, CreateSystemRequest, UpdateSystemRequest } from '../types/system';

// Query keys
export const systemsKeys = {
  all: ['systems'] as const,
  lists: () => [...systemsKeys.all, 'list'] as const,
  list: (params?: Record<string, any>) => [...systemsKeys.lists(), { params }] as const,
  details: () => [...systemsKeys.all, 'detail'] as const,
  detail: (id: string) => [...systemsKeys.details(), id] as const,
};

// API functions
export const systemsApi = {
  getAll: async (params?: { search?: string; economyType?: string; galaxy?: string }) => {
    const response = await apiClient.get<System[]>('/systems', params);
    return response.data;
  },

  getById: async (id: string) => {
    const response = await apiClient.get<System>(`/systems/${id}`);
    return response.data;
  },

  create: async (data: CreateSystemRequest) => {
    const response = await apiClient.post<System>('/systems', data);
    return response.data;
  },

  update: async (id: string, data: UpdateSystemRequest) => {
    const response = await apiClient.patch<System>(`/systems/${id}`, data);
    return response.data;
  },

  delete: async (id: string) => {
    const response = await apiClient.delete<void>(`/systems/${id}`);
    return response.data;
  },
};

// React Query hooks
export function useSystems(params?: { search?: string; economyType?: string; galaxy?: string }) {
  return useQuery({
    queryKey: systemsKeys.list(params),
    queryFn: () => systemsApi.getAll(params),
  });
}

export function useSystem(id: string) {
  return useQuery({
    queryKey: systemsKeys.detail(id),
    queryFn: () => systemsApi.getById(id),
    enabled: !!id,
  });
}

export function useCreateSystem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: systemsApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: systemsKeys.lists() });
    },
  });
}

export function useUpdateSystem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateSystemRequest }) =>
      systemsApi.update(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: systemsKeys.lists() });
      queryClient.invalidateQueries({ queryKey: systemsKeys.detail(id) });
    },
  });
}

export function useDeleteSystem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: systemsApi.delete,
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: systemsKeys.lists() });
      queryClient.removeQueries({ queryKey: systemsKeys.detail(id) });
    },
  });
}