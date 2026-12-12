import { useState } from 'react'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { useShortcuts } from '../hooks/useShortcuts'
import Countdown from './Countdown'
import {
  Monitor,
  Mic,
  Volume2,
  Camera,
  Circle,
  Pause,
  Play,
  Square,
  ShieldCheck,
  Settings2,
} from 'lucide-react'

import { useRecorder } from '../hooks/useRecorder'
import { useDevices } from '../hooks/useDevices'
import { formatTime } from '../lib/recorder'
import type { RecordingOptions } from '../types/recorder'
import VideoPreview from './VideoPreview'
import LivePreview from './LivePreview'

export default function Recorder() {
  const recorder = useRecorder()
  const devices = useDevices()

  const [settingsOpen, setSettingsOpen] = useState(false)
  const [permissionError, setPermissionError] = useState('')

  const [options, setOptions] = useLocalStorage<RecordingOptions>('recly-settings-v2', {
    microphone: true,
    systemAudio: false,
    webcam: false,
    microphoneId: '',
    cameraId: '',
    quality: '1080p',
    frameRate: 30,
    countdown: 3,
  })

  function update<K extends keyof RecordingOptions>(
    key: K,
    value: RecordingOptions[K],
  ) {
    setOptions(previous => ({ ...previous, [key]: value }))
  }

  const active =
    recorder.status === 'recording' ||
    recorder.status === 'paused'

  useShortcuts({
    active,
    paused: recorder.status === 'paused',
    onPause: recorder.pause,
    onResume: recorder.resume,
    onStop: recorder.stop,
  })

  const selectClass =
    'w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-3 text-sm outline-none'

  return (
    <section className="mx-auto w-full max-w-4xl rounded-2xl border border-[var(--border)] bg-[var(--surface)]/60 p-6 sm:p-8">

      {recorder.status === 'stopped' && recorder.videoUrl ? (
        <VideoPreview
          url={recorder.videoUrl}
          extension={recorder.extension}
          onReset={recorder.reset}
          saveStatus={recorder.saveStatus}
          saveError={recorder.saveError}
          onRetrySave={recorder.retrySave}
        />
      ) : (
        <>
          {recorder.status === 'countdown' ? (
            <Countdown seconds={recorder.countdown} />
          ) : active && recorder.preview ? (
            <div className="space-y-4">
              <LivePreview stream={recorder.preview} />

              <div className="flex items-center justify-center gap-3">
                <span className={`h-3 w-3 rounded-full ${
                  recorder.status === 'recording'
                    ? 'animate-pulse bg-red-500'
                    : 'bg-yellow-500'
                }`} />

                <span className="font-mono text-3xl">
                  {formatTime(recorder.seconds)}
                </span>

                <span className="text-sm capitalize text-[var(--muted)]">
                  {recorder.status}
                </span>
              </div>
            </div>
          ) : (
            <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--background)]">
              <Monitor size={48} className="mb-5 text-[var(--muted)]" />

              <h2 className="text-xl font-semibold">
                Ready to record
              </h2>

              <p className="mt-2 text-sm text-[var(--muted)]">
                Screen, window or browser tab.
              </p>
            </div>
          )}

          {!active && recorder.status !== 'countdown' && (
            <>
              <div className="mt-5 grid grid-cols-3 gap-3">
                {([
                  { key: 'microphone', label: 'Microphone', icon: Mic },
                  { key: 'systemAudio', label: 'System audio', icon: Volume2 },
                  { key: 'webcam', label: 'Webcam', icon: Camera },
                ] as const).map(item => (
                  <button
                    key={item.key}
                    disabled={recorder.starting}
                    onClick={() => update(item.key, !options[item.key])}
                    className={`flex flex-col items-center gap-2 rounded-xl border p-4 ${
                      options[item.key]
                        ? 'border-zinc-500 bg-[var(--surface-hover)]'
                        : 'border-[var(--border)] text-[var(--muted)]'
                    }`}
                  >
                    <item.icon size={22} />
                    <span className="text-sm">{item.label}</span>
                    <span className="text-xs">
                      {options[item.key] ? 'On' : 'Off'}
                    </span>
                  </button>
                ))}
              </div>

              <button
                disabled={recorder.starting}
                onClick={() => setSettingsOpen(!settingsOpen)}
                className="mt-4 flex w-full items-center justify-between rounded-xl border border-[var(--border)] p-4"
              >
                <span className="flex items-center gap-2 text-sm">
                  <Settings2 size={18} />
                  Recording settings
                </span>

                <span className="text-xs text-[var(--muted)]">
                  {options.quality} / {options.frameRate} FPS
                </span>
              </button>

              {settingsOpen && (
                <div className="mt-3 space-y-4 rounded-xl border border-[var(--border)] p-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="space-y-2">
                      <span className="text-xs text-[var(--muted)]">
                        Countdown
                      </span>

                      <select
                        className={selectClass}
                        value={options.countdown ?? 3}
                        onChange={e => update(
                          'countdown',
                          Number(e.target.value),
                        )}
                      >
                        <option value={0}>No countdown</option>
                        <option value={3}>3 seconds</option>
                        <option value={5}>5 seconds</option>
                        <option value={10}>10 seconds</option>
                      </select>
                    </label>
                    <label className="space-y-2">
                      <span className="text-xs text-[var(--muted)]">Resolution</span>
                      <select
                        className={selectClass}
                        value={options.quality}
                        onChange={e => update(
                          'quality',
                          e.target.value as RecordingOptions['quality'],
                        )}
                      >
                        <option value="720p">720p HD</option>
                        <option value="1080p">1080p Full HD</option>
                      </select>
                    </label>

                    <label className="space-y-2">
                      <span className="text-xs text-[var(--muted)]">Frame rate</span>
                      <select
                        className={selectClass}
                        value={options.frameRate}
                        onChange={e => update('frameRate', Number(e.target.value))}
                      >
                        <option value={24}>24 FPS</option>
                        <option value={30}>30 FPS</option>
                        <option value={60}>60 FPS</option>
                      </select>
                    </label>

                    <label className="space-y-2">
                      <span className="text-xs text-[var(--muted)]">Microphone</span>
                      <select
                        className={selectClass}
                        value={options.microphoneId}
                        onChange={e => update('microphoneId', e.target.value)}
                      >
                        <option value="">Default microphone</option>
                        {devices.microphones.filter(d => d.deviceId).map((d, i) => (
                          <option key={d.deviceId} value={d.deviceId}>
                            {d.label || `Microphone ${i + 1}`}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="space-y-2">
                      <span className="text-xs text-[var(--muted)]">Camera</span>
                      <select
                        className={selectClass}
                        value={options.cameraId}
                        onChange={e => update('cameraId', e.target.value)}
                      >
                        <option value="">Default camera</option>
                        {devices.cameras.filter(d => d.deviceId).map((d, i) => (
                          <option key={d.deviceId} value={d.deviceId}>
                            {d.label || `Camera ${i + 1}`}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <button
                    onClick={async () => {
                      setPermissionError('')

                      try {
                        await devices.requestPermissions()
                      } catch (err) {
                        setPermissionError(
                          err instanceof Error ? err.message : 'Permission denied.',
                        )
                      }
                    }}
                    className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm"
                  >
                    Detect microphones and cameras
                  </button>

                  {permissionError && (
                    <p className="text-sm text-red-400">{permissionError}</p>
                  )}
                </div>
              )}
            </>
          )}

          {recorder.error && (
            <p className="mt-4 rounded-lg bg-red-500/10 p-3 text-sm text-red-400">
              {recorder.error}
            </p>
          )}

          <div className="mt-6 flex justify-center gap-3">
            {!active ? (
              <button
                disabled={recorder.starting}
                onClick={() => recorder.start(options)}
                className="flex items-center gap-2 rounded-xl bg-red-600 px-8 py-4 font-semibold text-white hover:bg-red-500"
              >
                <Circle size={18} fill="currentColor" />
                {recorder.status === 'countdown'
                  ? 'Starting shortly...'
                  : recorder.starting
                    ? 'Preparing...'
                    : 'Start recording'}
              </button>
            ) : (
              <>
                <button
                  onClick={
                    recorder.status === 'paused'
                      ? recorder.resume
                      : recorder.pause
                  }
                  className="flex items-center gap-2 rounded-xl border border-[var(--border)] px-5 py-3"
                >
                  {recorder.status === 'paused' ? (
                    <><Play size={18} /> Resume</>
                  ) : (
                    <><Pause size={18} /> Pause</>
                  )}
                </button>

                <button
                  onClick={recorder.stop}
                  className="flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3"
                >
                  <Square size={18} fill="currentColor" />
                  Stop recording
                </button>
              </>
            )}
          </div>
        </>
      )}

      {active && (
        <div className="mt-5 flex flex-wrap justify-center gap-5 text-xs text-[var(--muted)]">
          <span>
            <kbd className="rounded border border-[var(--border)] px-2 py-1">
              Alt + Shift + P
            </kbd>
            {' '}Pause / Resume
          </span>

          <span>
            <kbd className="rounded border border-[var(--border)] px-2 py-1">
              Alt + Shift + S
            </kbd>
            {' '}Stop
          </span>
        </div>
      )}

      <div className="mt-7 flex items-center justify-center gap-2 text-xs text-[var(--muted)]">
        <ShieldCheck size={15} />
        Your recordings never leave your device.
      </div>
    </section>
  )
}
