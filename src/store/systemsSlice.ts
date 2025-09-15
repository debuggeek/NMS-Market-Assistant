import { StateCreator } from 'zustand';
import type { System } from '../types/system';

export interface SystemsState {
  systems: System[];
  selectedSystem: System | null;
  isLoadingSystems: boolean;
  systemsError: string | null;
}

export interface SystemsActions {
  setSystems: (_systems: System[]) => void;
  addSystem: (_system: System) => void;
  updateSystem: (_id: string, _updates: Partial<System>) => void;
  deleteSystem: (_id: string) => void;
  selectSystem: (_system: System | null) => void;
  setSystemsLoading: (_loading: boolean) => void;
  setSystemsError: (_error: string | null) => void;
  clearSystemsError: () => void;
}

export const systemsSlice: StateCreator<
  SystemsState & SystemsActions,
  [],
  [],
  SystemsState & SystemsActions
> = (set) => ({
  // State
  systems: [],
  selectedSystem: null,
  isLoadingSystems: false,
  systemsError: null,

  // Actions
  setSystems: (systems) => set({ systems }),

  addSystem: (system) =>
    set((state) => ({
      systems: [...state.systems, system],
    })),

  updateSystem: (id, updates) =>
    set((state) => ({
      systems: state.systems.map((system) =>
        system.id === id ? { ...system, ...updates } : system
      ),
      selectedSystem:
        state.selectedSystem?.id === id
          ? { ...state.selectedSystem, ...updates }
          : state.selectedSystem,
    })),

  deleteSystem: (id) =>
    set((state) => ({
      systems: state.systems.filter((system) => system.id !== id),
      selectedSystem: state.selectedSystem?.id === id ? null : state.selectedSystem,
    })),

  selectSystem: (system) => set({ selectedSystem: system }),

  setSystemsLoading: (loading) => set({ isLoadingSystems: loading }),

  setSystemsError: (error) => set({ systemsError: error }),

  clearSystemsError: () => set({ systemsError: null }),
});