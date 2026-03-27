import { useCallback, useRef, useState } from 'react'
import { useFramerStore } from '../store/useFramerStore'

export function CropOverlay({ imageWidth, imageHeight, scale }) {
  const crop = useFramerStore((s) => s.crop)
  const setCrop = useFramerStore((s) => s.setCrop)
  const [dragging, setDragging] = useState(null) // 'move' | 'nw' | 'ne' | 'sw' | 'se' | null
  const startRef = useRef({ x: 0, y: 0, crop: null })

  // Initialize crop to full image if not set
  const cx = crop.width > 0 ? crop.x : 0
  const cy = crop.height > 0 ? crop.y : 0
  const cw = crop.width > 0 ? crop.width : imageWidth
  const ch = crop.height > 0 ? crop.height : imageHeight

  const onMouseDown = useCallback((e, type) => {
    e.preventDefault()
    e.stopPropagation()
    setDragging(type)
    startRef.current = { x: e.clientX, y: e.clientY, crop: { x: cx, y: cy, width: cw, height: ch } }

    const onMouseMove = (ev) => {
      const dx = (ev.clientX - startRef.current.x) / scale
      const dy = (ev.clientY - startRef.current.y) / scale
      const sc = startRef.current.crop

      if (type === 'move') {
        setCrop({
          x: Math.max(0, Math.min(imageWidth - sc.width, sc.x + dx)),
          y: Math.max(0, Math.min(imageHeight - sc.height, sc.y + dy)),
        })
      } else {
        let nx = sc.x, ny = sc.y, nw = sc.width, nh = sc.height

        if (type.includes('w')) { nx = sc.x + dx; nw = sc.width - dx }
        if (type.includes('e')) { nw = sc.width + dx }
        if (type.includes('n')) { ny = sc.y + dy; nh = sc.height - dy }
        if (type.includes('s')) { nh = sc.height + dy }

        // Clamp minimums
        if (nw < 20) { nw = 20; if (type.includes('w')) nx = sc.x + sc.width - 20 }
        if (nh < 20) { nh = 20; if (type.includes('n')) ny = sc.y + sc.height - 20 }

        // Clamp to image bounds
        nx = Math.max(0, nx)
        ny = Math.max(0, ny)
        nw = Math.min(nw, imageWidth - nx)
        nh = Math.min(nh, imageHeight - ny)

        setCrop({ x: Math.round(nx), y: Math.round(ny), width: Math.round(nw), height: Math.round(nh) })
      }
    }

    const onMouseUp = () => {
      setDragging(null)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
    }

    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
  }, [cx, cy, cw, ch, scale, imageWidth, imageHeight, setCrop])

  const handleSize = 8

  return (
    <div
      className="absolute inset-0"
      style={{ pointerEvents: 'none' }}
    >
      {/* Dimmed overlay outside crop area */}
      <div
        className="absolute inset-0"
        style={{
          background: 'rgba(0,0,0,0.5)',
          clipPath: `polygon(
            0 0, 100% 0, 100% 100%, 0 100%, 0 0,
            ${cx * scale}px ${cy * scale}px,
            ${cx * scale}px ${(cy + ch) * scale}px,
            ${(cx + cw) * scale}px ${(cy + ch) * scale}px,
            ${(cx + cw) * scale}px ${cy * scale}px,
            ${cx * scale}px ${cy * scale}px
          )`,
        }}
      />

      {/* Crop rectangle border */}
      <div
        style={{
          position: 'absolute',
          left: cx * scale,
          top: cy * scale,
          width: cw * scale,
          height: ch * scale,
          border: '1px solid #f5f5f5',
          pointerEvents: 'auto',
          cursor: dragging === 'move' ? 'grabbing' : 'grab',
        }}
        onMouseDown={(e) => onMouseDown(e, 'move')}
      />

      {/* Corner handles */}
      {['nw', 'ne', 'sw', 'se'].map((corner) => {
        const isLeft = corner.includes('w')
        const isTop = corner.includes('n')
        return (
          <div
            key={corner}
            style={{
              position: 'absolute',
              left: (isLeft ? cx : cx + cw) * scale - handleSize / 2,
              top: (isTop ? cy : cy + ch) * scale - handleSize / 2,
              width: handleSize,
              height: handleSize,
              background: '#f5f5f5',
              cursor: `${corner}-resize`,
              pointerEvents: 'auto',
            }}
            onMouseDown={(e) => onMouseDown(e, corner)}
          />
        )
      })}
    </div>
  )
}
