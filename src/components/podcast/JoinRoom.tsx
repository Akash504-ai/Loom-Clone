import { useEffect, useState, type FormEvent } from 'react'
import { Mic, Clock, Users, CalendarDays } from 'lucide-react'
import { podcastApi } from '../../lib/podcast/api'
import type { PodcastRoom, PodcastSession } from '../../types/podcast'

interface Props {
  code: string
  onJoined: (session: PodcastSession) => void
  onBack: () => void
}

export default function JoinRoom({ code, onJoined, onBack }: Props) {
  const [room, setRoom] = useState<PodcastRoom | null>(null)
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [joining, setJoining] = useState(false)

  useEffect(() => {
    let active = true

    podcastApi.getRoom(code)
      .then(result => {
        if (active) setRoom(result.room)
      })
      .catch(error => {
        if (active) setError(error.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [code])

  async function join(event: FormEvent) {
    event.preventDefault()
    setJoining(true)
    setError('')

    try {
      onJoined(await podcastApi.joinRoom(code, name))
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to join')
    } finally {
      setJoining(false)
    }
  }

  const ended = room && [
    'COMPLETED', 'CANCELLED', 'EXPIRED',
  ].includes(room.status)

  return (
    <div className="flex min-h-[70vh] items-center justify-center p-4">
      <div className="recly-panel w-full max-w-lg rounded-3xl p-8">
        <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-500">
          <Mic size={26} />
        </div>

        <p className="recly-muted mb-2 text-xs uppercase tracking-widest">
          Recly Podcast Studio
        </p>

        <h1 className="text-2xl font-semibold">
          {loading ? 'Loading invitation...' : room?.title || 'Join a studio'}
        </h1>

        {room && (
          <>
            <p className="recly-muted mt-3 text-sm">{room.description}</p>

            <div className="recly-muted my-6 space-y-3 text-sm">
              <div className="flex items-center gap-3">
                <CalendarDays size={16} />
                {new Date(room.scheduledAt).toLocaleString()}
              </div>

              <div className="flex items-center gap-3">
                <Clock size={16} />
                {room.durationMinutes / 60} hour session
              </div>

              <div className="flex items-center gap-3">
                <Users size={16} />
                Up to {room.maxParticipants} participants
              </div>
            </div>

            {ended ? (
              <p className="rounded-xl bg-red-500/10 p-4 text-sm text-red-500">
                This session has ended.
              </p>
            ) : (
              <form onSubmit={join} className="space-y-4">
                <label className="block space-y-2 text-sm">
                  <span>Your display name</span>
                  <input
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Enter your name"
                    required
                    maxLength={60}
                    className="w-full rounded-xl border border-[var(--border)] bg-transparent p-3 outline-none focus:border-violet-500"
                  />
                </label>

                <button
                  disabled={joining}
                  className="w-full rounded-xl bg-violet-600 py-3 font-medium text-white disabled:opacity-50"
                >
                  {joining ? 'Joining...' : 'Join studio'}
                </button>
              </form>
            )}
          </>
        )}

        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-red-500/10 p-3 text-sm text-red-500">
            {error}
          </p>
        )}

        <button
          onClick={onBack}
          className="recly-muted mt-6 text-sm hover:text-violet-500"
        >
          Back to Recly
        </button>
      </div>
    </div>
  )
}
