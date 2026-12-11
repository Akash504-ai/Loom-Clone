import { useState } from 'react'
import {
  Monitor,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Circle,
  Pause,
  Play,
  Square,
  ShieldCheck,
} from 'lucide-react'

import { useRecorder } from '../hooks/useRecorder'
import { formatTime } from '../lib/recorder'
import VideoPreview from './VideoPreview'

export default function Recorder() {
  const [microphone, setMicrophone] = useState(true)
  const [systemAudio, setSystemAudio] = useState(false)

  const recorder = useRecorder()

  const active =
    recorder.status === 'recording' ||
    recorder.status === 'paused'

  return (
    <section className="mx-auto w-full max-w-3xl rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 sm:p-8">

      {recorder.status === 'stopped' && recorder.videoUrl ? (
        <VideoPreview
          url={recorder.videoUrl}
          extension={recorder.extension}
          onReset={recorder.reset}
        />
      ) : (
        <>
          <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950">

            {active ? (
              <>
                <div className="mb-5 flex items-center gap-2 text-sm text-zinc-400">
                  <span
                    className={`h-3 w-3 rounded-full ${
                      recorder.status === 'recording'
                        ? 'animate-pulse bg-red-500'
                        : 'bg-yellow-500'
                    }`}
                  />

                  {recorder.status === 'recording'
                    ? 'Recording'
                    : 'Paused'}
                </div>

                <div className="font-mono text-5xl tracking-tight">
                  {formatTime(recorder.seconds)}
                </div>
              </>
            ) : (
              <>
                <Monitor size={48} className="mb-5 text-zinc-500" />

                <h2 className="text-xl font-semibold">
                  Ready to record
                </h2>

                <p className="mt-2 text-sm text-zinc-500">
                  Capture your screen, window or browser tab.
                </p>
              </>
            )}
          </div>

          {!active && (
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <button
                disabled={recorder.starting}
                onClick={() => setMicrophone(!microphone)}
                className={`flex items-center gap-3 rounded-xl border p-4 text-left ${
                  microphone
                    ? 'border-zinc-500 bg-zinc-800'
                    : 'border-zinc-800'
                }`}
              >
                {microphone ? <Mic size={20} /> : <MicOff size={20} />}

                <div>
                  <div className="text-sm font-medium">Microphone</div>
                  <div className="text-xs text-zinc-500">
                    {microphone ? 'Enabled' : 'Disabled'}
                  </div>
                </div>
              </button>

              <button
                disabled={recorder.starting}
                onClick={() => setSystemAudio(!systemAudio)}
                className={`flex items-center gap-3 rounded-xl border p-4 text-left ${
                  systemAudio
                    ? 'border-zinc-500 bg-zinc-800'
                    : 'border-zinc-800'
                }`}
              >
                {systemAudio ? <Volume2 size={20} /> : <VolumeX size={20} />}

                <div>
                  <div className="text-sm font-medium">System audio</div>
                  <div className="text-xs text-zinc-500">
                    {systemAudio ? 'Enabled' : 'Disabled'}
                  </div>
                </div>
              </button>
            </div>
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
                onClick={() => recorder.start(microphone, systemAudio)}
                className="flex items-center gap-2 rounded-xl bg-red-600 px-8 py-4 font-semibold text-white hover:bg-red-500"
              >
                <Circle size={18} fill="currentColor" />

                {recorder.starting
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
                  className="flex items-center gap-2 rounded-xl border border-zinc-700 px-5 py-3"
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

      <div className="mt-7 flex items-center justify-center gap-2 text-xs text-zinc-500">
        <ShieldCheck size={15} />
        Your recordings never leave your device.
      </div>
    </section>
  )
}
