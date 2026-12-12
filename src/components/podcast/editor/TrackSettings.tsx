import { Volume2, VolumeX } from 'lucide-react'

import type { SharedTrack } from '../../../types/podcast/transfer'
import type { EditorTrack } from '../../../types/podcast/editor'

interface Props {
  tracks: SharedTrack[]
  selected: EditorTrack[]
  onChange: (tracks: EditorTrack[]) => void
}

export function TrackSettings({
  tracks,
  selected,
  onChange,
}: Props) {
  function update(
    trackId: string,
    changes: Partial<EditorTrack>,
  ) {
    onChange(selected.map(track =>
      track.trackId === trackId
        ? { ...track, ...changes }
        : track,
    ))
  }

  return (
    <section className="space-y-4 rounded-xl border border-[var(--border)] p-4">
      <h3 className="font-semibold">Participants</h3>

      {tracks.map(track => {
        const configuration = selected.find(
          item => item.trackId === track.id,
        )

        return (
          <div
            key={track.id}
            className="space-y-3 rounded-lg border border-[var(--border)] p-3"
          >
            <label className="flex items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={Boolean(configuration)}
                disabled={
                  configuration
                    ? selected.length === 1
                    : selected.length >= 4
                }
                onChange={event => {
                  if (event.target.checked) {
                    onChange([
                      ...selected,
                      {
                        trackId: track.id,
                        offsetMs: 0,
                        volume: 1,
                        muted: false,
                      },
                    ])
                  } else {
                    onChange(selected.filter(
                      item => item.trackId !== track.id,
                    ))
                  }
                }}
              />

              <span className="truncate font-medium">
                {track.participantName}
              </span>
            </label>

            {configuration && (
              <>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    aria-label={`Mute or unmute ${track.participantName}`}
                    onClick={() => update(track.id, {
                      muted: !configuration.muted,
                    })}
                  >
                    {configuration.muted
                      ? <VolumeX size={17} />
                      : <Volume2 size={17} />}
                  </button>

                  <input
                    aria-label={`${track.participantName} volume`}
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={configuration.volume}
                    onChange={event => update(track.id, {
                      volume: Number(event.target.value),
                    })}
                    className="min-w-0 flex-1 accent-indigo-500"
                  />

                  <span className="text-xs">
                    {Math.round(configuration.volume * 100)}%
                  </span>
                </div>

                <label className="flex items-center justify-between gap-2 text-xs">
                  Sync offset (ms)

                  <input
                    type="number"
                    min={-10000}
                    max={10000}
                    step={50}
                    value={configuration.offsetMs}
                    onChange={event => update(track.id, {
                      offsetMs: Math.max(
                        -10000,
                        Math.min(10000, Number(event.target.value)),
                      ),
                    })}
                    className="w-24 rounded-md border border-[var(--border)] bg-transparent p-2"
                  />
                </label>
              </>
            )}
          </div>
        )
      })}
    </section>
  )
}
