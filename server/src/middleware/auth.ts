import type { Request, Response, NextFunction } from 'express'
import {
  verifySessionToken,
  type SessionClaims,
} from '../services/auth.service.js'
import { prisma } from '../config/database.js'
import { AppError } from '../types/errors.js'

export interface AuthenticatedRequest extends Request {
  session?: SessionClaims
}

export async function requireSession(
  request: AuthenticatedRequest,
  _response: Response,
  next: NextFunction,
) {
  try {
    const authorization = request.headers.authorization

    if (!authorization?.startsWith('Bearer ')) {
      throw new AppError(401, 'Authentication required', 'UNAUTHORIZED')
    }

    let session: SessionClaims

    try {
      session = await verifySessionToken(authorization.slice(7))
    } catch {
      throw new AppError(401, 'Invalid or expired session', 'INVALID_SESSION')
    }

    const participant = await prisma.participant.findFirst({
      where: {
        id: session.participantId,
        roomId: session.roomId,
        role: session.role,
      },
    })

    if (!participant || participant.status === 'REMOVED') {
      throw new AppError(403, 'Session access revoked', 'ACCESS_REVOKED')
    }

    request.session = session
    next()
  } catch (error) {
    next(error)
  }
}

export function requireHost(
  request: AuthenticatedRequest,
  _response: Response,
  next: NextFunction,
) {
  if (request.session?.role !== 'HOST') {
    next(new AppError(403, 'Host access required', 'HOST_REQUIRED'))
    return
  }

  next()
}
