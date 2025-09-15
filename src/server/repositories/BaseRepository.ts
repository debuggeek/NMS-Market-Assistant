import { db } from '../db/connection';
import { SQL, eq, and, or, isNull, isNotNull, desc, asc, sql, count } from 'drizzle-orm';

export interface QueryOptions {
  limit?: number;
  offset?: number;
  orderBy?: {
    column: string;
    direction: 'asc' | 'desc';
  };
  where?: SQL<unknown>;
}

export interface PaginationOptions {
  page?: number;
  pageSize?: number;
}

export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
  };
}

export abstract class BaseRepository<TEntity, TInsert = Omit<TEntity, 'id' | 'createdAt' | 'updatedAt'>> {
  protected db = db;

  /**
   * Get the table reference for this repository
   */
  protected abstract getTable(): any;

  /**
   * Find entity by ID
   */
  async findById(id: number): Promise<TEntity | null> {
    try {
      const table = this.getTable();
      const result = await this.db
        .select()
        .from(table)
        .where(eq(table.id, id))
        .limit(1);
      
      return result[0] || null;
    } catch (error) {
      console.error(`Error finding entity by ID ${id}:`, error);
      throw error;
    }
  }

  /**
   * Find multiple entities by IDs
   */
  async findByIds(ids: number[]): Promise<TEntity[]> {
    if (ids.length === 0) return [];
    
    try {
      const table = this.getTable();
      return await this.db
        .select()
        .from(table)
        .where(SQL.raw(`${table.id.name} IN (${ids.join(',')})`));
    } catch (error) {
      console.error('Error finding entities by IDs:', error);
      throw error;
    }
  }

  /**
   * Find all entities with optional query options
   */
  async findAll(options: QueryOptions = {}): Promise<TEntity[]> {
    try {
      const table = this.getTable();
      let query = this.db.select().from(table);

      if (options.where) {
        query = query.where(options.where);
      }

      if (options.orderBy) {
        const direction = options.orderBy.direction === 'desc' ? desc : asc;
        query = query.orderBy(direction(table[options.orderBy.column]));
      }

      if (options.limit) {
        query = query.limit(options.limit);
      }

      if (options.offset) {
        query = query.offset(options.offset);
      }

      return await query;
    } catch (error) {
      console.error('Error finding all entities:', error);
      throw error;
    }
  }

  /**
   * Find entities with pagination
   */
  async findPaginated(
    paginationOptions: PaginationOptions = {},
    queryOptions: Omit<QueryOptions, 'limit' | 'offset'> = {}
  ): Promise<PaginatedResult<TEntity>> {
    const page = paginationOptions.page || 1;
    const pageSize = paginationOptions.pageSize || 20;
    const offset = (page - 1) * pageSize;

    try {
      const table = this.getTable();
      
      // Get total count
      let countQuery = this.db
        .select({ count: count() })
        .from(table);

      if (queryOptions.where) {
        countQuery = countQuery.where(queryOptions.where);
      }

      const totalResult = await countQuery;
      const total = Number(totalResult[0].count);

      // Get paginated data
      const data = await this.findAll({
        ...queryOptions,
        limit: pageSize,
        offset
      });

      const totalPages = Math.ceil(total / pageSize);

      return {
        data,
        pagination: {
          page,
          pageSize,
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrevious: page > 1
        }
      };
    } catch (error) {
      console.error('Error finding paginated entities:', error);
      throw error;
    }
  }

  /**
   * Create new entity
   */
  async create(data: TInsert): Promise<TEntity> {
    try {
      const table = this.getTable();
      const result = await this.db
        .insert(table)
        .values(data)
        .returning();
      
      return result[0];
    } catch (error) {
      console.error('Error creating entity:', error);
      throw error;
    }
  }

  /**
   * Create multiple entities
   */
  async createMany(data: TInsert[]): Promise<TEntity[]> {
    if (data.length === 0) return [];
    
    try {
      const table = this.getTable();
      const result = await this.db
        .insert(table)
        .values(data)
        .returning();
      
      return result;
    } catch (error) {
      console.error('Error creating multiple entities:', error);
      throw error;
    }
  }

