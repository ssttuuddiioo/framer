# SKILLS.md — Framer Component & Pattern Reference

Reusable patterns, component skeletons, and code snippets. Use these as starting points.

---

## Drop Zone

Handles both drag-and-drop and click-to-browse. Filters by accepted types before adding to store.

```jsx
// components/DropZone.jsx
import { useCallback, useState } from 'react'
import { useFramerStore } from '../store/useFramerStore'

const ACCEPTED = ['.jpg', '.jpeg', '.png', '.mp4']

export function DropZone() {
  const [dragging, setDragging] = useState(false)
  const addFiles = useFramerStore(s => s.addFiles)

  const processDropped = useCallback(async (rawPaths) => {
    const valid = rawPaths.filter(p =>
      ACCEPTED.some(ext => p.toLowerCase().endsWith(ext))
    )
    if (!valid.length) return

    // Get metadata for each file
    const filesWithMeta = await Promise.all(valid.map(async (filePath) => {
      const meta = await window.framer.getMetadata(filePath)
      const name = filePath.split('/').pop()
      const ext = '.' + name.split('.').pop().toLowerCase()
      return {
        id: crypto.randomUUID(),
        path: filePath,
        name,
        ext,
        type: meta.type,
        width: meta.width,
        height: meta.height,
        size: meta.size,
        status: 'idle',
        outputPath: null,
        progress: 0,
        error: null,
      }
    }))

    addFiles(filesWithMeta)
  }, [addFiles])

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    setDragging(false)
    const paths = Array.from(e.dataTransfer.files).map(f => f.path)
    processDropped(paths)
  }, [processDropped])

  const handleClick = useCallback(async () => {
    const paths = await window.framer.openFiles()
    if (paths?.length) processDropped(paths)
  }, [processDropped])

  return (
    <div
      onDrop={handleDrop}
      onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onClick={handleClick}
      className={`
        border border-dashed cursor-pointer transition-colors duration-100
        flex flex-col items-center justify-center gap-2 p-6
        ${dragging ? 'border-bright text-bright' : 'border-border text-dim'}
      `}
    >
      <span className="label">DROP FILES</span>
      <span className="label">OR CLICK TO BROWSE</span>
      <span className="text-[9px] text-dim mt-2">JPG · PNG · MP4</span>
    </div>
  )
}
```

---

## Border Input

Single side input with keyboard increment support.

```jsx
// Inside BorderControls.jsx
function BorderInput({ label, side, value, onChange }) {
  const handleKeyDown = (e) => {
    const step = e.shiftKey ? 10 : e.metaKey ? 100 : 1
    if (e.key === 'ArrowUp') { e.preventDefault(); onChange(side, value + step) }
    if (e.key === 'ArrowDown') { e.preventDefault(); onChange(side, Math.max(0, value - step)) }
  }

  return (
    <div className="flex flex-col gap-1">
      <span className="label">{label}</span>
      <input
        type="number"
        min="0"
        max="2000"
        value={value}
        onChange={(e) => onChange(side, e.target.value)}
        onKeyDown={handleKeyDown}
        className="input-field w-full text-right"
      />
    </div>
  )
}
```

---

## Color Picker

Native input styled to fit the aesthetic, with hex display and quick swatches.

```jsx
// components/ColorPicker.jsx
import { useFramerStore } from '../store/useFramerStore'

const SWATCHES = [
  { label: 'WHITE', hex: '#ffffff' },
  { label: 'WARM', hex: '#f5f0e8' },
  { label: 'GRAY', hex: '#d4cfc9' },
  { label: 'BLACK', hex: '#000000' },
]

export function ColorPicker() {
  const { color, setColor } = useFramerStore()

  return (
    <div className="flex flex-col gap-3">
      <span className="label">FILL COLOR</span>

      {/* Swatches */}
      <div className="flex gap-1">
        {SWATCHES.map(s => (
          <button
            key={s.hex}
            onClick={() => setColor(s.hex)}
            title={s.label}
            className={`w-7 h-7 border transition-colors ${
              color.hex === s.hex ? 'border-bright' : 'border-border hover:border-dim'
            }`}
            style={{ background: s.hex }}
          />
        ))}
      </div>

      {/* Native color input + hex display */}
      <div className="flex items-center gap-2">
        <div className="relative w-8 h-8 border border-border overflow-hidden">
          <div className="w-full h-full" style={{ background: color.hex }} />
          <input
            type="color"
            value={color.hex}
            onChange={(e) => setColor(e.target.value)}
            className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
          />
        </div>
        <input
          type="text"
          value={color.hex}
          onChange={(e) => {
            if (/^#[0-9a-fA-F]{6}$/.test(e.target.value)) setColor(e.target.value)
          }}
          className="input-field flex-1 uppercase"
          maxLength={7}
        />
      </div>
    </div>
  )
}
```

