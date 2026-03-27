# BEST_PRACTICES.md — Framer

Read before writing any code. These are the rules of the project.

---

## Electron Architecture

### Main / Renderer Separation — Non-Negotiable

```
main process        → Node.js, file system, Sharp, ffmpeg, native APIs
renderer process    → React, UI only, no Node, no file system
preload script      → the ONLY bridge between the two
```

**Never** import `sharp`, `fs`, `path`, `fluent-ffmpeg`, or any Node built-in in a renderer component. If you find yourself reaching for one, it means the logic belongs in `main/index.js` behind an IPC handler.

### IPC Pattern

Always use `ipcMain.handle` / `ipcRenderer.invoke` (not the older `send`/`on` pattern) for request/response operations. Use `event.sender.send` for push events like video progress.

```js
// main/index.js
ipcMain.handle('process-image', async (_, opts) => {
  // do work
  return { success: true, outputPath }
})

// renderer component
const result = await window.framer.processImage(opts)
```

### Security Settings — Never Relax These

```js
webPreferences: {
  contextIsolation: true,   // always
  nodeIntegration: false,   // always
  preload: path.join(__dirname, '../preload/index.js'),
}
```

---

## Sharp Usage

### Always in Main Process

Sharp uses native binaries. It cannot be imported in the renderer. All Sharp calls live in `main/index.js`.

### Preserve Metadata

Always call `.withMetadata()` before `.toFile()`. This preserves EXIF (camera model, GPS, date taken), ICC color profiles, and orientation flags.

```js
// correct
await sharp(input).extend(border).jpeg({ quality: 100 }).withMetadata().toFile(output)

// wrong — strips metadata
await sharp(input).extend(border).jpeg({ quality: 100 }).toFile(output)
```

### Quality Settings

```js
// JPG — maximum quality, no mozjpeg tricks
.jpeg({ quality: 100, mozjpeg: false })

// PNG — lossless, no compression
.png({ compressionLevel: 0 })
```

### Output Naming

```js
const ext = path.extname(filePath)            // '.jpg'
const base = path.basename(filePath, ext)     // 'photo'
const dir = path.dirname(filePath)            // '/Users/pablo/Desktop'
const output = path.join(dir, `${base}_framed${ext}`)  // '/Users/pablo/Desktop/photo_framed.jpg'
```

---

## ffmpeg Usage

### Set Binary Path Immediately at App Start

```js
const ffmpegInstaller = require('@ffmpeg-installer/ffmpeg')
ffmpeg.setFfmpegPath(ffmpegInstaller.path)
```

Do this once at the top of `main/index.js`, before any ffmpeg calls.

### Pad Filter for Borders

```js
// border = { top, right, bottom, left }
// color = { r, g, b }
const hex = `0x${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`
const padFilter = `pad=iw+${left + right}:ih+${top + bottom}:${left}:${top}:color=${hex}`
```

### Audio Copy — Never Re-Encode Audio

```js
.outputOptions(['-c:a copy'])
```

### Video Quality — CRF 18 (visually lossless)

```js
.videoCodec('libx264')
.outputOptions(['-crf 18', '-preset slow', '-c:a copy'])
```

### Progress Events

```js
.on('progress', (progress) => {
  event.sender.send('video-progress', {
    filePath,
    percent: Math.round(progress.percent || 0),
  })
})
```

---

## React Patterns

### State Lives in Zustand — Not in Components

Don't use `useState` for anything that other components need to know about. File list, border values, color, processing state — all in the store.

Local `useState` is only for:
- UI-only state (hover, focus, drag-over visual)
- Input field buffer (before committing to store)

### Component Responsibilities

| Component | Does | Does Not |
|---|---|---|
| `DropZone` | Receives files, calls store | Knows about Sharp, ffmpeg |
| `Preview` | Renders CSS preview | Makes IPC calls |
| `BorderControls` | Reads/writes border in store | Knows about file formats |
| `ExportButton` | Triggers `useFileProcessor` | Contains processing logic |
| `useFileProcessor` | Orchestrates IPC calls | Contains UI state |

### No Direct IPC in Components

IPC calls go through hooks, not directly in components.

```js
// wrong — IPC in component
const handleExport = async () => {
  const result = await window.framer.processImage(opts)
}

// correct — IPC in hook
// useFileProcessor.js
export function useFileProcessor() {
  const processSelected = async () => {
    const result = await window.framer.processImage(opts)
    store.updateFile(id, { status: 'done', outputPath: result.outputPath })
  }
  return { processSelected }
}
```

### Preview — CSS Only, No Sharp

The preview is a pure CSS illusion. The image renders via `<img src="file://...">`, and the border is a CSS overlay or wrapper div with background color and padding. Sharp is never called for preview generation.

```jsx
// Preview border as CSS
<div style={{ background: color.hex, padding: `${top}px ${right}px ${bottom}px ${left}px` }}>
  <img src={`file://${file.path}`} style={{ display: 'block', width: '100%' }} />
</div>
```

---

## File Handling

### Never Mutate the Source

Output always goes to `filename_framed.ext`. Check for existing `_framed` suffix and warn the user if detected — they may be re-processing an already-processed file.

### Validate File Types Early

Only accept `.jpg`, `.jpeg`, `.png`, `.mp4` at the drop/intake stage. Reject anything else with a clear message before it enters the queue.

### Handle Large Files

Sharp streams — it doesn't load the entire file into memory. Don't read files into buffers manually. Let Sharp and ffmpeg handle their own I/O.

---

## Styling Rules

- IBM Plex Mono for everything — no exceptions
- Colors from the design token palette only — no arbitrary hex values in components
- No rounded corners on UI chrome (maybe 2px on the preview image itself, and later for vignette)
- No drop shadows
- No gradients
- Borders use `border-border` (`#222222`) — one weight, always
- Spacing: multiples of 4px
- All labels: uppercase, 9px, tracking-widest, color `dim`
- Interactive elements: hover state changes border color from `border` to `dim`

---

## Dev Workflow

```bash
# Install everything
npm install

# Start dev (Electron + Vite hot reload)
npm run dev

# Build distributable
npm run build
```

### Common Gotchas

1. **Sharp not found in renderer** — you imported it somewhere in renderer code. Move to main.
2. **ffmpeg binary not found** — `setFfmpegPath` not called before first ffmpeg use.
3. **File path issues** — on macOS, drag-and-drop gives absolute paths. Use `file://` prefix only for `<img src>` and `<video src>`, not for Sharp or ffmpeg (they take raw paths).
4. **Blank preview** — check that `file://` + absolute path is correct. Electron allows local file access by default in dev.
5. **EXIF stripped** — forgot `.withMetadata()` in Sharp pipeline.
6. **IPC not found** — method not exposed in `preload/index.js` via `contextBridge`.
