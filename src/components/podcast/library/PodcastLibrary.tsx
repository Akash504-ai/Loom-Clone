import TrackTransfer from '../transfer/TrackTransfer'

import { useState } from 'react'
import {
  Download,
  Trash2,
  Mic,
  HardDrive,
  Clock,
  RefreshCw,
} from 'lucide-react'

import { usePodcastLibrary } from '../../../hooks/podcast/usePodcastLibrary'

function formatDuration(ms: number) {
  const seconds = Math.floor(ms / 1000)

  return [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ].map(value => String(value).padStart(2, '0')).join(':')
}

export default function PodcastLibrary() {
  const library = usePodcastLibrary()

  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')

  async function action(
    id: string,
    callback: () => Promise<unknown>,
  ) {
    setBusy(id)
    setError('')

    try {
      await callback()
    } catch (error) {
      setError(String(error))
    } finally {
      setBusy('')
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Podcast recordings</h2>
          <p className="recly-muted mt-1 text-xs">
            Original tracks saved on this device.
          </p>
        </div>

        <button
          title="Refresh recordings"
          aria-label="Refresh recordings"
          onClick={() => void library.refresh()}
          className="rounded-xl border border-[var(--border)] p-3"
        >
          <RefreshCw size={16} />
        </button>
      </div>

      {(error || library.error) && (
        <p role="alert" className="rounded-xl bg-red-500/10 p-4 text-sm text-red-500">
          {error || library.error}
        </p>
      )}

      {library.loading ? (
        <p className="recly-muted text-sm">Loading recordings...</p>
      ) : !library.tracks.length ? (
        <div className="recly-panel rounded-2xl p-10 text-center">
          <Mic size={32} className="mx-auto mb-4 text-violet-500" />
          <h3 className="font-medium">No podcast recordings yet</h3>
          <p className="recly-muted mt-2 text-sm">
            Your recorded sessions will appear here.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {library.tracks.map(track => (
            <article
              key={track.id}
              className="recly-panel space-y-4 rounded-2xl p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="rounded-xl bg-violet-500/10 p-3 text-violet-500">
                  <Mic size={22} />
                </div>

                <span className={`rounded-full px-3 py-1 text-[10px] ${
                  track.status === 'COMPLETED'
                    ? 'bg-emerald-500/10 text-emerald-500'
                    : track.status === 'RECORDING'
                      ? 'bg-red-500/10 text-red-500'
                      : 'bg-amber-500/10 text-amber-500'
                }`}>
                  {track.status}
                </span>
              </div>

              <div>
                <h3 className="truncate font-medium">{track.title}</h3>
                <p className="recly-muted mt-1 text-xs">
                  {track.participantName}
                </p>
                <p className="recly-muted mt-1 text-xs">
                  {new Date(track.startedAt).toLocaleString()}
                </p>
              </div>

              <div className="recly-muted flex flex-wrap gap-4 text-xs">
                <span className="flex items-center gap-2">
                  <Clock size={14} />
                  {formatDuration(track.durationMs)}
                </span>

                <span className="flex items-center gap-2">
                  <HardDrive size={14} />
                  {(track.sizeBytes / 1048576).toFixed(1)} MB
                </span>
              </div>

              <div className="flex gap-2">
                <button
                  disabled={
                    Boolean(busy) ||
                    track.status === 'RECORDING' ||
                    !track.chunkCount
                  }
                  onClick={() => void action(
                    track.id,
                    () => library.download(track.id),
                  )}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-violet-600 py-3 text-sm text-white disabled:opacity-40"
                >
                  <Download size={16} />
                  {busy === track.id ? 'Processing...' : 'Download track'}
                </button>

                <button
                  title="Delete recording"
                  aria-label="Delete recording"
                  disabled={
                    Boolean(busy) ||
                    track.status === 'RECORDING'
                  }
                  onClick={() => {
                    if (window.confirm('Permanently delete this local track?')) {
                      void action(
                        track.id,
                        () => library.remove(track.id),
                      )
                    }
                  }}
                  className="rounded-xl border border-[var(--border)] px-4 text-red-500 disabled:opacity-40"
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <TrackTransfer track={track} />
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
