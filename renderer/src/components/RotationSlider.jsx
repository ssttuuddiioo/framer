import { useFramerStore } from '../store/useFramerStore'

export function RotationSlider() {
  const rotation = useFramerStore((s) => s.rotation)
  const setRotation = useFramerStore((s) => s.setRotation)

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="label">ROTATION</span>
        <span className="text-[11px] text-bright">{rotation.toFixed(1)}°</span>
      </div>
      <input
        type="range"
        min="-45"
        max="45"
        step="0.1"
        value={rotation}
        onChange={(e) => setRotation(parseFloat(e.target.value))}
        className="w-full accent-bright"
      />
      <div className="flex justify-between">
        <span className="label">-45°</span>
        <button
          onClick={() => setRotation(0)}
          className="label text-dim hover:text-bright transition-colors"
        >
          RESET
        </button>
        <span className="label">+45°</span>
      </div>
    </div>
  )
}
