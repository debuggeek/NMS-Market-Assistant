// Export base repository and types
export { BaseRepository } from './BaseRepository';
export type { QueryOptions, PaginationOptions, PaginatedResult } from './BaseRepository';

// Export specific repositories
export { ItemRepository } from './ItemRepository';
export { SystemRepository } from './SystemRepository';
export { PriceRepository } from './PriceRepository';

// Export repository-specific types
export type { 
  ItemSearchOptions,
  ItemSortOptions 
} from './ItemRepository';

export type { 
  SystemSearchOptions,
  SystemSortOptions,
  CoordinateSearchOptions 
} from './SystemRepository';

export type { 
  PriceSearchOptions,
  PriceSortOptions,
  TradeOpportunity 
} from './PriceRepository';

// Repository factory/container for dependency injection
export class RepositoryContainer {
  private static _itemRepository: ItemRepository;
  private static _systemRepository: SystemRepository;
  private static _priceRepository: PriceRepository;

  static get items(): ItemRepository {
    if (!this._itemRepository) {
      this._itemRepository = new ItemRepository();
    }
    return this._itemRepository;
  }

  static get systems(): SystemRepository {
    if (!this._systemRepository) {
      this._systemRepository = new SystemRepository();
    }
    return this._systemRepository;
  }

  static get prices(): PriceRepository {
    if (!this._priceRepository) {
      this._priceRepository = new PriceRepository();
    }
    return this._priceRepository;
  }

  /**
   * Clear all repository instances (useful for testing)
   */
  static clear(): void {
    this._itemRepository = undefined as any;
    this._systemRepository = undefined as any;
    this._priceRepository = undefined as any;
  }

  /**
   * Get all repositories
   */
  static getAll() {
    return {
      items: this.items,
      systems: this.systems,
      prices: this.prices
    };
  }
}

// Export repository container as default export
export default RepositoryContainer;