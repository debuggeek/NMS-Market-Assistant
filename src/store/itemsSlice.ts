import { StateCreator } from 'zustand';
import type { Item } from '../types/item';

export interface ItemsState {
  items: Item[];
  selectedItem: Item | null;
  isLoadingItems: boolean;
  itemsError: string | null;
}

export interface ItemsActions {
  setItems: (items: Item[]) => void;
  addItem: (item: Item) => void;
  updateItem: (id: string, updates: Partial<Item>) => void;
  deleteItem: (id: string) => void;
  selectItem: (item: Item | null) => void;
  setItemsLoading: (loading: boolean) => void;
  setItemsError: (error: string | null) => void;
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