  /**
   * Update entity by ID
   */
  async update(id: number, data: Partial<TInsert>): Promise<TEntity | null> {
    try {
      const table = this.getTable();
      const result = await this.db
        .update(table)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(table.id, id))
        .returning();
      
      return result[0] || null;
    } catch (error) {
      console.error(`Error updating entity with ID ${id}:`, error);
      throw error;
    }
  }

  /**
   * Update multiple entities
   */
  async updateMany(where: SQL<unknown>, data: Partial<TInsert>): Promise<number> {
    try {
      const table = this.getTable();
      const result = await this.db
        .update(table)
        .set({ ...data, updatedAt: new Date() })
        .where(where);
      
      return result.changes;
    } catch (error) {
      console.error('Error updating multiple entities:', error);
      throw error;
    }
  }

  /**
   * Delete entity by ID
   */
  async delete(id: number): Promise<boolean> {
    try {
      const table = this.getTable();
      const result = await this.db
        .delete(table)
        .where(eq(table.id, id));
      
      return result.changes > 0;
    } catch (error) {
      console.error(`Error deleting entity with ID ${id}:`, error);
      throw error;
    }
  }

  /**
   * Soft delete entity by ID (set isActive = false)
   */
  async softDelete(id: number): Promise<boolean> {
    try {
      const table = this.getTable();
      const result = await this.db
        .update(table)
        .set({ isActive: false, updatedAt: new Date() })
        .where(eq(table.id, id));
      
      return result.changes > 0;
    } catch (error) {
      console.error(`Error soft deleting entity with ID ${id}:`, error);
      throw error;
    }
  }

  /**
   * Restore soft deleted entity
   */
  async restore(id: number): Promise<boolean> {
    try {
      const table = this.getTable();
      const result = await this.db
        .update(table)
        .set({ isActive: true, updatedAt: new Date() })
        .where(eq(table.id, id));
      
      return result.changes > 0;
    } catch (error) {
      console.error(`Error restoring entity with ID ${id}:`, error);
      throw error;
    }
  }

  /**
   * Count entities with optional conditions
   */
  async count(where?: SQL<unknown>): Promise<number> {
    try {
      const table = this.getTable();
      let query = this.db
        .select({ count: SQL.raw('COUNT(*)') })
        .from(table);

      if (where) {
        query = query.where(where);
      }

      const result = await query;
      return Number(result[0].count);
    } catch (error) {
      console.error('Error counting entities:', error);
      throw error;
    }
  }

  /**
   * Check if entity exists by ID
   */
  async exists(id: number): Promise<boolean> {
    try {
      const table = this.getTable();
      const result = await this.db
        .select({ id: table.id })
        .from(table)
        .where(eq(table.id, id))
        .limit(1);
      
      return result.length > 0;
    } catch (error) {
      console.error(`Error checking if entity exists with ID ${id}:`, error);
      throw error;
    }
  }

  /**
   * Find first entity matching conditions
   */
  async findOne(where: SQL<unknown>): Promise<TEntity | null> {
    try {
      const table = this.getTable();
      const result = await this.db
        .select()
        .from(table)
        .where(where)
        .limit(1);
      
      return result[0] || null;
    } catch (error) {
      console.error('Error finding one entity:', error);
      throw error;
    }
  }

  /**
   * Find entities by field value
   */
  async findByField<K extends keyof TEntity>(
    field: K,
    value: TEntity[K]
  ): Promise<TEntity[]> {
    try {
      const table = this.getTable();
      return await this.db
        .select()
        .from(table)
        .where(eq(table[field as string], value));
    } catch (error) {
      console.error(`Error finding entities by field ${String(field)}:`, error);
      throw error;
    }
  }

  /**
   * Execute raw SQL query
   */
  async raw<T = any>(sql: string, params: any[] = []): Promise<T[]> {
    try {
      return this.db.all(SQL.raw(sql, params));
    } catch (error) {
      console.error('Error executing raw query:', error);
      throw error;
    }
  }

  /**
   * Begin transaction
   */
  async transaction<T>(callback: (tx: typeof db) => Promise<T>): Promise<T> {
    return await this.db.transaction(callback);
  }
}