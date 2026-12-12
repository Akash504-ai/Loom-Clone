import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'

import { podcastApi } from '../../lib/podcast/api'
import { transferApi } from '../../lib/podcast/transfer/api'

import type { PodcastRecording } from '../../types/podcast/recording'
import type { SharedTrack } from '../../types/podcast/transfer'

export interface SharedRecording {
  recording: PodcastRecording
  tracks: SharedTrack[]
}

interface RequestState {
  active: boolean
  pending: boolean
}

export function useSharedRecordings(token: string) {
  const [recordings, setRecordings] = useState<SharedRecording[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const requestRef = useRef<RequestState | null>(null)

  const refresh = useCallback(async (silent = false) => {
    const request = requestRef.current

    if (!request?.active || request.pending) return

    request.pending = true

    if (!silent) setLoading(true)

    try {
      const sessions = await podcastApi.listRecordings(token)

      const result: SharedRecording[] = []

      for (const recording of sessions) {
        if (!request.active) return

        if (recording.status === 'RECORDING') continue

        const tracks = await transferApi.listTracks(
          token,
          recording.id,
        )

        result.push({ recording, tracks })
      }

      if (!request.active) return

      setRecordings(result)
      setError('')
    } catch (error) {
      if (!request.active) return

      setError(
        error instanceof Error
          ? error.message
          : String(error),
      )
    } finally {
      request.pending = false

      if (request.active) {
        setLoading(false)
      }
    }
  }, [token])

  useEffect(() => {
    const request: RequestState = {
      active: true,
      pending: false,
    }

    requestRef.current = request

    const initial = window.setTimeout(() => {
      void refresh()
    }, 0)

    const timer = window.setInterval(() => {
      void refresh(true)
    }, 10000)

    return () => {
      request.active = false

      window.clearTimeout(initial)
      window.clearInterval(timer)
    }
  }, [refresh])

  const refreshLibrary = useCallback(() => {
    return refresh()
  }, [refresh])

  return {
    recordings,
    loading,
    error,
    refresh: refreshLibrary,
  }
}
