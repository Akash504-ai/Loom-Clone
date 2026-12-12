import { useEffect, useRef, useState } from 'react'

import { getTrackPreview } from '../../../lib/podcast/editor/preview'
import { getTrackTime } from '../../../lib/podcast/editor/timeline'

import type { SharedTrack } from '../../../types/podcast/transfer'
import type {
  EditorTrack,
  VideoFit,
} from '../../../types/podcast/editor'

interface Props {
  token: string
  track: SharedTrack
  configuration: EditorTrack
  position: number
  playing: boolean
  fit: VideoFit
}

export function TrackPreview({
  token,
  track,
  configuration,
  position,
  playing,
  fit,
}: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)

  const [url, setUrl] = useState('')
  const [error, setError] = useState('')

  const time = getTrackTime(
    position,
    configuration.offsetMs,
    track.durationMs,
  )

  useEffect(() => {
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout>

    async function load() {
      try {
        const result = await getTrackPreview(
          token,
          track.id,
          controller.signal,
        )

        if (controller.signal.aborted) return

        setUrl(result.url)
        setError('')

        timer = setTimeout(
          load,
          Math.max(1000, result.expiresAt - Date.now() - 60000),
        )
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(
            error instanceof Error
              ? error.message
              : 'Preview unavailable',
          )
        }
      }
    }

    void load()

    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [token, track.id])

  useEffect(() => {
    const video = videoRef.current

    if (!video || !url) return

    video.volume = Math.min(1, configuration.volume)
    video.muted = configuration.muted

    if (video.readyState < 1) return

    const target = time.timeMs / 1000

    if (
      Math.abs(video.currentTime - target) >
      (playing ? 0.25 : 0.04)
    ) {
      try {
        video.currentTime = target
      } catch {
        // Media may not be seekable yet.
      }
    }

    if (playing && time.active) {
      if (video.paused) {
        void video.play().catch(() => {})
      }
    } else {
      video.pause()
    }
  }, [
    url,
    playing,
    time.active,
    time.timeMs,
    configuration.volume,
    configuration.muted,
  ])

  return (
    <div className="relative h-full min-h-0 overflow-hidden bg-black">
      {url && !error && (
        <video
          ref={videoRef}
          src={url}
          preload="metadata"
          playsInline
          crossOrigin="anonymous"
          className={`h-full w-full ${
            fit === 'fill'
              ? 'object-cover'
              : 'object-contain'
          } ${time.active ? '' : 'invisible'}`}
          onError={() => setError('Media preview failed')}
        />
      )}

      {(!url || error || !time.active) && (
        <div className="absolute inset-0 flex items-center justify-center text-sm text-zinc-400">
          {error || (!url ? 'Loading preview...' : track.participantName)}
        </div>
      )}

      <div className="absolute bottom-3 left-3 rounded-md bg-black/70 px-3 py-1 text-xs text-white">
        {track.participantName}
      </div>
    </div>
  )
}
