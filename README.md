# Framer

Lossless border/whitespace tool for JPG, PNG, and MP4 files.

---

## Quick Start with Claude Code

Open this folder in Cursor or VSCode, then start a Claude Code session and say:

> "Read CLAUDE.md, PHASES.md, BEST_PRACTICES.md, and SKILLS.md. Then build Phase 0 — scaffold the project so `npm install && npm start` opens the app."

Claude Code will scaffold the full project, install dependencies, and get you to a running state. Work through PHASES.md in order.

---

## Context Files

| File | Purpose |
|---|---|
| `CLAUDE.md` | Primary context — stack, structure, data shapes, IPC bridge, design system |
| `PHASES.md` | Build order — 6 phases from scaffold to distributable |
| `BEST_PRACTICES.md` | Engineering rules — Electron architecture, Sharp/ffmpeg patterns, React conventions |
| `SKILLS.md` | Component skeletons and reusable patterns ready to drop in |

---

## What It Does

Drop JPG, PNG, or MP4 files onto the app. Set border size (per-side or uniform) and fill color. Preview updates live. Export creates `filename_framed.ext` next to the original — no recompression, original untouched.

## Stack

- Electron 28 + React 18 + Zustand
- Sharp (libvips) for images
- fluent-ffmpeg for video
- Tailwind + IBM Plex Mono
- macOS Apple Silicon target
