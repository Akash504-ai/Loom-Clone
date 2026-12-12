import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'

import { uploadRecording } from '../../lib/podcast/transfer/uploader'
import { getTransferSession } from '../../lib/podcast/session'

import type {
  TransferProgress,
} from '../../types/podcast/transfer'

import type {
  LocalPodcastRecording,
} from '../../types/podcast/recording'

export function useTrackTransfer(track: LocalPodcastRecording) {
  const controllerRef = useRef<AbortController | null>(null)

  const [progress, setProgress] = useState<TransferProgress | null>(null)
  const [running, setRunning] = useState(false)
  const [paused, setPaused] = useState(false)
  const [error, setError] = useState('')

  const start = useCallback(async () => {
    if (controllerRef.current) return

    setError('')

    const session = getTransferSession(
      track.roomId,
      track.participantId,
    )

    if (!session) {
      setError('Original session access is unavailable.')
      return
    }

    const controller = new AbortController()

    controllerRef.current = controller

    setRunning(true)
    setPaused(false)

    try {
      await uploadRecording({
        trackId: track.id,
        token: session.token,
        roomId: track.roomId,
        participantId: track.participantId,
        signal: controller.signal,
        onProgress: setProgress,
      })
    } catch (error) {
      if (controller.signal.aborted) {
        setPaused(true)
      } else {
        setError(
          error instanceof Error
            ? error.message
            : String(error),
        )
      }
    } finally {
      controllerRef.current = null
      setRunning(false)
    }
  }, [track.id, track.roomId, track.participantId])

  const pause = useCallback(() => {
    controllerRef.current?.abort()
  }, [])

  useEffect(() => {
    return () => {
      controllerRef.current?.abort()
    }
  }, [])

  return {
    progress,
    running,
    paused,
    error,
    start,
    pause,
  }
}