---

## File List Item

```jsx
// Inside FileList.jsx
function FileItem({ file, isSelected, onSelect, onRemove }) {
  const statusColor = {
    idle: 'text-dim',
    processing: 'text-accent',
    done: 'text-bright',
    error: 'text-red-400',
  }[file.status]

  return (
    <div
      onClick={() => onSelect(file.id)}
      className={`
        flex items-center gap-2 px-3 py-2 cursor-pointer transition-colors
        border-b border-border
        ${isSelected ? 'bg-border' : 'hover:bg-ink'}
      `}
    >
      {/* Type badge */}
      <span className="label w-8 shrink-0">{file.ext.replace('.', '').toUpperCase()}</span>

      {/* Name */}
      <span className="flex-1 text-bright text-[11px] truncate">{file.name}</span>

      {/* Status / dimensions */}
      <span className={`label shrink-0 ${statusColor}`}>
        {file.status === 'processing' && file.type === 'video'
          ? `${file.progress}%`
          : file.status === 'done'
          ? '✓'
          : `${file.width}×${file.height}`
        }
      </span>

      {/* Remove */}
      <button
        onClick={(e) => { e.stopPropagation(); onRemove(file.id) }}
        className="text-dim hover:text-bright transition-colors ml-1 leading-none"
      >
        ×
      </button>
    </div>
  )
}
```

---

## Preview Component

CSS-based border preview — no Sharp involved.

```jsx
// components/Preview.jsx
import { useFramerStore } from '../store/useFramerStore'

export function Preview() {
  const border = useFramerStore(s => s.border)
  const color = useFramerStore(s => s.color)
  const getSelected = useFramerStore(s => s.getSelected)
  const file = getSelected()

  if (!file) {
    return (
      <div className="flex-1 flex items-center justify-center text-dim label">
        NO FILE SELECTED
      </div>
    )
  }

  const outW = file.width + border.left + border.right
  const outH = file.height + border.top + border.bottom

  return (
    <div className="flex-1 flex flex-col">
      {/* Dimensions readout */}
      <div className="px-4 py-2 border-b border-border flex gap-4">
        <span className="label">IN <span className="text-mid">{file.width}×{file.height}</span></span>
        <span className="label">→</span>
        <span className="label">OUT <span className="text-bright">{outW}×{outH}</span></span>
      </div>

      {/* Canvas area */}
      <div className="flex-1 flex items-center justify-center overflow-hidden p-8">
        <div
          className="max-w-full max-h-full"
          style={{
            background: color.hex,
            padding: `${border.top}px ${border.right}px ${border.bottom}px ${border.left}px`,
            // Scale down for display — this is preview only
            transform: 'scale(var(--preview-scale, 1))',
            transformOrigin: 'center center',
          }}
        >
          {file.type === 'image' ? (
            <img
              src={`file://${file.path}`}
              style={{ display: 'block', maxWidth: '100%' }}
              draggable={false}
            />
          ) : (
            <video
              src={`file://${file.path}`}
              style={{ display: 'block', maxWidth: '100%' }}
              muted
              loop
              autoPlay
            />
          )}
        </div>
      </div>
    </div>
  )
}
```

> **Note:** The preview scaling approach above is simplified. For a production-quality preview that correctly constrains to the container, use `usePreview.js` to calculate the actual scale factor based on container dimensions vs output dimensions. See `usePreview` hook below.

---

## usePreview Hook

Calculates the CSS scale factor to fit the framed output within the preview container.

```js
// hooks/usePreview.js
import { useRef, useState, useEffect } from 'react'

