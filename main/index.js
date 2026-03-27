const { app, BrowserWindow, ipcMain, dialog, protocol, net, shell } = require('electron')
const path = require('path')
const fs = require('fs')
const url = require('url')
const util = require('util')
const sharp = require('sharp')
const ffmpeg = require('fluent-ffmpeg')
const ffmpegInstaller = require('@ffmpeg-installer/ffmpeg')
const ffprobeInstaller = require('@ffprobe-installer/ffprobe')

ffmpeg.setFfmpegPath(ffmpegInstaller.path)
ffmpeg.setFfprobePath(ffprobeInstaller.path)

const ffprobeAsync = util.promisify(ffmpeg.ffprobe)

const isDev = process.env.NODE_ENV === 'development'

/** @type {import('electron').BrowserWindow | null} */
let mainWindow = null

const VIDEO_EXT = new Set(['.mp4'])
const IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png'])

function extnameLower(p) {
  const base = path.basename(p)
  const dot = base.lastIndexOf('.')
  if (dot < 0) return ''
  return base.slice(dot).toLowerCase()
}

async function getImageMetadata(filePath) {
  const stat = await fs.promises.stat(filePath)
  const meta = await sharp(filePath).metadata()
  return {
    width: meta.width ?? 0,
    height: meta.height ?? 0,
    format: meta.format ?? 'unknown',
    size: stat.size,
    type: 'image',
  }
}

async function getVideoMetadata(filePath) {
  const stat = await fs.promises.stat(filePath)
  const data = await ffprobeAsync(filePath)
  const vstream = data.streams.find((s) => s.codec_type === 'video')
  if (!vstream) {
    throw new Error('No video stream')
  }
  return {
    width: vstream.width ?? 0,
    height: vstream.height ?? 0,
    format: data.format?.format_name ?? 'mp4',
    size: stat.size,
    type: 'video',
  }
}

function registerIpc() {
  ipcMain.handle('get-metadata', async (_, filePath) => {
    const ext = extnameLower(filePath)
    if (IMAGE_EXT.has(ext)) {
      return getImageMetadata(filePath)
    }
    if (VIDEO_EXT.has(ext)) {
      return getVideoMetadata(filePath)
    }
    throw new Error(`Unsupported type: ${ext}`)
  })

  ipcMain.handle('open-files', async () => {
    const parent = mainWindow ?? BrowserWindow.getFocusedWindow()
    const { canceled, filePaths } = await dialog.showOpenDialog(parent ?? undefined, {
      properties: ['openFile', 'multiSelections'],
      filters: [{ name: 'Images & video', extensions: ['jpg', 'jpeg', 'png', 'mp4'] }],
    })
    return canceled ? [] : filePaths
  })

  ipcMain.handle('process-image', async (event, { filePath, border, color, rotation }) => {
    try {
      const ext = extnameLower(filePath)
      const base = path.basename(filePath, ext)
      const dir = path.dirname(filePath)
      const outputPath = path.join(dir, `${base}_framed${ext}`)

      let pipeline = sharp(filePath)
        .extend({
          top: border.top,
          bottom: border.bottom,
          left: border.left,
          right: border.right,
          background: { r: color.r, g: color.g, b: color.b },
        })

      // Apply rotation if non-zero (crop mode)
      if (rotation && rotation !== 0) {
        pipeline = pipeline.rotate(rotation, { background: { r: color.r, g: color.g, b: color.b } })
      }

      if (ext === '.png') {
        pipeline = pipeline.png({ compressionLevel: 0 })
      } else {
        pipeline = pipeline.jpeg({ quality: 100, mozjpeg: false })
      }

      await pipeline.withMetadata().toFile(outputPath)
      return { success: true, outputPath }
    } catch (err) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('process-video', async (event, { filePath, border, color, rotation }) => {
    try {
      const ext = extnameLower(filePath)
      const base = path.basename(filePath, ext)
      const dir = path.dirname(filePath)
      const outputPath = path.join(dir, `${base}_framed${ext}`)

      const { r, g, b } = color
      const hex = `0x${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`
      const padFilter = `pad=iw+${border.left + border.right}:ih+${border.top + border.bottom}:${border.left}:${border.top}:color=${hex}`

      const filters = []
      if (rotation && rotation !== 0) {
        filters.push(`rotate=${(rotation * Math.PI) / 180}:fillcolor=${hex}`)
      }
      filters.push(padFilter)

      return new Promise((resolve, reject) => {
        ffmpeg(filePath)
          .videoCodec('libx264')
          .videoFilter(filters)
          .outputOptions(['-crf 18', '-preset slow', '-c:a copy'])
          .on('progress', (progress) => {
            event.sender.send('video-progress', {
              filePath,
              percent: Math.round(progress.percent || 0),
            })
          })
          .on('end', () => resolve({ success: true, outputPath }))
          .on('error', (err) => resolve({ success: false, error: err.message }))
          .save(outputPath)
      })
    } catch (err) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('reveal-file', async (_, filePath) => {
    shell.showItemInFolder(filePath)
  })
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 720,
    minWidth: 800,
    minHeight: 520,
    backgroundColor: '#0a0a0a',
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 14, y: 14 },
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      preload: path.join(__dirname, '../preload/index.js'),
    },
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })

  if (isDev) {
    mainWindow.loadURL('http://127.0.0.1:5173')
    mainWindow.webContents.openDevTools({ mode: 'detach' })
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/dist/index.html'))
  }
}

protocol.registerSchemesAsPrivileged([
  { scheme: 'local-file', privileges: { bypassCSP: true, stream: true, supportFetchAPI: true } },
])

app.whenReady().then(() => {
  protocol.handle('local-file', (req) => {
    const parsed = new URL(req.url)
    const filePath = decodeURIComponent(parsed.pathname.replace(/^\//, ''))
    return net.fetch(url.pathToFileURL(filePath).toString())
  })
  registerIpc()
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
