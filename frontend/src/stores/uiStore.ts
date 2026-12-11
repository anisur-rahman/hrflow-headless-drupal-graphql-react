import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ColorMode = 'light' | 'dark' | 'system';

interface UiState {
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  colorMode: ColorMode;
  toggleSidebar: () => void;
  setMobileNavOpen: (open: boolean) => void;
  setColorMode: (mode: ColorMode) => void;
}

/**
 * Client-only UI preferences. Server data lives in the Apollo cache, not
 * here, so it is never duplicated or stale.
 */
export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      mobileNavOpen: false,
      colorMode: 'system',
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
      setColorMode: (colorMode) => set({ colorMode }),
    }),
    {
      name: 'hrflow-ui',
      partialize: (s) => ({ sidebarCollapsed: s.sidebarCollapsed, colorMode: s.colorMode }),
    },
  ),
);
