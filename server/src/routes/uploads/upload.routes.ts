import express, { Router } from 'express'
import { rateLimit } from 'express-rate-limit'

import { env } from '../../config/env.js'

import {
  requireSession,
  type AuthenticatedRequest,
} from '../../middleware/auth.js'

import {
  initializeUploadSchema,
  uploadIdSchema,
  sequenceSchema,
  checksumSchema,
} from '../../types/upload.js'

import { AppError } from '../../types/errors.js'

import { initializeUpload } from '../../services/recording/upload.service.js'
import { getUploadProgress } from '../../services/recording/upload-progress.service.js'
import { uploadChunk } from '../../services/recording/upload-chunk.service.js'
import { finalizeUpload } from '../../services/recording/upload-finalize.service.js'

export const uploadRouter = Router()

uploadRouter.use(requireSession)

uploadRouter.use(rateLimit({
  windowMs: 60000,
  limit: 180,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: request => {
    return (request as AuthenticatedRequest).session!.participantId
  },
}))

uploadRouter.use((_request, response, next) => {
  response.setHeader('Cache-Control', 'no-store')
  next()
})

uploadRouter.post('/initialize', async (
  request: AuthenticatedRequest,
  response,
) => {
  const input = initializeUploadSchema.parse(request.body)

  const result = await initializeUpload(
    request.session!,
    input,
  )

  response.status(201).json(result)
})

uploadRouter.get('/:uploadId', async (
  request: AuthenticatedRequest,
  response,
) => {
  const uploadId = uploadIdSchema.parse(request.params.uploadId)

  response.json(await getUploadProgress(
    request.session!,
    uploadId,
  ))
})

uploadRouter.put(
  '/:uploadId/chunks/:sequence',

  express.raw({
    type: 'application/octet-stream',
    limit: env.UPLOAD_MAX_CHUNK_BYTES,
    inflate: false,
  }),

  async (request: AuthenticatedRequest, response) => {
    const uploadId = uploadIdSchema.parse(request.params.uploadId)
    const sequence = sequenceSchema.parse(request.params.sequence)

    const checksum = checksumSchema.parse(
      request.headers['x-chunk-checksum'],
    )

    if (!Buffer.isBuffer(request.body)) {
      throw new AppError(415, 'Binary chunk required')
    }

    response.json(await uploadChunk(
      request.session!,
      uploadId,
      sequence,
      checksum,
      request.body,
    ))
  },
)

uploadRouter.post('/:uploadId/finalize', async (
  request: AuthenticatedRequest,
  response,
) => {
  const uploadId = uploadIdSchema.parse(request.params.uploadId)

  response.json(await finalizeUpload(
    request.session!,
    uploadId,
  ))
})
