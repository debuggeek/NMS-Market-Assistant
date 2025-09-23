import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { ApiClient, ApiError } from '@/lib/api-client'

// Mock fetch globally
const mockFetch = vi.fn()
global.fetch = mockFetch

// Mock window object for node environment
global.window = {
  location: {
    origin: 'http://localhost:3000',
  },
} as any

describe('ApiError', () => {
  it('should create an ApiError with message and status', () => {
    const error = new ApiError('Test error', 404)

    expect(error.message).toBe('Test error')
    expect(error._status).toBe(404)
    expect(error.name).toBe('ApiError')
    expect(error instanceof Error).toBe(true)
  })

  it('should create an ApiError with response data', () => {
    const errorResponse = {
      error: 'Not Found',
      message: 'Resource not found',
      timestamp: '2023-01-01T00:00:00.000Z',
    }

    const error = new ApiError('Test error', 404, errorResponse)

    expect(error._response).toEqual(errorResponse)
  })
})

describe('ApiClient', () => {
  let apiClient: ApiClient

  beforeEach(() => {
    apiClient = new ApiClient()
    mockFetch.mockClear()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('Constructor', () => {
    it('should initialize with default baseUrl', () => {
      const client = new ApiClient()
      expect(client['baseUrl']).toBe('/api/v1')
    })

    it('should initialize with custom baseUrl', () => {
      const client = new ApiClient('/api/v2')
      expect(client['baseUrl']).toBe('/api/v2')
    })

    it('should set default headers', () => {
      const client = new ApiClient()
      expect(client['defaultHeaders']).toEqual({
        'Content-Type': 'application/json',
      })
    })
  })

  describe('buildUrl', () => {
    it('should build basic URL without parameters', () => {
      const url = apiClient['buildUrl']('/items')
      expect(url).toBe('http://localhost:3000/api/v1/items')
    })

    it('should build URL with string parameters', () => {
      const url = apiClient['buildUrl']('/items', {
        name: 'Carbon',
        category: 'Organics',
      })
      expect(url).toBe(
        'http://localhost:3000/api/v1/items?name=Carbon&category=Organics'
      )
    })

    it('should build URL with number parameters', () => {
      const url = apiClient['buildUrl']('/items', { page: 1, limit: 10 })
      expect(url).toBe('http://localhost:3000/api/v1/items?page=1&limit=10')
    })

    it('should build URL with boolean parameters', () => {
      const url = apiClient['buildUrl']('/items', {
        active: true,
        tradeable: false,
      })
      expect(url).toBe(
        'http://localhost:3000/api/v1/items?active=true&tradeable=false'
      )
    })

    it('should filter out null and undefined parameters', () => {
      const url = apiClient['buildUrl']('/items', {
        name: 'Carbon',
        category: null as any,
        type: undefined as any,
      })
      expect(url).toBe('http://localhost:3000/api/v1/items?name=Carbon')
    })
  })

  describe('HTTP Methods', () => {
    const mockSuccessResponse = {
      data: { id: 1, name: 'Carbon' },
      success: true,
      timestamp: '2023-01-01T00:00:00.000Z',
    }

    beforeEach(() => {
      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: () => Promise.resolve(mockSuccessResponse),
      })
    })

    describe('get', () => {
      it('should make GET request without parameters', async () => {
        const response = await apiClient.get('/items')

        expect(mockFetch).toHaveBeenCalledWith(
          'http://localhost:3000/api/v1/items',
          {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
            },
          }
        )
        expect(response).toEqual(mockSuccessResponse)
      })

      it('should make GET request with parameters', async () => {
        await apiClient.get('/items', { page: 1, limit: 10 })

        expect(mockFetch).toHaveBeenCalledWith(
          'http://localhost:3000/api/v1/items?page=1&limit=10',
          expect.objectContaining({
            method: 'GET',
          })
        )
      })
    })

    describe('post', () => {
      it('should make POST request with body', async () => {
        const data = { name: 'Carbon', category: 'Organics' }
        const response = await apiClient.post('/items', data)

        expect(mockFetch).toHaveBeenCalledWith(
          'http://localhost:3000/api/v1/items',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(data),
          }
        )
        expect(response).toEqual(mockSuccessResponse)
      })
    })

    describe('put', () => {
      it('should make PUT request with body', async () => {
        const data = { name: 'Carbon', category: 'Organics' }
        await apiClient.put('/items/1', data)

        expect(mockFetch).toHaveBeenCalledWith(
          'http://localhost:3000/api/v1/items/1',
          {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(data),
          }
        )
      })
    })

    describe('patch', () => {
      it('should make PATCH request with body', async () => {
        const data = { name: 'Carbon' }
        await apiClient.patch('/items/1', data)

        expect(mockFetch).toHaveBeenCalledWith(
          'http://localhost:3000/api/v1/items/1',
          {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(data),
          }
        )
      })
    })

    describe('delete', () => {
      it('should make DELETE request', async () => {
        await apiClient.delete('/items/1')

        expect(mockFetch).toHaveBeenCalledWith(
          'http://localhost:3000/api/v1/items/1',
          {
            method: 'DELETE',
            headers: {
              'Content-Type': 'application/json',
            },
          }
        )
      })
    })

    describe('getPaginated', () => {
      it('should make GET request and return paginated response', async () => {
        const mockPaginatedResponse = {
          data: [{ id: 1, name: 'Carbon' }],
          pagination: {
            page: 1,
            limit: 10,
            total: 1,
            totalPages: 1,
            hasNext: false,
            hasPrev: false,
          },
        }

        mockFetch.mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: () => Promise.resolve(mockPaginatedResponse),
        })

        const response = await apiClient.getPaginated('/items', { page: 1 })

        expect(mockFetch).toHaveBeenCalledWith(
          'http://localhost:3000/api/v1/items?page=1',
          expect.objectContaining({
            method: 'GET',
          })
        )
        expect(response).toEqual(mockPaginatedResponse)
      })
    })
  })

  describe('Error Handling', () => {
    it('should throw ApiError for HTTP error responses', async () => {
      const errorResponse = {
        error: 'Not Found',
        message: 'Item not found',
        timestamp: '2023-01-01T00:00:00.000Z',
      }

      mockFetch.mockResolvedValue({
        ok: false,
        status: 404,
        json: () => Promise.resolve(errorResponse),
      })

      await expect(apiClient.get('/items/999')).rejects.toThrow(ApiError)

      try {
        await apiClient.get('/items/999')
      } catch (error) {
        if (error instanceof ApiError) {
          expect(error.message).toBe('Item not found')
          expect(error._status).toBe(404)
          expect(error._response).toEqual(errorResponse)
        }
      }
    })

    it('should handle error response without message', async () => {
      const errorResponse = {
        error: 'Bad Request',
        timestamp: '2023-01-01T00:00:00.000Z',
      }

      mockFetch.mockResolvedValue({
        ok: false,
        status: 400,
        json: () => Promise.resolve(errorResponse),
      })

      try {
        await apiClient.get('/items')
      } catch (error) {
        if (error instanceof ApiError) {
          expect(error.message).toBe('Bad Request')
          expect(error._status).toBe(400)
        }
      }
    })

    it('should handle error response with only error field', async () => {
      const errorResponse = {
        error: 'Server Error',
        timestamp: '2023-01-01T00:00:00.000Z',
      }

      mockFetch.mockResolvedValue({
        ok: false,
        status: 500,
        json: () => Promise.resolve(errorResponse),
      })

      try {
        await apiClient.get('/items')
      } catch (error) {
        if (error instanceof ApiError) {
          expect(error.message).toBe('Server Error')
        }
      }
    })

    it('should fallback to HTTP status for empty error response', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 500,
        json: () => Promise.resolve({}),
      })

      try {
        await apiClient.get('/items')
      } catch (error) {
        if (error instanceof ApiError) {
          expect(error.message).toBe('HTTP 500')
          expect(error._status).toBe(500)
        }
      }
    })

    it('should handle network errors', async () => {
      const networkError = new Error('Network error')
      mockFetch.mockRejectedValue(networkError)

      try {
        await apiClient.get('/items')
      } catch (error) {
        if (error instanceof ApiError) {
          expect(error.message).toBe('Network error')
          expect(error._status).toBe(0)
        }
      }
    })

    it('should handle unknown errors', async () => {
      mockFetch.mockRejectedValue('Unknown error')

      try {
        await apiClient.get('/items')
      } catch (error) {
        if (error instanceof ApiError) {
          expect(error.message).toBe('Unknown error occurred')
          expect(error._status).toBe(0)
        }
      }
    })

    it('should re-throw ApiError instances', async () => {
      const originalError = new ApiError('Original error', 400)
      mockFetch.mockRejectedValue(originalError)

      await expect(apiClient.get('/items')).rejects.toThrow(originalError)
    })
  })

  describe('Request Configuration', () => {
    it('should merge custom headers with default headers', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ data: {} }),
      })

      // Access private method for testing
      await apiClient['request']('/items', {
        headers: { 'X-Custom-Header': 'test' },
      })

      expect(mockFetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: {
            'Content-Type': 'application/json',
            'X-Custom-Header': 'test',
          },
        })
      )
    })

    it('should not add body for GET requests even if provided', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ data: {} }),
      })

      await apiClient['request']('/items', {
        method: 'GET',
        body: { should: 'be ignored' },
      })

      expect(mockFetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.not.objectContaining({
          body: expect.anything(),
        })
      )
    })
  })
})
