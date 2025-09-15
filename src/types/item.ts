export interface Item {
  id: string;
  name: string;
  category: string;
  rarity: 'common' | 'uncommon' | 'rare' | 'exotic';
  averagePrice?: number;
  stackSize: number;
  description?: string;
  iconUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateItemRequest {
  name: string;
  category: string;
  rarity: 'common' | 'uncommon' | 'rare' | 'exotic';
  averagePrice?: number;
  stackSize: number;
  description?: string;
  iconUrl?: string;
}

export interface UpdateItemRequest {
  name?: string;
  category?: string;
  rarity?: 'common' | 'uncommon' | 'rare' | 'exotic';
  averagePrice?: number;
  stackSize?: number;
  description?: string;
  iconUrl?: string;
}

export const ITEM_CATEGORIES = [
  'Trade Commodities',
  'Technology',
  'Resources',
  'Crafted Items',
  'Ships',
  'Weapons',
  'Exocraft',
  'Other'
] as const;

export const ITEM_RARITIES = ['common', 'uncommon', 'rare', 'exotic'] as const;