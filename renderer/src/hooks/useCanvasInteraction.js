import { useCallback, useEffect, useRef, useState } from 'react'
import { useFramerStore } from '../store/useFramerStore'

export function useCanvasInteraction() {
  const [zoom, setZoom] = useState(1)
  const [translate, setTranslate] = useState({ x: 0, y: 0 })
  const isPanning = useRef(false)
  const isSpaceHeld = useRef(false)
  const isBHeld = useRef(false)
  const lastMouse = useRef({ x: 0, y: 0 })
  const containerRef = useRef(null)

  // Track spacebar and B key
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === ' ' && !e.repeat) {
        e.preventDefault()
        isSpaceHeld.current = true
      }
      if (e.key === 'b' && !e.repeat && !e.metaKey && !e.ctrlKey) {
        isBHeld.current = true
      }
    }
    const onKeyUp = (e) => {
      if (e.key === ' ') {
        isSpaceHeld.current = false
        isPanning.current = false
      }
      if (e.key === 'b') {
        isBHeld.current = false
      }
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [])

  const onWheel = useCallback((e) => {
    e.preventDefault()

    // B held + scroll → adjust border
    if (isBHeld.current) {
      const store = useFramerStore.getState()
      const step = e.shiftKey ? 10 : 1
      const delta = e.deltaY > 0 ? -step : step
      const { border } = store
      if (border.linked) {
        const val = Math.max(0, border.top + delta)
        store.setBorder({ top: val, right: val, bottom: val, left: val })
      } else {
        store.setBorder({
          top: Math.max(0, border.top + delta),
          right: Math.max(0, border.right + delta),
          bottom: Math.max(0, border.bottom + delta),
          left: Math.max(0, border.left + delta),
        })
      }
      return
    }

    // Cmd/Ctrl + scroll → zoom anchored to cursor
    if (e.metaKey || e.ctrlKey) {
      const rect = containerRef.current?.getBoundingClientRect()
      if (!rect) return

      const cursorX = e.clientX - rect.left
      const cursorY = e.clientY - rect.top

      setZoom((prev) => {
        const factor = e.deltaY > 0 ? 0.9 : 1.1
        const next = Math.min(10, Math.max(0.1, prev * factor))
        const ratio = next / prev

        setTranslate((t) => ({
          x: cursorX - ratio * (cursorX - t.x),
          y: cursorY - ratio * (cursorY - t.y),
        }))

        return next
      })
      return
    }

    // Plain scroll → pan (translate X/Y)
    setTranslate((t) => ({
      x: t.x - e.deltaX,
      y: t.y - e.deltaY,
    }))
  }, [])

  const onMouseDown = useCallback((e) => {
    if (isSpaceHeld.current) {
      isPanning.current = true
      lastMouse.current = { x: e.clientX, y: e.clientY }
      e.preventDefault()
    }
  }, [])

  const onMouseMove = useCallback((e) => {
    if (isPanning.current) {
      const dx = e.clientX - lastMouse.current.x
      const dy = e.clientY - lastMouse.current.y
      lastMouse.current = { x: e.clientX, y: e.clientY }
      setTranslate((t) => ({ x: t.x + dx, y: t.y + dy }))
    }
  }, [])

  const onMouseUp = useCallback(() => {
    isPanning.current = false
  }, [])

  const resetView = useCallback(() => {
    setZoom(1)
    setTranslate({ x: 0, y: 0 })
  }, [])

  const handlers = {
    onWheel,
    onMouseDown,
    onMouseMove,
    onMouseUp,
    onMouseLeave: onMouseUp,
  }

  return { zoom, translate, isPanningActive: isSpaceHeld, containerRef, handlers, resetView }
}
