import { useCallback } from 'react'
import { useDropZone } from '../hooks/useDropZone'

export function DropZone() {
  const { openDialog, rejectFlash } = useDropZone()

  const onClick = useCallback(() => {
    openDialog()
  }, [openDialog])

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          openDialog()
        }
      }}
      className={`
        shrink-0 border border-dashed cursor-pointer transition-colors duration-100
        flex flex-col items-center justify-center gap-2 p-4 mx-3 mt-2
        outline-none focus-visible:border-dim
        ${rejectFlash ? 'border-red-500/80 text-red-400' : 'border-border text-dim'}
      `}
    >
      <span className="label">Click to browse</span>
      <span className="text-[9px] text-dim mt-1 tracking-wide">JPG · PNG · MP4</span>
      {rejectFlash && (
        <span className="text-[9px] uppercase tracking-widest text-red-400/90">
          Unsupported or unreadable
        </span>
      )}
    </div>
  )
}
