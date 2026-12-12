import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'

import { exportApi } from '../../lib/podcast/editor/api'

import {
  isActiveExport,
  type ExportJob,
  type ExportSettings,
} from '../../types/podcast/editor'

export function usePodcastExports(
  token: string,
  recordingId: string,
) {
  const [jobs, setJobs] = useState<ExportJob[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const busyRef = useRef(false)

  const refresh = useCallback(async (
    signal?: AbortSignal,
  ) => {
    const result = await exportApi.list(
      token,
      recordingId,
      signal,
    )

    if (!signal?.aborted) {
      setJobs(result)
    }
  }, [token, recordingId])

  useEffect(() => {
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout>

    async function poll() {
      try {
        await refresh(controller.signal)

        if (!controller.signal.aborted) {
          setError('')
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(
            error instanceof Error
              ? error.message
              : 'Unable to load exports',
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
          timer = setTimeout(poll, 3000)
        }
      }
    }

    void poll()

    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [refresh])

  async function create(settings: ExportSettings) {
    if (busyRef.current) return

    busyRef.current = true
    setBusy(true)
    setError('')

    try {
      const job = await exportApi.create(
        token,
        settings,
      )

      setJobs(previous => [
        job,
        ...previous.filter(item => item.id !== job.id),
      ])

      return job
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Unable to create export',
      )
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  async function cancel(jobId: string) {
    try {
      const job = await exportApi.cancel(token, jobId)

      setJobs(previous =>
        previous.map(item =>
          item.id === jobId ? job : item,
        ),
      )
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Unable to cancel export',
      )
    }
  }

  return {
    jobs,
    loading,
    busy,
    error,
    activeJobs: jobs.filter(job =>
      isActiveExport(job.status),
    ),
    create,
    cancel,
    refresh,
  }
}
