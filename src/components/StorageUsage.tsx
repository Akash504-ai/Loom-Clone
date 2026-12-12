import { useEffect, useState } from 'react'
import { HardDrive } from 'lucide-react'

import { formatBytes } from '../lib/formatBytes'

export default function StorageUsage({
  totalBytes,
}: {
  totalBytes: number
}) {
  const [estimate, setEstimate] = useState<StorageEstimate | null>(null)
  const [message, setMessage] = useState('')

  useEffect(() => {
    let cancelled = false

    if (navigator.storage?.estimate) {
      void navigator.storage.estimate()
        .then(result => {
          if (!cancelled) setEstimate(result)
        })
        .catch(console.error)
    }

    return () => {
      cancelled = true
    }
  }, [totalBytes])

  async function requestPersistence() {
    try {
      const granted = await navigator.storage.persist()

      setMessage(
        granted
          ? 'Persistent storage enabled.'
          : 'Browser did not grant persistent storage.',
      )
    } catch {
      setMessage('Persistent storage is unavailable.')
    }
  }

  const percentage = estimate?.quota
    ? Math.min(100, ((estimate.usage ?? 0) / estimate.quota) * 100)
    : 0

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
      <div className="flex items-center gap-3">
        <HardDrive size={20} className="text-[var(--muted)]" />

        <div className="flex-1">
          <p className="text-sm font-medium">Local storage</p>
          <p className="text-xs text-[var(--muted)]">
            {formatBytes(totalBytes)} in recordings
          </p>
        </div>

        <button
          onClick={requestPersistence}
          className="rounded-lg border border-[var(--border)] px-3 py-2 text-xs"
        >
          Protect storage
        </button>
      </div>

      {estimate?.quota && (
        <div className="mt-4">
          <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-hover)]">
            <div
              className="h-full rounded-full bg-zinc-400"
              style={{ width: `${percentage}%` }}
            />
          </div>

          <p className="mt-2 text-xs text-[var(--muted)]">
            {formatBytes(estimate.usage ?? 0)} used of approximately{' '}
            {formatBytes(estimate.quota)}
          </p>
        </div>
      )}

      {message && (
        <p className="mt-3 text-xs text-[var(--muted)]">{message}</p>
      )}
    </div>
  )
}
