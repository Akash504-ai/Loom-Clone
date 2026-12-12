import { Router } from 'express'
import { pipeline } from 'node:stream/promises'
import { z } from 'zod'

import {
  requireSession,
  type AuthenticatedRequest,
} from '../../middleware/auth.js'

import { prisma } from '../../config/database.js'
import { AppError } from '../../types/errors.js'

import { listSharedTracks } from '../../services/recording/track.service.js'
import { createTrackDownload } from '../../services/recording/download.service.js'

export const trackRouter = Router()

trackRouter.use(requireSession)

trackRouter.use(async (
  request: AuthenticatedRequest,
  response,
  next,
) => {
  const session = request.session!

  const participant = await prisma.participant.findFirst({
    where: {
      id: session.participantId,
      roomId: session.roomId,
      status: {
        notIn: ['WAITING', 'REMOVED'],
      },
    },
  })

  if (!participant) {
    throw new AppError(403, 'Track access denied')
  }

  response.setHeader('Cache-Control', 'no-store')
  next()
})

trackRouter.get(
  '/recording/:recordingId',
  async (request: AuthenticatedRequest, response) => {
    const recordingId = z.uuid().parse(
      request.params.recordingId,
    )

    response.json(await listSharedTracks(
      request.session!,
      recordingId,
    ))
  },
)

trackRouter.get(
  '/:trackId/download',
  async (request: AuthenticatedRequest, response) => {
    const trackId = z.uuid().parse(request.params.trackId)

    const download = await createTrackDownload(
      request.session!,
      trackId,
    )

    response.setHeader('Content-Type', download.mimeType)

    response.setHeader(
      'Content-Disposition',
      'attachment; filename="' + download.filename + '"',
    )

    response.setHeader(
      'Content-Length',
      download.sizeBytes,
    )

    await pipeline(download.stream, response)
  },
)
