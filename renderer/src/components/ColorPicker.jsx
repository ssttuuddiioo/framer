import { useFramerStore } from '../store/useFramerStore'

const SWATCHES = [
  { label: 'WHITE', hex: '#ffffff' },
  { label: 'WARM', hex: '#f5f0e8' },
  { label: 'GRAY', hex: '#d4cfc9' },
  { label: 'BLACK', hex: '#000000' },
]

export function ColorPicker() {
  const color = useFramerStore((s) => s.color)
  const setColor = useFramerStore((s) => s.setColor)

  return (
    <div className="flex flex-col gap-3">
      <span className="label">FILL COLOR</span>

      {/* Swatches */}
      <div className="flex gap-1">
        {SWATCHES.map((s) => (
          <button
            key={s.hex}
            onClick={() => setColor(s.hex)}
            title={s.label}
            className={`w-7 h-7 border transition-colors ${
              color.hex === s.hex ? 'border-bright' : 'border-border hover:border-dim'
            }`}
            style={{ background: s.hex }}
          />
        ))}
      </div>

      {/* Native color input + hex display */}
      <div className="flex items-center gap-2">
        <div className="relative w-8 h-8 border border-border overflow-hidden shrink-0">
          <div className="w-full h-full" style={{ background: color.hex }} />
          <input
            type="color"
            value={color.hex}
            onChange={(e) => setColor(e.target.value)}
            className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
          />
        </div>
        <input
          type="text"
          value={color.hex}
          onChange={(e) => {
            const val = e.target.value
            if (/^#[0-9a-fA-F]{6}$/.test(val)) setColor(val)
          }}
          className="input-field flex-1 uppercase"
          maxLength={7}
        />
      </div>
    </div>
  )
}
