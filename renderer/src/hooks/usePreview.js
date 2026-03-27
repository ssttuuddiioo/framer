import { useRef, useState, useEffect } from 'react'

export function usePreview(file, border) {
  const containerRef = useRef(null)
  const [scale, setScale] = useState(1)

  useEffect(() => {
    if (!file || !containerRef.current) return

    const observer = new ResizeObserver(([entry]) => {
      const { width: cw, height: ch } = entry.contentRect
      const outW = file.width + border.left + border.right
      const outH = file.height + border.top + border.bottom
      const padding = 64
      const scaleX = (cw - padding) / outW
      const scaleY = (ch - padding) / outH
      setScale(Math.min(scaleX, scaleY, 1))
    })

    observer.observe(containerRef.current)
    return () => observer.disconnect()
  }, [file?.id, file?.width, file?.height, border.top, border.right, border.bottom, border.left])

  return { containerRef, scale }
}
