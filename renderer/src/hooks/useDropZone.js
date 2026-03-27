import { useCallback, useState } from 'react'
import { useFramerStore } from '../store/useFramerStore'

const ACCEPTED = ['.jpg', '.jpeg', '.png', '.mp4']

function extOf(p) {
  const base = p.split('/').pop() ?? ''
  const i = base.lastIndexOf('.')
  if (i < 0) return ''
  return base.slice(i).toLowerCase()
}

function isAcceptedPath(p) {
  return ACCEPTED.some((ext) => p.toLowerCase().endsWith(ext))
}

export function useDropZone() {
  const [rejectFlash, setRejectFlash] = useState(false)
  const addFiles = useFramerStore((s) => s.addFiles)

  const flashReject = useCallback(() => {
    setRejectFlash(true)
    window.setTimeout(() => setRejectFlash(false), 2200)
  }, [])

  const ingestPaths = useCallback(
    async (rawPaths) => {
      const paths = [...new Set(rawPaths.filter(Boolean))]
      const valid = paths.filter(isAcceptedPath)
      const invalid = paths.filter((p) => !isAcceptedPath(p))
      if (invalid.length) flashReject()
      if (!valid.length) return

      const built = []
      for (const filePath of valid) {
        try {
          const meta = await window.framer.getMetadata(filePath)
          const name = filePath.split('/').pop() ?? filePath
          const ext = extOf(filePath)
          const isReprocessed = name.includes('_framed')
          built.push({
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
            warning: isReprocessed ? 'Already processed (_framed)' : null,
          })
        } catch {
          flashReject()
        }
      }
      if (built.length) addFiles(built)
    },
    [addFiles, flashReject]
  )

  const openDialog = useCallback(async () => {
    try {
      const paths = await window.framer.openFiles()
      if (paths?.length) await ingestPaths(paths)
    } catch (err) {
      console.error('openFiles failed', err)
      flashReject()
    }
  }, [ingestPaths, flashReject])

  return { ingestPaths, openDialog, rejectFlash, flashReject }
}
