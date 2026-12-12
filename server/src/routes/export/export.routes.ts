import { Router } from 'express'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { pipeline } from 'node:stream/promises'
import { z } from 'zod'

import {
  requireSession,
  requireHost,
  type AuthenticatedRequest,
} from '../../middleware/auth.js'

import { createExportSchema } from '../../types/export.js'
import { AppError } from '../../types/errors.js'

import {
  createExportJob,
  getExportJob,
  listExportJobs,
  cancelExportJob,
  serializeExportJob,
} from '../../services/export/job.service.js'

import { getExportPath } from '../../services/export/render.js'

export const exportRouter = Router()

exportRouter.use(requireSession)
exportRouter.use(requireHost)

exportRouter.use((_request, response, next) => {
  response.setHeader('Cache-Control', 'no-store')
  next()
})

exportRouter.post(
  '/',
  async (request: AuthenticatedRequest, response) => {
    const settings = createExportSchema.parse(request.body)

    const job = await createExportJob(
      request.session!,
      settings,
    )

    response.status(202).json(
      serializeExportJob(job),
    )
  },
)

exportRouter.get(
  '/recording/:recordingId',
  async (request: AuthenticatedRequest, response) => {
    const recordingId = z.uuid().parse(
      request.params.recordingId,
    )

    const jobs = await listExportJobs(
      request.session!,
      recordingId,
    )

    response.json(jobs.map(serializeExportJob))
  },
)

exportRouter.get(
  '/:jobId',
  async (request: AuthenticatedRequest, response) => {
    const jobId = z.uuid().parse(request.params.jobId)

    const job = await getExportJob(
      request.session!,
      jobId,
    )

    response.json(serializeExportJob(job))
  },
)

exportRouter.post(
  '/:jobId/cancel',
  async (request: AuthenticatedRequest, response) => {
    const jobId = z.uuid().parse(request.params.jobId)

    const job = await cancelExportJob(
      request.session!,
      jobId,
    )

    response.json(serializeExportJob(job))
  },
)

exportRouter.get(
  '/:jobId/download',
  async (request: AuthenticatedRequest, response) => {
    const jobId = z.uuid().parse(request.params.jobId)

    const job = await getExportJob(
      request.session!,
      jobId,
    )

    if (job.status !== 'COMPLETED') {
      throw new AppError(409, 'Export is not ready')
    }

    const filename = getExportPath(job.id)

    const file = await stat(filename).catch(() => null)

    if (!file || !file.isFile()) {
      throw new AppError(404, 'Export file is unavailable')
    }

    response.setHeader('Content-Type', 'video/mp4')

    response.setHeader(
      'Content-Disposition',
      `attachment; filename="recly-podcast-${job.id.slice(0, 8)}.mp4"`,
    )

    response.setHeader('Content-Length', file.size)

    await pipeline(
      createReadStream(filename),
      response,
    )
  },
)
