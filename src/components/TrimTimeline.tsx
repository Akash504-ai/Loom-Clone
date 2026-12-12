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

  return (
    <div className="space-y-5 rounded-xl border border-zinc-800 bg-zinc-900 p-5">
      <div className="flex justify-between text-sm">
        <h3>Timeline</h3>
        <span className="font-mono text-zinc-400">
          {currentTime.toFixed(1)}s / {duration.toFixed(1)}s
        </span>
      </div>

      <div className="relative h-16 overflow-hidden rounded-lg bg-zinc-950">
        <div className="absolute inset-0 flex items-center justify-around">
          {Array.from({ length: 40 }, (_, i) => (
            <div key={i} className="h-6 w-px bg-zinc-700" />
          ))}
        </div>

        <div
          className="absolute inset-y-0 rounded-md border-2 border-violet-400 bg-violet-500/20"
          style={{
            left: `${start / total * 100}%`,
            width: `${(end - start) / total * 100}%`,
          }}
        />

        <div
          className="absolute inset-y-0 w-0.5 bg-white"
          style={{ left: `${Math.min(currentTime / total * 100, 100)}%` }}
        />

        <input
          type="range"
          min={0}
          max={total}
          step={0.1}
          value={Math.min(currentTime, total)}
          disabled={disabled}
          onChange={e => onSeek(Number(e.target.value))}
          aria-label="Seek video"
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </div>

      <div className="grid grid-cols-2 gap-5">
        <label className="space-y-2">
          <span className="text-xs text-zinc-400">Trim start</span>
          <input
            type="range"
            min={0}
            max={Math.max(0, end - 0.1)}
            step={0.1}
            value={start}
            disabled={disabled}
            onChange={e => onStartChange(Number(e.target.value))}
            className="w-full accent-violet-500"
          />
          <span className="block font-mono text-sm">
            {start.toFixed(1)}s
          </span>
        </label>

        <label className="space-y-2">
          <span className="text-xs text-zinc-400">Trim end</span>
          <input
            type="range"
            min={Math.min(duration, start + 0.1)}
            max={duration}
            step={0.1}
            value={end}
            disabled={disabled}
            onChange={e => onEndChange(Number(e.target.value))}
            className="w-full accent-violet-500"
          />
          <span className="block font-mono text-sm">
            {end.toFixed(1)}s
          </span>
        </label>
      </div>

      <div className="flex justify-between border-t border-zinc-800 pt-4 text-xs">
        <span className="text-zinc-500">Selected duration</span>
        <span className="font-mono text-violet-400">
          {(end - start).toFixed(1)} seconds
        </span>
      </div>
    </div>
  )
}
