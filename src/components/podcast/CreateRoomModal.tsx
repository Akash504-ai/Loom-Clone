import { useState, type FormEvent } from 'react'
import { CalendarDays, Video, X } from 'lucide-react'
import { podcastApi } from '../../lib/podcast/api'
import type { PodcastSession } from '../../types/podcast'

interface Props {
  onClose: () => void
  onCreated: (session: PodcastSession) => void
}

export default function CreateRoomModal({ onClose, onCreated }: Props) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [hostName, setHostName] = useState('')
  const [scheduled, setScheduled] = useState(false)
  const [scheduledAt, setScheduledAt] = useState('')
  const [duration, setDuration] = useState<60 | 120 | 180 | 240>(120)
  const [participants, setParticipants] = useState(4)
  const [waitingRoom, setWaitingRoom] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent) {
    event.preventDefault()
    setLoading(true)
    setError('')

    try {
      const session = await podcastApi.createRoom({
        title,
        description,
        hostName,
        scheduledAt: scheduled
          ? new Date(scheduledAt).toISOString()
          : undefined,
        durationMinutes: duration,
        maxParticipants: participants,
        waitingRoom,
      })

      onCreated(session)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Creation failed')
    } finally {
      setLoading(false)
    }
  }

  const inputClass = 'w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 outline-none focus:border-violet-500'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm">
      <form
        onSubmit={submit}
        className="recly-panel max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl p-6"
      >
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold">Create a studio</h2>
            <p className="recly-muted mt-1 text-sm">
              Set up your next podcast session.
            </p>
          </div>

          <button type="button" onClick={onClose} disabled={loading}>
            <X size={20} />
          </button>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-3">
          {[
            { value: false, label: 'Start now', Icon: Video },
            { value: true, label: 'Schedule', Icon: CalendarDays },
          ].map(({ value, label, Icon }) => (
            <button
              type="button"
              key={label}
              onClick={() => setScheduled(value)}
              className={`flex items-center justify-center gap-2 rounded-xl border p-4 ${
                scheduled === value
                  ? 'border-violet-500 bg-violet-500/10 text-violet-500'
                  : 'border-[var(--border)]'
              }`}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </div>

        <div className="space-y-4">
          <label className="block space-y-2 text-sm">
            <span>Session title</span>
            <input
              className={inputClass}
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="The next big conversation"
              minLength={3}
              maxLength={120}
              required
            />
          </label>

          <label className="block space-y-2 text-sm">
            <span>Your name</span>
            <input
              className={inputClass}
              value={hostName}
              onChange={e => setHostName(e.target.value)}
              placeholder="Host name"
              maxLength={60}
              required
            />
          </label>

          <label className="block space-y-2 text-sm">
            <span>Description (optional)</span>
            <textarea
              className={inputClass}
              value={description}
              onChange={e => setDescription(e.target.value)}
              maxLength={1000}
              rows={2}
            />
          </label>

          {scheduled && (
            <label className="block space-y-2 text-sm">
              <span>Starting date and time</span>
              <input
                type="datetime-local"
                className={inputClass}
                value={scheduledAt}
                onChange={e => setScheduledAt(e.target.value)}
                required
              />
            </label>
          )}

          <div className="grid grid-cols-2 gap-4">
            <label className="block space-y-2 text-sm">
              <span>Duration</span>
              <select
                className={inputClass}
                value={duration}
                onChange={e => setDuration(
                  Number(e.target.value) as 60 | 120 | 180 | 240
                )}
              >
                <option value={60}>1 hour</option>
                <option value={120}>2 hours</option>
                <option value={180}>3 hours</option>
                <option value={240}>4 hours</option>
              </select>
            </label>

            <label className="block space-y-2 text-sm">
              <span>Participants</span>
              <select
                className={inputClass}
                value={participants}
                onChange={e => setParticipants(Number(e.target.value))}
              >
                <option value={2}>2 people</option>
                <option value={3}>3 people</option>
                <option value={4}>4 people</option>
              </select>
            </label>
          </div>

          <label className="flex items-center justify-between rounded-xl border border-[var(--border)] p-4">
            <div>
              <p className="text-sm font-medium">Waiting room</p>
              <p className="recly-muted text-xs">
                Approve guests before they enter.
              </p>
            </div>

            <input
              type="checkbox"
              checked={waitingRoom}
              onChange={e => setWaitingRoom(e.target.checked)}
              className="h-5 w-5 accent-violet-500"
            />
          </label>

          {error && (
            <p role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-red-500">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-violet-600 py-3 font-medium text-white disabled:opacity-50"
          >
            {loading
              ? 'Creating studio...'
              : scheduled ? 'Schedule session' : 'Create studio'}
          </button>
        </div>
      </form>
    </div>
  )
}
