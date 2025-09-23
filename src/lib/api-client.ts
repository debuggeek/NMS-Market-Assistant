import type { ApiResponse, ErrorResponse, PaginatedResponse } from '../types'

export class ApiError extends Error {
  constructor(
    message: string,
    public _status: number,
    public _response?: ErrorResponse
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: any
  headers?: Record<string, string>
  params?: Record<string, string | number | boolean>
}

export class ApiClient {
  private baseUrl: string
  private defaultHeaders: Record<string, string>

  constructor(baseUrl = '/api/v1') {
    this.baseUrl = baseUrl
    this.defaultHeaders = {
      'Content-Type': 'application/json',
    }
  }

  private buildUrl(
    endpoint: string,
    params?: Record<string, string | number | boolean>
  ): string {
    const baseUrl = new URL(this.baseUrl, window.location.origin)
    // Remove leading slash from endpoint to ensure it's treated as relative
    const cleanEndpoint = endpoint.startsWith('/')
      ? endpoint.slice(1)
      : endpoint
    const url = new URL(cleanEndpoint, baseUrl.toString() + '/')

    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          url.searchParams.append(key, String(value))
        }
      })
    }

    return url.toString()
  }

  private async request<T>(
    endpoint: string,
    options: RequestOptions = {}
  ): Promise<T> {
    const { method = 'GET', body, headers = {}, params } = options

    const url = this.buildUrl(endpoint, params)

    const config: any = {
      method,
      headers: {
        ...this.defaultHeaders,
        ...headers,
      },
    }

    if (body && method !== 'GET') {
      config.body = JSON.stringify(body)
    }

    try {
      const response = await fetch(url, config)
      const data = await response.json()

      if (!response.ok) {
        const errorData = data as ErrorResponse
        throw new ApiError(
          errorData.message || errorData.error || `HTTP ${response.status}`,
          response.status,
          errorData
        )
      }

      return data
    } catch (error) {
      if (error instanceof ApiError) {
        throw error
      }

      // Network or parsing errors
      throw new ApiError(
        error instanceof Error ? error.message : 'Unknown error occurred',
        0
      )
    }
  }

  // Generic CRUD methods
  async get<T>(
    endpoint: string,
    params?: Record<string, string | number | boolean>
  ): Promise<ApiResponse<T>> {
    return this.request<ApiResponse<T>>(endpoint, params ? { params } : {})
  }

  async post<T>(endpoint: string, data: any): Promise<ApiResponse<T>> {
    return this.request<ApiResponse<T>>(endpoint, {
      method: 'POST',
      body: data,
    })
  }

  async put<T>(endpoint: string, data: any): Promise<ApiResponse<T>> {
    return this.request<ApiResponse<T>>(endpoint, {
      method: 'PUT',
      body: data,
    })
  }

  async patch<T>(endpoint: string, data: any): Promise<ApiResponse<T>> {
    return this.request<ApiResponse<T>>(endpoint, {
      method: 'PATCH',
      body: data,
    })
  }

  async delete<T>(endpoint: string): Promise<ApiResponse<T>> {
    return this.request<ApiResponse<T>>(endpoint, {
      method: 'DELETE',
    })
  }

  async getPaginated<T>(
    endpoint: string,
    params?: Record<string, string | number | boolean>
  ): Promise<PaginatedResponse<T>> {
    return this.request<PaginatedResponse<T>>(
      endpoint,
      params ? { params } : {}
    )
  }
}

export const apiClient = new ApiClient()
