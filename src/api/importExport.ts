import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '../lib/api-client'

// Types for import/export
export interface ExportOptions {
  itemIds?: number[]
  systemIds?: number[]
  includeInactive?: boolean
  dateRange?: {
    from: string
    to: string
  }
}

export interface ImportOptions {
  skipDuplicates?: boolean
  overwriteExisting?: boolean
  validateOnly?: boolean
}

export interface BackupResult {
  success: boolean
  message: string
  filePath: string
  size: number
  sizeFormatted: string
}

export interface ImportResult {
  success: boolean
  message: string
  itemsImported: number
  systemsImported: number
  pricesImported: number
  errors: string[]
}

export interface ValidationResult {
  valid: boolean
  errors: string[]
  warnings: string[]
  summary: {
    itemCount: number
    systemCount: number
    priceCount: number
  }
}

export interface DatabaseStats {
  items: { total: number; active: number; inactive: number }
  systems: { total: number; active: number; inactive: number }
  prices: { total: number; recent: number }
  storage: { sizeBytes: number; sizeFormatted: string }
  health: 'excellent' | 'good' | 'fair' | 'poor'
}

// API functions
export const importExportApi = {
  // Export functions
  exportAll: async (): Promise<Blob> => {
    const response = await fetch('/api/data/export', {
      method: 'GET',
    })
    if (!response.ok) {
      throw new Error('Export failed')
    }
    return response.blob()
  },

  exportFiltered: async (options: ExportOptions): Promise<Blob> => {
    const response = await fetch('/api/data/export/filtered', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(options),
    })
    if (!response.ok) {
      throw new Error('Filtered export failed')
    }
    return response.blob()
  },

  exportCSV: async (type: 'items' | 'systems' | 'prices'): Promise<Blob> => {
    const response = await fetch(`/api/data/export/csv/${type}`, {
      method: 'GET',
    })
    if (!response.ok) {
      throw new Error(`CSV export for ${type} failed`)
    }
    return response.blob()
  },

  // Import functions
  importJSON: async (
    file: File,
    options?: ImportOptions
  ): Promise<ImportResult> => {
    const formData = new FormData()
    formData.append('file', file)
    if (options) {
      formData.append('options', JSON.stringify(options))
    }

    const response = await fetch('/api/data/import', {
      method: 'POST',
      body: formData,
    })

    if (!response.ok) {
      throw new Error('Import failed')
    }

    return response.json()
  },

  importCSV: async (
    type: 'items' | 'systems' | 'prices',
    file: File,
    options?: Pick<ImportOptions, 'skipDuplicates' | 'overwriteExisting'>
  ): Promise<ImportResult> => {
    const formData = new FormData()
    formData.append('file', file)
    if (options) {
      formData.append('options', JSON.stringify(options))
    }

    const response = await fetch(`/api/data/import/csv/${type}`, {
      method: 'POST',
      body: formData,
    })

    if (!response.ok) {
      throw new Error(`CSV import for ${type} failed`)
    }

    return response.json()
  },

  // Validation
  validateImport: async (file: File): Promise<ValidationResult> => {
    const formData = new FormData()
    formData.append('file', file)

    const response = await fetch('/api/data/validate', {
      method: 'POST',
      body: formData,
    })

    if (!response.ok) {
      throw new Error('Validation failed')
    }

    return response.json()
  },

  // Backup/Restore
  createBackup: async (path: string): Promise<BackupResult> => {
    const response = await apiClient.post<BackupResult>('/data/backup', {
      path,
    })
    return response.data
  },

  restore: async (
    file: File,
    options?: { clearExistingData?: boolean; skipDuplicates?: boolean }
  ): Promise<ImportResult> => {
    const formData = new FormData()
    formData.append('file', file)
    if (options) {
      formData.append('options', JSON.stringify(options))
    }

    const response = await fetch('/api/data/restore', {
      method: 'POST',
      body: formData,
    })

    if (!response.ok) {
      throw new Error('Restore failed')
    }

    return response.json()
  },

  // Database stats
  getStats: async (): Promise<DatabaseStats> => {
    const response = await apiClient.get<DatabaseStats>('/data/stats')
    return response.data
  },

  // Bulk operations
  bulkCreate: async (
    type: 'items' | 'systems' | 'prices',
    records: any[]
  ): Promise<ImportResult> => {
    const response = await apiClient.post<ImportResult>(
      `/data/bulk/create/${type}`,
      {
        records,
      }
    )
    return response.data
  },

  bulkDelete: async (): Promise<{ success: boolean; deletedCount: number }> => {
    const response = await apiClient.post<{
      success: boolean
      deletedCount: number
    }>('/data/bulk/delete/inactive')
    return response.data
  },
}