export function usePreview(file, border) {
  const containerRef = useRef(null)
  const [scale, setScale] = useState(1)

  useEffect(() => {
    if (!file || !containerRef.current) return

    const observer = new ResizeObserver(([entry]) => {
      const { width: cw, height: ch } = entry.contentRect
      const outW = file.width + border.left + border.right
      const outH = file.height + border.top + border.bottom
      const padding = 64 // px breathing room
      const scaleX = (cw - padding) / outW
      const scaleY = (ch - padding) / outH
      setScale(Math.min(scaleX, scaleY, 1)) // never scale up
    })

    observer.observe(containerRef.current)
    return () => observer.disconnect()
  }, [file, border])

  return { containerRef, scale }
}
```

---

## useFileProcessor Hook

Orchestrates the export pipeline.

```js
// hooks/useFileProcessor.js
import { useFramerStore } from '../store/useFramerStore'
import { useEffect } from 'react'

export function useFileProcessor() {
  const store = useFramerStore()

  // Listen for video progress events
  useEffect(() => {
    const cleanup = window.framer.onVideoProgress(({ filePath, percent }) => {
      const file = store.files.find(f => f.path === filePath)
      if (file) store.updateFile(file.id, { progress: percent })
    })
    return cleanup
  }, [])

  const processFile = async (file) => {
    const { border, color } = store
    store.updateFile(file.id, { status: 'processing' })

    try {
      let result
      if (file.type === 'video') {
        result = await window.framer.processVideo({ filePath: file.path, border, color })
      } else {
        result = await window.framer.processImage({ filePath: file.path, border, color })
      }

      if (result.success) {
        store.updateFile(file.id, { status: 'done', outputPath: result.outputPath, progress: 100 })
      } else {
        store.updateFile(file.id, { status: 'error', error: result.error })
      }
    } catch (err) {
      store.updateFile(file.id, { status: 'error', error: err.message })
    }
  }

  const processSelected = async () => {
    const file = store.getSelected()
    if (file) await processFile(file)
  }

  const processAll = async () => {
    store.setProcessing(true)
    for (const file of store.files) {
      if (file.status !== 'done') await processFile(file)
    }
    store.setProcessing(false)
  }

  return { processSelected, processAll }
}
```

---

## App Layout Shell

Three-column layout with correct flex behavior.

```jsx
// App.jsx
export function App() {
  return (
    <div className="flex h-screen w-screen bg-void overflow-hidden">
      {/* Left panel — file list */}
      <div className="w-60 flex flex-col panel shrink-0">
        <Header />
        <DropZone />
        <FileList />
      </div>

      {/* Center — preview */}
      <div className="flex-1 flex flex-col min-w-0">
        <Preview />
      </div>

      {/* Right panel — controls */}
      <div className="w-72 flex flex-col panel border-l border-r-0 shrink-0">
        <BorderControls />
        <div className="divider" />
        <ColorPicker />
        <div className="divider" />
        <ExportButton />
        <StatusBar />
      </div>
    </div>
  )
}
```

---

## Keyboard Shortcuts

Register in `App.jsx` via `useEffect`.

```js
useEffect(() => {
  const handler = (e) => {
    if (e.metaKey && e.key === 'o') { e.preventDefault(); /* open files */ }
    if (e.metaKey && e.key === 'e' && !e.shiftKey) { e.preventDefault(); /* export selected */ }
    if (e.metaKey && e.shiftKey && e.key === 'E') { e.preventDefault(); /* export all */ }
    if (e.key === 'Delete' || e.key === 'Backspace') { /* remove selected */ }
    if (e.key === 'ArrowDown') { /* next file */ }
    if (e.key === 'ArrowUp') { /* prev file */ }
  }
  window.addEventListener('keydown', handler)
  return () => window.removeEventListener('keydown', handler)
}, [])
```
