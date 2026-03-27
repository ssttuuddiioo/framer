# CLAUDE.md — Framer

This is the primary context file for Claude Code. Read this before writing any code.

---

## What This App Is

**Framer** is a minimal desktop application for adding borders/whitespace to image and video files without recompressing them. Think of it as a lossless photo/video matting tool — the creative equivalent of putting a physical mat around a print before framing it.

The user drops in JPG, PNG, or MP4 files, sets a border size and color, previews the result, and exports. The output is a new file (`filename_framed.ext`) — the original is never touched.

---

## Stack

| Layer | Technology |
|---|---|
| Desktop shell | Electron 28 |
| UI framework | React 18 |
| State | Zustand |
| Styling | Tailwind CSS + IBM Plex Mono |
| Image processing | Sharp (libvips) — main process only |
| Video processing | fluent-ffmpeg + @ffmpeg-installer/ffmpeg |
| Bundler | Vite (renderer only) |
| Build | electron-builder |
| Platform target | macOS Apple Silicon (arm64) |

---

## Project Structure

```
framer/
├── CLAUDE.md               ← you are here
├── BEST_PRACTICES.md       ← read before writing any code
├── PHASES.md               ← build order and milestones
├── SKILLS.md               ← component and pattern reference
├── package.json            ← root Electron package
├── main/
│   └── index.js            ← Electron main process (Sharp + ffmpeg live here)
├── preload/
│   └── index.js            ← contextBridge IPC definitions
└── renderer/
    ├── package.json        ← React/Vite/Tailwind deps
    ├── vite.config.js
    ├── tailwind.config.js
    ├── postcss.config.js
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        ├── store/
        │   └── useFramerStore.js
        ├── hooks/
        │   ├── useDropZone.js
        │   ├── useFileProcessor.js
        │   └── usePreview.js
        └── components/
            ├── DropZone.jsx
            ├── FileList.jsx
            ├── Preview.jsx
            ├── BorderControls.jsx
            ├── ColorPicker.jsx
            ├── ExportButton.jsx
            └── StatusBar.jsx
```

---

## IPC Bridge (window.framer)

All file system and processing operations go through the preload bridge. Never import Node modules directly in renderer components.

```js
window.framer.getMetadata(filePath)        // → { width, height, format, size, type }
window.framer.processImage({ filePath, border, color })   // → { success, outputPath }
window.framer.processVideo({ filePath, border, color })   // → { success, outputPath }
window.framer.openFiles()                  // → string[] of file paths
window.framer.revealFile(filePath)         // → opens Finder
window.framer.onVideoProgress(callback)    // → cleanup fn, fires { filePath, percent }
```

---

## Data Shapes

```js
// File object (in Zustand store)
{
  id: string,           // crypto.randomUUID()
  path: string,         // absolute path
  name: string,         // filename with ext
  ext: string,          // .jpg | .png | .mp4
  type: 'image' | 'video',
  width: number,
  height: number,
  size: number,         // bytes
  status: 'idle' | 'processing' | 'done' | 'error',
  outputPath: string | null,
  progress: number,     // 0–100, for video
  error: string | null,
}

// Border object
{
  top: number,    // pixels
  right: number,
  bottom: number,
  left: number,
  linked: boolean,  // uniform mode — all sides move together
}

// Color object
{
  r: number,   // 0–255
  g: number,
  b: number,
  hex: string, // '#ffffff'
}
```

---

## Processing Rules

### Images (Sharp — main process)
- JPG: `.extend()` → `.jpeg({ quality: 100, mozjpeg: false })` → `.withMetadata()`
- PNG: `.extend()` → `.png({ compressionLevel: 0 })` → `.withMetadata()`
- Sharp must ONLY run in `main/index.js` — never in the renderer

### Video (ffmpeg — main process)
- Use `pad` filter: `pad=iw+${left+right}:ih+${top+bottom}:${left}:${top}:color=${hex}`
- Audio: `-c:a copy` (never re-encode audio)
- Video: ffmpeg must re-encode to apply the pad filter — use libx264 at high quality (`-crf 18`)
- Progress events: send via `event.sender.send('video-progress', { filePath, percent })`

### Output naming
- Always: `{original_name}_framed{.ext}`
- Saved in same directory as source file
- Never overwrite source

---

## Design System

**Aesthetic:** brutalist, monospace, stark. No gradients, no shadows, no rounded corners (except maybe the preview canvas area). Think darkroom, not consumer app.

**Palette:**
```
--void:   #0a0a0a   (app background)
--ink:    #111111   (panel backgrounds)
--border: #222222   (all borders/dividers)
--dim:    #444444   (inactive labels)
--mid:    #888888   (secondary text)
--bright: #cccccc   (primary text)
--white:  #f5f5f5   (active/hover states)
--accent: #e8e0d0   (warm highlight — use sparingly)
```

**Typography:** IBM Plex Mono exclusively. Weights: 300, 400, 500.
- Labels: 9px, uppercase, letter-spacing: 0.1em, color: dim
- Values: 11px, color: bright
- Headings: 11px, uppercase, tracking-widest

**Layout:** Three-column
1. Left panel (240px) — file list + drop zone
2. Center (flex) — preview canvas
3. Right panel (280px) — border controls + color + export

---

## Key Constraints

- Sharp runs ONLY in main process (it's a native module — Electron renderer can't use it)
- ffmpeg binary path must be set via `ffmpegInstaller.path` before any ffmpeg calls
- `contextIsolation: true` and `nodeIntegration: false` — always
- Preview is CSS/canvas only — never use Sharp for preview generation
- Always pass `withMetadata()` to preserve EXIF/ICC profiles on export
- Never mutate the source file
