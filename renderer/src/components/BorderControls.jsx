import { useFramerStore } from '../store/useFramerStore'

const SIDES = [
  { key: 'top', label: 'TOP' },
  { key: 'right', label: 'RIGHT' },
  { key: 'bottom', label: 'BOTTOM' },
  { key: 'left', label: 'LEFT' },
]

function BorderInput({ label, value, onChange }) {
  const handleKeyDown = (e) => {
    const step = e.shiftKey ? 10 : e.metaKey ? 100 : 1
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      onChange(value + step)
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      onChange(Math.max(0, value - step))
    }
  }

  return (
    <div className="flex items-center gap-2">
      <span className="label w-14">{label}</span>
      <input
        type="number"
        min="0"
        max="2000"
        value={value}
        onChange={(e) => onChange(Math.max(0, parseInt(e.target.value) || 0))}
        onKeyDown={handleKeyDown}
        className="input-field flex-1 text-right"
      />
      <span className="label">PX</span>
    </div>
  )
}

export function BorderControls() {
  const border = useFramerStore((s) => s.border)
  const setBorder = useFramerStore((s) => s.setBorder)
  const files = useFramerStore((s) => s.files)
  const selectedId = useFramerStore((s) => s.selectedId)
  const selected = files.find((f) => f.id === selectedId) ?? null

  const handleChange = (side, value) => {
    if (border.linked) {
      setBorder({ top: value, right: value, bottom: value, left: value })
    } else {
      setBorder({ [side]: value })
    }
  }

  const toggleLinked = () => {
    if (!border.linked) {
      // When linking, set all sides to the top value
      setBorder({ top: border.top, right: border.top, bottom: border.top, left: border.top, linked: true })
    } else {
      setBorder({ linked: false })
    }
  }

  const applyUniform = () => {
    setBorder({ top: 80, right: 80, bottom: 80, left: 80, linked: true })
  }

  const applySquare = () => {
    if (!selected) return
    const { width, height } = selected
    if (width === height) {
      setBorder({ top: 80, right: 80, bottom: 80, left: 80, linked: true })
      return
    }
    const max = Math.max(width, height)
    const padW = Math.round((max - width) / 2)
    const padH = Math.round((max - height) / 2)
    setBorder({ top: padH, right: padW, bottom: padH, left: padW, linked: false })
  }

  const applyCinematic = () => {
    if (!selected) return
    const { width, height } = selected
    const targetH = Math.round(width / 2.35)
    if (targetH >= height) {
      // Image is already wider than 2.35:1, no padding needed on sides
      setBorder({ top: 0, right: 0, bottom: 0, left: 0, linked: false })
      return
    }
    const pad = Math.round((height - targetH) / 2)
    // Add letterbox bars to reach 2.35:1 including the full height
    const totalH = height
    const barsNeeded = Math.round((width / 2.35 - height) / 2)
    if (barsNeeded > 0) {
      setBorder({ top: barsNeeded, right: 0, bottom: barsNeeded, left: 0, linked: false })
    } else {
      // Image is taller than 2.35:1 — add side bars
      const targetW = Math.round(height * 2.35)
      const sidePad = Math.round((targetW - width) / 2)
      setBorder({ top: 0, right: sidePad, bottom: 0, left: sidePad, linked: false })
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="label">BORDER</span>
        <button
          onClick={toggleLinked}
          className={`label transition-colors ${border.linked ? 'text-bright' : 'text-dim hover:text-mid'}`}
        >
          {border.linked ? '⊞ LINKED' : '⊟ UNLINKED'}
        </button>
      </div>

      {SIDES.map((s) => (
        <BorderInput
          key={s.key}
          label={s.label}
          value={border[s.key]}
          onChange={(val) => handleChange(s.key, val)}
        />
      ))}

      {/* Presets */}
      <div className="flex gap-1 mt-1">
        <button
          onClick={applyUniform}
          className="flex-1 border border-border hover:border-dim text-dim hover:text-bright label py-1.5 transition-colors"
        >
          UNIFORM
        </button>
        <button
          onClick={applySquare}
          disabled={!selected}
          className="flex-1 border border-border hover:border-dim text-dim hover:text-bright label py-1.5 transition-colors disabled:opacity-30 disabled:cursor-default"
        >
          SQUARE
        </button>
        <button
          onClick={applyCinematic}
          disabled={!selected}
          className="flex-1 border border-border hover:border-dim text-dim hover:text-bright label py-1.5 transition-colors disabled:opacity-30 disabled:cursor-default"
        >
          2.35:1
        </button>
      </div>
    </div>
  )
}
