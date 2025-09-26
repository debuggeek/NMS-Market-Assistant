import { z } from 'zod'
import { Item as DbItem, NewItem as DbNewItem } from '../db/schema'
import { validateItem, validateNewItem } from '../db/validation'

export class Item {
  public readonly id?: number
  public readonly name: string
  public readonly baseValue: number
  public readonly category: string
  public readonly rarityTier: number
  public readonly stackSize: number
  public readonly description?: string
  public readonly gameId?: string
  public readonly isActive: boolean
  public readonly createdAt?: Date
  public readonly updatedAt?: Date

  constructor(data: DbItem) {
    const validatedData = validateItem(data)

    this.id = validatedData.id
    this.name = validatedData.name
    this.baseValue = validatedData.baseValue
    this.category = validatedData.category
    this.rarityTier = validatedData.rarityTier
    this.stackSize = validatedData.stackSize
    this.description = validatedData.description
    this.gameId = validatedData.gameId
    this.isActive = validatedData.isActive
    this.createdAt = validatedData.createdAt
    this.updatedAt = validatedData.updatedAt
  }

  /**
   * Create a new Item instance from raw data with validation
   */
  static create(data: DbNewItem): Omit<Item, 'id' | 'createdAt' | 'updatedAt'> {
    const validatedData = validateNewItem(data)
    return new Item({
      ...validatedData,
      id: undefined,
      createdAt: undefined,
      updatedAt: undefined,
    } as DbItem)
  }

  /**
   * Calculate the base value with rarity tier multiplier
   * Higher rarity (lower tier number) = higher multiplier
   */
  getAdjustedBaseValue(): number {
    const rarityMultipliers = {
      1: 2.0, // Legendary
      2: 1.5, // Epic
      3: 1.2, // Rare
      4: 1.0, // Common
      5: 0.8, // Abundant
    }

    const multiplier =
      rarityMultipliers[this.rarityTier as keyof typeof rarityMultipliers] ||
      1.0
    return Math.round(this.baseValue * multiplier)
  }

  /**
   * Get the display name for the rarity tier
   */
  getRarityName(): string {
    const rarityNames = {
      1: 'Legendary',
      2: 'Epic',
      3: 'Rare',
      4: 'Common',
      5: 'Abundant',
    }

    return rarityNames[this.rarityTier as keyof typeof rarityNames] || 'Unknown'
  }

  /**
   * Check if item can stack with another item
   */
  canStackWith(otherItem: Item): boolean {
    return (
      this.name === otherItem.name &&
      this.category === otherItem.category &&
      this.rarityTier === otherItem.rarityTier
    )
  }

  /**
   * Calculate maximum trade value for a full stack
   */
  getMaxStackValue(): number {
    return this.getAdjustedBaseValue() * this.stackSize
  }

  /**
   * Check if item is tradeable (active and has positive base value)
   */
  isTradeable(): boolean {
    return this.isActive && this.baseValue > 0
  }

  /**
   * Get category-specific properties
   */
  getCategoryInfo(): { type: string; description: string } {
    const categoryInfo: Record<string, { type: string; description: string }> =
      {
        'Trade Commodities': {
          type: 'tradable',
          description: 'High-value items meant for trading between systems',
        },
        'Raw Materials': {
          type: 'resource',
          description: 'Basic materials used for crafting and construction',
        },
        'Refined Materials': {
          type: 'resource',
          description:
            'Processed materials with higher value than raw materials',
        },
        'Technology Modules': {
          type: 'upgrade',
          description: 'Components used to upgrade ships, tools, and equipment',
        },
        Consumables: {
          type: 'consumable',
          description: 'Items that provide temporary benefits or effects',
        },
      }

    return (
      categoryInfo[this.category] || {
        type: 'unknown',
        description: 'Category information not available',
      }
    )
  }

  /**
   * Validate item data against schema
   */
  validate(): { valid: boolean; errors?: z.ZodError } {
    try {
      validateItem(this.toDbObject())
      return { valid: true }
    } catch (error) {
      if (error instanceof z.ZodError) {
        return { valid: false, errors: error }
      }
      throw error
    }
  }

  /**
   * Convert to database object format
   */
  toDbObject(): DbItem {
    return {
      id: this.id,
      name: this.name,
      baseValue: this.baseValue,
      category: this.category,
      rarityTier: this.rarityTier,
      stackSize: this.stackSize,
      description: this.description,
      gameId: this.gameId,
      isActive: this.isActive,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    }
  }

  /**
   * Convert to JSON representation
   */
  toJSON(): Record<string, any> {
    return {
      id: this.id,
      name: this.name,
      baseValue: this.baseValue,
      adjustedBaseValue: this.getAdjustedBaseValue(),
      category: this.category,
      categoryInfo: this.getCategoryInfo(),
      rarityTier: this.rarityTier,
      rarityName: this.getRarityName(),
      stackSize: this.stackSize,
      maxStackValue: this.getMaxStackValue(),
      description: this.description,
      gameId: this.gameId,
      isActive: this.isActive,
      isTradeable: this.isTradeable(),
      createdAt: this.createdAt?.toISOString(),
      updatedAt: this.updatedAt?.toISOString(),
    }
  }

  /**
   * Create Item from JSON data
   */
  static fromJSON(data: any): Item {
    return new Item({
      id: data.id,
      name: data.name,
      baseValue: data.baseValue,
      category: data.category,
      rarityTier: data.rarityTier,
      stackSize: data.stackSize,
      description: data.description,
      gameId: data.gameId,
      isActive: data.isActive ?? true,
      createdAt: data.createdAt ? new Date(data.createdAt) : undefined,
      updatedAt: data.updatedAt ? new Date(data.updatedAt) : undefined,
    })
  }
}

export type { DbItem as ItemData, DbNewItem as NewItemData }
