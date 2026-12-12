import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'

import {
  X,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Film,
} from 'lucide-react'

import { TrackPreview } from './TrackPreview'
import { EditorTimeline } from './EditorTimeline'
import { TrackSettings } from './TrackSettings'
import { ExportHistory } from './ExportHistory'

import { useEditorPlayback } from '../../../hooks/podcast/useEditorPlayback'
import { usePodcastExports } from '../../../hooks/podcast/usePodcastExports'

import {
  createEditorSettings,
  getTimelineDuration,
  formatTimelineTime,
} from '../../../lib/podcast/editor/timeline'

import type { SharedTrack } from '../../../types/podcast/transfer'

import type {
  EditorTrack,
  ExportSettings,
  ExportLayout,
  ExportResolution,
  ExportQuality,
  VideoFit,
} from '../../../types/podcast/editor'

interface Props {
  token: string
  recordingId: string
  title: string
  tracks: SharedTrack[]
  onClose: () => void
}

export function PodcastEditor({
  token,
  recordingId,
  title,
  tracks,
  onClose,
}: Props) {
  const [settings, setSettings] = useState(() =>
    createEditorSettings(recordingId, tracks),
  )

  useEffect(() => {
    const previous = document.body.style.overflow

    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previous
    }
  }, [])

  const [knownTrackIds, setKnownTrackIds] = useState(
    () => tracks.map(track => track.id).sort().join(','),
  )

  const currentTrackIds = tracks.map(
    track => track.id,
  ).sort().join(',')

  if (knownTrackIds !== currentTrackIds) {
    setKnownTrackIds(currentTrackIds)

    setSettings(previous => {
      const known = new Set(knownTrackIds.split(','))

      const available = previous.tracks.filter(
        item => tracks.some(track => track.id === item.trackId),
      )

      const additions = tracks
        .filter(track => !known.has(track.id))
        .map(track => ({
          trackId: track.id,
          offsetMs: 0,
          volume: 1,
          muted: false,
        }))

      const selected = [...available, ...additions].slice(0, 4)

      const nextDuration = getTimelineDuration(
        tracks,
        selected,
      )

      const endMs = Math.max(
        0,
        Math.min(
          nextDuration,
          additions.length
            ? Math.max(previous.endMs, nextDuration)
            : previous.endMs,
        ),
      )

      return {
        ...previous,
        tracks: selected,
        primaryTrackId: selected.some(
          item => item.trackId === previous.primaryTrackId,
        )
          ? previous.primaryTrackId
          : selected[0]?.trackId,
        startMs: Math.max(
          0,
          Math.min(previous.startMs, endMs - 1000),
        ),
        endMs,
        layout: previous.layout === 'side-by-side' &&
          selected.length !== 2
          ? 'grid'
          : previous.layout,
      }
    })
  }

  const duration = getTimelineDuration(
    tracks,
    settings.tracks,
  )

  const playback = useEditorPlayback(
    settings.startMs,
    settings.endMs,
  )

  const exports = usePodcastExports(token, recordingId)

  function update(changes: Partial<ExportSettings>) {
    playback.pause()

    setSettings(previous => ({
      ...previous,
      ...changes,
    }))
  }

  function updateTracks(selected: EditorTrack[]) {
    const nextDuration = getTimelineDuration(tracks, selected)

    const endMs = Math.min(
      settings.endMs,
      nextDuration,
    )

    const startMs = Math.max(
      0,
      Math.min(settings.startMs, endMs - 1000),
    )

    update({
      tracks: selected,
      startMs,
      endMs,
      primaryTrackId: selected.some(
        track => track.trackId === settings.primaryTrackId,
      )
        ? settings.primaryTrackId
        : selected[0]?.trackId,
      layout: settings.layout === 'side-by-side' && selected.length !== 2
        ? 'grid'
        : settings.layout,
    })

    playback.seek(startMs)
  }

  const selected = settings.tracks.map(configuration => ({
    configuration,
    track: tracks.find(
      item => item.id === configuration.trackId,
    )!,
  }))

  const speaker = settings.layout === 'speaker' &&
    selected.length > 1

  const ordered = speaker
    ? [...selected].sort((a, b) =>
      Number(b.track.id === settings.primaryTrackId) -
      Number(a.track.id === settings.primaryTrackId),
    )
    : selected

  const valid = settings.tracks.length > 0 &&
    settings.endMs - settings.startMs >= 1000 &&
    settings.endMs <= duration

  const selectClass = 'w-full rounded-lg border border-zinc-800 bg-[#1c1c20] p-2 text-sm'

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Podcast editor"
      className="fixed inset-0 z-[99999] isolate overflow-y-auto bg-[#111113] text-zinc-100"
    >
      <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-zinc-800 bg-[#111113] px-5 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            aria-label="Close editor"
            onClick={() => {
              playback.pause()
              onClose()
            }}
          >
            <X size={22} />
          </button>

          <Film size={20} />

          <div className="min-w-0">
            <h2 className="font-semibold">Podcast Editor</h2>
            <p className="text-xs text-zinc-400">
              {selected.length} of {tracks.length} shared tracks selected
            </p>
            <p className="truncate text-xs opacity-60">{title}</p>
          </div>
        </div>

        <button
          type="button"
          disabled={
            !valid ||
            exports.busy ||
            exports.activeJobs.length > 0
          }
          onClick={() => {
            playback.pause()
            void exports.create(settings)
          }}
          className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
        >
          {exports.busy ? 'Creating...' : 'Export Combined MP4'}
        </button>
      </header>

      <main className="mx-auto grid max-w-[1600px] gap-5 p-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-5">
          <section className="overflow-hidden rounded-xl border border-zinc-800">
            <div className="aspect-video max-h-[55vh] w-full bg-black">
              <div
                className="grid h-full w-full overflow-hidden"
                style={{
                  gridTemplateColumns: speaker
                    ? '3fr 1fr'
                    : ordered.length === 1
                      ? '1fr'
                      : 'repeat(2,minmax(0,1fr))',
                  gridTemplateRows: speaker
                    ? `repeat(${ordered.length - 1},minmax(0,1fr))`
                    : ordered.length > 2
                      ? 'repeat(2,minmax(0,1fr))'
                      : '1fr',
                }}
              >
                {ordered.map(({ track, configuration }, index) => (
                  <div
                    key={track.id}
                    className="min-h-0 min-w-0 overflow-hidden"
                    style={{
                      gridRow: speaker && index === 0
                        ? `span ${ordered.length - 1}`
                        : undefined,
                      gridColumn: !speaker &&
                        ordered.length === 3 &&
                        index === 2
                        ? '1 / -1'
                        : undefined,
                      width: !speaker &&
                        ordered.length === 3 &&
                        index === 2
                        ? '50%'
                        : undefined,
                      justifySelf: !speaker &&
                        ordered.length === 3 &&
                        index === 2
                        ? 'center'
                        : undefined,
                    }}
                  >
                    <TrackPreview
                      token={token}
                      track={track}
                      configuration={configuration}
                      position={playback.position}
                      playing={playback.playing}
                      fit={settings.fit}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-center gap-5 p-4">
              <button
                aria-label="Go to start"
                onClick={() => {
                  playback.pause()
                  playback.seek(settings.startMs)
                }}
              >
                <SkipBack size={19} />
              </button>

              <button
                aria-label={playback.playing ? 'Pause' : 'Play'}
                onClick={playback.toggle}
                className="rounded-full bg-indigo-600 p-3 text-white"
              >
                {playback.playing
                  ? <Pause size={20} />
                  : <Play size={20} />}
              </button>

              <button
                aria-label="Go to end"
                onClick={() => {
                  playback.pause()
                  playback.seek(settings.endMs)
                }}
              >
                <SkipForward size={19} />
              </button>

              <span className="font-mono text-xs opacity-70">
                {formatTimelineTime(playback.position)}
              </span>
            </div>
          </section>

          <EditorTimeline
            tracks={tracks}
            settings={settings}
            duration={duration}
            position={playback.position}
            onSeek={position => {
              playback.pause()
              playback.seek(position)
            }}
            onTrim={(startMs, endMs) => {
              update({ startMs, endMs })
              playback.seek(startMs)
            }}
          />

          <ExportHistory
            token={token}
            jobs={exports.jobs}
            onCancel={jobId => void exports.cancel(jobId)}
          />
        </div>

        <aside className="space-y-5">
          <section className="space-y-4 rounded-xl border border-zinc-800 p-4">
            <h3 className="font-semibold">Video settings</h3>

            <label className="block space-y-2 text-xs">
              <span>Layout</span>

              <select
                className={selectClass}
                value={settings.layout}
                onChange={event => update({
                  layout: event.target.value as ExportLayout,
                })}
              >
                <option value="grid">Grid</option>
                <option
                  value="side-by-side"
                  disabled={selected.length !== 2}
                >
                  Side by side
                </option>
                <option value="speaker">Primary speaker</option>
              </select>
            </label>

            {settings.layout === 'speaker' && (
              <label className="block space-y-2 text-xs">
                <span>Primary speaker</span>

                <select
                  className={selectClass}
                  value={settings.primaryTrackId}
                  onChange={event => update({
                    primaryTrackId: event.target.value,
                  })}
                >
                  {selected.map(({ track }) => (
                    <option key={track.id} value={track.id}>
                      {track.participantName}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="block space-y-2 text-xs">
              <span>Video fit</span>

              <select
                className={selectClass}
                value={settings.fit}
                onChange={event => update({
                  fit: event.target.value as VideoFit,
                })}
              >
                <option value="fit">Fit entire video</option>
                <option value="fill">Fill frame</option>
              </select>
            </label>

            <label className="block space-y-2 text-xs">
              <span>Resolution</span>

              <select
                className={selectClass}
                value={settings.resolution}
                onChange={event => update({
                  resolution: event.target.value as ExportResolution,
                })}
              >
                <option value="720p">720p HD</option>
                <option value="1080p">1080p Full HD</option>
              </select>
            </label>

            <label className="block space-y-2 text-xs">
              <span>Quality</span>

              <select
                className={selectClass}
                value={settings.quality}
                onChange={event => update({
                  quality: event.target.value as ExportQuality,
                })}
              >
                <option value="high">High quality</option>
                <option value="balanced">Balanced</option>
                <option value="small">Smaller file</option>
              </select>
            </label>
          </section>

          <TrackSettings
            tracks={tracks}
            selected={settings.tracks}
            onChange={updateTracks}
          />

          {exports.error && (
            <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-500">
              {exports.error}
            </p>
          )}

          <p className="text-xs leading-relaxed opacity-60">
            Preview synchronization can be adjusted using participant offsets.
            Exporting does not modify the original recordings.
          </p>
        </aside>
      </main>
    </div>,
    document.body,
  )
}
