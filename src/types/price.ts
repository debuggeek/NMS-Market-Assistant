export interface Price {
  id: string
  itemId: number
  systemId: number
  buyPrice?: number
  sellPrice?: number
  stationType: StationType
  timestamp: string
  verified: boolean
  verifiedBy?: string
  createdAt: string
  updatedAt: string
}

export interface CreatePriceRequest {
  itemId: number
  systemId: number
  buyPrice?: number
  sellPrice?: number
  stationType: StationType
  verified?: boolean
  verifiedBy?: string
  observedAt?: string
}

export interface UpdatePriceRequest {
  buyPrice?: number
  sellPrice?: number
  stationType?: StationType
  verified?: boolean
  verifiedBy?: string
}

export type StationType =
  | 'space_station'
  | 'trading_post'
  | 'outpost'
  | 'freighter'

export const STATION_TYPES: Record<StationType, string> = {
  space_station: 'Space Station',
  trading_post: 'Trading Post',
  outpost: 'Outpost',
  freighter: 'Freighter',
}

export interface PriceWithDetails extends Price {
  item?: {
    id: string
    name: string
    category: string
    rarity: string
    rarityLabel?: string
    rarityTier?: number
  }
  system?: {
    id: string
    name: string
    coordinates: string
    economyType: string
  }
}

export interface PriceStationInfo {
  type: string
  typeDescription: string
}

export interface PriceQualityInfo {
  score: number
  source: string
  reliability: number
  reportedBy?: string
  isFresh: boolean
  observedAt: string
  expiresAt?: string
}

export interface PriceMetadataInfo {
  priceModifier?: number
  tierEffect?: number
  notes?: string
  isActive: boolean
  createdAt?: string
  updatedAt?: string
}

export interface PriceApiResponse {
  id: number
  itemId: number
  systemId: number
  prices: {
    buy?: number
    sell?: number
  }
  station: PriceStationInfo
  market: Record<string, unknown>
  quantity: Record<string, unknown>
  quality: PriceQualityInfo
  profit: Record<string, unknown>
  recommendation: Record<string, unknown>
  metadata: PriceMetadataInfo
}

export interface PriceWithDetailsApiResponse {
  price: PriceApiResponse
  item: {
    id: number
    name: string
    category: string
    rarityTier: number
  }
  system: {
    id: number
    name: string
    economyType: string
    galaxy: string
    coordinates: string | null
  }
}
