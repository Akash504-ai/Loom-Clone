import { prisma } from '../../config/database.js'
import { env } from '../../config/env.js'
import { AppError } from '../../types/errors.js'
import { lockRoom } from '../room.service.js'

import {
  calculateChecksum,
  writeChunk,
  verifyChunk,
} from '../storage/filesystem.js'

import type { SessionClaims } from '../auth.service.js'

export async function uploadChunk(
  session: SessionClaims,
  uploadId: string,
  sequence: number,
  checksum: string,
  data: Buffer,
) {
  if (!data.length || data.length > env.UPLOAD_MAX_CHUNK_BYTES) {
    throw new AppError(400, 'Invalid chunk size')
  }

  if (calculateChecksum(data) !== checksum) {
    throw new AppError(400, 'Chunk checksum mismatch')
  }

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
    })

    if (!upload) {
      throw new AppError(404, 'Upload not found')
    }

    if (!['PENDING', 'UPLOADING'].includes(upload.status)) {
      throw new AppError(409, 'Upload is not writable')
    }

    if (sequence >= upload.expectedChunks) {
      throw new AppError(400, 'Chunk sequence out of range')
    }

    const existing = await tx.uploadChunk.findUnique({
      where: {
        uploadId_sequence: {
          uploadId,
          sequence,
        },
      },
    })

    if (existing) {
      if (
        existing.checksum !== checksum ||
        existing.sizeBytes !== data.length
      ) {
        throw new AppError(409, 'Chunk already exists with different content')
      }

      const valid = await verifyChunk(
        upload.storageKey,
        sequence,
        checksum,
        data.length,
      )

      if (!valid) {
        await writeChunk(upload.storageKey, sequence, data)
      }

      return {
        sequence,
        duplicate: true,
        receivedBytes: Number(upload.receivedBytes),
      }
    }

    const receivedBytes =
      upload.receivedBytes + BigInt(data.length)

    if (receivedBytes > upload.expectedBytes) {
      throw new AppError(400, 'Upload exceeds expected size')
    }

    await writeChunk(upload.storageKey, sequence, data)

    await tx.uploadChunk.create({
      data: {
        uploadId,
        sequence,
        sizeBytes: data.length,
        checksum,
      },
    })

    await tx.recordingUpload.update({
      where: { id: uploadId },
      data: {
        status: 'UPLOADING',
        receivedBytes,
      },
    })

    return {
      sequence,
      duplicate: false,
      receivedBytes: Number(receivedBytes),
    }
  }, {
    timeout: 30000,
  })
}
