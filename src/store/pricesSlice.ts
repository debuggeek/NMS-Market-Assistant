import { StateCreator } from 'zustand';
import type { Price } from '../types/price';

export interface PricesState {
  prices: Price[];
  selectedPrice: Price | null;
  isLoadingPrices: boolean;
  pricesError: string | null;
  priceFilters: {
    itemId?: string;
    systemId?: string;
    minProfit?: number;
    maxAge?: number; // in hours
  };
}

export interface PricesActions {
  setPrices: (prices: Price[]) => void;
  addPrice: (price: Price) => void;
  updatePrice: (id: string, updates: Partial<Price>) => void;
  deletePrice: (id: string) => void;
  selectPrice: (price: Price | null) => void;
  setPricesLoading: (loading: boolean) => void;
  setPricesError: (error: string | null) => void;
  clearPricesError: () => void;
  setPriceFilters: (filters: Partial<PricesState['priceFilters']>) => void;
  clearPriceFilters: () => void;
}

export const pricesSlice: StateCreator<
  PricesState & PricesActions,
  [],
  [],
  PricesState & PricesActions
> = (set) => ({
  // State
  prices: [],
  selectedPrice: null,
  isLoadingPrices: false,
  pricesError: null,
  priceFilters: {},

  // Actions
  setPrices: (prices) => set({ prices }),

  addPrice: (price) =>
    set((state) => ({
      prices: [...state.prices, price],
    })),

  updatePrice: (id, updates) =>
    set((state) => ({
      prices: state.prices.map((price) =>
        price.id === id ? { ...price, ...updates } : price
      ),
      selectedPrice:
        state.selectedPrice?.id === id
          ? { ...state.selectedPrice, ...updates }
          : state.selectedPrice,
    })),

  deletePrice: (id) =>
    set((state) => ({
      prices: state.prices.filter((price) => price.id !== id),
      selectedPrice: state.selectedPrice?.id === id ? null : state.selectedPrice,
    })),

  selectPrice: (price) => set({ selectedPrice: price }),

  setPricesLoading: (loading) => set({ isLoadingPrices: loading }),

  setPricesError: (error) => set({ pricesError: error }),

  clearPricesError: () => set({ pricesError: null }),

  setPriceFilters: (filters) =>
    set((state) => ({
      priceFilters: { ...state.priceFilters, ...filters },
    })),

  clearPriceFilters: () => set({ priceFilters: {} }),
});