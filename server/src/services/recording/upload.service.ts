import { randomUUID } from 'node:crypto'

import { prisma } from '../../config/database.js'
import { AppError } from '../../types/errors.js'
import { env } from '../../config/env.js'
import { lockRoom } from '../room.service.js'

import type { SessionClaims } from '../auth.service.js'
import type { InitializeUploadInput } from '../../types/upload.js'

export async function initializeUpload(
  session: SessionClaims,
  input: InitializeUploadInput,
) {
  return prisma.$transaction(async tx => {
    await lockRoom(tx, session.roomId)

    const participant = await tx.participant.findFirst({
      where: {
        id: session.participantId,
        roomId: session.roomId,
        status: { notIn: ['REMOVED', 'WAITING'] },
      },
    })

    if (!participant) {
      throw new AppError(403, 'Upload access denied')
    }

    const recording = await tx.recording.findFirst({
      where: {
        id: input.recordingId,
        roomId: session.roomId,
        status: { in: ['COMPLETED', 'INTERRUPTED'] },
      },
    })

    if (!recording) {
      throw new AppError(409, 'Recording must be finished')
    }

    const consent = await tx.recordingConsent.findUnique({
      where: {
        recordingId_participantId: {
          recordingId: recording.id,
          participantId: session.participantId,
        },
      },
    })

    if (!consent) {
      throw new AppError(403, 'Recording consent not found')
    }

    if (
      input.sizeBytes >
      input.chunkCount * env.UPLOAD_MAX_CHUNK_BYTES
    ) {
      throw new AppError(400, 'Invalid upload size')
    }

    if (input.chunkCount > input.sizeBytes) {
      throw new AppError(400, 'Invalid chunk count')
    }

    const existing = await tx.recordingTrack.findUnique({
      where: { id: input.trackId },
      include: { upload: true },
    })

    if (existing) {
      if (
        existing.participantId !== session.participantId ||
        existing.recordingId !== recording.id
      ) {
        throw new AppError(403, 'Track access denied')
      }

      if (
        !existing.upload ||
        existing.mimeType !== input.mimeType ||
        existing.durationMs !== input.durationMs ||
        existing.status !== input.status ||
        existing.upload.expectedBytes !== BigInt(input.sizeBytes) ||
        existing.upload.expectedChunks !== input.chunkCount
      ) {
        throw new AppError(409, 'Upload metadata mismatch')
      }

      if (existing.upload.status === 'CANCELLED') {
        throw new AppError(409, 'Upload was cancelled')
      }

      return {
        uploadId: existing.upload.id,
        trackId: existing.id,
        status: existing.upload.status,
        receivedBytes: Number(existing.upload.receivedBytes),
      }
    }

    const track = await tx.recordingTrack.create({
      data: {
        id: input.trackId,
        recordingId: recording.id,
        participantId: session.participantId,
        mimeType: input.mimeType,
        durationMs: input.durationMs,
        status: input.status,
        sizeBytes: BigInt(0),
        chunkCount: 0,

        upload: {
          create: {
            expectedBytes: BigInt(input.sizeBytes),
            expectedChunks: input.chunkCount,
            storageKey: randomUUID(),
          },
        },
      },

      include: { upload: true },
    })

    await tx.roomEvent.create({
      data: {
        roomId: session.roomId,
        participantId: session.participantId,
        type: 'RECORDING_TRANSFER_CONSENT',
        payload: {
          recordingId: recording.id,
          trackId: track.id,
        },
      },
    })

    return {
      uploadId: track.upload!.id,
      trackId: track.id,
      status: track.upload!.status,
      receivedBytes: 0,
    }
  })
}
