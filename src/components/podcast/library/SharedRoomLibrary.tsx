import { useState } from 'react'
import { FolderOpen, X } from 'lucide-react'

import { podcastApi } from '../../../lib/podcast/api'
import { getHostRooms } from '../../../lib/podcast/session'

import SharedRecordings from './SharedRecordings'

interface SelectedRoom {
  title: string
  token: string
}

export default function SharedRoomLibrary() {
  const rooms = getHostRooms()

  const [selected, setSelected] = useState<SelectedRoom | null>(null)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')

  async function openRoom(code: string, secret: string) {
    setBusy(code)
    setError('')

    try {
      const session = await podcastApi.recoverHost(
        code,
        secret,
      )

      setSelected({
        title: session.room.title,
        token: session.token,
      })
    } catch (error) {
      setError(String(error))
    } finally {
      setBusy('')
    }
  }

  if (!rooms.length) return null

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">
          Shared podcast library
        </h2>

        <p className="recly-muted mt-1 text-xs">
          Access original tracks from your hosted sessions.
        </p>
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-500">
          {error}
        </p>
      )}

      {selected ? (
        <div className="space-y-3">
          <button
            onClick={() => setSelected(null)}
            className="recly-secondary flex items-center gap-2 rounded-xl px-4 py-2 text-xs"
          >
            <X size={14} />
            Close library
          </button>

          <SharedRecordings
            key={selected.token}
            token={selected.token}
            title={selected.title}
          />
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {rooms.map(room => (
            <button
              key={room.code}
              disabled={Boolean(busy)}
              onClick={() => void openRoom(
                room.code,
                room.hostSecret,
              )}
              className="recly-panel flex items-center gap-4 rounded-xl p-4 text-left disabled:opacity-50"
            >
              <FolderOpen
                size={24}
                className="shrink-0 text-violet-500"
              />

              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  {room.title}
                </p>

                <p className="recly-muted mt-1 text-xs">
                  {busy === room.code
                    ? 'Opening...'
                    : new Date(room.scheduledAt).toLocaleString()}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
