import { useEffect, useRef } from 'react'
import { MicOff, VideoOff, UserRound } from 'lucide-react'

interface Props {
  name: string
  stream?: MediaStream | null
  local?: boolean
  microphone?: boolean
  camera?: boolean
  connectionState?: RTCPeerConnectionState
}

export default function ParticipantVideo({
  name,
  stream,
  local = false,
  microphone = false,
  camera = false,
  connectionState,
}: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const video = videoRef.current

    if (!video) return

    video.srcObject = stream || null

    if (stream) {
      void video.play().catch(() => {})
    }

    return () => {
      video.srcObject = null
    }
  }, [stream])

  return (
    <div className="relative aspect-video overflow-hidden rounded-2xl border border-white/10 bg-zinc-900">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={local}
        className={`absolute inset-0 h-full w-full object-contain ${
          local ? '-scale-x-100' : ''
        } ${camera && stream ? 'opacity-100' : 'opacity-0'}`}
      />

      {(!camera || !stream) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-violet-500/15 text-violet-400">
            <UserRound size={28} />
          </div>

          <span className="text-sm text-zinc-400">
            Camera off
          </span>
        </div>
      )}

      <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-lg bg-black/70 px-3 py-2 text-sm text-white">
        {!microphone && <MicOff size={14} className="text-red-400" />}
        {!camera && <VideoOff size={14} className="text-zinc-400" />}

        {name}{local ? ' (You)' : ''}
      </div>

      {!local && connectionState && (
        <div className="absolute right-3 top-3 rounded-md bg-black/60 px-2 py-1 text-xs text-white">
          {connectionState}
        </div>
      )}
    </div>
  )
}
