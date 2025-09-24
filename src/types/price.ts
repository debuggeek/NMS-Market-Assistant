export interface Price {
  id: string;
  itemId: number;
  systemId: number;
  buyPrice?: number;
  sellPrice?: number;
  stationType: StationType;
  timestamp: string;
  verified: boolean;
  verifiedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePriceRequest {
  itemId: number;
  systemId: number;
  buyPrice?: number;
  sellPrice?: number;
  stationType: StationType;
  verified?: boolean;
  verifiedBy?: string;
  observedAt?: string;
}

export interface UpdatePriceRequest {
  buyPrice?: number;
  sellPrice?: number;
  stationType?: StationType;
  verified?: boolean;
  verifiedBy?: string;
}

export type StationType = 'space_station' | 'trading_post' | 'minor_settlement' | 'freighter';

export const STATION_TYPES: Record<StationType, string> = {
  space_station: 'Space Station',
  trading_post: 'Trading Post',
  minor_settlement: 'Minor Settlement',
  freighter: 'Freighter',
};

export interface PriceWithDetails extends Price {
  item?: {
    id: string;
    name: string;
    category: string;
    rarity: string;
  };
  system?: {
    id: string;
    name: string;
    coordinates: string;
    economyType: string;
  };
}