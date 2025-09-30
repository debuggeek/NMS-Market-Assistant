import { Request, Response, NextFunction } from 'express'
import { ZodSchema } from 'zod'

export interface ValidationSchemas {
  body?: ZodSchema<any>
  params?: ZodSchema<any>
  query?: ZodSchema<any>
}

export function validateRequest(schemas: ValidationSchemas) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Validate request body
      if (schemas.body) {
        req.body = await schemas.body.parseAsync(req.body)
      }

      // Validate request params
      if (schemas.params) {
        req.params = await schemas.params.parseAsync(req.params)
      }

      // Validate query parameters
      if (schemas.query) {
        req.query = await schemas.query.parseAsync(req.query)
      }

      next()
    } catch (error) {
      next(error)
    }
  }
}

// Common validation schemas for reuse
import { z } from 'zod'

const uuidPattern =
  /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/
const numericPattern = /^\d+$/

export const commonSchemas = {
  id: z.object({
    id: z
      .string()
      .trim()
      .refine(
        value => uuidPattern.test(value) || numericPattern.test(value),
        'Invalid ID format'
      ),
  }),

  pagination: z.object({
    page: z
      .string()
      .optional()
      .transform(val => (val ? parseInt(val, 10) : 1)),
    limit: z
      .string()
      .optional()
      .transform(val => (val ? parseInt(val, 10) : 20)),
    sort: z.string().optional(),
    order: z.enum(['asc', 'desc']).optional().default('asc'),
  }),

  search: z.object({
    q: z.string().optional(),
    category: z.string().optional(),
    rarity: z.string().optional(),
    economy_type: z.string().optional(),
  }),
}
