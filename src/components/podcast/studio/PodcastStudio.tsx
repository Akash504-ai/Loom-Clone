import { usePodcastRecording } from '../../../hooks/podcast/usePodcastRecording'
import RecordingControls from '../recording/RecordingControls'

import { useEffect, useState } from 'react'
import {
  Mic, MicOff, Video, VideoOff, PhoneOff,
  Copy, Check, Users, Settings2, Clock,
  ArrowLeft, Radio, ShieldCheck,
} from 'lucide-react'

import { useStudioSocket } from '../../../hooks/podcast/useStudioSocket'
import { useStudioMedia } from '../../../hooks/podcast/useStudioMedia'
import { useWebRTC } from '../../../hooks/podcast/useWebRTC'
import { useSessionTimer } from '../../../hooks/podcast/useSessionTimer'
import { podcastApi } from '../../../lib/podcast/api'
import type { PodcastSession } from '../../../types/podcast'

import ParticipantVideo from './ParticipantVideo'
import StudioChat from './StudioChat'

interface Props {
  session: PodcastSession
  onLeave: () => void
}

export default function PodcastStudio({ session, onLeave }: Props) {
  const realtime = useStudioSocket(session.token)
  const media = useStudioMedia()

  const [iceServers, setIceServers] = useState<RTCIceServer[]>([])
  const [microphoneId, setMicrophoneId] = useState('')
  const [cameraId, setCameraId] = useState('')
  const [showDevices, setShowDevices] = useState(false)
  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const room = realtime.roomState?.room || session.room
  const participant = realtime.roomState?.participant || session.participant
  const participants = realtime.roomState?.participants || [participant]

  const host = participant.role === 'HOST'
  const live = realtime.access.allowed && realtime.connected

  const timer = useSessionTimer(
    realtime.roomState?.endsAt ||
    new Date(
      new Date(room.scheduledAt).getTime() +
      room.durationMinutes * 60000,
    ).toISOString(),
  )

  const rtc = useWebRTC({
    socket: realtime.socket,
    participantId: participant.id,
    iceServers,
    localStream: media.stream,
    peers: realtime.peers,
    enabled: live && !timer.expired && !realtime.closed,
  })

  const activeRecording =
    realtime.roomState?.activeRecording ?? null

  const recordingActive = Boolean(activeRecording)

  const allConsented = participants
    .filter(item => item.status !== 'WAITING' && item.status !== 'REMOVED')
    .every(item => Boolean(item.consentedAt))

  const recording = usePodcastRecording({
    recording: activeRecording,
    roomId: room.id,
    participantId: participant.id,
    participantName: participant.name,
    title: room.title,
    durationMinutes: room.durationMinutes,
    stream: media.stream,
    allowed:
      live &&
      realtime.connected &&
      !realtime.closed &&
      !timer.expired &&
      Boolean(participant.consentedAt),
  })

  const { updateMedia } = realtime
  const { microphone, camera, stop } = media

  useEffect(() => {
    let active = true

    podcastApi.getIceServers(session.token)
      .then(result => {
        if (active) setIceServers(result.iceServers)
      })
      .catch(error => {
        if (active) setError(error.message)
      })

    return () => {
      active = false
    }
  }, [session.token])

  useEffect(() => {
    if (!live) return

    void updateMedia({
      microphone,
      camera,
      screen: false,
    }).catch(() => {})
  }, [live, microphone, camera, updateMedia])

  useEffect(() => {
    if (realtime.closed || timer.expired) {
      stop()
    }
  }, [realtime.closed, timer.expired, stop])

  async function action(callback: () => Promise<unknown>) {
    setBusy(true)
    setError('')

    try {
      await callback()

      if (realtime.connected) {
        await realtime.refresh().catch(() => {})
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Request failed')
    } finally {
      setBusy(false)
    }
  }

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(
        window.location.origin + '/?room=' + room.code,
      )

      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setError('Could not copy invitation link')
    }
  }

  async function leave() {
    if (host && !realtime.closed && !timer.expired) {
      if (!window.confirm('End this session for everyone?')) return

      setBusy(true)

      try {
        await podcastApi.endRoom(session.token)
      } catch (error) {
        setError(error instanceof Error ? error.message : 'Unable to end session')
        setBusy(false)
        return
      }
    }

    await recording.stop('INTERRUPTED')
    stop()
    onLeave()
  }

  const waiting = participants.filter(item => item.status === 'WAITING')

  const visiblePeers = realtime.peers.filter(
    peer => peer.participantId !== participant.id,
  )

  const displayError = error || recording.error || media.error || rtc.error || realtime.error

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            onClick={() => {
              if (recordingActive || recording.active) {
                if (!window.confirm('Leave and interrupt your local recording?')) return
              }

              void recording.stop('INTERRUPTED').finally(() => {
                stop()
                onLeave()
              })
            }}
            className="recly-muted mb-3 flex items-center gap-2 text-xs"
          >
            <ArrowLeft size={14} /> Podcast Studio
          </button>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold">{room.title}</h1>

            <span className={`rounded-full px-3 py-1 text-xs ${
              live
                ? 'bg-emerald-500/10 text-emerald-500'
                : 'bg-amber-500/10 text-amber-500'
            }`}>
              {realtime.closed ? 'Closed' : room.status}
            </span>
          </div>

          <p className="recly-muted mt-2 text-sm">
            {realtime.connected ? 'Connected' : 'Disconnected'}
            {' / '}
            {host ? 'Host' : 'Guest'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="recly-panel flex items-center gap-2 rounded-xl px-4 py-3 font-mono text-sm">
            <Clock size={16} />
            {timer.formatted}
          </div>

          <button
            onClick={copyInvite}
            className="flex items-center gap-2 rounded-xl border border-[var(--border)] px-4 py-3 text-sm"
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}
            {copied ? 'Copied' : 'Invite'}
          </button>
        </div>
      </div>

      {displayError && (
        <div role="alert" className="rounded-xl bg-red-500/10 p-4 text-sm text-red-500">
          {displayError}
        </div>
      )}

      {!live && !realtime.closed && (
        <div className="recly-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
          <div className="flex items-center gap-4">
            <div className="rounded-xl bg-violet-500/10 p-3 text-violet-500">
              <Radio size={24} />
            </div>

            <div>
              <h3 className="font-medium">
                {realtime.access.waiting
                  ? 'Waiting for host approval'
                  : 'Studio lobby'}
              </h3>

              <p className="recly-muted mt-1 text-sm">
                {host
                  ? 'Start the session when everyone is ready.'
                  : 'Your host will start the session shortly.'}
              </p>
            </div>
          </div>

          {host && ['SCHEDULED', 'WAITING'].includes(room.status) && (
            <button
              disabled={busy || !realtime.connected || timer.expired}
              onClick={() => void action(
                () => podcastApi.startRoom(session.token)
              )}
              className="rounded-xl bg-violet-600 px-5 py-3 text-sm font-medium text-white disabled:opacity-50"
            >
              Start session
            </button>
          )}
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-4">
          <div className={`grid gap-3 ${
            visiblePeers.length ? 'sm:grid-cols-2' : 'grid-cols-1'
          }`}>
            <ParticipantVideo
              name={participant.name}
              stream={media.stream}
              local
              microphone={media.microphone}
              camera={media.camera}
            />

            {visiblePeers.map(peer => (
              <ParticipantVideo
                key={peer.participantId}
                name={participants.find(
                  item => item.id === peer.participantId
                )?.name || 'Guest'}
                stream={rtc.remoteStreams[peer.participantId]}
                microphone={peer.media.microphone}
                camera={peer.media.camera}
                connectionState={rtc.connectionStates[peer.participantId]}
              />
            ))}
          </div>

          {!media.stream && !realtime.closed && (
            <div className="flex flex-wrap justify-center gap-3">
              <button
                disabled={media.loading}
                onClick={() => void media.initialize(
                  microphoneId || undefined,
                  cameraId || undefined,
                )}
                className="rounded-xl bg-violet-600 px-5 py-3 text-sm text-white"
              >
                Enable camera and microphone
              </button>

              <button
                disabled={media.loading}
                onClick={() => void media.initialize(
                  microphoneId || undefined,
                  undefined,
                  true,
                  false,
                )}
                className="rounded-xl border border-[var(--border)] px-5 py-3 text-sm"
              >
                Audio only
              </button>
            </div>
          )}

          <div className="recly-panel flex flex-wrap items-center justify-center gap-3 rounded-2xl p-4">
            <button
              aria-label="Toggle microphone"
              title="Toggle microphone"
              disabled={!media.stream?.getAudioTracks().length}
              onClick={media.toggleMicrophone}
              className={`rounded-xl p-4 disabled:opacity-40 ${
                media.microphone
                  ? 'bg-violet-500/10 text-violet-500'
                  : 'bg-red-500/10 text-red-500'
              }`}
            >
              {media.microphone ? <Mic size={20} /> : <MicOff size={20} />}
            </button>

            <button
              aria-label="Toggle camera"
              title="Toggle camera"
              disabled={!media.stream?.getVideoTracks().length}
              onClick={media.toggleCamera}
              className={`rounded-xl p-4 disabled:opacity-40 ${
                media.camera
                  ? 'bg-violet-500/10 text-violet-500'
                  : 'bg-red-500/10 text-red-500'
              }`}
            >
              {media.camera ? <Video size={20} /> : <VideoOff size={20} />}
            </button>

            <button
              aria-label="Device settings"
              title="Device settings"
              onClick={() => setShowDevices(value => !value)}
              className="rounded-xl border border-[var(--border)] p-4"
            >
              <Settings2 size={20} />
            </button>

            <button
              disabled={busy}
              onClick={() => void leave()}
              className="flex items-center gap-2 rounded-xl bg-red-600 px-5 py-4 text-sm font-medium text-white disabled:opacity-50"
            >
              <PhoneOff size={18} />
              {host && !realtime.closed ? 'End session' : 'Leave'}
            </button>
          </div>

          {recording.storageWarning && (
              <p
                role="status"
                className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-500"
              >
                {recording.storageWarning}
              </p>
            )}

            <RecordingControls
            host={host}
            live={live}
            recording={recordingActive}
            localActive={recording.active}
            allConsented={allConsented}
            connected={realtime.connected}
            mediaReady={Boolean(media.stream)}
            busy={busy}
            durationMs={recording.durationMs}
            sizeBytes={recording.sizeBytes}
            onStart={() => void action(async () => {
              await recording.prepareStorage()
              await podcastApi.startRecording(session.token)
            })}
            onStop={() => void action(async () => {
              await podcastApi.stopRecording(session.token)
              await recording.stop('COMPLETED')
            })}
          />

          {showDevices && (
            <div className="recly-panel space-y-4 rounded-2xl p-5">
              <h3 className="font-medium">Device settings</h3>

              <label className="block space-y-2 text-sm">
                <span>Microphone</span>
                <select
                  value={microphoneId}
                  onChange={e => setMicrophoneId(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] p-3"
                >
                  <option value="">Default microphone</option>
                  {media.devices.filter(
                    device => device.kind === 'audioinput'
                  ).map((device, index) => (
                    <option key={device.deviceId || index} value={device.deviceId}>
                      {device.label || 'Microphone ' + (index + 1)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-2 text-sm">
                <span>Camera</span>
                <select
                  value={cameraId}
                  onChange={e => setCameraId(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] p-3"
                >
                  <option value="">Default camera</option>
                  {media.devices.filter(
                    device => device.kind === 'videoinput'
                  ).map((device, index) => (
                    <option key={device.deviceId || index} value={device.deviceId}>
                      {device.label || 'Camera ' + (index + 1)}
                    </option>
                  ))}
                </select>
              </label>

              <button
                disabled={media.loading || realtime.closed || timer.expired || recordingActive}
                onClick={() => void media.initialize(
                  microphoneId || undefined,
                  cameraId || undefined,
                )}
                className="rounded-xl bg-violet-600 px-5 py-3 text-sm text-white"
              >
                Apply devices
              </button>
            </div>
          )}

          <div className="recly-panel flex items-center justify-between gap-4 rounded-2xl p-4">
            <div className="flex items-center gap-3">
              <ShieldCheck size={22} className="text-violet-500" />

              <div>
                <p className="text-sm font-medium">Recording consent</p>
                <p className="recly-muted text-xs">
                  Allow your audio and video to be recorded.
                </p>
              </div>
            </div>

            <input
              type="checkbox"
              checked={Boolean(participant.consentedAt)}
              disabled={busy || !live}
              onChange={e => {
                const consent = e.target.checked

                void action(async () => {
                  if (!consent) {
                    await recording.stop('INTERRUPTED')
                  } else {
                    await recording.prepareStorage()
                  }

                  await podcastApi.consent(session.token, consent)
                })
              }}
              className="h-5 w-5 accent-violet-500"
            />
          </div>
        </div>

        <aside className="space-y-4">
          <div className="recly-panel rounded-2xl p-4">
            <h3 className="mb-4 flex items-center gap-2 font-medium">
              <Users size={18} />
              Participants ({participants.length}/{room.maxParticipants})
            </h3>

            <div className="space-y-3">
              {participants.filter(
                item => item.status !== 'WAITING'
              ).map(item => (
                <div key={item.id} className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-500/15 text-sm text-violet-500">
                    {item.name.charAt(0).toUpperCase()}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {item.name}
                      {item.id === participant.id ? ' (You)' : ''}
                    </p>

                    <p className="recly-muted text-xs">
                      {item.role === 'HOST' ? 'Host' : 'Guest'}
                    </p>
                  </div>

                  {host && item.role === 'GUEST' && (
                    <button
                      disabled={busy}
                      onClick={() => {
                        if (window.confirm('Remove this participant?')) {
                          void action(() => podcastApi.manageParticipant(
                            session.token, item.id, 'remove',
                          ))
                        }
                      }}
                      className="text-xs text-red-500"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>

            {host && waiting.length > 0 && (
              <div className="mt-5 space-y-3 border-t border-[var(--border)] pt-4">
                <h4 className="text-sm font-medium">
                  Waiting room ({waiting.length})
                </h4>

                {waiting.map(item => (
                  <div key={item.id} className="rounded-xl bg-violet-500/5 p-3">
                    <p className="mb-3 text-sm">{item.name}</p>

                    <div className="flex gap-2">
                      <button
                        disabled={busy}
                        onClick={() => void action(
                          () => podcastApi.manageParticipant(
                            session.token, item.id, 'admit',
                          )
                        )}
                        className="flex-1 rounded-lg bg-violet-600 py-2 text-xs text-white"
                      >
                        Admit
                      </button>

                      <button
                        disabled={busy}
                        onClick={() => void action(
                          () => podcastApi.manageParticipant(
                            session.token, item.id, 'remove',
                          )
                        )}
                        className="flex-1 rounded-lg bg-red-500/10 py-2 text-xs text-red-500"
                      >
                        Deny
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <StudioChat
            messages={realtime.messages}
            participantId={participant.id}
            onSend={realtime.sendMessage}
            disabled={!live}
          />
        </aside>
      </div>
    </div>
  )
}
