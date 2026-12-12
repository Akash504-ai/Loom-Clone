import { prisma } from '../../config/database.js'
import { AppError } from '../../types/errors.js'

import type { SessionClaims } from '../auth.service.js'

export async function getUploadProgress(
  session: SessionClaims,
  uploadId: string,
) {
  const upload = await prisma.recordingUpload.findFirst({
    where: {
      id: uploadId,

      track: {
        participantId: session.participantId,

        recording: {
          roomId: session.roomId,
        },
      },
    },

    include: {
      chunks: {
        select: {
          sequence: true,
          sizeBytes: true,
          checksum: true,
        },

        orderBy: { sequence: 'asc' },
      },
    },
  })

  if (!upload) {
    throw new AppError(404, 'Upload not found')
  }

  return {
    uploadId: upload.id,
    trackId: upload.trackId,
    status: upload.status,
    expectedBytes: Number(upload.expectedBytes),
    receivedBytes: Number(upload.receivedBytes),
    expectedChunks: upload.expectedChunks,
    receivedChunks: upload.chunks.length,
    chunks: upload.chunks,
  }
}
