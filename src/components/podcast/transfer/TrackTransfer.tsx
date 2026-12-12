import { Upload, Pause, CheckCircle2 } from 'lucide-react'

import { useTrackTransfer } from '../../../hooks/podcast/useTrackTransfer'

import type {
  LocalPodcastRecording,
} from '../../../types/podcast/recording'

interface Props {
  track: LocalPodcastRecording
}

export default function TrackTransfer({ track }: Props) {
  const transfer = useTrackTransfer(track)

  const completed =
    transfer.progress?.phase === 'completed'

  if (
    !track.chunkCount ||
    !['COMPLETED', 'INTERRUPTED'].includes(track.status)
  ) return null

  return (
    <div className="space-y-3 border-t border-[var(--border)] pt-4">
      {transfer.progress && (
        <div className="space-y-2">
          <div className="recly-muted flex justify-between text-xs">
            <span>
              {completed
                ? 'Shared with host'
                : transfer.paused
                  ? 'Paused'
                  : transfer.progress.phase}
            </span>

            <span>{transfer.progress.percentage}%</span>
          </div>

          <progress
            aria-label="Recording upload progress"
            value={transfer.progress.percentage}
            max={100}
            className="h-2 w-full accent-violet-600"
          />

          <p className="recly-muted text-xs">
            {(transfer.progress.uploadedBytes / 1048576).toFixed(1)}
            {' / '}
            {(transfer.progress.totalBytes / 1048576).toFixed(1)} MB
          </p>
        </div>
      )}

      {transfer.error && (
        <p role="alert" className="text-xs text-red-500">
          {transfer.error}
        </p>
      )}

      {completed ? (
        <div className="flex items-center gap-2 text-sm text-emerald-500">
          <CheckCircle2 size={16} />
          Track shared successfully
        </div>
      ) : transfer.running ? (
        <button
          onClick={transfer.pause}
          className="recly-secondary flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm"
        >
          <Pause size={16} />
          Pause transfer
        </button>
      ) : (
        <button
          onClick={() => {
            const consent = window.confirm(
              'Upload this recording to the Recly server? The room host will be able to download your original track. Your local copy will remain on this device.',
            )

            if (consent) void transfer.start()
          }}
          className="recly-secondary flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm"
        >
          <Upload size={16} />

          {transfer.paused || transfer.error
            ? 'Resume transfer'
            : 'Share track with host'}
        </button>
      )}

      <p className="recly-muted text-[10px]">
        Recordings are never uploaded automatically.
      </p>
    </div>
  )
}
