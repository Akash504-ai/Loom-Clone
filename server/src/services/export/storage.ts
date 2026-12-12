import { mkdir, rm, statfs } from 'node:fs/promises'
import { resolve } from 'node:path'

import { env } from '../../config/env.js'
import { prisma } from '../../config/database.js'
import { getExportPath } from './render.js'
import { cleanupWorkspace } from './prepare.js'

const RESERVE_BYTES = 1024 * 1024 * 1024

export async function verifyExportStorage(
  trackIds: string[],
  durationMs: number,
) {
  const root = resolve(env.UPLOAD_STORAGE_DIR)

  await mkdir(root, { recursive: true })

  const tracks = await prisma.recordingTrack.findMany({
    where: {
      id: { in: trackIds },
    },
    select: {
      sizeBytes: true,
    },
  })

  const inputBytes = tracks.reduce(
    (total, track) => total + Number(track.sizeBytes),
    0,
  )

  const estimatedOutputBytes = Math.ceil(
    durationMs / 1000 * 20000000 / 8,
  )

  const requiredBytes =
    inputBytes +
    estimatedOutputBytes +
    RESERVE_BYTES

  const filesystem = await statfs(root)

  const availableBytes =
    filesystem.bavail * filesystem.bsize

  if (availableBytes < requiredBytes) {
    throw new Error('Insufficient server storage for export')
  }
}

export async function removeExportFiles(jobId: string) {
  await cleanupWorkspace(jobId)

  await rm(getExportPath(jobId), {
    force: true,
  })

  await rm(`${getExportPath(jobId)}.partial`, {
    force: true,
  })
}

export async function cleanupExpiredExports() {
  const cutoff = new Date(
    Date.now() -
    env.EXPORT_RETENTION_HOURS * 60 * 60 * 1000,
  )

  const jobs = await prisma.podcastExport.findMany({
    where: {
      completedAt: { lt: cutoff },
      status: {
        in: ['COMPLETED', 'FAILED', 'CANCELLED'],
      },
    },
    take: 100,
  })

  for (const job of jobs) {
    await removeExportFiles(job.id)

    await prisma.podcastExport.deleteMany({
      where: {
        id: job.id,
        status: job.status,
      },
    })
  }
}
