import { useEffect, useState } from 'react'
import {
  Search,
  Scissors,
  Video,
  Play,
  Download,
  Pencil,
  Trash2,
  X,
  Film,
  Loader2,
} from 'lucide-react'

import { useLibrary } from '../hooks/useLibrary'
import {
  deleteRecording,
  renameRecording,
  downloadRecording,
} from '../lib/library'
import { formatTime } from '../lib/recorder'
import type { SavedRecording } from '../types/library'
import StorageUsage from './StorageUsage'
import VideoEditor from './VideoEditor'
import { formatBytes } from '../lib/formatBytes'

function RecordingThumbnail({ blob }: { blob: Blob }) {
  const [url, setUrl] = useState('')

  useEffect(() => {
    const objectUrl = URL.createObjectURL(blob)

    const timer = window.setTimeout(() => {
      setUrl(objectUrl)
    }, 0)

    return () => {
      window.clearTimeout(timer)
      URL.revokeObjectURL(objectUrl)
    }
  }, [blob])

  return (
    <div className="relative aspect-video overflow-hidden bg-black">
      {url && (
        <video
          src={url}
          preload="metadata"
          muted
          playsInline
          className="h-full w-full object-contain"
        />
      )}

      <div className="absolute inset-0 flex items-center justify-center bg-black/20">
        <div className="rounded-full bg-black/60 p-4">
          <Play size={22} fill="white" />
        </div>
      </div>
    </div>
  )
}

function RecordingPlayer({
  recording,
  onClose,
}: {
  recording: SavedRecording
  onClose: () => void
}) {
  const [url, setUrl] = useState('')

  useEffect(() => {
    const objectUrl = URL.createObjectURL(recording.blob)

    const timer = window.setTimeout(() => {
      setUrl(objectUrl)
    }, 0)

    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }

    window.addEventListener('keydown', onKey)

    return () => {
      window.clearTimeout(timer)
      URL.revokeObjectURL(objectUrl)
      window.removeEventListener('keydown', onKey)
    }
  }, [recording.blob, onClose])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={recording.title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-5 backdrop-blur-sm"
    >
      <div className="w-full max-w-5xl overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--background)]">
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border)] p-5">
          <h2 className="truncate font-medium">{recording.title}</h2>

          <button onClick={onClose} aria-label="Close player">
            <X size={22} />
          </button>
        </div>

        {url && (
          <video
            src={url}
            controls
            autoPlay
            playsInline
            className="max-h-[65vh] w-full bg-black"
          />
        )}

        <div className="flex items-center justify-between p-5">
          <p className="text-sm text-[var(--muted)]">
            {formatTime(recording.duration)} / {formatBytes(recording.size)}
          </p>

          <button
            onClick={() => downloadRecording(recording)}
            className="flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm text-black"
          >
            <Download size={16} />
            Download
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Library() {
  const { recordings, loading, error } = useLibrary()

  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<SavedRecording | null>(null)
  const [sort, setSort] = useState('newest')
  const [selected, setSelected] = useState<SavedRecording | null>(null)
  const [actionError, setActionError] = useState('')

  const totalBytes = recordings.reduce(
    (total, item) => total + item.size,
    0,
  )

  const filtered = recordings
    .filter(item => item.title.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      if (sort === 'oldest') return a.createdAt - b.createdAt
      if (sort === 'largest') return b.size - a.size
      if (sort === 'name') return a.title.localeCompare(b.title)

      return b.createdAt - a.createdAt
    })

  async function rename(recording: SavedRecording) {
    const title = window.prompt('Recording name', recording.title)

    if (!title?.trim()) return

    setActionError('')

    try {
      await renameRecording(recording.id, title)
    } catch {
      setActionError('Unable to rename recording.')
    }
  }

  async function remove(recording: SavedRecording) {
    if (!window.confirm(`Delete "${recording.title}" permanently?`)) return

    setActionError('')

    try {
      await deleteRecording(recording.id)
    } catch {
      setActionError('Unable to delete recording.')
    }
  }

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">
          My recordings
        </h1>

        <p className="mt-2 text-sm text-[var(--muted)]">
          {recordings.length} recordings stored on this device.
        </p>
      </div>

      <StorageUsage totalBytes={totalBytes} />

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex min-w-48 flex-1 items-center gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
          <Search size={18} className="text-[var(--muted)]" />

          <input
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder="Search recordings..."
            className="w-full bg-transparent text-sm outline-none"
          />
        </div>

        <select
          value={sort}
          onChange={event => setSort(event.target.value)}
          className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="largest">Largest first</option>
          <option value="name">Name A-Z</option>
        </select>
      </div>

      {(error || actionError) && (
        <p className="rounded-lg bg-red-500/10 p-4 text-sm text-red-400">
          {error || actionError}
        </p>
      )}

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-[var(--muted)]" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex min-h-80 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border)]">
          <Film size={42} className="mb-4 text-[var(--muted)]" />

          <h2 className="font-medium">
            {search ? 'No matching recordings' : 'No recordings yet'}
          </h2>

          <p className="mt-2 text-sm text-[var(--muted)]">
            {search
              ? 'Try a different search.'
              : 'Your recordings will automatically appear here.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map(recording => (
            <article
              key={recording.id}
              className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]"
            >
              <button
                onClick={() => setSelected(recording)}
                className="block w-full"
                aria-label={`Play ${recording.title}`}
              >
                <RecordingThumbnail blob={recording.blob} />
              </button>

              <div className="space-y-3 p-4">
                <h3
                  className="truncate text-sm font-medium"
                  title={recording.title}
                >
                  {recording.title}
                </h3>

                <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
                  <Video size={14} />
                  {formatTime(recording.duration)}
                  <span>/</span>
                  {formatBytes(recording.size)}
                </div>

                <p className="text-xs text-[var(--muted)]">
                  {new Date(recording.createdAt).toLocaleString()}
                </p>

                <div className="flex gap-2 border-t border-[var(--border)] pt-3">
                  <button
                    onClick={() => setSelected(recording)}
                    className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[var(--surface-hover)] px-3 py-2 text-xs"
                  >
                    <Play size={14} />
                    Play
                  </button>

                  <button
                    onClick={() => setEditing(recording)}
                    title="Edit video"
                    aria-label="Edit video"
                    className="rounded-lg border border-[var(--border)] p-2 text-[#8b6bff]"
                  >
                    <Scissors size={16} />
                  </button>

                  <button
                    onClick={() => downloadRecording(recording)}
                    title="Download"
                    aria-label="Download"
                    className="rounded-lg border border-[var(--border)] p-2"
                  >
                    <Download size={16} />
                  </button>

                  <button
                    onClick={() => void rename(recording)}
                    title="Rename"
                    aria-label="Rename"
                    className="rounded-lg border border-[var(--border)] p-2"
                  >
                    <Pencil size={16} />
                  </button>

                  <button
                    onClick={() => void remove(recording)}
                    title="Delete"
                    aria-label="Delete"
                    className="rounded-lg border border-[var(--border)] p-2 text-red-400"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {editing && (
        <VideoEditor
          recording={editing}
          onClose={() => setEditing(null)}
        />
      )}

      {selected && (
        <RecordingPlayer
          recording={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </section>
  )
}
