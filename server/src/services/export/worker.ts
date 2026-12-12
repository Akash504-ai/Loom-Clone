import { prisma } from '../../config/database.js'
import { env } from '../../config/env.js'
import { createExportSchema } from '../../types/export.js'

import {
  prepareTracks,
  cleanupWorkspace,
} from './prepare.js'

import { renderPodcast } from './render.js'

import {
  verifyExportStorage,
  removeExportFiles,
  cleanupExpiredExports,
} from './storage.js'

const active = new Map<string, AbortController>()

let polling = false
let stopping = false

async function processJob(
  jobId: string,
  controller: AbortController,
) {
  const signal = controller.signal

  try {
    const job = await prisma.podcastExport.findUniqueOrThrow({
      where: { id: jobId },
    })

    const settings = createExportSchema.parse(job.settings)

    const participant = await prisma.participant.findFirst({
      where: {
        id: job.participantId,
        roomId: job.roomId,
        role: 'HOST',
        status: {
          notIn: ['REMOVED', 'WAITING'],
        },
      },
    })

    if (!participant) {
      throw new Error('Export authorization is no longer valid')
    }

    const session = {
      roomId: job.roomId,
      participantId: job.participantId,
      role: 'HOST' as const,
    }

    await verifyExportStorage(
      settings.tracks.map(track => track.trackId),
      settings.endMs - settings.startMs,
    )

    await cleanupWorkspace(jobId)

    const tracks = await prepareTracks(
      session,
      jobId,
      settings,
      signal,
    )

    signal.throwIfAborted()

    const started = await prisma.podcastExport.updateMany({
      where: {
        id: jobId,
        status: 'PREPARING',
      },
      data: {
        status: 'PROCESSING',
        progress: 10,
      },
    })

    if (!started.count) {
      throw new Error('Export cancelled')
    }

    let latestProgress = 10
    let lastUpdate = 0
    let progressQueue = Promise.resolve()

    const result = await renderPodcast(
      jobId,
      tracks,
      settings,
      signal,
      percentage => {
        const progress = Math.min(
          99,
          10 + Math.floor(percentage * 0.89),
        )

        if (
          progress <= latestProgress ||
          Date.now() - lastUpdate < 1000
        ) return

        latestProgress = progress
        lastUpdate = Date.now()

        progressQueue = progressQueue.then(async () => {
          await prisma.podcastExport.updateMany({
            where: {
              id: jobId,
              status: 'PROCESSING',
            },
            data: { progress },
          })
        }).catch(error => {
          console.error('[Export progress]', error)
        })
      },
    )

    await progressQueue

    signal.throwIfAborted()

    const completed = await prisma.podcastExport.updateMany({
      where: {
        id: jobId,
        status: 'PROCESSING',
      },
      data: {
        status: 'COMPLETED',
        progress: 100,
        outputKey: result.outputKey,
        sizeBytes: result.sizeBytes,
        durationMs: result.durationMs,
        completedAt: new Date(),
      },
    })

    if (!completed.count) {
      await removeExportFiles(jobId)
    }
  } catch (error) {
    console.error('[Export]', jobId, error)

    await removeExportFiles(jobId).catch(console.error)

    await prisma.podcastExport.updateMany({
      where: {
        id: jobId,
        status: {
          in: ['PREPARING', 'PROCESSING'],
        },
      },
      data: {
        status: 'FAILED',
        error: 'Export could not be completed. Please retry.',
        completedAt: new Date(),
      },
    })
  } finally {
    await cleanupWorkspace(jobId).catch(console.error)
    active.delete(jobId)
  }
}

async function pollExports() {
  if (polling || stopping) return

  polling = true

  try {
    for (const [jobId, controller] of active) {
      const job = await prisma.podcastExport.findUnique({
        where: { id: jobId },
        select: { status: true },
      })

      if (!job || job.status === 'CANCELLED') {
        controller.abort()
      }
    }

    while (
      !stopping &&
      active.size < env.EXPORT_MAX_CONCURRENT
    ) {
      const job = await prisma.podcastExport.findFirst({
        where: { status: 'QUEUED' },
        orderBy: { createdAt: 'asc' },
      })

      if (!job) break

      const claimed = await prisma.podcastExport.updateMany({
        where: {
          id: job.id,
          status: 'QUEUED',
        },
        data: {
          status: 'PREPARING',
          progress: 0,
          startedAt: new Date(),
          error: null,
        },
      })

      if (!claimed.count) continue

      const controller = new AbortController()

      active.set(job.id, controller)

      void processJob(job.id, controller).catch(error => {
        console.error('[Export worker]', error)
      })
    }
  } finally {
    polling = false
  }
}

export async function startExportWorker() {
  stopping = false

  const interrupted = await prisma.podcastExport.findMany({
    where: {
      status: {
        in: ['PREPARING', 'PROCESSING'],
      },
    },
  })

  for (const job of interrupted) {
    await removeExportFiles(job.id)

    await prisma.podcastExport.updateMany({
      where: {
        id: job.id,
        status: {
          in: ['PREPARING', 'PROCESSING'],
        },
      },
      data: {
        status: 'QUEUED',
        progress: 0,
        startedAt: null,
        error: null,
      },
    })
  }

  const pollTimer = setInterval(() => {
    void pollExports().catch(console.error)
  }, 1000)

  const cleanupTimer = setInterval(() => {
    void cleanupExpiredExports().catch(console.error)
  }, 15 * 60 * 1000)

  pollTimer.unref()
  cleanupTimer.unref()

  console.log('[Export worker] Ready')

  return async function stopExportWorker() {
    stopping = true

    clearInterval(pollTimer)
    clearInterval(cleanupTimer)

    for (const controller of active.values()) {
      controller.abort()
    }

    const deadline = Date.now() + 8000

    while ((active.size || polling) && Date.now() < deadline) {
      await new Promise(resolve => setTimeout(resolve, 100))
    }
  }
}
