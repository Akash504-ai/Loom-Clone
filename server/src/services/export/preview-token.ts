import { SignJWT, jwtVerify } from 'jose'

import { env } from '../../config/env.js'
import { prisma } from '../../config/database.js'
import { AppError } from '../../types/errors.js'

import type { SessionClaims } from '../auth.service.js'

const secret = new TextEncoder().encode(env.JWT_SECRET)

export async function createPreviewToken(
  session: SessionClaims,
  trackId: string,
) {
  return new SignJWT({
    roomId: session.roomId,
    participantId: session.participantId,
    trackId,
    purpose: 'track-preview',
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer('recly-podcast')
    .setAudience('recly-preview')
    .setIssuedAt()
    .setExpirationTime('15m')
    .sign(secret)
}

export async function verifyPreviewToken(
  token: string,
  trackId: string,
): Promise<SessionClaims> {
  try {
    const { payload } = await jwtVerify(token, secret, {
      issuer: 'recly-podcast',
      audience: 'recly-preview',
      algorithms: ['HS256'],
    })

    if (
      payload.purpose !== 'track-preview' ||
      payload.trackId !== trackId ||
      typeof payload.roomId !== 'string' ||
      typeof payload.participantId !== 'string'
    ) {
      throw new Error('Invalid preview token')
    }

    const participant = await prisma.participant.findFirst({
      where: {
        id: payload.participantId,
        roomId: payload.roomId,
        role: 'HOST',
        status: {
          notIn: ['REMOVED', 'WAITING'],
        },
      },
    })

    if (!participant) {
      throw new Error('Preview access denied')
    }

    return {
      roomId: participant.roomId,
      participantId: participant.id,
      role: 'HOST',
    }
  } catch {
    throw new AppError(401, 'Preview access expired or invalid')
  }
}
