import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { itemsSlice, ItemsState, ItemsActions } from './itemsSlice';
import { systemsSlice, SystemsState, SystemsActions } from './systemsSlice';
import { pricesSlice, PricesState, PricesActions } from './pricesSlice';
import { uiSlice, UIState, UIActions } from './uiSlice';

export interface AppState extends ItemsState, SystemsState, PricesState, UIState, ItemsActions, SystemsActions, PricesActions, UIActions {}

export const useAppStore = create<AppState>()(
  devtools(
    (...args) => ({
      ...itemsSlice(...args),
      ...systemsSlice(...args),
      ...pricesSlice(...args),
      ...uiSlice(...args),
    }),
    {
      name: 'nms-market-store',
    }
  )
);

export * from './itemsSlice';
export * from './systemsSlice';
export * from './pricesSlice';
export * from './uiSlice';