import { useFramerStore } from '../store/useFramerStore'
import { usePreview } from '../hooks/usePreview'
import { useCanvasInteraction } from '../hooks/useCanvasInteraction'
import { CropOverlay } from './CropOverlay'
import { BorderHandles } from './BorderHandles'

export function Preview() {
  const files = useFramerStore((s) => s.files)
  const selectedId = useFramerStore((s) => s.selectedId)
  const border = useFramerStore((s) => s.border)
  const color = useFramerStore((s) => s.color)
  const canvasBg = useFramerStore((s) => s.canvasBg)
  const mode = useFramerStore((s) => s.mode)
  const rotation = useFramerStore((s) => s.rotation)

  const selected = files.find((f) => f.id === selectedId) ?? null

  // Scale based on image only (not image+border), so the image stays
  // the same visual size and border expands outward
  const { containerRef, scale } = usePreview(selected, { top: 0, right: 0, bottom: 0, left: 0 })
  const { zoom, translate, handlers, resetView } = useCanvasInteraction()

  if (!selected) {
    return (
      <div className="flex-1 flex items-center justify-center text-dim label">
        NO FILE SELECTED
      </div>
    )
  }

  const outW = selected.width + border.left + border.right
  const outH = selected.height + border.top + border.bottom
  const src = window.framer.toLocalURL(selected.path)
  const combinedScale = zoom * scale

  const rotationStyle = mode === 'crop' && rotation !== 0
    ? `rotate(${rotation}deg)`
    : ''

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Dimensions readout */}
      <div className="px-4 py-2 border-b border-border flex gap-4 shrink-0">
        <span className="label">
          IN <span className="text-mid">{selected.width}×{selected.height}</span>
        </span>
        <span className="label">→</span>
        <span className="label">
          OUT <span className="text-bright">{outW}×{outH}</span>
        </span>
        {zoom !== 1 && (
          <button
            onClick={resetView}
            className="label text-dim hover:text-bright transition-colors ml-auto"
          >
            RESET VIEW
          </button>
        )}
      </div>

      {/* Canvas area */}
      <div
        ref={containerRef}
        className="flex-1 flex items-center justify-center overflow-hidden"
        style={{
          background: canvasBg,
          cursor: 'default',
        }}
        {...handlers}
      >
        <div
          style={{
            position: 'relative',
            transform: `translate(${translate.x}px, ${translate.y}px) scale(${combinedScale})`,
            transformOrigin: '0 0',
            willChange: 'transform',
          }}
        >
          {/* Border fill area — extends outward from the image */}
          <div
            style={{
              position: 'absolute',
              top: -border.top,
              left: -border.left,
              right: -border.right,
              bottom: -border.bottom,
              background: color.hex,
              pointerEvents: 'none',
            }}
          />

          {/* Image + handles wrapper — this is the "bounding box" */}
          <div style={{ position: 'relative' }}>
            {selected.type === 'image' ? (
              <img
                src={src}
                alt={selected.name}
                draggable={false}
                style={{
                  display: 'block',
                  width: selected.width,
                  height: selected.height,
                  transform: rotationStyle || undefined,
                }}
              />
            ) : (
              <video
                key={selected.id}
                src={src}
                muted
                loop
                autoPlay
                style={{
                  display: 'block',
                  width: selected.width,
                  height: selected.height,
                  transform: rotationStyle || undefined,
                }}
              />
            )}

            {/* Border drag handles on the image bounding box */}
            {mode === 'border' && (
              <BorderHandles scale={combinedScale} />
            )}

            {/* Crop overlay */}
            {mode === 'crop' && (
              <CropOverlay
                imageWidth={selected.width}
                imageHeight={selected.height}
                scale={combinedScale}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
