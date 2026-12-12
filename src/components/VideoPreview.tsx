import { Download, RotateCcw, CheckCircle2, Loader2, AlertCircle } from 'lucide-react'

interface Props {
  url: string
  extension: string
  onReset: () => void
  saveStatus: 'idle' | 'saving' | 'saved' | 'failed'
  saveError: string
  onRetrySave: () => void
}

export default function VideoPreview({
  url,
  extension,
  onReset,
  saveStatus,
  saveError,
  onRetrySave,
}: Props) {
  return (
    <div className="space-y-5">
      <video
        src={url}
        controls
        playsInline
        className="w-full max-h-[480px] rounded-xl bg-black"
      />

      {saveStatus === 'saving' && (
        <div className="flex items-center gap-2 text-sm text-[var(--muted)]">
          <Loader2 size={16} className="animate-spin" />
          Saving to your library...
        </div>
      )}

      {saveStatus === 'saved' && (
        <div className="flex items-center gap-2 text-sm text-green-400">
          <CheckCircle2 size={16} />
          Saved to your local library
        </div>
      )}

      {saveStatus === 'failed' && (
        <div className="space-y-3 rounded-lg border border-red-500/20 bg-red-500/10 p-4">
          <p className="flex items-center gap-2 text-sm text-red-400">
            <AlertCircle size={16} />
            {saveError}
          </p>

          <button
            onClick={onRetrySave}
            className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm"
          >
            Retry saving
          </button>

          <p className="text-xs text-[var(--muted)]">
            Download your recording before leaving this page.
          </p>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <a
          href={url}
          download={`recly-recording.${extension}`}
          className="flex items-center gap-2 rounded-lg bg-white px-5 py-3 font-medium text-black"
        >
          <Download size={18} />
          Download recording
        </a>

        <button
          disabled={saveStatus === 'saving'}
          onClick={() => {
            if (
              saveStatus === 'failed' &&
              !window.confirm('Recording is not saved. Start a new recording?')
            ) return

            onReset()
          }}
          className="flex items-center gap-2 rounded-lg border border-[var(--border)] px-5 py-3"
        >
          <RotateCcw size={18} />
          New recording
        </button>
      </div>
    </div>
  )
}
