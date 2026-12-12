import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Video,
  Clock3,
  HardDrive,
  ArrowUpRight,
  ArrowRight,
  CircleDot,
  Play,
  Film,
  Loader2,
} from 'lucide-react'

import { useLibrary } from '../../hooks/useLibrary'
import { formatBytes } from '../../lib/formatBytes'
import { formatTime } from '../../lib/recorder'
import type { SavedRecording } from '../../types/library'
import type { DashboardPage } from '../../types/dashboard'

function Thumbnail({ recording }: { recording: SavedRecording }) {
  const [url, setUrl] = useState('')

  useEffect(() => {
    const objectUrl = URL.createObjectURL(recording.blob)
    const timer = window.setTimeout(() => setUrl(objectUrl), 0)

    return () => {
      window.clearTimeout(timer)
      URL.revokeObjectURL(objectUrl)
    }
  }, [recording.blob])

  return (
    <div className="relative aspect-video overflow-hidden bg-zinc-900">
      {url && (
        <video
          src={url}
          muted
          preload="metadata"
          className="h-full w-full object-cover"
        />
      )}

      <div className="absolute inset-0 flex items-center justify-center bg-black/10">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur">
          <Play size={18} fill="currentColor" />
        </div>
      </div>

      <span className="absolute bottom-2 right-2 rounded bg-black/75 px-2 py-1 font-mono text-[10px] text-white">
        {formatTime(Math.round(recording.duration))}
      </span>
    </div>
  )
}

export default function Overview({
  onNavigate,
}: {
  onNavigate: (page: DashboardPage) => void
}) {
  const { recordings, loading, error } = useLibrary()

  const duration = recordings.reduce((sum, item) => sum + item.duration, 0)
  const bytes = recordings.reduce((sum, item) => sum + item.size, 0)

  const stats = [
    { label: 'Total recordings', value: String(recordings.length), icon: Video },
    { label: 'Recording time', value: formatTime(Math.round(duration)), icon: Clock3 },
    { label: 'Local storage', value: formatBytes(bytes), icon: HardDrive },
  ]

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-8"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="recly-muted mb-2 text-xs font-medium">
            YOUR WORKSPACE
          </p>

          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Your workspace.
          </h1>

          <p className="recly-muted mt-2 text-sm">
            Record, edit and manage your videos in one place.
          </p>
        </div>

        <button
          onClick={() => onNavigate('recorder')}
          className="recly-primary flex items-center gap-2 px-4 py-3 text-sm"
        >
          <Video size={17} />
          New recording
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map(stat => {
          const Icon = stat.icon

          return (
            <div key={stat.label} className="recly-panel p-5">
              <div className="flex items-center justify-between">
                <span className="recly-muted text-xs">{stat.label}</span>

                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-500/10 text-[#8b6bff]">
                  <Icon size={17} />
                </div>
              </div>

              <p className="mt-4 text-2xl font-semibold tracking-tight">
                {loading ? '...' : error ? '--' : stat.value}
              </p>
            </div>
          )
        })}
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-violet-500/20 bg-violet-500/[0.07] p-6 sm:p-8">
        <div className="relative z-10 max-w-md">
          <span className="mb-4 inline-flex rounded-full border border-violet-500/20 px-3 py-1 text-[11px] font-medium text-[#8b6bff]">
            SCREEN RECORDER
          </span>

          <h2 className="text-2xl font-semibold tracking-tight">
            Ready to record?
          </h2>

          <p className="recly-muted mt-2 text-sm leading-relaxed">
            Capture your screen, camera and microphone. Edit your videos
            and export them without uploading anything.
          </p>

          <button
            onClick={() => onNavigate('recorder')}
            className="recly-primary mt-6 flex items-center gap-2 px-5 py-3 text-sm"
          >
            Start recording
            <ArrowUpRight size={17} />
          </button>
        </div>

        <div className="absolute -right-12 -top-12 hidden h-80 w-80 items-center justify-center rounded-full border border-violet-500/10 bg-violet-500/5 md:flex">
          <div className="flex h-52 w-52 items-center justify-center rounded-full border border-violet-500/20">
            <div className="flex h-32 w-32 items-center justify-center rounded-full bg-violet-500/10 text-[#8b6bff]">
              <CircleDot size={68} strokeWidth={1.3} />
            </div>
          </div>
        </div>
      </div>

      <section>
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight">
            Recent recordings
          </h2>

          <button
            onClick={() => onNavigate('library')}
            className="flex items-center gap-2 text-xs font-medium text-[#8b6bff]"
          >
            View library
            <ArrowRight size={15} />
          </button>
        </div>

        {loading ? (
          <div className="recly-panel flex justify-center p-12">
            <Loader2 size={22} className="animate-spin" />
          </div>
        ) : error ? (
          <div className="recly-panel p-6 text-sm text-red-500">
            Unable to load recordings.
          </div>
        ) : recordings.length === 0 ? (
          <div className="recly-panel flex flex-col items-center py-14 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--surface-hover)]">
              <Film size={25} className="recly-muted" />
            </div>

            <h3 className="font-medium">No recordings yet</h3>

            <p className="recly-muted mt-2 text-sm">
              Your first recording starts here.
            </p>

            <button
              onClick={() => onNavigate('recorder')}
              className="recly-primary mt-5 px-4 py-2.5 text-sm"
            >
              Create recording
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {recordings.slice(0, 6).map(recording => (
              <button
                key={recording.id}
                onClick={() => onNavigate('library')}
                className="recly-panel overflow-hidden text-left hover:border-violet-500/50"
              >
                <Thumbnail recording={recording} />

                <div className="p-4">
                  <h3 className="truncate text-sm font-medium">
                    {recording.title}
                  </h3>

                  <div className="recly-muted mt-2 flex justify-between gap-2 text-xs">
                    <span>{new Date(recording.createdAt).toLocaleDateString()}</span>
                    <span>{formatBytes(recording.size)}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </motion.section>
  )
}
