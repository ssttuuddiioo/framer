import { useFramerStore } from '../store/useFramerStore'
import { useFileProcessor } from '../hooks/useFileProcessor'

export function ExportButton() {
  const files = useFramerStore((s) => s.files)
  const selectedId = useFramerStore((s) => s.selectedId)
  const processing = useFramerStore((s) => s.processing)
  const selected = files.find((f) => f.id === selectedId) ?? null
  const { processSelected, processAll } = useFileProcessor()

  const pendingCount = files.filter((f) => f.status !== 'done').length

  return (
    <div className="flex flex-col gap-2">
      <span className="label">EXPORT</span>

      <button
        onClick={processSelected}
        disabled={!selected || processing || selected?.status === 'processing'}
        className="w-full border border-border hover:border-dim text-bright label py-2 transition-colors disabled:opacity-30 disabled:cursor-default"
      >
        {selected?.status === 'processing'
          ? selected.type === 'video'
            ? `PROCESSING ${selected.progress}%`
            : 'PROCESSING...'
          : 'EXPORT SELECTED'}
      </button>

      <button
        onClick={processAll}
        disabled={processing || pendingCount === 0}
        className="w-full border border-border hover:border-dim text-bright label py-2 transition-colors disabled:opacity-30 disabled:cursor-default"
      >
        {processing ? 'EXPORTING...' : `EXPORT ALL (${pendingCount})`}
      </button>
    </div>
  )
}
