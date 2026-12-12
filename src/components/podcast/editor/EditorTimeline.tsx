import type { SharedTrack } from '../../../types/podcast/transfer'
import type { ExportSettings } from '../../../types/podcast/editor'

import {
  formatTimelineTime,
} from '../../../lib/podcast/editor/timeline'

interface Props {
  tracks: SharedTrack[]
  settings: ExportSettings
  duration: number
  position: number
  onSeek: (position: number) => void
  onTrim: (start: number, end: number) => void
}

export function EditorTimeline({
  tracks,
  settings,
  duration,
  position,
  onSeek,
  onTrim,
}: Props) {
  const total = Math.max(1, duration)

  return (
    <section className="space-y-4 rounded-xl border border-[var(--border)] p-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Timeline</h3>

        <span className="font-mono text-xs opacity-60">
          {formatTimelineTime(position)} / {formatTimelineTime(duration)}
        </span>
      </div>

      <input
        aria-label="Playback position"
        type="range"
        min={settings.startMs}
        max={settings.endMs}
        step={10}
        value={position}
        onChange={event => onSeek(Number(event.target.value))}
        className="w-full accent-indigo-500"
      />

      <div className="space-y-2">
        {settings.tracks.map((configuration, index) => {
          const track = tracks.find(
            item => item.id === configuration.trackId,
          )

          if (!track) return null

          const start = Math.max(0, configuration.offsetMs)

          const end = Math.min(
            total,
            track.durationMs + configuration.offsetMs,
          )

          const colors = [
            'bg-indigo-500/60',
            'bg-emerald-500/60',
            'bg-amber-500/60',
            'bg-pink-500/60',
          ]

          return (
            <div
              key={track.id}
              className="grid grid-cols-[100px_1fr] items-center gap-3"
            >
              <span className="truncate text-xs">
                {track.participantName}
              </span>

              <div className="relative h-10 overflow-hidden rounded-md bg-zinc-500/10">
                <div
                  className={`absolute inset-y-1 rounded ${colors[index % 4]}`}
                  style={{
                    left: `${start / total * 100}%`,
                    width: `${Math.max(0, end - start) / total * 100}%`,
                    opacity: configuration.muted ? 0.35 : 1,
                  }}
                />

                <div
                  className="absolute inset-y-0 bg-black/30"
                  style={{
                    width: `${settings.startMs / total * 100}%`,
                  }}
                />

                <div
                  className="absolute inset-y-0 right-0 bg-black/30"
                  style={{
                    width: `${Math.max(0, total - settings.endMs) / total * 100}%`,
                  }}
                />

                <div
                  className="absolute inset-y-0 w-0.5 bg-red-500"
                  style={{
                    left: `${Math.min(100, position / total * 100)}%`,
                  }}
                />
              </div>
            </div>
          )
        })}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <label className="space-y-2 text-xs">
          <span>Trim start: {formatTimelineTime(settings.startMs)}</span>

          <input
            type="range"
            min={0}
            max={Math.max(0, settings.endMs - 1000)}
            step={100}
            value={settings.startMs}
            onChange={event =>
              onTrim(Number(event.target.value), settings.endMs)
            }
            className="w-full accent-indigo-500"
          />
        </label>

        <label className="space-y-2 text-xs">
          <span>Trim end: {formatTimelineTime(settings.endMs)}</span>

          <input
            type="range"
            min={settings.startMs + 1000}
            max={Math.max(settings.startMs + 1000, duration)}
            step={100}
            value={settings.endMs}
            onChange={event =>
              onTrim(settings.startMs, Number(event.target.value))
            }
            className="w-full accent-indigo-500"
          />
        </label>
      </div>
    </section>
  )
}
