import { useCallback, useRef } from 'react'
import { useFramerStore } from '../store/useFramerStore'

const HANDLE_SIZE = 8
const EDGE_THICKNESS = 4

/**
 * Renders draggable handles around the image bounding box.
 * Dragging a handle outward increases border on the relevant sides.
 * Option (Alt) held = uniform border on all sides.
 *
 * Props:
 *   scale — the combined preview scale (zoom * fitScale)
 *   imageWidth / imageHeight — native image dimensions (used for positioning)
 */
export function BorderHandles({ scale }) {
  const border = useFramerStore((s) => s.border)
  const setBorder = useFramerStore((s) => s.setBorder)
  const startRef = useRef(null)

  const onHandleMouseDown = useCallback((e, sides) => {
    e.preventDefault()
    e.stopPropagation()

    const startX = e.clientX
    const startY = e.clientY
    const startBorder = { ...useFramerStore.getState().border }

    const onMouseMove = (ev) => {
      const dx = (ev.clientX - startX) / scale
      const dy = (ev.clientY - startY) / scale
      const uniform = ev.altKey

      if (uniform) {
        // Use the largest magnitude drag as the uniform delta
        // Outward from center = positive border
        let delta = 0
        if (sides.includes('right') || sides.includes('left')) {
          delta = sides.includes('right') ? dx : -dx
        }
        if (sides.includes('bottom') || sides.includes('top')) {
          const dy2 = sides.includes('bottom') ? dy : -dy
          if (Math.abs(dy2) > Math.abs(delta)) delta = dy2
        }
        const val = Math.max(0, Math.round(startBorder.top + delta))
        setBorder({ top: val, right: val, bottom: val, left: val, linked: true })
        return
      }

      const patch = {}
      if (sides.includes('top')) patch.top = Math.max(0, Math.round(startBorder.top - dy))
      if (sides.includes('bottom')) patch.bottom = Math.max(0, Math.round(startBorder.bottom + dy))
      if (sides.includes('left')) patch.left = Math.max(0, Math.round(startBorder.left - dx))
      if (sides.includes('right')) patch.right = Math.max(0, Math.round(startBorder.right + dx))
      setBorder(patch)
    }

    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
    }

    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
  }, [scale, setBorder])

  // The handles sit around the image area (inside the border padding).
  // We position them relative to the border wrapper div.
  // The image area starts at (border.left, border.top).

  const imgLeft = border.left
  const imgTop = border.top

  // Corner handles
  const corners = [
    { id: 'tl', sides: ['top', 'left'], x: imgLeft, y: imgTop, cursor: 'nw-resize' },
    { id: 'tr', sides: ['top', 'right'], x: imgLeft + 100, y: imgTop, cursor: 'ne-resize', rightEdge: true },
    { id: 'bl', sides: ['bottom', 'left'], x: imgLeft, y: imgTop + 100, cursor: 'sw-resize', bottomEdge: true },
    { id: 'br', sides: ['bottom', 'right'], x: imgLeft + 100, y: imgTop + 100, cursor: 'se-resize', rightEdge: true, bottomEdge: true },
  ]

  // Edge handles (midpoints)
  const edges = [
    { id: 'top', sides: ['top'], cursor: 'n-resize', isHorizontal: true, atTop: true },
    { id: 'bottom', sides: ['bottom'], cursor: 's-resize', isHorizontal: true, atTop: false },
    { id: 'left', sides: ['left'], cursor: 'w-resize', isHorizontal: false, atLeft: true },
    { id: 'right', sides: ['right'], cursor: 'e-resize', isHorizontal: false, atLeft: false },
  ]

  return (
    <>
      {/* Selection box around the image */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          right: 0,
          bottom: 0,
          border: '1px solid rgba(204, 204, 204, 0.5)',
          pointerEvents: 'none',
        }}
      />

      {/* Edge handles — full-length invisible strips along each edge */}
      {edges.map((edge) => {
        const style = { position: 'absolute', pointerEvents: 'auto', cursor: edge.cursor }
        if (edge.isHorizontal) {
          // Top or bottom edge — full width, thin strip
          style.left = 0
          style.right = 0
          style.height = EDGE_THICKNESS
          if (edge.atTop) {
            style.top = -EDGE_THICKNESS / 2
          } else {
            style.bottom = -EDGE_THICKNESS / 2
          }
        } else {
          // Left or right edge — full height, thin strip
          style.top = 0
          style.bottom = 0
          style.width = EDGE_THICKNESS
          if (edge.atLeft) {
            style.left = -EDGE_THICKNESS / 2
          } else {
            style.right = -EDGE_THICKNESS / 2
          }
        }
        return (
          <div
            key={edge.id}
            style={style}
            onMouseDown={(e) => onHandleMouseDown(e, edge.sides)}
          />
        )
      })}

      {/* Corner handles — small squares at each corner */}
      {[
        { id: 'tl', sides: ['top', 'left'], cursor: 'nw-resize', top: -HANDLE_SIZE / 2, left: -HANDLE_SIZE / 2 },
        { id: 'tr', sides: ['top', 'right'], cursor: 'ne-resize', top: -HANDLE_SIZE / 2, right: -HANDLE_SIZE / 2 },
        { id: 'bl', sides: ['bottom', 'left'], cursor: 'sw-resize', bottom: -HANDLE_SIZE / 2, left: -HANDLE_SIZE / 2 },
        { id: 'br', sides: ['bottom', 'right'], cursor: 'se-resize', bottom: -HANDLE_SIZE / 2, right: -HANDLE_SIZE / 2 },
      ].map((c) => (
        <div
          key={c.id}
          style={{
            position: 'absolute',
            width: HANDLE_SIZE,
            height: HANDLE_SIZE,
            background: '#cccccc',
            border: '1px solid #444444',
            cursor: c.cursor,
            pointerEvents: 'auto',
            top: c.top,
            bottom: c.bottom,
            left: c.left,
            right: c.right,
          }}
          onMouseDown={(e) => onHandleMouseDown(e, c.sides)}
        />
      ))}
    </>
  )
}
