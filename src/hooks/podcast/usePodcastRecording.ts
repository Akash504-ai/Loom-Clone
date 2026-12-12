import { useCallback, useEffect, useRef, useState } from 'react'

import { LocalRecordingEngine } from '../../lib/podcast/recording/engine'
import { getStorageEstimate } from '../../lib/podcast/storage/database'
import {
  prepareRecordingStorage,
  estimateAvailableMinutes,
  SAFETY_BUFFER,
} from '../../lib/podcast/storage/quota'

import type { PodcastRecording } from '../../types/podcast/recording'

interface Options {
  recording: PodcastRecording | null
  roomId: string
  participantId: string
  participantName: string
  title: string
  stream: MediaStream | null
  allowed: boolean
  durationMinutes: number
}

export function usePodcastRecording({
  recording,
  roomId,
  participantId,
  participantName,
  title,
  stream,
  allowed,
  durationMinutes,
}: Options) {
  const engineRef = useRef<LocalRecordingEngine | null>(null)
  const queueRef = useRef<Promise<void>>(Promise.resolve())
  const blockedRef = useRef<string | null>(null)

  const [active, setActive] = useState(false)
  const [durationMs, setDurationMs] = useState(0)
  const [sizeBytes, setSizeBytes] = useState(0)
  const [error, setError] = useState('')
  const [storageWarning, setStorageWarning] = useState('')

  const recordingId = recording?.id

  const stop = useCallback(async (
    status: 'COMPLETED' | 'INTERRUPTED' = 'INTERRUPTED',
  ) => {
    blockedRef.current = recordingId ?? null

    const task = queueRef.current.then(async () => {
      const engine = engineRef.current

      if (engine) {
        await engine.stop(status)
        setSizeBytes(engine.sizeBytes)
        engineRef.current = null
      }

      setActive(false)
    })

    queueRef.current = task.catch(error => {
      setError(String(error))
    })

    await task
  }, [recordingId])

  useEffect(() => {
    let cancelled = false

    const task = queueRef.current.then(async () => {
      if (cancelled) return

      if (!recordingId || !allowed || !stream) {
        if (recordingId) {
          blockedRef.current = recordingId
        }

        const engine = engineRef.current

        if (engine) {
          await engine.stop(
            !recordingId && allowed
              ? 'COMPLETED'
              : 'INTERRUPTED',
          )

          setSizeBytes(engine.sizeBytes)
          engineRef.current = null
        }

        setActive(false)
        return
      }

      if (
        engineRef.current ||
        blockedRef.current === recordingId
      ) return

      setError('')
      setDurationMs(0)
      setSizeBytes(0)

      const engine = new LocalRecordingEngine(message => {
        setError(message)
        setActive(false)
      })

      engineRef.current = engine

      try {
        const storage = await getStorageEstimate()

        if (storage.available < SAFETY_BUFFER) {
          throw new Error('Insufficient recording storage')
        }

        if (cancelled || blockedRef.current === recordingId) {
          engineRef.current = null
          return
        }

        await engine.start({
          recordingId,
          roomId,
          participantId,
          participantName,
          title,
          stream,
        })

        if (cancelled) {
          await engine.stop('INTERRUPTED')
          engineRef.current = null
          return
        }

        setActive(true)
      } catch (error) {
        engineRef.current = null
        blockedRef.current = recordingId
        setError(String(error))
        setActive(false)
      }
    })

    queueRef.current = task.catch(error => {
      setError(String(error))
    })

    return () => {
      cancelled = true
    }
  }, [
    recordingId,
    roomId,
    participantId,
    participantName,
    title,
    stream,
    allowed,
  ])

  useEffect(() => {
    if (!active) return

    const timer = window.setInterval(() => {
      const engine = engineRef.current

      if (!engine) return

      setDurationMs(engine.durationMs)
      setSizeBytes(engine.sizeBytes)
      setActive(engine.active)
    }, 500)

    return () => window.clearInterval(timer)
  }, [active])

  useEffect(() => {
    const engineReference = engineRef
    const queueReference = queueRef

    return () => {
      queueReference.current = queueReference.current.then(async () => {
        await engineReference.current?.stop('INTERRUPTED')
        engineReference.current = null
      }).catch(console.error)
    }
  }, [])

  useEffect(() => {
    if (!active && !recordingId) return

    function preventUnload(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = ''
    }

    window.addEventListener('beforeunload', preventUnload)

    return () => {
      window.removeEventListener('beforeunload', preventUnload)
    }
  }, [active, recordingId])

  const prepareStorage = useCallback(async () => {
    if (!stream?.getTracks().some(track => track.readyState === 'live')) {
      throw new Error('Enable your microphone or camera first')
    }

    const result = await prepareRecordingStorage(
      durationMinutes,
      Boolean(stream.getVideoTracks().length),
    )

    setStorageWarning(
      result.sufficient
        ? ''
        : 'Available storage supports approximately ' +
          result.availableMinutes +
          ' minutes of recording. Recording will stop if storage runs low.',
    )

    return result
  }, [durationMinutes, stream])

  useEffect(() => {
    if (!active) return

    const timer = window.setInterval(() => {
      void getStorageEstimate().then(storage => {
        const minutes = estimateAvailableMinutes(
          storage.available,
          Boolean(stream?.getVideoTracks().length),
        )

        setStorageWarning(
          minutes <= 10
            ? 'Low storage: approximately ' + minutes +
              ' minutes of recording remaining.'
            : '',
        )

        if (storage.available < SAFETY_BUFFER) {
          setError('Storage is running low. Local recording stopped.')
          void stop('INTERRUPTED').catch(console.error)
        }
      }).catch(console.error)
    }, 10000)

    return () => window.clearInterval(timer)
  }, [active, stop, stream])

  return {
    active,
    durationMs,
    sizeBytes,
    error,
    stop,
    prepareStorage,
    storageWarning,
  }
}
