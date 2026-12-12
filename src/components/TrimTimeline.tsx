interface Props {
  duration: number
  start: number
  end: number
  currentTime: number
  disabled: boolean
  onStartChange: (value: number) => void
  onEndChange: (value: number) => void
  onSeek: (value: number) => void
}

function format(value: number) {
  const minutes = Math.floor(value / 60)
  const seconds = Math.floor(value % 60)
  const fraction = Math.floor((value % 1) * 10)

  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${fraction}`
}

export default function TrimTimeline({
  duration,
  start,
  end,
  currentTime,
  disabled,
  onStartChange,
  onEndChange,
  onSeek,
}: Props) {
  const total = Math.max(duration, 0.1)
  const left = start / total * 100
  const right = end / total * 100
  const position = Math.min(currentTime / total * 100, 100)

  return (
    <div className="recly-panel space-y-5 p-5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Timeline</h3>

        <span className="recly-muted font-mono text-xs">
          {format(currentTime)} / {format(duration)}
        </span>
      </div>

      <div className="flex justify-between font-mono text-[10px] recly-muted">
        {Array.from({ length: 5 }, (_, i) => (
          <span key={i}>{format(total * i / 4)}</span>
        ))}
      </div>

      <div className="relative h-20 rounded-lg bg-zinc-900">
        <div className="absolute inset-0 flex overflow-hidden rounded-lg">
          {Array.from({ length: 16 }, (_, i) => (
            <div
              key={i}
              className="flex flex-1 items-center justify-center border-r border-zinc-700/50"
              style={{ background: i % 2 ? '#27272a' : '#18181b' }}
            >
              <div className="h-5 w-px bg-zinc-600" />
            </div>
          ))}
        </div>

        <div
          className="absolute inset-y-0 left-0 bg-black/65"
          style={{ width: `${left}%` }}
        />

        <div
          className="absolute inset-y-0 right-0 bg-black/65"
          style={{ width: `${100 - right}%` }}
        />

        <div
          className="pointer-events-none absolute inset-y-0 rounded-md border-y-2 border-[#8b6bff] bg-violet-500/10"
          style={{ left: `${left}%`, width: `${right - left}%` }}
        />

        <input
          type="range"
          min={0}
          max={total}
          step={0.01}
          value={Math.min(currentTime, total)}
          disabled={disabled}
          onChange={event => onSeek(Number(event.target.value))}
          aria-label="Seek video"
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />

        <div
          className="pointer-events-none absolute -inset-y-1 z-10 w-0.5 bg-white"
          style={{ left: `${position}%` }}
        />

        {(['start', 'end'] as const).map(handle => (
          <div
            key={handle}
            role="slider"
            tabIndex={disabled ? -1 : 0}
            aria-label={`Trim ${handle}`}
            aria-valuemin={handle === 'start' ? 0 : start}
            aria-valuemax={handle === 'start' ? end : total}
            aria-valuenow={handle === 'start' ? start : end}
            aria-disabled={disabled}
            className="absolute inset-y-0 z-20 flex w-3 -translate-x-1/2 cursor-ew-resize touch-none items-center justify-center rounded-sm bg-[#8b6bff]"
            style={{ left: `${handle === 'start' ? left : right}%` }}
            onPointerDown={event => {
              if (disabled) return
              event.currentTarget.setPointerCapture(event.pointerId)
            }}
            onPointerMove={event => {
              if (disabled || !event.currentTarget.hasPointerCapture(event.pointerId)) return

              const bounds = event.currentTarget.parentElement?.getBoundingClientRect()
              if (!bounds) return

              const value = Math.round(
                (event.clientX - bounds.left) / bounds.width * total * 100,
              ) / 100

              if (handle === 'start') {
                onStartChange(Math.max(0, Math.min(end - 0.1, value)))
              } else {
                onEndChange(Math.min(total, Math.max(start + 0.1, value)))
              }
            }}
            onKeyDown={event => {
              if (disabled) return
              if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return

              event.preventDefault()

              const step = event.key === 'ArrowRight' ? 0.1 : -0.1

              if (handle === 'start') {
                onStartChange(Math.max(0, Math.min(end - 0.1, start + step)))
              } else {
                onEndChange(Math.min(total, Math.max(start + 0.1, end + step)))
              }
            }}
          >
            <span className="h-5 w-0.5 rounded-full bg-white/80" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <label className="space-y-2">
          <span className="recly-muted text-xs">Start (seconds)</span>

          <input
            type="number"
            min={0}
            max={Math.max(0, end - 0.1)}
            step={0.1}
            value={Number(start.toFixed(2))}
            disabled={disabled}
            onChange={event => {
              const value = event.target.valueAsNumber
              if (Number.isFinite(value)) {
                onStartChange(Math.max(0, Math.min(end - 0.1, value)))
              }
            }}
            className="recly-secondary w-full px-3 py-2.5 font-mono text-sm"
          />
        </label>

        <label className="space-y-2">
          <span className="recly-muted text-xs">End (seconds)</span>

          <input
            type="number"
            min={start + 0.1}
            max={total}
            step={0.1}
            value={Number(end.toFixed(2))}
            disabled={disabled}
            onChange={event => {
              const value = event.target.valueAsNumber
              if (Number.isFinite(value)) {
                onEndChange(Math.min(total, Math.max(start + 0.1, value)))
              }
            }}
            className="recly-secondary w-full px-3 py-2.5 font-mono text-sm"
          />
        </label>
      </div>

      <div className="flex items-center justify-between border-t border-[var(--border)] pt-4 text-xs">
        <span className="recly-muted">Selected duration</span>

        <span className="rounded-md bg-violet-500/10 px-3 py-1.5 font-mono text-[#8b6bff]">
          {format(end - start)}
        </span>
      </div>
    </div>
  )
}
