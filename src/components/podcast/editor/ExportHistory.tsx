import { useRef, useState, useEffect } from 'react'
import { Download, X } from 'lucide-react'

import {
  isActiveExport,
  type ExportJob,
} from '../../../types/podcast/editor'

import { downloadExport } from '../../../lib/podcast/editor/download'

interface Props {
  token: string
  jobs: ExportJob[]
  onCancel: (jobId: string) => void
}

export function ExportHistory({
  token,
  jobs,
  onCancel,
}: Props) {
  const [downloading, setDownloading] = useState('')
  const [error, setError] = useState('')

  const controllerRef = useRef<AbortController | null>(null)

  useEffect(() => {
    return () => controllerRef.current?.abort()
  }, [])

  async function download(job: ExportJob) {
    if (controllerRef.current) return

    const controller = new AbortController()
    controllerRef.current = controller

    setDownloading(job.id)
    setError('')

    try {
      await downloadExport(token, job, controller.signal)
    } catch (error) {
      if (
        !controller.signal.aborted &&
        !(error instanceof DOMException && error.name === 'AbortError')
      ) {
        setError(
          error instanceof Error
            ? error.message
            : 'Download failed',
        )
      }
    } finally {
      controllerRef.current = null
      setDownloading('')
    }
  }

  return (
    <section className="space-y-3 rounded-xl border border-[var(--border)] p-4">
      <h3 className="font-semibold">Exports</h3>

      {error && (
        <p className="text-sm text-red-500">{error}</p>
      )}

      {!jobs.length && (
        <p className="text-sm opacity-60">No exports yet.</p>
      )}

      {jobs.map(job => (
        <div
          key={job.id}
          className="space-y-2 rounded-lg border border-[var(--border)] p-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-sm font-medium">
                {job.status}
              </p>

              <p className="text-xs opacity-60">
                {new Date(job.createdAt).toLocaleString()}
              </p>
            </div>

            {isActiveExport(job.status) && (
              <button
                type="button"
                aria-label="Cancel export"
                onClick={() => onCancel(job.id)}
              >
                <X size={17} />
              </button>
            )}

            {job.status === 'COMPLETED' && (
              <button
                type="button"
                disabled={Boolean(downloading)}
                onClick={() => void download(job)}
                className="flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-xs"
              >
                <Download size={14} />

                {downloading === job.id
                  ? 'Downloading...'
                  : 'MP4'}
              </button>
            )}
          </div>

          {isActiveExport(job.status) && (
            <div className="space-y-1">
              <div className="h-2 overflow-hidden rounded-full bg-zinc-500/20">
                <div
                  className="h-full rounded-full bg-indigo-500 transition-all"
                  style={{
                    width: `${Math.max(0, Math.min(100, job.progress))}%`,
                  }}
                />
              </div>

              <p className="text-right text-xs opacity-60">
                {job.progress}%
              </p>
            </div>
          )}

          {job.status === 'COMPLETED' && (
            <p className="text-xs opacity-60">
              {(job.sizeBytes / 1024 / 1024).toFixed(2)} MB
            </p>
          )}

          {job.error && (
            <p className="text-xs text-red-500">{job.error}</p>
          )}
        </div>
      ))}
    </section>
  )
}
