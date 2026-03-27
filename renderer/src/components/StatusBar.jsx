import { useFramerStore } from '../store/useFramerStore'

export function StatusBar() {
  const files = useFramerStore((s) => s.files)
  const mode = useFramerStore((s) => s.mode)
  const rotation = useFramerStore((s) => s.rotation)

  const doneCount = files.filter((f) => f.status === 'done').length
  const errorCount = files.filter((f) => f.status === 'error').length
  const processingFile = files.find((f) => f.status === 'processing')
  const lastDone = [...files].reverse().find((f) => f.status === 'done')
  const lastError = [...files].reverse().find((f) => f.status === 'error')

  const selectedFile = files.find((f) => f.id === useFramerStore.getState().selectedId)

  // JPEG rotation warning
  const jpegRotationWarning =
    mode === 'crop' &&
    rotation !== 0 &&
    selectedFile?.ext &&
    ['.jpg', '.jpeg'].includes(selectedFile.ext.toLowerCase())

  const handleReveal = () => {
    if (lastDone?.outputPath) {
      window.framer.revealFile(lastDone.outputPath)
    }
  }

  return (
    <div className="mt-auto border-t border-border px-4 py-2 flex flex-col gap-1 shrink-0">
      {selectedFile?.warning && (
        <span className="label text-accent">{selectedFile.warning}</span>
      )}

      {processingFile && (
        <span className="label text-accent">
          {processingFile.type === 'video'
            ? `ENCODING ${processingFile.name} ${processingFile.progress}%`
            : `PROCESSING ${processingFile.name}`}
        </span>
      )}

      {jpegRotationWarning && (
        <span className="label text-accent">JPEG ROTATION RE-ENCODES</span>
      )}

      {doneCount > 0 && (
        <div className="flex items-center justify-between">
          <span className="label text-bright">{doneCount} EXPORTED</span>
          <button
            onClick={handleReveal}
            className="label text-dim hover:text-bright transition-colors"
          >
            REVEAL
          </button>
        </div>
      )}

      {errorCount > 0 && (
        <span className="label text-red-400">
          {errorCount} ERROR{errorCount > 1 ? 'S' : ''}{lastError?.error ? ` — ${lastError.error}` : ''}
        </span>
      )}

      {!processingFile && doneCount === 0 && errorCount === 0 && (
        <span className="label text-dim">READY</span>
      )}
    </div>
  )
}
