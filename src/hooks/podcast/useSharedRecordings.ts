import { useCallback, useState } from 'react'

import { podcastApi } from '../../lib/podcast/api'
import { transferApi } from '../../lib/podcast/transfer/api'

import type { PodcastRecording } from '../../types/podcast/recording'
import type { SharedTrack } from '../../types/podcast/transfer'

export interface SharedRecording {
  recording: PodcastRecording
  tracks: SharedTrack[]
}

export function useSharedRecordings(token: string) {
  const [recordings, setRecordings] = useState<SharedRecording[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const sessions = await podcastApi.listRecordings(token)

      const result: SharedRecording[] = []

      for (const recording of sessions) {
        if (recording.status === 'RECORDING') continue

        const tracks = await transferApi.listTracks(
          token,
          recording.id,
        )

        result.push({ recording, tracks })
      }

      setRecordings(result)
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : String(error),
      )
    } finally {
      setLoading(false)
    }
  }, [token])

  return {
    recordings,
    loading,
    error,
    refresh,
  }
}
