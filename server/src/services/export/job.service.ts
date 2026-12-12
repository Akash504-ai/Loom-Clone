import { prisma } from '../../config/database.js'
import { AppError } from '../../types/errors.js'
import { lockRoom } from '../room.service.js'

import type { SessionClaims } from '../auth.service.js'
import type { CreateExportInput } from '../../types/export.js'

export async function createExportJob(
  session: SessionClaims,
  settings: CreateExportInput,
) {
  if (session.role !== 'HOST') {
    throw new AppError(403, 'Only the host can export a podcast')
  }

  return prisma.$transaction(async tx => {
    await lockRoom(tx, session.roomId)

    const recording = await tx.recording.findFirst({
      where: {
        id: settings.recordingId,
        roomId: session.roomId,
        status: {
          in: ['COMPLETED', 'INTERRUPTED'],
        },
      },
    })

    if (!recording) {
      throw new AppError(404, 'Recording not available')
    }

    const tracks = await tx.recordingTrack.findMany({
      where: {
        recordingId: recording.id,
        id: {
          in: settings.tracks.map(track => track.trackId),
        },
        upload: {
          is: { status: 'COMPLETED' },
        },
      },
    })

    if (tracks.length !== settings.tracks.length) {
      throw new AppError(400, 'One or more tracks are unavailable')
    }

    const timelineEnd = Math.max(
      ...tracks.map(track => {
        const configuration = settings.tracks.find(
          item => item.trackId === track.id,
        )!

        return track.durationMs + configuration.offsetMs
      }),
    )

    if (settings.endMs > timelineEnd + 1000) {
      throw new AppError(400, 'Export range exceeds recording duration')
    }

    const activeJobs = await tx.podcastExport.count({
      where: {
        roomId: session.roomId,
        status: {
          in: ['QUEUED', 'PREPARING', 'PROCESSING'],
        },
      },
    })

    if (activeJobs >= 2) {
      throw new AppError(409, 'Too many active export jobs')
    }

    return tx.podcastExport.create({
      data: {
        roomId: session.roomId,
        recordingId: recording.id,
        participantId: session.participantId,
        settings,
        durationMs: settings.endMs - settings.startMs,
      },
    })
  })
}

export async function getExportJob(
  session: SessionClaims,
  jobId: string,
) {
  const job = await prisma.podcastExport.findFirst({
    where: {
      id: jobId,
      roomId: session.roomId,
      participantId: session.participantId,
    },
  })

  if (!job) {
    throw new AppError(404, 'Export job not found')
  }

  return job
}

export async function listExportJobs(
  session: SessionClaims,
  recordingId: string,
) {
  return prisma.podcastExport.findMany({
    where: {
      roomId: session.roomId,
      participantId: session.participantId,
      recordingId,
    },
    orderBy: { createdAt: 'desc' },
    take: 30,
  })
}

export async function cancelExportJob(
  session: SessionClaims,
  jobId: string,
) {
  await getExportJob(session, jobId)

  await prisma.podcastExport.updateMany({
    where: {
      id: jobId,
      status: {
        in: ['QUEUED', 'PREPARING', 'PROCESSING'],
      },
    },
    data: {
      status: 'CANCELLED',
      completedAt: new Date(),
    },
  })

  return getExportJob(session, jobId)
}

export function serializeExportJob(job: {
  id: string
  recordingId: string
  status: string
  progress: number
  sizeBytes: bigint
  durationMs: number
  error: string | null
  createdAt: Date
  completedAt: Date | null
}) {
  return {
    id: job.id,
    recordingId: job.recordingId,
    status: job.status,
    progress: job.progress,
    sizeBytes: Number(job.sizeBytes),
    durationMs: job.durationMs,
    error: job.error,
    createdAt: job.createdAt,
    completedAt: job.completedAt,
  }
}
