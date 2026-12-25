"use client";

import { create } from "zustand";

interface UiState {
  sidebarCollapsed: boolean;
  mobileSidebarOpen: boolean;
  inspectorOpen: boolean;
  selectedMemoryId: string | null;
  copilotOpen: boolean;
  commandOpen: boolean;
  createMemoryOpen: boolean;
  activeProjectId: string; // "all" or project uuid
  toggleSidebar: () => void;
  setMobileSidebarOpen: (open: boolean) => void;
  setInspectorOpen: (open: boolean) => void;
  selectMemory: (id: string | null) => void;
  setCopilotOpen: (open: boolean) => void;
  setCommandOpen: (open: boolean) => void;
  setCreateMemoryOpen: (open: boolean) => void;
  setActiveProjectId: (projectId: string) => void;
}

export const useUiStore = create<UiState>((set) => ({
  sidebarCollapsed: false,
  mobileSidebarOpen: false,
  inspectorOpen: true,
  selectedMemoryId: null,
  copilotOpen: false,
  commandOpen: false,
  createMemoryOpen: false,
  activeProjectId: "all",
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setMobileSidebarOpen: (open) => set({ mobileSidebarOpen: open }),
  setInspectorOpen: (open) => set({ inspectorOpen: open }),
  selectMemory: (id) =>
    set({
      selectedMemoryId: id,
      inspectorOpen: id !== null,
    }),
  setCopilotOpen: (open) => set({ copilotOpen: open }),
  setCommandOpen: (open) => set({ commandOpen: open }),
  setCreateMemoryOpen: (open) => set({ createMemoryOpen: open }),
  setActiveProjectId: (activeProjectId) => set({ activeProjectId }),
}));
