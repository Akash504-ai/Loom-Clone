import { verifyChunk } from '../storage/filesystem.js'

import { prisma } from '../../config/database.js'
import { AppError } from '../../types/errors.js'
import { lockRoom } from '../room.service.js'

import type { SessionClaims } from '../auth.service.js'

export async function finalizeUpload(
  session: SessionClaims,
  uploadId: string,
) {
  return prisma.$transaction(async tx => {
    await lockRoom(tx, session.roomId)

    const upload = await tx.recordingUpload.findFirst({
      where: {
        id: uploadId,
        track: {
          participantId: session.participantId,
          participant: {
            status: { notIn: ['REMOVED', 'WAITING'] },
          },
          recording: {
            roomId: session.roomId,
          },
        },
      },
      include: {
        chunks: {
          orderBy: { sequence: 'asc' },
        },
      },
    })

    if (!upload) {
      throw new AppError(404, 'Upload not found')
    }

    if (upload.status === 'COMPLETED') {
      return {
        uploadId,
        trackId: upload.trackId,
        status: 'COMPLETED',
      }
    }

    if (!['PENDING', 'UPLOADING'].includes(upload.status)) {
      throw new AppError(409, 'Upload cannot be finalized')
    }

    if (
      upload.receivedBytes !== upload.expectedBytes ||
      upload.chunks.length !== upload.expectedChunks
    ) {
      throw new AppError(409, 'Upload is incomplete')
    }

    for (let i = 0; i < upload.chunks.length; i++) {
      if (upload.chunks[i].sequence !== i) {
        throw new AppError(409, 'Missing recording chunks')
      }
    }

    for (const chunk of upload.chunks) {
      const valid = await verifyChunk(
        upload.storageKey,
        chunk.sequence,
        chunk.checksum,
        chunk.sizeBytes,
      )

      if (!valid) {
        throw new AppError(
          409,
          'Stored chunk verification failed',
          'CHUNK_INTEGRITY_ERROR',
        )
      }
    }

    await tx.recordingTrack.update({
      where: { id: upload.trackId },
      data: {
        sizeBytes: upload.receivedBytes,
        chunkCount: upload.chunks.length,
      },
    })

    await tx.recordingUpload.update({
      where: { id: uploadId },
      data: {
        status: 'COMPLETED',
        completedAt: new Date(),
      },
    })

    await tx.roomEvent.create({
      data: {
        roomId: session.roomId,
        participantId: session.participantId,
        type: 'RECORDING_UPLOAD_COMPLETED',
        payload: {
          uploadId,
          trackId: upload.trackId,
        },
      },
    })

    return {
      uploadId,
      trackId: upload.trackId,
      status: 'COMPLETED',
    }
  }, { timeout: 300000 })
}
