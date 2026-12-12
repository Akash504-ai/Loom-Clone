import { Router } from 'express'
import { pipeline } from 'node:stream/promises'
import { z } from 'zod'

import {
  requireSession,
  requireHost,
  type AuthenticatedRequest,
} from '../../middleware/auth.js'

import { AppError } from '../../types/errors.js'

import {
  getDownloadableTrack,
} from '../../services/recording/track.service.js'

import {
  createPreviewToken,
  verifyPreviewToken,
} from '../../services/export/preview-token.js'

import {
  createTrackPreview,
} from '../../services/export/preview-stream.js'

export const previewRouter = Router()

previewRouter.use((_request, response, next) => {
  response.setHeader('Cache-Control', 'private, no-store')
  response.setHeader('Referrer-Policy', 'no-referrer')
  next()
})

previewRouter.post(
  '/:trackId/token',
  requireSession,
  requireHost,
  async (request: AuthenticatedRequest, response) => {
    const trackId = z.uuid().parse(request.params.trackId)

    await getDownloadableTrack(
      request.session!,
      trackId,
    )

    const token = await createPreviewToken(
      request.session!,
      trackId,
    )

    response.json({
      token,
      expiresIn: 900,
    })
  },
)

previewRouter.get(
  '/:trackId/media',
  async (request, response) => {
    const trackId = z.uuid().parse(request.params.trackId)

    const token = z.string().min(1).max(4096).parse(
      request.query.token,
    )

    const session = await verifyPreviewToken(
      token,
      trackId,
    )

    let preview

    try {
      preview = await createTrackPreview(
        session,
        trackId,
        request.headers.range,
      )
    } catch (error) {
      if (
        error instanceof AppError &&
        error.statusCode === 416
      ) {
        const track = await getDownloadableTrack(
          session,
          trackId,
        )

        response.setHeader(
          'Content-Range',
          `bytes */${track.sizeBytes}`,
        )
      }

      throw error
    }

    response.setHeader(
      'Cross-Origin-Resource-Policy',
      'cross-origin',
    )

    response.setHeader('Accept-Ranges', 'bytes')
    response.setHeader('Content-Type', preview.mimeType)
    response.setHeader('Content-Length', preview.length)

    if (preview.partial) {
      response.status(206)

      response.setHeader(
        'Content-Range',
        `bytes ${preview.start}-${preview.end}/${preview.size}`,
      )
    }

    await pipeline(preview.stream, response)
  },
)
