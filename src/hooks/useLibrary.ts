import { useEffect, useState } from 'react'
import {
  getRecordings,
  LIBRARY_EVENT,
} from '../lib/library'
import type { SavedRecording } from '../types/library'

export function useLibrary() {
  const [recordings, setRecordings] = useState<SavedRecording[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    let requestId = 0

    function load() {
      const currentRequest = ++requestId

      void getRecordings()
        .then(items => {
          if (cancelled || currentRequest !== requestId) return

          setRecordings(items)
          setError('')
        })
        .catch(err => {
          if (cancelled || currentRequest !== requestId) return

          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load recordings.',
          )
        })
        .finally(() => {
          if (!cancelled && currentRequest === requestId) {
            setLoading(false)
          }
        })
    }

    load()

    window.addEventListener(LIBRARY_EVENT, load)

    return () => {
      cancelled = true
      window.removeEventListener(LIBRARY_EVENT, load)
    }
  }, [])

  return { recordings, loading, error }
}
