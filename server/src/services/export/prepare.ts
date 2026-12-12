import { createWriteStream } from 'node:fs'
import { mkdir, rm } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pipeline } from 'node:stream/promises'

import { env } from '../../config/env.js'
import { createTrackDownload } from '../recording/download.service.js'
import { inspectMedia, type MediaInfo } from './probe.js'

import type { SessionClaims } from '../auth.service.js'
import type { CreateExportInput } from '../../types/export.js'

export interface PreparedTrack {
  trackId: string
  filename: string
  offsetMs: number
  volume: number
  muted: boolean
  media: MediaInfo
}

export function getExportWorkspace(jobId: string) {
  if (!/^[a-f0-9-]{36}$/i.test(jobId)) {
    throw new Error('Invalid export job ID')
  }

  return resolve(
    env.UPLOAD_STORAGE_DIR,
    'temp',
    jobId,
  )
}

export async function prepareTracks(
  session: SessionClaims,
  jobId: string,
  settings: CreateExportInput,
  signal: AbortSignal,
): Promise<PreparedTrack[]> {
  const workspace = getExportWorkspace(jobId)

  await mkdir(workspace, {
    recursive: true,
    mode: 0o700,
  })

  const prepared: PreparedTrack[] = []

  for (const [index, track] of settings.tracks.entries()) {
    signal.throwIfAborted()

    const download = await createTrackDownload(
      session,
      track.trackId,
    )

    const filename = resolve(
      workspace,
      `input-${index}.media`,
    )

    await pipeline(
      download.stream,
      createWriteStream(filename, {
        flags: 'wx',
        mode: 0o600,
      }),
      { signal },
    )

    const media = await inspectMedia(filename, signal)

    prepared.push({
      ...track,
      filename,
      media,
    })
  }

  return prepared
}

export async function cleanupWorkspace(jobId: string) {
  await rm(getExportWorkspace(jobId), {
    recursive: true,
    force: true,
  })
}
