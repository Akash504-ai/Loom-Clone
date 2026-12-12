import { Router } from 'express'
import { env } from '../config/env.js'
import { requireSession } from '../middleware/auth.js'

export const iceRouter = Router()

iceRouter.get('/', requireSession, (_req, res) => {
  const iceServers: {
    urls: string
    username?: string
    credential?: string
  }[] = [
    { urls: env.STUN_URL },
  ]

  if (
    env.TURN_URL &&
    env.TURN_USERNAME &&
    env.TURN_CREDENTIAL
  ) {
    iceServers.push({
      urls: env.TURN_URL,
      username: env.TURN_USERNAME,
      credential: env.TURN_CREDENTIAL,
    })
  }

  res.setHeader('Cache-Control', 'no-store')

  res.json({ iceServers })
})