// React Query hooks
export function useExportAll() {
  return useMutation({
    mutationFn: importExportApi.exportAll,
  })
}

export function useExportFiltered() {
  return useMutation({
    mutationFn: importExportApi.exportFiltered,
  })
}

export function useExportCSV() {
  return useMutation({
    mutationFn: ({ type }: { type: 'items' | 'systems' | 'prices' }) =>
      importExportApi.exportCSV(type),
  })
}

export function useImportJSON() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ file, options }: { file: File; options?: ImportOptions }) =>
      importExportApi.importJSON(file, options),
    onSuccess: () => {
      // Invalidate all relevant queries
      queryClient.invalidateQueries({ queryKey: ['items'] })
      queryClient.invalidateQueries({ queryKey: ['systems'] })
      queryClient.invalidateQueries({ queryKey: ['prices'] })
    },
  })
}

export function useImportCSV() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      type,
      file,
      options,
    }: {
      type: 'items' | 'systems' | 'prices'
      file: File
      options?: Pick<ImportOptions, 'skipDuplicates' | 'overwriteExisting'>
    }) => importExportApi.importCSV(type, file, options),
    onSuccess: () => {
      // Invalidate all relevant queries
      queryClient.invalidateQueries({ queryKey: ['items'] })
      queryClient.invalidateQueries({ queryKey: ['systems'] })
      queryClient.invalidateQueries({ queryKey: ['prices'] })
    },
  })
}

export function useValidateImport() {
  return useMutation({
    mutationFn: importExportApi.validateImport,
  })
}

export function useCreateBackup() {
  return useMutation({
    mutationFn: importExportApi.createBackup,
  })
}

export function useRestore() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      file,
      options,
    }: {
      file: File
      options?: { clearExistingData?: boolean; skipDuplicates?: boolean }
    }) => importExportApi.restore(file, options),
    onSuccess: () => {
      // Invalidate all relevant queries
      queryClient.invalidateQueries({ queryKey: ['items'] })
      queryClient.invalidateQueries({ queryKey: ['systems'] })
      queryClient.invalidateQueries({ queryKey: ['prices'] })
    },
  })
}

export function useDatabaseStats() {
  return useQuery({
    queryKey: ['database-stats'],
    queryFn: importExportApi.getStats,
  })
}

export function useBulkCreate() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      type,
      records,
    }: {
      type: 'items' | 'systems' | 'prices'
      records: any[]
    }) => importExportApi.bulkCreate(type, records),
    onSuccess: () => {
      // Invalidate all relevant queries
      queryClient.invalidateQueries({ queryKey: ['items'] })
      queryClient.invalidateQueries({ queryKey: ['systems'] })
      queryClient.invalidateQueries({ queryKey: ['prices'] })
    },
  })
}

export function useBulkDelete() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: importExportApi.bulkDelete,
    onSuccess: () => {
      // Invalidate all relevant queries
      queryClient.invalidateQueries({ queryKey: ['items'] })
      queryClient.invalidateQueries({ queryKey: ['systems'] })
      queryClient.invalidateQueries({ queryKey: ['prices'] })
    },
  })
}

// Utility functions
export const downloadBlob = (blob: Blob, filename: string) => {
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  window.URL.revokeObjectURL(url)
}

export const generateExportFilename = (
  type: string,
  format: 'json' | 'csv' = 'json'
) => {
  const timestamp = new Date().toISOString().slice(0, 10)
  return `nomansky-${type}-${timestamp}.${format}`
}
