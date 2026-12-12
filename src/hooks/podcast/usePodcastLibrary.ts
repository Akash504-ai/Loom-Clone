import { useEffect, useState, useCallback } from 'react'

import {
  getTracks,
  deleteTrack,
} from '../../lib/podcast/storage/database'

import {
  downloadPodcastTrack,
} from '../../lib/podcast/export/download'

import type {
  LocalPodcastRecording,
} from '../../types/podcast/recording'

export function usePodcastLibrary() {
  const [tracks, setTracks] = useState<LocalPodcastRecording[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    try {
      setTracks(await getTracks())
      setError('')
    } catch (error) {
      setError(String(error))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true

    function update() {
      void getTracks().then(result => {
        if (active) {
          setTracks(result)
          setLoading(false)
        }
      }).catch(error => {
        if (active) {
          setError(String(error))
          setLoading(false)
        }
      })
    }

    update()

    window.addEventListener(
      'recly-podcast-recordings-updated',
      update,
    )

    return () => {
      active = false

      window.removeEventListener(
        'recly-podcast-recordings-updated',
        update,
      )
    }
  }, [])

  const remove = useCallback(async (id: string) => {
    await deleteTrack(id)
    await refresh()
  }, [refresh])

  return {
    tracks,
    loading,
    error,
    refresh,
    remove,
    download: downloadPodcastTrack,
  }
}
