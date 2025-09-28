export type ItemRarityKey =
  | 'legendary'
  | 'epic'
  | 'rare'
  | 'common'
  | 'abundant'

export interface Item {
  id: string
  name: string
  category: string
  baseValue: number
  adjustedBaseValue?: number
  rarityTier: number
  rarity: ItemRarityKey
  stackSize: number
  maxStackValue?: number
  averagePrice?: number
  description?: string
  iconUrl?: string
  createdAt: string
  updatedAt: string
}

export interface CreateItemRequest {
  name: string
  category: string
  rarity: ItemRarityKey
  baseValue: number
  stackSize: number
  description?: string
  iconUrl?: string
}

export interface UpdateItemRequest {
  name?: string
  category?: string
  rarity?: ItemRarityKey
  baseValue?: number
  stackSize?: number
  description?: string
  iconUrl?: string
}

export const ITEM_CATEGORIES = [
  'Trade Commodities',
  'Technology',
  'Resources',
  'Crafted Items',
  'Ships',
  'Weapons',
  'Exocraft',
  'Other',
] as const

export const ITEM_RARITIES: Array<{
  key: ItemRarityKey
  label: string
  tier: number
}> = [
  { key: 'legendary', label: 'Legendary', tier: 1 },
  { key: 'epic', label: 'Epic', tier: 2 },
  { key: 'rare', label: 'Rare', tier: 3 },
  { key: 'common', label: 'Common', tier: 4 },
  { key: 'abundant', label: 'Abundant', tier: 5 },
]

export const ITEM_RARITY_TIER_MAP: Record<ItemRarityKey, number> = {
  legendary: 1,
  epic: 2,
  rare: 3,
  common: 4,
  abundant: 5,
}

export const ITEM_RARITY_LABEL_MAP: Record<ItemRarityKey, string> =
  ITEM_RARITIES.reduce(
    (acc, rarity) => {
      acc[rarity.key] = rarity.label
      return acc
    },
    {} as Record<ItemRarityKey, string>
  )

export function getRarityKeyFromTier(tier: number): ItemRarityKey {
  const match = ITEM_RARITIES.find(option => option.tier === tier)
  return match?.key ?? 'common'
}
