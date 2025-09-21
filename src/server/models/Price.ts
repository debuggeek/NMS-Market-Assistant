import { z } from 'zod';
import { Price as DbPrice, NewPrice as DbNewPrice, StationType, SupplyDemandLevel, DataSource } from '../db/schema';
import { validatePrice, validateNewPrice } from '../db/validation';
import { Item } from './Item';
import { System } from './System';

interface ProfitAnalysis {
  buyPrice: number;
  sellPrice: number;
  profitPerUnit: number;
  profitMargin: number;
  totalProfit: number;
  maxQuantity: number;
  profitability: 'excellent' | 'good' | 'fair' | 'poor' | 'unprofitable';
}

interface PriceValidation {
  isRealistic: boolean;
  confidence: number;
  warnings: string[];
  estimatedRange: { min: number; max: number };
}

export class Price {
  public readonly id?: number;
  public readonly itemId: number;
  public readonly systemId: number;
  public readonly buyPrice?: number;
  public readonly sellPrice?: number;
  public readonly stationType: StationType;
  public readonly priceModifierUsed?: number;
  public readonly tierEffectApplied?: number;
  public readonly supplyLevel?: SupplyDemandLevel;
  public readonly demandLevel?: SupplyDemandLevel;
  public readonly quantityAvailable?: number;
  public readonly dataSource: DataSource;
  public readonly reliability: number;
  public readonly reportedBy?: string;
  public readonly observedAt: Date;
  public readonly expiresAt?: Date;
  public readonly profitMargin?: number;
  public readonly profitPerUnit?: number;
  public readonly notes?: string;
  public readonly isActive: boolean;
  public readonly createdAt?: Date;
  public readonly updatedAt?: Date;

  constructor(data: DbPrice) {
    const validatedData = validatePrice(data);
    
    this.id = validatedData.id;
    this.itemId = validatedData.itemId;
    this.systemId = validatedData.systemId;
    this.buyPrice = validatedData.buyPrice;
    this.sellPrice = validatedData.sellPrice;
    this.stationType = validatedData.stationType;
    this.priceModifierUsed = validatedData.priceModifierUsed;
    this.tierEffectApplied = validatedData.tierEffectApplied;
    this.supplyLevel = validatedData.supplyLevel;
    this.demandLevel = validatedData.demandLevel;
    this.quantityAvailable = validatedData.quantityAvailable;
    this.dataSource = validatedData.dataSource;
    this.reliability = validatedData.reliability;
    this.reportedBy = validatedData.reportedBy;
    this.observedAt = validatedData.observedAt;
    this.expiresAt = validatedData.expiresAt;
    this.profitMargin = validatedData.profitMargin;
    this.profitPerUnit = validatedData.profitPerUnit;
    this.notes = validatedData.notes;
    this.isActive = validatedData.isActive;
    this.createdAt = validatedData.createdAt;
    this.updatedAt = validatedData.updatedAt;
  }

  /**
   * Create a new Price instance from raw data with validation
   */
  static create(data: DbNewPrice): Omit<Price, 'id' | 'createdAt' | 'updatedAt'> {
    const validatedData = validateNewPrice(data);
    return new Price({
      ...validatedData,
      id: undefined,
      createdAt: undefined,
      updatedAt: undefined
    } as DbPrice);
  }

  /**
   * Calculate profit analysis between this price (buy) and another price (sell)
   */
  calculateProfitWith(sellPrice: Price, cargoCapacity: number = 1000): ProfitAnalysis | null {
    if (!this.buyPrice || !sellPrice.sellPrice) return null;
    if (this.itemId !== sellPrice.itemId) return null;

    const profitPerUnit = sellPrice.sellPrice - this.buyPrice;
    const profitMargin = (profitPerUnit / this.buyPrice) * 100;
    
    // Determine maximum quantity that can be traded
    const buyQuantity = this.quantityAvailable || cargoCapacity;
    const maxQuantity = Math.min(buyQuantity, cargoCapacity);
    
    const totalProfit = profitPerUnit * maxQuantity;

    // Determine profitability rating
    let profitability: ProfitAnalysis['profitability'] = 'unprofitable';
    if (profitMargin >= 50) profitability = 'excellent';
    else if (profitMargin >= 25) profitability = 'good';
    else if (profitMargin >= 10) profitability = 'fair';
    else if (profitMargin > 0) profitability = 'poor';

    return {
      buyPrice: this.buyPrice,
      sellPrice: sellPrice.sellPrice,
      profitPerUnit,
      profitMargin,
      totalProfit,
      maxQuantity,
      profitability
    };
  }

  /**
   * Estimate price based on item base value and system economy
   */
  static estimatePrice(
    item: Item, 
    system: System, 
    stationType: StationType,
    type: 'buy' | 'sell'
  ): number {
    const baseValue = item.getAdjustedBaseValue();
    const economyInfo = system.getEconomyDescription();
    
    // Base price modification from economy
    const modifier = type === 'buy' ? economyInfo.buyModifier : economyInfo.sellModifier;
    
    // Station type modifiers
    const stationModifiers = {
      space_station: 1.0,
      trading_post: 0.95,
      outpost: 0.90,
      freighter: 1.05
    };
    
    const stationModifier = stationModifiers[stationType] || 1.0;
    
    // Apply all modifiers
    const finalPrice = Math.round(baseValue * (1 + modifier) * stationModifier);
    
    return Math.max(1, finalPrice); // Ensure minimum price of 1 unit
  }

