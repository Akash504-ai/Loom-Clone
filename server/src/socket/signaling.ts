import type { Server, Socket } from 'socket.io'
import { randomUUID } from 'node:crypto'
import { prisma } from '../config/database.js'
import { env } from '../config/env.js'
import {
  verifySessionToken,
  type SessionClaims,
} from '../services/auth.service.js'
import { getRoomState } from '../services/room.service.js'
import {
  signalSchema,
  mediaStateSchema,
  chatMessageSchema,
} from '../types/socket.js'

const terminalStatuses = ['COMPLETED', 'CANCELLED', 'EXPIRED']

interface MediaState {
  microphone: boolean
  camera: boolean
  screen: boolean
}

interface Connection {
  socket: Socket
  session: SessionClaims
  media: MediaState
}

type Ack = (result: {
  ok: boolean
  error?: string
  data?: unknown
}) => void

const connections = new Map<string, Connection>()

function roomChannel(roomId: string) {
  return `room:${roomId}`
}

function studioChannel(roomId: string) {
  return `studio:${roomId}`
}

async function getAccess(session: SessionClaims) {
  const participant = await prisma.participant.findFirst({
    where: {
      id: session.participantId,
      roomId: session.roomId,
      role: session.role,
    },
    include: { room: true },
  })

  if (!participant || participant.status === 'REMOVED') {
    throw new Error('Room access revoked')
  }

  const end = participant.room.scheduledAt.getTime() +
    participant.room.durationMinutes * 60000

  if (
    terminalStatuses.includes(participant.room.status) ||
    Date.now() >= end
  ) {
    throw new Error('Session has ended')
  }

  return participant
}

function canEnterStudio(access: Awaited<ReturnType<typeof getAccess>>) {
  return access.status !== 'WAITING' &&
    ['LIVE', 'RECORDING'].includes(access.room.status)
}

function getPeers(roomId: string) {
  return [...connections.values()]
    .filter(connection =>
      connection.session.roomId === roomId &&
      connection.socket.rooms.has(studioChannel(roomId)),
    )
    .map(connection => ({
      participantId: connection.session.participantId,
      media: connection.media,
    }))
}

export async function synchronizeRoom(io: Server, roomId: string) {
  const channel = studioChannel(roomId)

  const members = [...connections.values()].filter(
    connection => connection.session.roomId === roomId,
  )

  for (const connection of members) {
    const { socket, session } = connection

    if (!socket.connected) continue

    try {
      const access = await getAccess(session)
      const wasInside = socket.rooms.has(channel)
      const allowed = canEnterStudio(access)

      if (allowed && !wasInside) {
        await socket.join(channel)

        socket.to(channel).emit('peer:joined', {
          participantId: session.participantId,
          media: connection.media,
        })
      }

      if (!allowed && wasInside) {
        await socket.leave(channel)

        socket.to(channel).emit('peer:left', {
          participantId: session.participantId,
        })
      }

      socket.emit('room:state', await getRoomState(session))

      socket.emit('studio:access', {
        allowed,
        waiting: access.status === 'WAITING',
      })
    } catch {
      socket.emit('room:closed', {
        message: 'Session ended or access revoked',
      })

      socket.disconnect(true)
    }
  }

  io.to(channel).emit('studio:peers', getPeers(roomId))
}

