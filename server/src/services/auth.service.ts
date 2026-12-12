import { randomBytes, createHash, timingSafeEqual } from 'node:crypto'
import { SignJWT, jwtVerify } from 'jose'
import { env } from '../config/env.js'

const secret = new TextEncoder().encode(env.JWT_SECRET)

export interface SessionClaims {
  roomId: string
  participantId: string
  role: 'HOST' | 'GUEST'
}

export function generateRoomCode() {
  return randomBytes(16).toString('hex')
}

export function generateHostSecret() {
  return randomBytes(32).toString('base64url')
}

export function hashSecret(value: string) {
  return createHash('sha256').update(value).digest('hex')
}

export function verifySecret(value: string, expectedHash: string) {
  const actual = Buffer.from(hashSecret(value), 'hex')
  const expected = Buffer.from(expectedHash, 'hex')

  return actual.length === expected.length &&
    timingSafeEqual(actual, expected)
}

export async function createSessionToken(claims: SessionClaims) {
  return new SignJWT({
    roomId: claims.roomId,
    participantId: claims.participantId,
    role: claims.role,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer('recly-podcast')
    .setAudience('recly-studio')
    .setIssuedAt()
    .setExpirationTime('6h')
    .sign(secret)
}

export async function verifySessionToken(token: string): Promise<SessionClaims> {
  const { payload } = await jwtVerify(token, secret, {
    algorithms: ['HS256'],
    issuer: 'recly-podcast',
    audience: 'recly-studio',
  })

  if (
    typeof payload.roomId !== 'string' ||
    typeof payload.participantId !== 'string' ||
    (payload.role !== 'HOST' && payload.role !== 'GUEST')
  ) {
    throw new Error('Invalid session token')
  }

  return {
    roomId: payload.roomId,
    participantId: payload.participantId,
    role: payload.role,
  }
}