  /**
   * Validate price against expected ranges
   */
  validatePriceRealism(item: Item, system: System): PriceValidation {
    const warnings: string[] = [];
    let confidence = this.reliability;

    // Estimate expected price ranges
    const estimatedBuy = Price.estimatePrice(item, system, this.stationType, 'buy');
    const estimatedSell = Price.estimatePrice(item, system, this.stationType, 'sell');
    
    const buyRange = {
      min: estimatedBuy * 0.7,
      max: estimatedBuy * 1.3
    };
    
    const sellRange = {
      min: estimatedSell * 0.7,
      max: estimatedSell * 1.3
    };

    // Check buy price
    if (this.buyPrice && (this.buyPrice < buyRange.min || this.buyPrice > buyRange.max)) {
      warnings.push(`Buy price ${this.buyPrice} seems unusual (expected ${Math.round(buyRange.min)}-${Math.round(buyRange.max)})`);
      confidence -= 20;
    }

    // Check sell price
    if (this.sellPrice && (this.sellPrice < sellRange.min || this.sellPrice > sellRange.max)) {
      warnings.push(`Sell price ${this.sellPrice} seems unusual (expected ${Math.round(sellRange.min)}-${Math.round(sellRange.max)})`);
      confidence -= 20;
    }

    // Check if buy price is higher than sell price (should not happen)
    if (this.buyPrice && this.sellPrice && this.buyPrice > this.sellPrice) {
      warnings.push('Buy price is higher than sell price - this is unusual');
      confidence -= 30;
    }

    // Age-based confidence reduction
    const ageHours = (Date.now() - this.observedAt.getTime()) / (1000 * 60 * 60);
    if (ageHours > 24) confidence -= Math.min(40, ageHours / 24 * 5);

    return {
      isRealistic: warnings.length === 0,
      confidence: Math.max(0, Math.min(100, confidence)),
      warnings,
      estimatedRange: {
        min: Math.min(buyRange.min, sellRange.min),
        max: Math.max(buyRange.max, sellRange.max)
      }
    };
  }

  /**
   * Check if price data is still fresh
   */
  isFresh(maxAgeHours: number = 24): boolean {
    if (this.expiresAt && new Date() > this.expiresAt) return false;
    
    const ageHours = (Date.now() - this.observedAt.getTime()) / (1000 * 60 * 60);
    return ageHours <= maxAgeHours;
  }

  /**
   * Get data quality score (0-100)
   */
  getDataQualityScore(): number {
    let score = this.reliability;

    // Data source reliability
    const sourceReliability = {
      manual_entry: 0.8,
      save_file: 1.0,
      community_api: 0.7,
      estimated: 0.5
    };
    
    score *= sourceReliability[this.dataSource] || 0.5;

    // Age penalty
    const ageHours = (Date.now() - this.observedAt.getTime()) / (1000 * 60 * 60);
    if (ageHours > 24) score *= Math.max(0.1, 1 - (ageHours - 24) / (7 * 24));

    // Supply/demand confidence boost
    if (this.supplyLevel && this.demandLevel) score *= 1.1;
    if (this.quantityAvailable !== undefined) score *= 1.05;

    return Math.max(0, Math.min(100, Math.round(score)));
  }

  /**
   * Get supply/demand description
   */
  getSupplyDemandInfo(): {
    supply: { level: string; description: string };
    demand: { level: string; description: string };
    marketCondition: string;
  } {
    const descriptions = {
      none: 'No availability',
      low: 'Limited availability',
      medium: 'Moderate availability',
      high: 'High availability'
    };

    const supply = this.supplyLevel || 'medium';
    const demand = this.demandLevel || 'medium';
    
    // Determine overall market condition
    let marketCondition = 'Balanced market';
    if (supply === 'high' && demand === 'low') marketCondition = 'Buyer\'s market - low prices';
    else if (supply === 'low' && demand === 'high') marketCondition = 'Seller\'s market - high prices';
    else if (supply === 'high' && demand === 'high') marketCondition = 'Active market - stable prices';
    else if (supply === 'low' && demand === 'low') marketCondition = 'Slow market - variable prices';

    return {
      supply: {
        level: supply,
        description: descriptions[supply] || 'Unknown availability'
      },
      demand: {
        level: demand,
        description: descriptions[demand] || 'Unknown demand'
      },
      marketCondition
    };
  }

