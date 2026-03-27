# PHASES.md — Framer Build Plan

Ordered build phases. Complete each phase fully before moving to the next. Each phase ends with a working, runnable state.

---

## Phase 0 — Scaffold & Boot (Day 1)

**Goal:** `npm install && npm start` opens a black window with "FRAMER" in the center.

### Tasks
- [ ] Root `package.json` with Electron, Sharp, fluent-ffmpeg, @ffmpeg-installer/ffmpeg, concurrently, wait-on
- [ ] `main/index.js` — BrowserWindow with hiddenInset titlebar, loads Vite dev server in dev / dist in prod
- [ ] `preload/index.js` — contextBridge stub (all methods return null for now)
- [ ] `renderer/package.json` — React, Zustand, Vite, Tailwind, IBM Plex Mono
- [ ] `renderer/vite.config.js` — port 5173, base './'
- [ ] `renderer/tailwind.config.js` — custom tokens from CLAUDE.md design system
- [ ] `renderer/src/main.jsx` — ReactDOM.createRoot
- [ ] `renderer/src/App.jsx` — three-column layout shell, static
- [ ] `renderer/src/index.css` — Tailwind base + component classes from design system

### Acceptance
- App opens, three columns visible, no console errors
- Hot reload works (`npm run dev`)

---

## Phase 1 — File Intake (Day 1–2)

**Goal:** Drag files onto the app, see them in the file list with metadata.

### Tasks
- [ ] `useFramerStore.js` — full Zustand store (files, border, color, processing state)
- [ ] `DropZone.jsx` — drag-and-drop area, also triggers `window.framer.openFiles()`
  - Accept: .jpg, .jpeg, .png, .mp4
  - Reject others with a brief error flash
  - Visual: dashed border animates on drag-over
- [ ] `main/index.js` — implement `get-metadata` IPC handler (Sharp for images, ffprobe for video)
- [ ] `preload/index.js` — expose `getMetadata`, `openFiles`
- [ ] `FileList.jsx` — list of ingested files
  - Shows: filename, dimensions, file size, type badge (JPG / PNG / MP4)
  - Selected state highlighted
  - Remove button per file (×)
  - Clear all button

### Acceptance
- Drop 3 JPGs and 1 MP4 → all appear in list with correct dimensions and size
- Click to select, click × to remove
- Duplicate drops ignored

---

## Phase 2 — Preview (Day 2)

**Goal:** Selected file renders in the center canvas with live border preview.

### Tasks
- [ ] `Preview.jsx` — center canvas component
  - Image preview: use `<img>` with `src={`file://${file.path}`}` — no Sharp needed
  - Video preview: use `<video>` with same src pattern
  - Scale to fit container with padding, centered
  - Overlay: render a CSS border around the image representing the current border values + color
  - Show output dimensions (original + border) as overlay text
- [ ] `usePreview.js` — hook that computes scale factor and border overlay dimensions
- [ ] Connect store: border changes → preview updates in real time

### Acceptance
- Select a file → it appears centered in canvas
- Change border values → colored frame appears around image in real time
- Output dimensions update: "3024 × 4032 → 3184 × 4192"
- Works for both image and video files

---

## Phase 3 — Border Controls (Day 2–3)

**Goal:** Full border control panel on the right side.

### Tasks
- [ ] `BorderControls.jsx`
  - Four individual inputs: TOP / RIGHT / BOTTOM / LEFT (pixel values)
  - Link toggle button — when linked, all sides move together
  - Visual: minimal number inputs, no spinners, just raw values
  - Keyboard: up/down arrows increment/decrement by 1 (shift = 10, cmd = 100)
