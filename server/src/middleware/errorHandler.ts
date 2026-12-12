import type { ErrorRequestHandler } from 'express'
import { ZodError } from 'zod'
import { AppError } from '../types/errors.js'

export const errorHandler: ErrorRequestHandler = (
  error,
  _request,
  response,
  next,
) => {
  if (response.headersSent) {
    next(error)
    return
  }

  if (
    error &&
    typeof error === 'object' &&
    'type' in error &&
    error.type === 'entity.too.large'
  ) {
    response.status(413).json({
      error: 'Request exceeds maximum allowed size',
      code: 'PAYLOAD_TOO_LARGE',
    })
    return
  }

  if (error instanceof ZodError) {
    response.status(400).json({
      error: 'Invalid request',
      code: 'VALIDATION_ERROR',
      details: error.issues.map(issue => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    })
    return
  }

  if (error instanceof AppError) {
    response.status(error.statusCode).json({
      error: error.message,
      code: error.code,
    })
    return
  }

  console.error('[Server]', error)

  response.status(500).json({
    error: 'Internal server error',
    code: 'INTERNAL_ERROR',
  })
}
