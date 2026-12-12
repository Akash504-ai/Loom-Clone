import { useEffect, useRef, useState } from 'react'
import {
  X, Scissors, Download, Loader2,
  RotateCcw, Save, Play, CheckCircle2,
} from 'lucide-react'
import type { SavedRecording } from '../types/library'
import { exportVideo, cancelExport } from '../lib/videoEditor'
import { saveRecording } from '../lib/library'
import { formatBytes } from '../lib/formatBytes'
import TrimTimeline from './TrimTimeline'

interface Props {
  recording: SavedRecording
  onClose: () => void
}

export default function VideoEditor({ recording, onClose }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const previewing = useRef(false)

  const [url, setUrl] = useState('')
  const [duration, setDuration] = useState(Math.max(0.1, recording.duration))
  const [start, setStart] = useState(0)
  const [end, setEnd] = useState(Math.max(0.1, recording.duration))
  const [currentTime, setCurrentTime] = useState(0)

  const [format, setFormat] = useState<'mp4' | 'webm'>('mp4')
  const [quality, setQuality] = useState<'high' | 'balanced' | 'small'>('balanced')
  const [processing, setProcessing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')
  const [result, setResult] = useState<Blob | null>(null)
  const [resultUrl, setResultUrl] = useState('')
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const objectUrl = URL.createObjectURL(recording.blob)
    const timer = window.setTimeout(() => setUrl(objectUrl), 0)

    return () => {
      window.clearTimeout(timer)
      URL.revokeObjectURL(objectUrl)
    }
  }, [recording.blob])

  useEffect(() => {
    if (!result) return

    const objectUrl = URL.createObjectURL(result)
    const timer = window.setTimeout(() => setResultUrl(objectUrl), 0)

    return () => {
      window.clearTimeout(timer)
      URL.revokeObjectURL(objectUrl)
    }
  }, [result])

  function invalidateResult() {
    setResult(null)
    setResultUrl('')
    setSaved(false)
    setProgress(0)
  }

  function seek(value: number) {
    if (videoRef.current) {
      videoRef.current.currentTime = value
    }

    setCurrentTime(value)
  }

  function reset() {
    setStart(0)
    setEnd(duration)
    seek(0)
    invalidateResult()
  }

  async function previewSelection() {
    const video = videoRef.current
    if (!video) return

    previewing.current = true
    video.currentTime = start

    try {
      await video.play()
    } catch {
      previewing.current = false
      setError('Unable to preview clip.')
    }
  }

  async function processVideo() {
    setProcessing(true)
    setError('')
    invalidateResult()
    videoRef.current?.pause()
    previewing.current = false

    try {
      const blob = await exportVideo(recording.blob, {
        start,
        end,
        format,
        quality,
        onProgress: setProgress,
      })

      setResult(blob)
    } catch (err) {
      console.error('[Recly export error]', err)
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setProcessing(false)
    }
  }

  async function saveCopy() {
    if (!result || saving || saved) return

    setSaving(true)
    setError('')

    try {
      await saveRecording(result, end - start)
      setSaved(true)
    } catch {
      setError('Unable to save edited recording.')
    } finally {
      setSaving(false)
    }
  }

  const locked = processing || saving
  const selectClass =
    'w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-3 text-sm'

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Video editor"
      className="fixed inset-0 z-50 overflow-y-auto bg-black/85 p-4 backdrop-blur-sm"
    >
      <div className="mx-auto my-4 max-w-6xl overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--background)]">
        <header className="flex items-center justify-between border-b border-[var(--border)] p-5">
          <div className="flex min-w-0 items-center gap-3">
            <Scissors size={22} className="shrink-0 text-[#8b6bff]" />
            <div className="min-w-0">
              <h2 className="font-semibold">Video editor</h2>
              <p className="truncate text-xs text-[var(--muted)]">
                {recording.title}
              </p>
            </div>
          </div>

          <button disabled={locked} onClick={onClose} aria-label="Close editor">
            <X size={22} />
          </button>
        </header>

        <div className="grid gap-6 p-5 lg:grid-cols-[1fr_300px]">
          <div className="min-w-0 space-y-5">
            {url && (
              <video
                ref={videoRef}
                src={url}
                controls
                playsInline
                preload="metadata"
                className="max-h-[400px] w-full rounded-xl bg-black"
                onLoadedMetadata={e => {
                  const value = e.currentTarget.duration

                  if (Number.isFinite(value) && value > 0) {
                    setDuration(value)
                    setEnd(value)
                  }
                }}
                onTimeUpdate={e => {
                  const video = e.currentTarget
                  setCurrentTime(video.currentTime)

                  if (previewing.current && video.currentTime >= end) {
                    video.pause()
                    video.currentTime = end
                    previewing.current = false
                  }
                }}
              />
            )}

            <TrimTimeline
              duration={duration}
              start={start}
              end={end}
              currentTime={currentTime}
              disabled={locked}
              onStartChange={value => {
                setStart(value)
                seek(value)
                invalidateResult()
              }}
              onEndChange={value => {
                setEnd(value)
                seek(value)
                invalidateResult()
              }}
              onSeek={seek}
            />

            <div className="flex flex-wrap gap-3">
              <button
                disabled={locked}
                onClick={() => void previewSelection()}
                className="flex items-center gap-2 rounded-lg bg-[var(--surface-hover)] px-4 py-3 text-sm"
              >
                <Play size={16} />
                Preview selection
              </button>

              <button
                disabled={locked}
                onClick={reset}
                className="flex items-center gap-2 rounded-lg border border-[var(--border)] px-4 py-3 text-sm"
              >
                <RotateCcw size={16} />
                Reset trim
              </button>
            </div>
          </div>

          <aside className="space-y-5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <h3 className="font-medium">Export settings</h3>

            <label className="block space-y-2">
              <span className="text-xs text-[var(--muted)]">Format</span>
              <select
                className={selectClass}
                value={format}
                disabled={locked}
                onChange={e => {
                  setFormat(e.target.value as typeof format)
                  invalidateResult()
                }}
              >
                <option value="mp4">MP4 (H.264)</option>
                <option value="webm">WebM (VP9)</option>
              </select>
            </label>

            <label className="block space-y-2">
              <span className="text-xs text-[var(--muted)]">Quality</span>
              <select
                className={selectClass}
                value={quality}
                disabled={locked}
                onChange={e => {
                  setQuality(e.target.value as typeof quality)
                  invalidateResult()
                }}
              >
                <option value="high">High quality</option>
                <option value="balanced">Balanced</option>
                <option value="small">Smaller file</option>
              </select>
            </label>

            <div className="space-y-3 rounded-lg bg-[var(--background)] p-4 text-xs">
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">Original size</span>
                <span>{formatBytes(recording.size)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">Clip duration</span>
                <span>{(end - start).toFixed(1)}s</span>
              </div>
            </div>

            <button
              disabled={locked || end <= start}
              onClick={() => void processVideo()}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#7c5cfc] px-4 py-3 text-sm font-medium"
            >
              {processing
                ? <Loader2 size={17} className="animate-spin" />
                : <Scissors size={17} />}
              {processing ? 'Processing...' : 'Export video'}
            </button>

            {processing && (
              <div className="space-y-3">
                <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-hover)]">
                  <div
                    className="h-full bg-violet-500 transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>

                <p className="text-center text-xs text-[var(--muted)]">
                  {progress === 0 ? 'Preparing export...' : `${progress}% processed`}
                </p>

                <button
                  onClick={cancelExport}
                  className="w-full rounded-lg border border-[var(--border)] py-2 text-xs"
                >
                  Cancel export
                </button>
              </div>
            )}

            {error && (
              <p className="rounded-lg bg-red-500/10 p-3 text-xs text-red-400">
                {error}
              </p>
            )}

            {result && resultUrl && (
              <div className="space-y-3 border-t border-[var(--border)] pt-5">
                <p className="flex items-center gap-2 text-sm text-green-400">
                  <CheckCircle2 size={16} />
                  Export complete
                </p>

                <video
                  src={resultUrl}
                  controls
                  playsInline
                  className="w-full rounded-lg bg-black"
                />

                <p className="text-xs text-[var(--muted)]">
                  Output size: {formatBytes(result.size)}
                </p>

                <a
                  href={resultUrl}
                  download={`${recording.title.replace(/[<>:"/\\|?*]/g, '-')}-edited.${format}`}
                  className="flex items-center justify-center gap-2 rounded-lg bg-white px-4 py-3 text-sm font-medium text-black"
                >
                  <Download size={17} />
                  Download {format.toUpperCase()}
                </a>

                <button
                  disabled={saved || saving}
                  onClick={() => void saveCopy()}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--border)] px-4 py-3 text-sm"
                >
                  <Save size={17} />
                  {saved ? 'Saved to library' : saving ? 'Saving...' : 'Save as new recording'}
                </button>
              </div>
            )}

            <p className="text-xs text-[var(--muted)]">
              Processed locally. Your original recording remains unchanged.
            </p>
          </aside>
        </div>
      </div>
    </div>
  )
}