- [ ] `ColorPicker.jsx`
  - Native `<input type="color">` styled to match aesthetic
  - Hex value display + editable hex input
  - Quick swatches: white (#ffffff), black (#000000), warm white (#f5f0e8), warm gray (#d4cfc9)
- [ ] Presets row: UNIFORM / SQUARE / CINEMATIC
  - UNIFORM: 80px all sides
  - SQUARE: calculates padding to make image square
  - CINEMATIC: calculates 2.35:1 letterbox bars (top/bottom only)
- [ ] Connect all to Zustand store

### Acceptance
- All four sides independently adjustable
- Link mode: changing one changes all
- SQUARE preset on a portrait image adds side padding to make it square
- Color changes reflect immediately in preview

---

## Phase 4 — Export (Day 3)

**Goal:** Export single file or batch, status feedback, reveal in Finder.

### Tasks
- [ ] `main/index.js` — implement `process-image` and `process-video` IPC handlers
  - Image: Sharp pipeline per CLAUDE.md processing rules
  - Video: ffmpeg pad filter per CLAUDE.md processing rules
  - Video: emit progress events during processing
- [ ] `preload/index.js` — expose `processImage`, `processVideo`, `revealFile`, `onVideoProgress`
- [ ] `useFileProcessor.js` — hook that drives export logic
  - Single file: process selected file
  - Batch: process all files in queue sequentially
  - Updates file status in store: idle → processing → done / error
- [ ] `ExportButton.jsx`
  - "EXPORT SELECTED" and "EXPORT ALL (n)" buttons
  - Disabled state while processing
  - Shows per-file progress for video (0–100%)
- [ ] `StatusBar.jsx` — bottom bar
  - Shows: current operation, success count, error messages
  - "REVEAL" button appears after successful export → opens Finder

### Acceptance
- Export a JPG → `filename_framed.jpg` appears next to original
- Export a PNG → lossless, pixel dimensions match original + border
- Export an MP4 → `filename_framed.mp4` with black/white/colored bars
- Batch export 5 files → all export sequentially with status updates
- Reveal in Finder works

---

## Phase 5 — Polish & Edge Cases (Day 3–4)

**Goal:** Production-quality feel. Handles weird inputs gracefully.

### Tasks
- [ ] Empty state — no files: large centered drop zone with instructions
- [ ] Error states — file read error, write permission error, disk full
- [ ] Very large files — Sharp streams correctly, UI doesn't freeze
- [ ] Already-processed files — detect `_framed` suffix, warn user
- [ ] Window resize — preview scales correctly at any window size
- [ ] Keyboard shortcuts:
  - `Cmd+O` → open file dialog
  - `Cmd+E` → export selected
  - `Cmd+Shift+E` → export all
  - `Delete` → remove selected file from list
  - Arrow keys → navigate file list
- [ ] Title bar — shows app name "FRAMER" in the traffic light inset area

### Acceptance
- Drop a corrupt file → error message, other files unaffected
- Resize window → everything reflows cleanly
- All keyboard shortcuts work

---

## Phase 6 — Build & Distribution (Day 4)

**Goal:** Distributable `.dmg` for macOS Apple Silicon.

### Tasks
- [ ] `electron-builder` config in root `package.json`
  - target: dmg, arch: arm64
  - bundle ffmpeg binary from `@ffmpeg-installer/darwin-arm64`
  - app icon (use a placeholder if no icon yet)
- [ ] Test packaged build — run `npm run build`, open `.dmg`, install, verify processing works
- [ ] Verify Sharp prebuilt binary is included correctly for arm64

### Acceptance
- `.dmg` opens, app installs to `/Applications`
- Full export flow works in packaged app (not just dev mode)
- No "developer cannot be verified" blocking issues (or documented how to bypass)

---

## Future Phases (Not Now)

| Phase | Feature |
|---|---|
| v1.1 | TIFF support (Sharp handles natively) |
| v1.2 | RAW support (libraw pre-processor → Sharp) |
| v1.3 | Rotation in 90° increments (lossless with Sharp) |
| v2.0 | Round corner vignetting (Sharp SVG composite mask) |
| v2.0 | Background fill patterns (not just solid color) |
| v2.1 | Preset saving/loading (JSON file in app data) |
| v3.0 | MP4 expanded (trim, rotate — ffmpeg) |
| v3.0 | Batch rename on export |
