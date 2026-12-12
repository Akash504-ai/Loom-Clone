import { PodcastEditor } from '../editor/PodcastEditor'
import { useState, useRef, useEffect } from 'react'

import {
  Download,
  RefreshCw,
  Users,
  HardDrive,
  Clock,
  X,
} from 'lucide-react'

import { useSharedRecordings } from '../../../hooks/podcast/useSharedRecordings'
import { downloadSharedTrack } from '../../../lib/podcast/transfer/download'

import type { SharedTrack } from '../../../types/podcast/transfer'

interface Props {
  token: string
  title: string
}

export default function SharedRecordings({
  token,
  title,
}: Props) {
  const library = useSharedRecordings(token)

  const [editor, setEditor] = useState<{
    recordingId: string
    tracks: SharedTrack[]
  } | null>(null)


  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [loaded, setLoaded] = useState(false)

  const controllerRef = useRef<AbortController | null>(null)

  useEffect(() => {
    return () => controllerRef.current?.abort()
  }, [])

  async function download(track: SharedTrack) {
    if (controllerRef.current) return

    const controller = new AbortController()

    controllerRef.current = controller

    setBusy(track.id)
    setError('')

    try {
      await downloadSharedTrack(
        token,
        track,
        controller.signal,
      )
    } catch (error) {
      if (
        !controller.signal.aborted &&
        !(error instanceof DOMException && error.name === 'AbortError')
      ) {
        setError(String(error))
      }
    } finally {
      controllerRef.current = null
      setBusy('')
    }
  }

  return (
    <section className="recly-panel space-y-5 rounded-2xl p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-semibold">
            <Users size={18} />
            Shared recordings
          </h2>

          <p className="recly-muted mt-1 text-xs">
            {title}
          </p>
        </div>

        <button
          disabled={library.loading}
          onClick={() => {
            setLoaded(true)
            void library.refresh()
          }}
          className="recly-secondary flex items-center gap-2 rounded-xl px-4 py-2 text-xs"
        >
          <RefreshCw
            size={14}
            className={library.loading ? 'animate-spin' : ''}
          />

          {loaded ? 'Refresh' : 'Load tracks'}
        </button>
      </div>

      {(error || library.error) && (
        <p role="alert" className="text-sm text-red-500">
          {error || library.error}
        </p>
      )}

      {!loaded ? (
        <p className="recly-muted text-sm">
          Load recordings shared by podcast participants.
        </p>
      ) : library.loading ? (
        <p className="recly-muted text-sm">
          Loading shared recordings...
        </p>
      ) : !library.recordings.length ? (
        <p className="recly-muted text-sm">
          No finished recordings yet.
        </p>
      ) : (
        library.recordings.map(({ recording, tracks }) => (
          <article
            key={recording.id}
            className="space-y-4 rounded-xl border border-[var(--border)] p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-medium">
                  {new Date(recording.startedAt).toLocaleString()}
                </h3>

                <p className="recly-muted mt-1 text-xs">
                  {tracks.length} shared track(s)
                </p>
              </div>

              <span className="recly-muted text-xs">
                {recording.status}
              </span>
            </div>

            {!tracks.length && (
              <p className="recly-muted text-xs">
                Waiting for participants to share their tracks.
              </p>
            )}

            

              {tracks.length > 0 && (
                <button
                  type="button"
                  onClick={() => setEditor({
                    recordingId: recording.id,
                    tracks,
                  })}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white"
                >
                  Open Podcast Editor
                </button>
              )}

              {tracks.map(track => (
              <div
                key={track.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--surface-hover)] p-4"
              >
                <div>
                  <p className="text-sm font-medium">
                    {track.participantName}
                  </p>

                  <div className="recly-muted mt-2 flex flex-wrap gap-3 text-xs">
                    <span className="flex items-center gap-1">
                      <HardDrive size={12} />
                      {(track.sizeBytes / 1048576).toFixed(1)} MB
                    </span>

                    <span className="flex items-center gap-1">
                      <Clock size={12} />
                      {Math.round(track.durationMs / 1000)}s
                    </span>
                  </div>
                </div>

                {busy === track.id ? (
                  <button
                    onClick={() => controllerRef.current?.abort()}
                    className="recly-secondary flex items-center gap-2 rounded-lg px-3 py-2 text-xs"
                  >
                    <X size={14} />
                    Cancel
                  </button>
                ) : (
                  <button
                    disabled={Boolean(busy)}
                    onClick={() => void download(track)}
                    className="flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-xs text-white disabled:opacity-40"
                  >
                    <Download size={14} />
                    Download
                  </button>
                )}
              </div>
            ))}
          </article>
        ))
      )}
    
      {editor && (
        <PodcastEditor
          token={token}
          recordingId={editor.recordingId}
          title={title}
          tracks={
            library.recordings.find(
              item => item.recording.id === editor.recordingId,
            )?.tracks ?? editor.tracks
          }
          onClose={() => setEditor(null)}
        />
      )}
    </section>
  )
}
