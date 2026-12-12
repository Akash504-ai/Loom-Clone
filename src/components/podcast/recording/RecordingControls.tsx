import {
  Circle,
  Square,
  HardDrive,
  ShieldCheck,
} from 'lucide-react'

interface Props {
  host: boolean
  live: boolean
  recording: boolean
  localActive: boolean
  allConsented: boolean
  connected: boolean
  mediaReady: boolean
  busy: boolean
  durationMs: number
  sizeBytes: number
  onStart: () => void
  onStop: () => void
}

function formatDuration(ms: number) {
  const seconds = Math.floor(ms / 1000)

  return [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ].map(value => String(value).padStart(2, '0')).join(':')
}

export default function RecordingControls({
  host,
  live,
  recording,
  localActive,
  allConsented,
  connected,
  mediaReady,
  busy,
  durationMs,
  sizeBytes,
  onStart,
  onStop,
}: Props) {
  if (!live && !recording && !localActive) return null

  return (
    <div className="recly-panel space-y-4 rounded-2xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className={`rounded-xl p-3 ${
            recording
              ? 'bg-red-500/10 text-red-500'
              : 'bg-violet-500/10 text-violet-500'
          }`}>
            <Circle
              size={20}
              fill={recording ? 'currentColor' : 'none'}
              className={recording ? 'animate-pulse' : ''}
            />
          </div>

          <div>
            <h3 className="text-sm font-medium">
              {recording ? 'Recording in progress' : 'Studio recording'}
            </h3>

            <p className="recly-muted mt-1 text-xs">
              {localActive
                ? 'Your original track is being saved locally.'
                : recording
                  ? 'Local recording is not active yet.'
                  : 'Each participant records their own original track.'}
            </p>
          </div>
        </div>

        {host && (
          recording ? (
            <button
              disabled={busy || !connected}
              onClick={onStop}
              className="flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm text-white disabled:opacity-50"
            >
              <Square size={16} fill="currentColor" />
              Stop recording
            </button>
          ) : (
            <button
              disabled={
                busy ||
                !live ||
                !connected ||
                !allConsented ||
                !mediaReady
              }
              onClick={onStart}
              className="flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm text-white disabled:opacity-40"
            >
              <Circle size={16} fill="currentColor" />
              Start recording
            </button>
          )
        )}
      </div>

      {recording && (
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-red-500/5 p-4">
            <p className="text-xs font-medium text-red-500">LOCAL REC</p>
            <p className="mt-2 font-mono text-xl">
              {formatDuration(durationMs)}
            </p>
          </div>

          <div className="rounded-xl bg-violet-500/5 p-4">
            <p className="recly-muted flex items-center gap-2 text-xs">
              <HardDrive size={14} /> Saved locally
            </p>
            <p className="mt-2 font-mono text-xl">
              {(sizeBytes / 1048576).toFixed(1)} MB
            </p>
          </div>
        </div>
      )}

      {!recording && (
        <div className="flex items-center gap-2 text-xs">
          <ShieldCheck
            size={16}
            className={allConsented
              ? 'text-emerald-500'
              : 'text-amber-500'}
          />

          <span className="recly-muted">
            {allConsented
              ? 'All admitted participants have consented.'
              : 'Waiting for recording consent from all participants.'}
          </span>
        </div>
      )}
    </div>
  )
}
