import { useFramerStore } from '../store/useFramerStore'

function formatBytes(n) {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}

function badgeLabel(ext) {
  const e = ext.replace('.', '').toUpperCase()
  if (e === 'JPEG') return 'JPG'
  return e
}

export function FileList() {
  const files = useFramerStore((s) => s.files)
  const selectedId = useFramerStore((s) => s.selectedId)
  const setSelected = useFramerStore((s) => s.setSelected)
  const removeFile = useFramerStore((s) => s.removeFile)
  const clearFiles = useFramerStore((s) => s.clearFiles)

  if (!files.length) {
    return null
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 mt-2">
      <div className="flex items-center justify-between px-3 py-1 border-b border-border shrink-0">
        <span className="label">{files.length} file{files.length === 1 ? '' : 's'}</span>
        <button
          type="button"
          onClick={() => clearFiles()}
          className="label text-dim hover:text-bright transition-colors"
        >
          Clear all
        </button>
      </div>
      <ul className="flex-1 overflow-y-auto min-h-0">
        {files.map((file) => {
          const selected = file.id === selectedId
          const statusColor = {
            idle: 'text-dim',
            processing: 'text-accent',
            done: 'text-bright',
            error: 'text-red-400',
          }[file.status]

          return (
            <li key={file.id}>
              <div
                role="button"
                tabIndex={0}
                onClick={() => setSelected(file.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setSelected(file.id)
                  }
                }}
                className={`
                  flex items-center gap-2 px-3 py-2 cursor-pointer transition-colors
                  border-b border-border outline-none focus-visible:bg-border
                  ${selected ? 'bg-border' : 'hover:bg-ink'}
                `}
              >
                <span className={`label w-9 shrink-0 ${file.warning ? 'text-accent' : ''}`} title={file.warning || undefined}>
                  {badgeLabel(file.ext)}
                </span>
                <span className="flex-1 text-bright text-[11px] truncate min-w-0" title={file.name}>
                  {file.name}
                </span>
                <span className={`label shrink-0 text-right w-16 ${statusColor}`}>
                  {file.status === 'processing' && file.type === 'video'
                    ? `${file.progress}%`
                    : file.status === 'done'
                      ? 'OK'
                      : file.status === 'error'
                        ? '!'
                        : `${file.width}×${file.height}`}
                </span>
                <span className="label shrink-0 w-14 text-right text-mid">
                  {formatBytes(file.size)}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    removeFile(file.id)
                  }}
                  className="text-dim hover:text-bright transition-colors ml-0.5 leading-none px-1"
                  aria-label={`Remove ${file.name}`}
                >
                  ×
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
