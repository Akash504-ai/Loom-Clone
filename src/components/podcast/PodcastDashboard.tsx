import SharedRoomLibrary from './library/SharedRoomLibrary'

import { recoverInterruptedRecordings } from '../../lib/podcast/recovery/recover'

import PodcastLibrary from './library/PodcastLibrary'
import { useEffect, useState } from 'react'
import {
  Mic, Plus, CalendarDays, Clock, Users,
  ArrowUpRight, Link2, Trash2, Radio,
} from 'lucide-react'

import CreateRoomModal from './CreateRoomModal'
import JoinRoom from './JoinRoom'
import PodcastStudio from './studio/PodcastStudio'

import { podcastApi } from '../../lib/podcast/api'
import {
  saveSession,
  getSession,
  clearSession,
  getHostRooms,
  removeHostRoom,
} from '../../lib/podcast/session'

import type { PodcastSession } from '../../types/podcast'

export default function PodcastDashboard() {
  const [showCreate, setShowCreate] = useState(false)
  const [joinInput, setJoinInput] = useState('')
  const [joinCode, setJoinCode] = useState(
    () => new URLSearchParams(window.location.search).get('room') || '',
  )

  const [session, setSession] = useState<PodcastSession | null>(() => {
    const saved = getSession()
    const code = new URLSearchParams(window.location.search).get('room')

    return code && saved?.room.code !== code ? null : saved
  })

  const [rooms, setRooms] = useState(getHostRooms)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')

  const [recoveredCount, setRecoveredCount] = useState(0)

  useEffect(() => {
    let active = true

    void recoverInterruptedRecordings()
      .then(ids => {
        if (active && ids.length) {
          setRecoveredCount(ids.length)
        }
      })
      .catch(console.error)

    return () => {
      active = false
    }
  }, [])

  function enter(next: PodcastSession) {
    saveSession(next)
    setSession(next)
    setRooms(getHostRooms())
    setShowCreate(false)
    setJoinCode('')
    setError('')

    window.history.replaceState(
      null, '', '/?room=' + next.room.code,
    )
  }

  function leave() {
    clearSession()
    setSession(null)
    setJoinCode('')
    window.history.replaceState(null, '', '/')
  }

  async function recover(code: string, secret: string) {
    setBusy(code)
    setError('')

    try {
      enter(await podcastApi.recoverHost(code, secret))
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to open room')
    } finally {
      setBusy('')
    }
  }

  function join() {
    const input = joinInput.trim()

    try {
      const code = input.includes('://')
        ? new URL(input).searchParams.get('room')
        : input

      if (!code || !/^[a-f0-9]{32}$/.test(code)) {
        throw new Error('Enter a valid invitation link or room code')
      }

      setJoinCode(code)
      setError('')
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Invalid invitation')
    }
  }

  if (session) {
    return (
      <PodcastStudio
        key={session.token}
        session={session}
        onLeave={leave}
      />
    )
  }

  if (joinCode) {
    return (
      <JoinRoom
        code={joinCode}
        onJoined={enter}
        onBack={leave}
      />
    )
  }

  return (
    <div className="space-y-8">
      <div className="relative overflow-hidden rounded-3xl border border-violet-500/20 bg-violet-500/5 p-7 sm:p-10">
        <div className="relative z-10 max-w-xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-500">
            <Radio size={14} /> Podcast Studio
          </div>

          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Great conversations start here.
          </h1>

          <p className="recly-muted mt-4 max-w-lg text-sm leading-relaxed">
            Create a private studio, invite your guests, and connect
            through real-time audio and video.
          </p>

          <button
            onClick={() => setShowCreate(true)}
            className="mt-6 flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-medium text-white"
          >
            <Plus size={18} />
            Create a studio
          </button>
        </div>

        <Mic
          size={220}
          strokeWidth={0.6}
          className="pointer-events-none absolute -bottom-12 -right-8 rotate-12 text-violet-500/10"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { Icon: Users, title: 'Up to 4 people', detail: 'Private group sessions' },
          { Icon: Clock, title: 'Up to 4 hours', detail: 'Long-form conversations' },
          { Icon: CalendarDays, title: 'Schedule ahead', detail: 'Plan your next session' },
        ].map(({ Icon, title, detail }) => (
          <div key={title} className="recly-panel rounded-2xl p-5">
            <Icon size={21} className="mb-4 text-violet-500" />
            <h3 className="text-sm font-medium">{title}</h3>
            <p className="recly-muted mt-1 text-xs">{detail}</p>
          </div>
        ))}
      </div>

      <div className="recly-panel rounded-2xl p-5">
        <h2 className="flex items-center gap-2 font-medium">
          <Link2 size={18} /> Join a studio
        </h2>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            value={joinInput}
            onChange={e => setJoinInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') join()
            }}
            placeholder="Paste an invitation link or room code"
            className="min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-transparent px-4 py-3 text-sm outline-none focus:border-violet-500"
          />

          <button
            onClick={join}
            className="rounded-xl bg-violet-600 px-6 py-3 text-sm text-white"
          >
            Join studio
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-red-500/10 p-4 text-sm text-red-500">
          {error}
        </p>
      )}

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Your studios</h2>
          <span className="recly-muted text-xs">{rooms.length} saved</span>
        </div>

        {!rooms.length ? (
          <div className="recly-panel rounded-2xl p-12 text-center">
            <Mic size={32} className="mx-auto mb-4 text-violet-500" />
            <h3 className="font-medium">No studios yet</h3>
            <p className="recly-muted mt-2 text-sm">
              Create your first podcast session.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {rooms.map(room => (
              <div key={room.code} className="recly-panel rounded-2xl p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="rounded-xl bg-violet-500/10 p-3 text-violet-500">
                    <Mic size={22} />
                  </div>

                  <button
                    aria-label="Forget saved studio"
                    title="Forget saved studio"
                    onClick={() => {
                      if (window.confirm(
                        'Remove the saved host credentials from this device?'
                      )) {
                        removeHostRoom(room.code)
                        setRooms(getHostRooms())
                      }
                    }}
                    className="recly-muted hover:text-red-500"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <h3 className="mt-4 truncate font-medium">{room.title}</h3>

                <p className="recly-muted mt-2 text-xs">
                  {new Date(room.scheduledAt).toLocaleString()}
                </p>

                <p className="recly-muted mt-1 text-xs">
                  {room.durationMinutes / 60} hour session
                </p>

                <div className="mt-5 flex gap-2">
                  <button
                    disabled={Boolean(busy)}
                    onClick={() => void recover(room.code, room.hostSecret)}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-violet-600 py-3 text-sm text-white disabled:opacity-50"
                  >
                    {busy === room.code ? 'Opening...' : 'Open studio'}
                    <ArrowUpRight size={16} />
                  </button>

                  <button
                    aria-label="Copy invitation"
                    onClick={() => {
                      void navigator.clipboard.writeText(
                        window.location.origin + '/?room=' + room.code,
                      ).catch(() => setError('Could not copy invitation'))
                    }}
                    className="rounded-xl border border-[var(--border)] px-4"
                  >
                    <Link2 size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {recoveredCount > 0 && (
        <div role="status" className="rounded-xl bg-amber-500/10 p-4 text-sm text-amber-500">
          Recovered {recoveredCount} interrupted recording(s).
          Download and verify the recovered tracks below.
        </div>
      )}

      <SharedRoomLibrary />

      <PodcastLibrary />

      {showCreate && (
        <CreateRoomModal
          onClose={() => setShowCreate(false)}
          onCreated={enter}
        />
      )}
    </div>
  )
}
