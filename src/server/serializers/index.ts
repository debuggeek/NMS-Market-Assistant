// Export all serializers
export { ItemSerializer } from './ItemSerializer';
export { SystemSerializer } from './SystemSerializer';
export { PriceSerializer } from './PriceSerializer';

// Common serialization utilities
import { PaginatedResult } from '../repositories/BaseRepository';
import { PaginationMeta } from '../dto';

/**
 * Generic serializer utilities
 */
export class SerializerUtils {
  /**
   * Convert paginated result to API response format
   */
  static toPaginatedResponse<T, R>(
    paginatedResult: PaginatedResult<T>,
    serializer: (item: T) => R
  ): { data: R[]; pagination: PaginationMeta } {
    return {
      data: paginatedResult.data.map(serializer),
      pagination: {
        page: paginatedResult.pagination.page,
        pageSize: paginatedResult.pagination.pageSize,
        total: paginatedResult.pagination.total,
        totalPages: paginatedResult.pagination.totalPages,
        hasNext: paginatedResult.pagination.hasNext,
        hasPrevious: paginatedResult.pagination.hasPrevious
      }
    };
  }

  /**
   * Convert array to CSV format
   */
  static toCsv<T>(
    data: T[],
    serializer: (item: T) => Record<string, any>,
    includeHeaders: boolean = true
  ): string {
    if (data.length === 0) return '';

    const serializedData = data.map(serializer);
    const headers = Object.keys(serializedData[0]);
    
    let csv = '';
    
    if (includeHeaders) {
      csv += headers.join(',') + '\n';
    }
    
    serializedData.forEach(row => {
      const values = headers.map(header => {
        const value = row[header];
        // Escape commas and quotes in CSV
        if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
          return `"${value.replace(/"/g, '""')}"`;
        }
        return value;
      });
      csv += values.join(',') + '\n';
    });
    
    return csv;
  }

  /**
   * Parse CSV to objects
   */
  static fromCsv(
    csv: string,
    deserializer: (row: Record<string, any>) => any
  ): any[] {
    const lines = csv.trim().split('\n');
    if (lines.length < 2) return [];

    const headers = lines[0].split(',').map(h => h.trim());
    const results = [];

    for (let i = 1; i < lines.length; i++) {
      const values = this.parseCsvLine(lines[i]);
      if (values.length !== headers.length) continue;

      const row: Record<string, any> = {};
      headers.forEach((header, index) => {
        row[header] = values[index];
      });

      try {
        results.push(deserializer(row));
      } catch (error) {
        console.warn(`Failed to parse CSV row ${i}:`, error);
      }
    }

    return results;
  }

  /**
   * Parse a single CSV line handling quoted values
   */
  private static parseCsvLine(line: string): string[] {
    const values: string[] = [];
    let current = '';
    let inQuotes = false;
    let i = 0;

    while (i < line.length) {
      const char = line[i];
      const nextChar = line[i + 1];

      if (char === '"') {
        if (inQuotes && nextChar === '"') {
          // Escaped quote
          current += '"';
          i += 2;
          continue;
        } else {
          // Toggle quotes
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        values.push(current.trim());
        current = '';
        i++;
        continue;
      } else {
        current += char;
      }

      i++;
    }

    values.push(current.trim());
    return values;
  }

  /**
   * Convert to JSON with pretty formatting
   */
  static toJsonPretty<T>(
    data: T,
    serializer?: (item: T) => any
  ): string {
    const serializedData = serializer ? serializer(data) : data;
    return JSON.stringify(serializedData, null, 2);
  }

  /**
   * Safely parse JSON with error handling
   */
  static fromJson<T>(
    json: string,
    deserializer?: (data: any) => T
  ): T | null {
    try {
      const parsed = JSON.parse(json);
      return deserializer ? deserializer(parsed) : parsed;
    } catch (error) {
      console.error('Failed to parse JSON:', error);
      return null;
    }
  }

  /**
   * Create error response
   */
  static createErrorResponse(
    code: string,
    message: string,
    details?: string[],
    path?: string
  ) {
    return {
      error: {
        code,
        message,
        details,
        timestamp: new Date().toISOString(),
        path
      }
    };
  }

  /**
   * Create validation error response
   */
  static createValidationErrorResponse(
    message: string,
    validationErrors: { field: string; message: string; code?: string }[],
    path?: string
  ) {
    return {
      error: {
        code: 'VALIDATION_ERROR',
        message,
        validationErrors,
        timestamp: new Date().toISOString(),
        path
      }
    };
  }

  /**
   * Create success response
   */
  static createSuccessResponse(data?: any, message?: string) {
    return {
      success: true,
      message,
      data
    };
  }

  /**
   * Create bulk operation response
   */
  static createBulkOperationResponse(
    results: {
      created: number;
      updated: number;
      failed: number;
      total: number;
    },
    errors?: { index: number; error: string; data?: any }[]
  ) {
    return {
      success: results.failed === 0,
      results,
      errors
    };
  }

  /**
   * Sanitize data for serialization (remove sensitive information)
   */
  static sanitize<T extends Record<string, any>>(
    data: T,
    sensitiveFields: string[] = ['password', 'token', 'secret']
  ): T {
    const sanitized = { ...data };
    
    sensitiveFields.forEach(field => {
      if (field in sanitized) {
        sanitized[field] = '[REDACTED]';
      }
    });

    return sanitized;
  }

  /**
   * Deep clone object for safe serialization
   */
  static deepClone<T>(obj: T): T {
    if (obj === null || typeof obj !== 'object') return obj;
    if (obj instanceof Date) return new Date(obj.getTime()) as any;
    if (obj instanceof Array) return obj.map(item => this.deepClone(item)) as any;
    if (typeof obj === 'object') {
      const cloned: any = {};
      for (const key in obj) {
        if (obj.hasOwnProperty(key)) {
          cloned[key] = this.deepClone(obj[key]);
        }
      }
      return cloned;
    }
    return obj;
  }
}

/**
 * Serializer factory for getting appropriate serializer
 */
export class SerializerFactory {
  static getItemSerializer() {
    return ItemSerializer;
  }

  static getSystemSerializer() {
    return SystemSerializer;
  }

  static getPriceSerializer() {
    return PriceSerializer;
  }

  static getUtils() {
    return SerializerUtils;
  }
}