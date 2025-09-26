import { Duplex } from 'stream'
import { IncomingMessage, ServerResponse } from 'http'
import { app } from '@/server/index'

type RequestMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

type RequestOptions = {
  method: RequestMethod
  path: string
  query?: Record<string, unknown>
  headers?: Record<string, string>
  body?: unknown
}

type ResponseData<T = unknown> = {
  status: number
  headers: Record<string, string>
  rawBody: string
  body: T
}

class MockSocket extends Duplex {
  responseBuffers: Buffer[] = []

  constructor() {
    super()
    this.remoteAddress = '127.0.0.1'
  }

  _read() {}

  _write(
    chunk: Buffer | string,
    encoding: BufferEncoding,
    callback: (error?: Error | null) => void
  ) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding)
    this.responseBuffers.push(buffer)
    callback()
  }

  override setTimeout() {
    return this
  }

  override setNoDelay() {
    return this
  }

  override setKeepAlive() {
    return this
  }
}

function serializeQuery(query?: Record<string, unknown>) {
  if (!query || Object.keys(query).length === 0) return ''
  const searchParams = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue
    searchParams.append(key, String(value))
  }
  const serialized = searchParams.toString()
  return serialized ? `?${serialized}` : ''
}

function parseHeaders(rawHeaders: string[]): Record<string, string> {
  const headers: Record<string, string> = {}
  for (const line of rawHeaders) {
    if (!line) continue
    const separatorIndex = line.indexOf(':')
    if (separatorIndex === -1) continue
    const key = line.slice(0, separatorIndex).trim().toLowerCase()
    const value = line.slice(separatorIndex + 1).trim()
    headers[key] = value
  }
  return headers
}

function decodeBody(rawBody: string, headers: Record<string, string>) {
  if (!rawBody) return null
  const contentType = headers['content-type'] || ''
  if (contentType.includes('application/json')) {
    try {
      return JSON.parse(rawBody)
    } catch {
      // Fall back to returning raw body when JSON parsing fails
    }
  }
  return rawBody
}

export async function requestApp<T = unknown>(
  options: RequestOptions
): Promise<ResponseData<T>> {
  const { method, path, query, headers = {}, body } = options
  const socket = new MockSocket()
  const req = new IncomingMessage(socket)
  const res = new ServerResponse(req)

  res.assignSocket(socket)

  req.method = method
  req.url = `${path}${serializeQuery(query)}`
  req.headers = { ...headers }

  if (body !== undefined) {
    if (!req.headers['content-type']) {
      req.headers['content-type'] = 'application/json'
    }
    const resolvedBody = typeof body === 'string' ? JSON.parse(body) : body
    ;(req as any).body = resolvedBody
    ;(req as any)._body = true
  }

  return await new Promise<ResponseData<T>>((resolve, reject) => {
    socket.push(null)
    socket.emit('end')

    res.on('finish', () => {
      try {
        const raw = Buffer.concat(socket.responseBuffers).toString('utf8')
        const separatorIndex = raw.indexOf('\r\n\r\n')
        const headerSection =
          separatorIndex >= 0 ? raw.slice(0, separatorIndex) : ''
        const bodySection =
          separatorIndex >= 0 ? raw.slice(separatorIndex + 4) : raw
        const headerLines = headerSection.split('\r\n').slice(1)
        const parsedHeaders = parseHeaders(headerLines)
        const decodedBody = decodeBody(bodySection, parsedHeaders) as T

        resolve({
          status: res.statusCode,
          headers: parsedHeaders,
          rawBody: bodySection,
          body: decodedBody,
        })
      } catch (error) {
        reject(error)
      }
    })

    res.on('error', reject)

    app.handle(req, res, err => {
      if (err) {
        reject(err)
      }
    })
  })
}