  /**
   * Get recommended action based on price data
   */
  getRecommendation(): {
    action: 'buy' | 'sell' | 'hold' | 'avoid';
    reason: string;
    confidence: number;
  } {
    const qualityScore = this.getDataQualityScore();
    const supplyDemand = this.getSupplyDemandInfo();
    
    // Low quality data - recommend avoiding
    if (qualityScore < 50) {
      return {
        action: 'avoid',
        reason: 'Price data quality is too low to make reliable recommendations',
        confidence: qualityScore
      };
    }

    // Buy recommendations
    if (this.buyPrice && this.supplyLevel === 'high' && this.demandLevel !== 'high') {
      return {
        action: 'buy',
        reason: 'High supply with moderate demand - good buying opportunity',
        confidence: qualityScore
      };
    }

    // Sell recommendations  
    if (this.sellPrice && this.demandLevel === 'high' && this.supplyLevel !== 'high') {
      return {
        action: 'sell',
        reason: 'High demand with moderate supply - good selling opportunity',
        confidence: qualityScore
      };
    }

    // Hold for balanced conditions
    return {
      action: 'hold',
      reason: `${supplyDemand.marketCondition} - wait for better conditions`,
      confidence: qualityScore
    };
  }

  /**
   * Validate price data
   */
  validate(): { valid: boolean; errors?: z.ZodError } {
    try {
      validatePrice(this.toDbObject());
      return { valid: true };
    } catch (error) {
      if (error instanceof z.ZodError) {
        return { valid: false, errors: error };
      }
      throw error;
    }
  }

  /**
   * Convert to database object format
   */
  toDbObject(): DbPrice {
    return {
      id: this.id,
      itemId: this.itemId,
      systemId: this.systemId,
      buyPrice: this.buyPrice,
      sellPrice: this.sellPrice,
      stationType: this.stationType,
      priceModifierUsed: this.priceModifierUsed,
      tierEffectApplied: this.tierEffectApplied,
      supplyLevel: this.supplyLevel,
      demandLevel: this.demandLevel,
      quantityAvailable: this.quantityAvailable,
      dataSource: this.dataSource,
      reliability: this.reliability,
      reportedBy: this.reportedBy,
      observedAt: this.observedAt,
      expiresAt: this.expiresAt,
      profitMargin: this.profitMargin,
      profitPerUnit: this.profitPerUnit,
      notes: this.notes,
      isActive: this.isActive,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }

  /**
   * Convert to JSON representation
   */
  toJSON(): Record<string, any> {
    const supplyDemandInfo = this.getSupplyDemandInfo();
    const recommendation = this.getRecommendation();
    const qualityScore = this.getDataQualityScore();

    return {
      id: this.id,
      itemId: this.itemId,
      systemId: this.systemId,
      prices: {
        buy: this.buyPrice,
        sell: this.sellPrice
      },
      station: {
        type: this.stationType,
        typeDescription: this.getStationTypeDescription()
      },
      market: supplyDemandInfo,
      quantity: {
        available: this.quantityAvailable,
        unlimited: this.quantityAvailable === undefined
      },
      quality: {
        score: qualityScore,
        source: this.dataSource,
        reliability: this.reliability,
        reportedBy: this.reportedBy,
        isFresh: this.isFresh(),
        observedAt: this.observedAt.toISOString(),
        expiresAt: this.expiresAt?.toISOString()
      },
      profit: {
        margin: this.profitMargin,
        perUnit: this.profitPerUnit
      },
      recommendation: recommendation,
      metadata: {
        priceModifier: this.priceModifierUsed,
        tierEffect: this.tierEffectApplied,
        notes: this.notes,
        isActive: this.isActive,
        createdAt: this.createdAt?.toISOString(),
        updatedAt: this.updatedAt?.toISOString()
      }
    };
  }

  /**
   * Get station type description
   */
  private getStationTypeDescription(): string {
    const descriptions = {
      space_station: 'Space Station - Primary trading hub with full services',
      trading_post: 'Trading Post - Planetary trading facility',
      outpost: 'Outpost - Small trading post with limited inventory',
      freighter: 'Freighter - Mobile trading vessel'
    };
    
    return descriptions[this.stationType] || 'Unknown station type';
  }

  /**
   * Create Price from JSON data
   */
  static fromJSON(data: any): Price {
    return new Price({
      id: data.id,
      itemId: data.itemId,
      systemId: data.systemId,
      buyPrice: data.buyPrice,
      sellPrice: data.sellPrice,
      stationType: data.stationType,
      priceModifierUsed: data.priceModifierUsed,
      tierEffectApplied: data.tierEffectApplied,
      supplyLevel: data.supplyLevel,
      demandLevel: data.demandLevel,
      quantityAvailable: data.quantityAvailable,
      dataSource: data.dataSource,
      reliability: data.reliability ?? 100,
      reportedBy: data.reportedBy,
      observedAt: new Date(data.observedAt),
      expiresAt: data.expiresAt ? new Date(data.expiresAt) : undefined,
      profitMargin: data.profitMargin,
      profitPerUnit: data.profitPerUnit,
      notes: data.notes,
      isActive: data.isActive ?? true,
      createdAt: data.createdAt ? new Date(data.createdAt) : undefined,
      updatedAt: data.updatedAt ? new Date(data.updatedAt) : undefined
    });
  }
}

export type { 
  DbPrice as PriceData, 
  DbNewPrice as NewPriceData,
  ProfitAnalysis,
  PriceValidation
};