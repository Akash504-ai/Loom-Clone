import {
  startRecording,
  stopRecording,
  listRecordings,
} from '../services/recording/recording.service.js'

import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import {
  requireSession,
  requireHost,
  type AuthenticatedRequest,
} from '../middleware/auth.js'
import {
  roomCodeSchema,
  createRoomSchema,
  joinRoomSchema,
  recoverHostSchema,
  participantActionSchema,
  consentSchema,
} from '../types/room.js'
import {
  createRoom,
  getRoomByCode,
  joinRoom,
  recoverHost,
  getRoomState,
  manageParticipant,
  updateConsent,
  startRoom,
  finishRoom,
} from '../services/room.service.js'

export const roomRouter = Router()

const publicLimiter = rateLimit({
  windowMs: 60_000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
})

roomRouter.post('/', publicLimiter, async (req, res) => {
  const input = createRoomSchema.parse(req.body)
  res.setHeader('Cache-Control', 'no-store')
  res.status(201).json(await createRoom(input))
})

roomRouter.get('/session', requireSession, async (
  req: AuthenticatedRequest,
  res,
) => {
  res.setHeader('Cache-Control', 'no-store')
  res.json(await getRoomState(req.session!))
})

roomRouter.get('/:code', async (req, res) => {
  const code = roomCodeSchema.parse(req.params.code)
  const room = await getRoomByCode(code)

  res.setHeader('Cache-Control', 'no-store')
  res.json({
    room,
    serverTime: new Date().toISOString(),
  })
})

roomRouter.post('/:code/join', publicLimiter, async (req, res) => {
  const code = roomCodeSchema.parse(req.params.code)
  const { name } = joinRoomSchema.parse(req.body)

  res.setHeader('Cache-Control', 'no-store')
  res.status(201).json(await joinRoom(code, name))
})

roomRouter.post('/:code/recover', publicLimiter, async (req, res) => {
  const code = roomCodeSchema.parse(req.params.code)
  const { hostSecret } = recoverHostSchema.parse(req.body)

  res.setHeader('Cache-Control', 'no-store')
  res.json(await recoverHost(code, hostSecret))
})

roomRouter.post(
  '/session/participant',
  requireSession,
  requireHost,
  async (req: AuthenticatedRequest, res) => {
    const { participantId, action } =
      participantActionSchema.parse(req.body)

    res.json(await manageParticipant(
      req.session!,
      participantId,
      action,
    ))
  },
)

roomRouter.post(
  '/session/consent',
  requireSession,
  async (req: AuthenticatedRequest, res) => {
    const { consent } = consentSchema.parse(req.body)
    res.json(await updateConsent(req.session!, consent))
  },
)

roomRouter.post(
  '/session/start',
  requireSession,
  requireHost,
  async (req: AuthenticatedRequest, res) => {
    res.json(await startRoom(req.session!))
  },
)

roomRouter.post(
  '/session/end',
  requireSession,
  requireHost,
  async (req: AuthenticatedRequest, res) => {
    res.json(await finishRoom(req.session!.roomId, 'COMPLETED'))
  },
)

roomRouter.post(
  '/session/cancel',
  requireSession,
  requireHost,
  async (req: AuthenticatedRequest, res) => {
    res.json(await finishRoom(req.session!.roomId, 'CANCELLED'))
  },
)


roomRouter.post(
  '/session/recording/start',
  requireSession,
  requireHost,
  async (req: AuthenticatedRequest, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.status(201).json(await startRecording(req.session!))
  },
)

roomRouter.post(
  '/session/recording/stop',
  requireSession,
  requireHost,
  async (req: AuthenticatedRequest, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.json(await stopRecording(req.session!))
  },
)

roomRouter.get(
  '/session/recordings',
  requireSession,
  async (req: AuthenticatedRequest, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.json(await listRecordings(req.session!))
  },
)
