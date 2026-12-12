import { mkdir, rename, rm, stat } from 'node:fs/promises'
import { resolve } from 'node:path'

import { env } from '../../config/env.js'
import { runMediaProcess } from './process.js'
import { buildExportCommand } from './filters.js'
import { inspectMedia } from './probe.js'

import type { PreparedTrack } from './prepare.js'
import type { CreateExportInput } from '../../types/export.js'

export function getExportPath(jobId: string) {
  if (!/^[a-f0-9-]{36}$/i.test(jobId)) {
    throw new Error('Invalid export job ID')
  }

  return resolve(
    env.UPLOAD_STORAGE_DIR,
    'exports',
    `${jobId}.mp4`,
  )
}

export async function renderPodcast(
  jobId: string,
  tracks: PreparedTrack[],
  settings: CreateExportInput,
  signal: AbortSignal,
  onProgress: (progress: number) => void,
) {
  await mkdir(
    resolve(env.UPLOAD_STORAGE_DIR, 'exports'),
    { recursive: true, mode: 0o700 },
  )

  const output = getExportPath(jobId)
  const temporary = `${output}.partial`

  const durationMs = settings.endMs - settings.startMs

  try {
    const args = buildExportCommand(
      tracks,
      settings,
      temporary,
    )

    await runMediaProcess(env.FFMPEG_PATH, args, {
      signal,
      onProgress(line) {
        if (!line.startsWith('out_time_us=')) return

        const microseconds = Number(
          line.slice('out_time_us='.length),
        )

        if (!Number.isFinite(microseconds)) return

        const percentage = Math.round(
          microseconds / (durationMs * 1000) * 100,
        )

        onProgress(
          Math.max(0, Math.min(99, percentage)),
        )
      },
    })

    signal.throwIfAborted()

    const media = await inspectMedia(temporary, signal)
    const file = await stat(temporary)

    if (!media.hasVideo || !media.hasAudio || file.size <= 0) {
      throw new Error('Invalid rendered podcast')
    }

    signal.throwIfAborted()

    await rename(temporary, output)

    return {
      outputKey: `${jobId}.mp4`,
      sizeBytes: BigInt(file.size),
      durationMs: media.durationMs ?? durationMs,
    }
  } finally {
    await rm(temporary, { force: true })
  }
}
