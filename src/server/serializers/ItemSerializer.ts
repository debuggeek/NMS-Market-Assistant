import { Item } from '../models/Item';
import { ItemWithRelations } from '../services/RelationshipService';
import { 
  ItemResponse, 
  ItemSummaryResponse, 
  ItemWithPricesResponse, 
  CreateItemRequest, 
  UpdateItemRequest,
  ItemCategoryStats,
  ItemRarityDistribution 
} from '../dto/ItemDto';

export class ItemSerializer {
  /**
   * Convert Item model to response DTO
   */
  static toResponse(item: Item): ItemResponse {
    return {
      id: item.id!,
      name: item.name,
      baseValue: item.baseValue,
      adjustedBaseValue: item.getAdjustedBaseValue(),
      category: item.category,
      categoryInfo: item.getCategoryInfo(),
      rarityTier: item.rarityTier,
      rarityName: item.getRarityName(),
      stackSize: item.stackSize,
      maxStackValue: item.getMaxStackValue(),
      description: item.description,
      gameId: item.gameId,
      isActive: item.isActive,
      isTradeable: item.isTradeable(),
      createdAt: item.createdAt?.toISOString(),
      updatedAt: item.updatedAt?.toISOString()
    };
  }

  /**
   * Convert Item model to summary DTO (minimal data)
   */
  static toSummary(item: Item): ItemSummaryResponse {
    return {
      id: item.id!,
      name: item.name,
      baseValue: item.baseValue,
      category: item.category,
      rarityTier: item.rarityTier,
      rarityName: item.getRarityName(),
      isTradeable: item.isTradeable()
    };
  }

  /**
   * Convert ItemWithRelations to extended response DTO
   */
  static toWithPricesResponse(itemWithRelations: ItemWithRelations): ItemWithPricesResponse {
    const baseResponse = this.toResponse(itemWithRelations);
    
    const prices = itemWithRelations.prices?.map(price => ({
      id: price.id!,
      systemId: price.systemId,
      systemName: itemWithRelations.systems?.find(s => s.id === price.systemId)?.name || 'Unknown',
      buyPrice: price.buyPrice,
      sellPrice: price.sellPrice,
      stationType: price.stationType,
      observedAt: price.observedAt.toISOString(),
      reliability: price.reliability
    })) || [];

    const priceStats = {
      totalSystems: itemWithRelations.systems?.length || 0,
      averageBuyPrice: itemWithRelations.averagePrice?.buy || 0,
      averageSellPrice: itemWithRelations.averagePrice?.sell || 0,
      bestBuyPrice: itemWithRelations.bestPrices?.bestBuy ? {
        price: itemWithRelations.bestPrices.bestBuy.price,
        systemName: itemWithRelations.bestPrices.bestBuy.system.name,
        systemId: itemWithRelations.bestPrices.bestBuy.system.id!
      } : undefined,
      bestSellPrice: itemWithRelations.bestPrices?.bestSell ? {
        price: itemWithRelations.bestPrices.bestSell.price,
        systemName: itemWithRelations.bestPrices.bestSell.system.name,
        systemId: itemWithRelations.bestPrices.bestSell.system.id!
      } : undefined
    };

    return {
      ...baseResponse,
      prices,
      priceStats
    };
  }

  /**
   * Convert multiple Items to response DTOs
   */
  static toResponseArray(items: Item[]): ItemResponse[] {
    return items.map(item => this.toResponse(item));
  }

  /**
   * Convert multiple Items to summary DTOs
   */
  static toSummaryArray(items: Item[]): ItemSummaryResponse[] {
    return items.map(item => this.toSummary(item));
  }

  /**
   * Convert create request DTO to Item model data
   */
  static fromCreateRequest(dto: CreateItemRequest): Parameters<typeof Item.create>[0] {
    return {
      name: dto.name,
      baseValue: dto.baseValue,
      category: dto.category,
      rarityTier: dto.rarityTier,
      stackSize: dto.stackSize,
      description: dto.description,
      gameId: dto.gameId,
      isActive: true
    };
  }

  /**
   * Convert update request DTO to partial Item model data
   */
  static fromUpdateRequest(dto: UpdateItemRequest): Partial<Parameters<typeof Item.create>[0]> {
    const update: Partial<Parameters<typeof Item.create>[0]> = {};
    
    if (dto.name !== undefined) update.name = dto.name;
    if (dto.baseValue !== undefined) update.baseValue = dto.baseValue;
    if (dto.category !== undefined) update.category = dto.category;
    if (dto.rarityTier !== undefined) update.rarityTier = dto.rarityTier;
    if (dto.stackSize !== undefined) update.stackSize = dto.stackSize;
    if (dto.description !== undefined) update.description = dto.description;
    if (dto.gameId !== undefined) update.gameId = dto.gameId;

    return update;
  }

  /**
   * Convert category stats to response DTO
   */
  static toCategoryStatsResponse(stats: {
    category: string;
    count: number;
    avgValue: number;
    minValue: number;
    maxValue: number;
  }[]): ItemCategoryStats[] {
    return stats.map(stat => ({
      category: stat.category,
      count: stat.count,
      avgValue: stat.avgValue,
      minValue: stat.minValue,
      maxValue: stat.maxValue
    }));
  }

  /**
   * Convert rarity distribution to response DTO
   */
  static toRarityDistributionResponse(distribution: {
    tier: number;
    name: string;
    count: number;
    percentage: number;
  }[]): ItemRarityDistribution[] {
    return distribution.map(dist => ({
      tier: dist.tier,
      name: dist.name,
      count: dist.count,
      percentage: dist.percentage
    }));
  }

  /**
   * Serialize Item to JSON (for export/storage)
   */
  static toJson(item: Item): string {
    return JSON.stringify(item.toJSON());
  }

  /**
   * Deserialize Item from JSON
   */
  static fromJson(json: string): Item {
    const data = JSON.parse(json);
    return Item.fromJSON(data);
  }

  /**
   * Convert to CSV-friendly format
   */
  static toCsvRow(item: Item): Record<string, any> {
    return {
      id: item.id,
      name: item.name,
      baseValue: item.baseValue,
      adjustedBaseValue: item.getAdjustedBaseValue(),
      category: item.category,
      rarityTier: item.rarityTier,
      rarityName: item.getRarityName(),
      stackSize: item.stackSize,
      maxStackValue: item.getMaxStackValue(),
      description: item.description || '',
      gameId: item.gameId || '',
      isActive: item.isActive,
      isTradeable: item.isTradeable(),
      createdAt: item.createdAt?.toISOString() || '',
      updatedAt: item.updatedAt?.toISOString() || ''
    };
  }

  /**
   * Convert CSV row to Item creation data
   */
  static fromCsvRow(row: Record<string, any>): Parameters<typeof Item.create>[0] {
    return {
      name: String(row.name),
      baseValue: parseInt(row.baseValue) || 0,
      category: String(row.category),
      rarityTier: parseInt(row.rarityTier) || 1,
      stackSize: parseInt(row.stackSize) || 1,
      description: row.description ? String(row.description) : undefined,
      gameId: row.gameId ? String(row.gameId) : undefined,
      isActive: Boolean(row.isActive !== undefined ? row.isActive : true)
    };
  }

  /**
   * Bulk serialize items for API responses
   */
  static bulkToResponse(items: Item[], format: 'full' | 'summary' = 'full'): ItemResponse[] | ItemSummaryResponse[] {
    if (format === 'summary') {
      return this.toSummaryArray(items);
    }
    return this.toResponseArray(items);
  }
}