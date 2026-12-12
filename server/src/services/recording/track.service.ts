import { prisma } from '../../config/database.js'
import { AppError } from '../../types/errors.js'

import type { SessionClaims } from '../auth.service.js'

export async function listSharedTracks(
  session: SessionClaims,
  recordingId: string,
) {
  const recording = await prisma.recording.findFirst({
    where: {
      id: recordingId,
      roomId: session.roomId,
    },
  })

  if (!recording) {
    throw new AppError(404, 'Recording not found')
  }

  const tracks = await prisma.recordingTrack.findMany({
    where: {
      recordingId,
      upload: {
        is: { status: 'COMPLETED' },
      },
      ...(session.role !== 'HOST' ? {
        participantId: session.participantId,
      } : {}),
    },
    include: {
      participant: {
        select: { name: true },
      },
    },
    orderBy: { createdAt: 'asc' },
  })

  return tracks.map(track => ({
    id: track.id,
    recordingId: track.recordingId,
    participantId: track.participantId,
    participantName: track.participant.name,
    mimeType: track.mimeType,
    durationMs: track.durationMs,
    sizeBytes: Number(track.sizeBytes),
    chunkCount: track.chunkCount,
    status: track.status,
    createdAt: track.createdAt,
  }))
}

export async function getDownloadableTrack(
  session: SessionClaims,
  trackId: string,
) {
  const track = await prisma.recordingTrack.findFirst({
    where: {
      id: trackId,
      recording: {
        roomId: session.roomId,
      },
      ...(session.role !== 'HOST' ? {
        participantId: session.participantId,
      } : {}),
      upload: {
        is: { status: 'COMPLETED' },
      },
    },
    include: {
      participant: {
        select: { name: true },
      },
      recording: {
        include: {
          room: {
            select: { title: true },
          },
        },
      },
      upload: {
        include: {
          chunks: {
            orderBy: { sequence: 'asc' },
          },
        },
      },
    },
  })

  if (!track || !track.upload) {
    throw new AppError(404, 'Track not available')
  }

  return track
}