export function registerSignaling(io: Server) {
  io.use(async (socket, next) => {
    try {
      const origin = socket.handshake.headers.origin

      if (origin && origin !== env.CLIENT_URL) {
        throw new Error('Origin not allowed')
      }

      const token = socket.handshake.auth.token

      if (typeof token !== 'string') {
        throw new Error('Authentication required')
      }

      const session = await verifySessionToken(token)

      await getAccess(session)

      socket.data.session = session
      next()
    } catch {
      next(new Error('Invalid or expired session'))
    }
  })

  io.on('connection', socket => {
    const session = socket.data.session as SessionClaims

    const previous = connections.get(session.participantId)

    const connection: Connection = {
      socket,
      session,
      media: {
        microphone: false,
        camera: false,
        screen: false,
      },
    }

    connections.set(session.participantId, connection)

    if (previous && previous.socket.id !== socket.id) {
      previous.socket.emit('session:replaced')
      previous.socket.disconnect(true)
    }

    let eventCount = 0
    let windowStarted = Date.now()

    function withinRateLimit() {
      const now = Date.now()

      if (now - windowStarted >= 1000) {
        eventCount = 0
        windowStarted = now
      }

      eventCount++
      return eventCount <= 100
    }

    function handle(
      event: string,
      callback: (payload: unknown) => Promise<unknown>,
    ) {
      socket.on(event, async (payload: unknown, ack?: Ack) => {
        const reply = typeof ack === 'function' ? ack : () => {}

        try {
          if (!withinRateLimit()) {
            throw new Error('Too many events')
          }

          if (
            connections.get(session.participantId)?.socket.id !== socket.id
          ) {
            throw new Error('Session replaced')
          }

          const data = await callback(payload)

          reply({ ok: true, data })
        } catch (error) {
          reply({
            ok: false,
            error: error instanceof Error
              ? error.message
              : 'Request failed',
          })
        }
      })
    }

    handle('room:refresh', async () => {
      await getAccess(session)
      await synchronizeRoom(io, session.roomId)
      return true
    })

    handle('peer:signal', async payload => {
      const access = await getAccess(session)

      if (!canEnterStudio(access)) {
        throw new Error('Studio access required')
      }

      const signal = signalSchema.parse(payload)

      if (signal.targetId === session.participantId) {
        throw new Error('Cannot signal yourself')
      }

      const target = connections.get(signal.targetId)

      if (!target || target.session.roomId !== session.roomId) {
        throw new Error('Participant unavailable')
      }

      const targetAccess = await getAccess(target.session)

      if (!canEnterStudio(targetAccess)) {
        throw new Error('Target has no studio access')
      }

      if (!target.socket.rooms.has(studioChannel(session.roomId))) {
        throw new Error('Target is not connected to studio')
      }

      target.socket.emit('peer:signal', {
        fromId: session.participantId,
        description: signal.description,
        candidate: signal.candidate,
      })

      return true
    })

    handle('media:state', async payload => {
      const access = await getAccess(session)

      if (!canEnterStudio(access)) {
        throw new Error('Studio access required')
      }

      connection.media = mediaStateSchema.parse(payload)

      io.to(studioChannel(session.roomId)).emit('media:state', {
        participantId: session.participantId,
        media: connection.media,
      })

      return true
    })

    handle('chat:send', async payload => {
      const access = await getAccess(session)

      if (!canEnterStudio(access)) {
        throw new Error('Studio access required')
      }

      const { message } = chatMessageSchema.parse(payload)

      io.to(studioChannel(session.roomId)).emit('chat:message', {
        id: randomUUID(),
        participantId: session.participantId,
        name: access.name,
        message,
        timestamp: new Date().toISOString(),
      })

      return true
    })

    socket.on('disconnect', () => {
      const current = connections.get(session.participantId)

      if (current?.socket.id !== socket.id) return

      connections.delete(session.participantId)

      io.to(studioChannel(session.roomId)).emit('peer:left', {
        participantId: session.participantId,
      })

      io.to(studioChannel(session.roomId)).emit(
        'studio:peers',
        getPeers(session.roomId),
      )
    })

    void (async () => {
      try {
        await socket.join(roomChannel(session.roomId))
        await synchronizeRoom(io, session.roomId)

        if (!socket.connected) return

        socket.emit('session:ready', {
          participantId: session.participantId,
          roomId: session.roomId,
        })
      } catch {
        socket.disconnect(true)
      }
    })()
  })

  let synchronizing = false

  const timer = setInterval(async () => {
    if (synchronizing) return
    synchronizing = true

    try {
      const rooms = new Set(
        [...connections.values()].map(
          connection => connection.session.roomId,
        ),
      )

      for (const roomId of rooms) {
        await synchronizeRoom(io, roomId)
      }
    } catch (error) {
      console.error('[Signaling]', error)
    } finally {
      synchronizing = false
    }
  }, 3000)

  timer.unref()

  return () => clearInterval(timer)
}
