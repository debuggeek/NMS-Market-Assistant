import { StateCreator } from 'zustand';
import type { Item } from '../types/item';

export interface ItemsState {
  items: Item[];
  selectedItem: Item | null;
  isLoadingItems: boolean;
  itemsError: string | null;
}

export interface ItemsActions {
  setItems: (_items: Item[]) => void;
  addItem: (_item: Item) => void;
  updateItem: (_id: string, _updates: Partial<Item>) => void;
  deleteItem: (_id: string) => void;
  selectItem: (_item: Item | null) => void;
  setItemsLoading: (_loading: boolean) => void;
  setItemsError: (_error: string | null) => void;
  clearItemsError: () => void;
}

export const itemsSlice: StateCreator<
  ItemsState & ItemsActions,
  [],
  [],
  ItemsState & ItemsActions
> = (set) => ({
  // State
  items: [],
  selectedItem: null,
  isLoadingItems: false,
  itemsError: null,

  // Actions
  setItems: (items) => set({ items }),

  addItem: (item) =>
    set((state) => ({
      items: [...state.items, item],
    })),

  updateItem: (id, updates) =>
    set((state) => ({
      items: state.items.map((item) =>
        item.id === id ? { ...item, ...updates } : item
      ),
      selectedItem:
        state.selectedItem?.id === id
          ? { ...state.selectedItem, ...updates }
          : state.selectedItem,
    })),

  deleteItem: (id) =>
    set((state) => ({
      items: state.items.filter((item) => item.id !== id),
      selectedItem: state.selectedItem?.id === id ? null : state.selectedItem,
    })),

  selectItem: (item) => set({ selectedItem: item }),

  setItemsLoading: (loading) => set({ isLoadingItems: loading }),

  setItemsError: (error) => set({ itemsError: error }),

  clearItemsError: () => set({ itemsError: null }),
});