import { StateCreator } from 'zustand';

export interface UIState {
  theme: 'light' | 'dark';
  sidebarCollapsed: boolean;
  activeModal: string | null;
  notifications: Notification[];
  isOnline: boolean;
}

export interface Notification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message?: string;
  duration?: number; // milliseconds, 0 for persistent
  timestamp: number;
}

export interface UIActions {
  setTheme: (_theme: 'light' | 'dark') => void;
  toggleTheme: () => void;
  setSidebarCollapsed: (_collapsed: boolean) => void;
  toggleSidebar: () => void;
  openModal: (_modalId: string) => void;
  closeModal: () => void;
  addNotification: (_notification: Omit<Notification, 'id' | 'timestamp'>) => void;
  removeNotification: (_id: string) => void;
  clearNotifications: () => void;
  setOnline: (_online: boolean) => void;
}

export const uiSlice: StateCreator<
  UIState & UIActions,
  [],
  [],
  UIState & UIActions
> = (set, get) => ({
  // State
  theme: 'dark',
  sidebarCollapsed: false,
  activeModal: null,
  notifications: [],
  isOnline: true,

  // Actions
  setTheme: (theme) => {
    set({ theme });
    document.documentElement.classList.toggle('dark', theme === 'dark');
  },

  toggleTheme: () => {
    const currentTheme = get().theme;
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    get().setTheme(newTheme);
  },

  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),

  toggleSidebar: () => {
    const currentState = get().sidebarCollapsed;
    set({ sidebarCollapsed: !currentState });
  },

  openModal: (modalId) => set({ activeModal: modalId }),

  closeModal: () => set({ activeModal: null }),

  addNotification: (notification) => {
    const id = `notification-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const newNotification: Notification = {
      ...notification,
      id,
      timestamp: Date.now(),
      duration: notification.duration ?? 5000,
    };

    set((state) => ({
      notifications: [...state.notifications, newNotification],
    }));

    // Auto-remove notification after duration (if not persistent)
    if (newNotification.duration && newNotification.duration > 0) {
      setTimeout(() => {
        get().removeNotification(id);
      }, newNotification.duration);
    }
  },

  removeNotification: (id) =>
    set((state) => ({
      notifications: state.notifications.filter((n) => n.id !== id),
    })),

  clearNotifications: () => set({ notifications: [] }),

  setOnline: (online) => set({ isOnline: online }),
});