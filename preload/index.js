const electron = require('electron')
const { contextBridge, ipcRenderer } = electron

function getPathForFile(file) {
  if (!file) return ''
  try {
    if (electron.webUtils && typeof electron.webUtils.getPathForFile === 'function') {
      const p = electron.webUtils.getPathForFile(file)
      if (p) return p
    }
  } catch {
    /* fall through */
  }
  return typeof file.path === 'string' ? file.path : ''
}

contextBridge.exposeInMainWorld('framer', {
  getPathForFile,
  toLocalURL: (filePath) => `local-file://host/${encodeURIComponent(filePath)}`,
  getMetadata: (filePath) => ipcRenderer.invoke('get-metadata', filePath),
  openFiles: () => ipcRenderer.invoke('open-files'),
  processImage: (opts) => ipcRenderer.invoke('process-image', opts),
  processVideo: (opts) => ipcRenderer.invoke('process-video', opts),
  revealFile: (filePath) => ipcRenderer.invoke('reveal-file', filePath),
  onVideoProgress: (callback) => {
    const handler = (_, data) => callback(data)
    ipcRenderer.on('video-progress', handler)
    return () => ipcRenderer.removeListener('video-progress', handler)
  },
})
