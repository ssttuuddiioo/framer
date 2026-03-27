import { create } from 'zustand'

function hexToColor(hex) {
  const h = hex.replace('#', '').slice(0, 6)
  if (h.length !== 6) return { r: 255, g: 255, b: 255, hex: '#ffffff' }
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
    hex: `#${h}`.toLowerCase(),
  }
}

const defaultBorder = {
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
  linked: false,
}

const defaultColor = hexToColor('#ffffff')

export const useFramerStore = create((set, get) => ({
  files: [],
  selectedId: null,
  border: { ...defaultBorder },
  color: { ...defaultColor },
  processing: false,
  canvasBg: '#141414',
  sidebarOpen: true,
  mode: 'border', // 'border' | 'crop'
  crop: { x: 0, y: 0, width: 0, height: 0 },
  rotation: 0,

  addFiles: (incoming) =>
    set((state) => {
      const existingPaths = new Set(state.files.map((f) => f.path))
      const unique = incoming.filter((f) => !existingPaths.has(f.path))
      if (!unique.length) return state
      const selectedId =
        state.selectedId && state.files.some((f) => f.id === state.selectedId)
          ? state.selectedId
          : unique[0].id
      return { files: [...state.files, ...unique], selectedId }
    }),

  removeFile: (id) =>
    set((state) => {
      const idx = state.files.findIndex((f) => f.id === id)
      if (idx === -1) return state
      const next = state.files.filter((f) => f.id !== id)
      let selectedId = state.selectedId
      if (selectedId === id) {
        const at = next[idx]
        const before = next[idx - 1]
        selectedId = at?.id ?? before?.id ?? null
      }
      return { files: next, selectedId }
    }),

  clearFiles: () => set({ files: [], selectedId: null }),

  setSelected: (id) => set({ selectedId: id }),

  updateFile: (id, patch) =>
    set((state) => ({
      files: state.files.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    })),

  setBorder: (patch) =>
    set((state) => ({ border: { ...state.border, ...patch } })),

  setColor: (hex) => set({ color: hexToColor(hex) }),

  setProcessing: (processing) => set({ processing }),

  setCanvasBg: (hex) => set({ canvasBg: hex }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setMode: (mode) => set({ mode }),
  setCrop: (patch) => set((state) => ({ crop: { ...state.crop, ...patch } })),
  setRotation: (rotation) => set({ rotation: Math.max(-45, Math.min(45, rotation)) }),

  getSelected: () => {
    const s = get()
    return s.files.find((f) => f.id === s.selectedId) ?? null
  },
}))
