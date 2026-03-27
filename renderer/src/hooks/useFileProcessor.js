import { useEffect, useCallback } from 'react'
import { useFramerStore } from '../store/useFramerStore'

export function useFileProcessor() {
  // Listen for video progress events
  useEffect(() => {
    const cleanup = window.framer.onVideoProgress(({ filePath, percent }) => {
      const { files, updateFile } = useFramerStore.getState()
      const file = files.find((f) => f.path === filePath)
      if (file) updateFile(file.id, { progress: percent })
    })
    return cleanup
  }, [])

  const processFile = useCallback(async (file) => {
    const { border, color, rotation, updateFile } = useFramerStore.getState()
    updateFile(file.id, { status: 'processing', progress: 0 })

    try {
      const opts = { filePath: file.path, border, color, rotation }
      let result
      if (file.type === 'video') {
        result = await window.framer.processVideo(opts)
      } else {
        result = await window.framer.processImage(opts)
      }

      if (result.success) {
        updateFile(file.id, { status: 'done', outputPath: result.outputPath, progress: 100 })
      } else {
        updateFile(file.id, { status: 'error', error: result.error })
      }
      return result
    } catch (err) {
      updateFile(file.id, { status: 'error', error: err.message })
      return { success: false, error: err.message }
    }
  }, [])

  const processSelected = useCallback(async () => {
    const file = useFramerStore.getState().getSelected()
    if (file && file.status !== 'processing') {
      return processFile(file)
    }
  }, [processFile])

  const processAll = useCallback(async () => {
    const { files, setProcessing } = useFramerStore.getState()
    setProcessing(true)
    for (const file of files) {
      if (file.status !== 'done') {
        await processFile(file)
      }
    }
    setProcessing(false)
  }, [processFile])

  return { processSelected, processAll, processFile }
}
