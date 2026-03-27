import { useCallback, useEffect, useRef, useState } from 'react'
import { DropZone } from './components/DropZone.jsx'
import { FileList } from './components/FileList.jsx'
import { Preview } from './components/Preview.jsx'
import { BorderControls } from './components/BorderControls.jsx'
import { ColorPicker } from './components/ColorPicker.jsx'
import { ExportButton } from './components/ExportButton.jsx'
import { StatusBar } from './components/StatusBar.jsx'
import { RotationSlider } from './components/RotationSlider.jsx'
import { useDropZone } from './hooks/useDropZone'
import { useFileProcessor } from './hooks/useFileProcessor'
import { useFramerStore } from './store/useFramerStore'

const CANVAS_BG_SWATCHES = [
  { label: 'DARK', hex: '#141414' },
  { label: 'MID', hex: '#808080' },
  { label: 'LIGHT', hex: '#f5f5f5' },
]

export function App() {
  const [dragging, setDragging] = useState(false)
  const dragDepth = useRef(0)
  const { ingestPaths } = useDropZone()

  const { processSelected, processAll } = useFileProcessor()

  const canvasBg = useFramerStore((s) => s.canvasBg)
  const setCanvasBg = useFramerStore((s) => s.setCanvasBg)
  const sidebarOpen = useFramerStore((s) => s.sidebarOpen)
  const toggleSidebar = useFramerStore((s) => s.toggleSidebar)
  const mode = useFramerStore((s) => s.mode)

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e) => {
      const target = e.target
      const isInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA'

      // Cmd+O → open files
      if (e.metaKey && e.key === 'o') {
        e.preventDefault()
        window.framer.openFiles().then((paths) => {
          if (paths?.length) ingestPaths(paths)
        })
        return
      }

      // Cmd+E → export selected
      if (e.metaKey && e.key === 'e' && !e.shiftKey) {
        e.preventDefault()
        processSelected()
        return
      }

      // Cmd+Shift+E → export all
      if (e.metaKey && e.shiftKey && e.key === 'E') {
        e.preventDefault()
        processAll()
        return
      }

      // Don't handle the rest if user is in an input field
      if (isInput) return

      const store = useFramerStore.getState()

      // Delete/Backspace → remove selected
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (store.selectedId) store.removeFile(store.selectedId)
        return
      }

      // Arrow keys → navigate file list
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        const { files, selectedId, setSelected } = store
        if (!files.length) return
        const idx = files.findIndex((f) => f.id === selectedId)
        const next = e.key === 'ArrowDown'
          ? Math.min(idx + 1, files.length - 1)
          : Math.max(idx - 1, 0)
        setSelected(files[next].id)
        return
      }

      // S → toggle sidebar
      if (e.key === 's') {
        store.toggleSidebar()
        return
      }

      // B → border mode
      if (e.key === 'b') {
        store.setMode('border')
        return
      }

      // C → crop mode
      if (e.key === 'c') {
        store.setMode('crop')
        return
      }
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [ingestPaths, processSelected, processAll])

  const onDragEnter = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    dragDepth.current += 1
    setDragging(true)
  }, [])

  const onDragLeave = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    dragDepth.current -= 1
    if (dragDepth.current <= 0) {
      dragDepth.current = 0
      setDragging(false)
    }
  }, [])

  const onDragOver = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
  }, [])

  const onDrop = useCallback(
    (e) => {
      e.preventDefault()
      e.stopPropagation()
      dragDepth.current = 0
      setDragging(false)
      const paths = Array.from(e.dataTransfer.files)
        .map((f) => window.framer.getPathForFile(f))
        .filter(Boolean)
      ingestPaths(paths)
    },
    [ingestPaths]
  )

  return (
    <div
      className="flex flex-col h-screen w-screen bg-void overflow-hidden relative"
      onDragEnter={onDragEnter}
      onDragLeave={onDragLeave}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      {/* Title bar */}
      <div
        className="h-9 shrink-0 border-b border-border flex items-center justify-between px-3"
        style={{ WebkitAppRegion: 'drag' }}
      >
        <div className="flex items-center gap-4" style={{ marginLeft: 70 }}>
          <h1 className="text-[11px] font-medium uppercase tracking-[0.2em] text-bright">
            Framer
          </h1>
        </div>

        {/* Right side: canvas bg swatches + sidebar toggle */}
        <div className="flex items-center gap-2" style={{ WebkitAppRegion: 'no-drag' }}>
          {/* Canvas background swatches */}
          <div className="flex items-center gap-1">
            <span className="label mr-1">BG</span>
            {CANVAS_BG_SWATCHES.map((s) => (
              <button
                key={s.hex}
                onClick={() => setCanvasBg(s.hex)}
                title={s.label}
                className={`w-4 h-4 border transition-colors ${
                  canvasBg === s.hex ? 'border-bright' : 'border-border hover:border-dim'
                }`}
                style={{ background: s.hex }}
              />
            ))}
            <div className="relative w-4 h-4 border border-border overflow-hidden ml-0.5">
              <div className="w-full h-full" style={{ background: canvasBg }} />
              <input
                type="color"
                value={canvasBg}
                onChange={(e) => setCanvasBg(e.target.value)}
                className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
              />
            </div>
          </div>

          <div className="w-px h-4 bg-border mx-1" />

          {/* Sidebar toggle */}
          <button
            onClick={toggleSidebar}
            className="label text-dim hover:text-bright transition-colors"
            title="Toggle sidebar (S)"
          >
            {sidebarOpen ? '⊟' : '⊞'}
          </button>
        </div>
      </div>

      {dragging && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-void/80 border-2 border-dashed border-bright pointer-events-none">
          <span className="text-[11px] uppercase tracking-[0.2em] text-bright">
            Drop files anywhere
          </span>
        </div>
      )}

      <div className="flex flex-1 min-h-0">
        {/* Left panel — file list */}
        <div className="w-[240px] shrink-0 flex flex-col panel min-h-0">
          <header className="px-3 py-2 border-b border-border shrink-0">
            <p className="label">Files</p>
          </header>
          <DropZone />
          <FileList />
        </div>

        {/* Center — preview */}
        <main className="flex-1 flex flex-col min-w-0 border-r border-border">
          <Preview />
        </main>

        {/* Right panel — controls */}
        <aside
          className={`shrink-0 flex flex-col bg-ink overflow-hidden transition-all duration-200 ${
            sidebarOpen ? 'w-[280px]' : 'w-0'
          }`}
        >
          <div className="w-[280px] flex flex-col min-h-0 flex-1">
            <div className="px-4 py-3 border-b border-border shrink-0">
              <p className="label">Controls</p>
            </div>
            <div className="flex-1 flex flex-col gap-4 p-4 overflow-y-auto">
              {/* Mode indicator */}
              <div className="flex gap-1">
                <span className={`label px-2 py-1 border transition-colors ${mode === 'border' ? 'border-bright text-bright' : 'border-border text-dim'}`}>
                  B BORDER
                </span>
                <span className={`label px-2 py-1 border transition-colors ${mode === 'crop' ? 'border-bright text-bright' : 'border-border text-dim'}`}>
                  C CROP
                </span>
              </div>
              <BorderControls />
              <div className="divider" />
              <ColorPicker />
              {mode === 'crop' && (
                <>
                  <div className="divider" />
                  <RotationSlider />
                </>
              )}
              <div className="divider" />
              <ExportButton />
            </div>
            <StatusBar />
          </div>
        </aside>
      </div>
    </div>
  )
}
