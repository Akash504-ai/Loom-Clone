import { prisma } from '../config/database.js'
import { env } from '../config/env.js'
import { AppError } from '../types/errors.js'
import {
  generateRoomCode,
  generateHostSecret,
  hashSecret,
  verifySecret,
  createSessionToken,
  type SessionClaims,
} from './auth.service.js'
import type { Prisma } from '../generated/prisma/client.js'

const EARLY_JOIN_MS = 15 * 60 * 1000
const TERMINAL = ['COMPLETED', 'CANCELLED', 'EXPIRED']

type Transaction = Prisma.TransactionClient

interface CreateRoomInput {
  title: string
  description?: string
  hostName: string
  scheduledAt?: string
  durationMinutes: number
  maxParticipants: number
  waitingRoom: boolean
}

const publicRoomSelect = {
  id: true,
  code: true,
  title: true,
  description: true,
  scheduledAt: true,
  durationMinutes: true,
  maxParticipants: true,
  waitingRoom: true,
  status: true,
  startedAt: true,
  endedAt: true,
  createdAt: true,
} as const

const participantSelect = {
  id: true,
  name: true,
  role: true,
  status: true,
  consentedAt: true,
  joinedAt: true,
} as const

export async function lockRoom(tx: Transaction, roomId: string) {
  await tx.$queryRaw`
    SELECT id FROM "Room"
    WHERE id = ${roomId}
    FOR UPDATE
  `
}

export async function getRoomByCode(code: string) {
  const room = await prisma.room.findUnique({
    where: { code },
    select: publicRoomSelect,
  })

  if (!room) {
    throw new AppError(404, 'Room not found', 'ROOM_NOT_FOUND')
  }

  return room
}

export async function createRoom(input: CreateRoomInput) {
  const now = new Date()
  const scheduledAt = input.scheduledAt
    ? new Date(input.scheduledAt)
    : now

  if (scheduledAt.getTime() < now.getTime() - 60_000) {
    throw new AppError(400, 'Choose a future starting time')
  }

  if (scheduledAt.getTime() > now.getTime() + 90 * 86400000) {
    throw new AppError(400, 'Schedule within the next 90 days')
  }

  if (input.maxParticipants > env.MAX_ROOM_PARTICIPANTS) {
    throw new AppError(400, 'Participant limit exceeded')
  }

  const code = generateRoomCode()
  const hostSecret = generateHostSecret()

  const result = await prisma.$transaction(async tx => {
    const room = await tx.room.create({
      data: {
        code,
        title: input.title,
        description: input.description,
        hostSecretHash: hashSecret(hostSecret),
        scheduledAt,
        durationMinutes: input.durationMinutes,
        maxParticipants: input.maxParticipants,
        waitingRoom: input.waitingRoom,
        status: scheduledAt.getTime() <= now.getTime()
          ? 'WAITING'
          : 'SCHEDULED',
      },
      select: publicRoomSelect,
    })

    const participant = await tx.participant.create({
      data: {
        roomId: room.id,
        name: input.hostName,
        role: 'HOST',
        status: 'ADMITTED',
      },
      select: participantSelect,
    })

    await tx.roomEvent.create({
      data: {
        roomId: room.id,
        participantId: participant.id,
        type: 'ROOM_CREATED',
      },
    })

    return { room, participant }
  })

  const token = await createSessionToken({
    roomId: result.room.id,
    participantId: result.participant.id,
    role: 'HOST',
  })

  return {
    ...result,
    token,
    hostSecret,
    inviteUrl: `${env.CLIENT_URL}/?room=${code}`,
  }
}

export async function joinRoom(code: string, name: string) {
  const existing = await getRoomByCode(code)

  const result = await prisma.$transaction(async tx => {
    await lockRoom(tx, existing.id)

    const room = await tx.room.findUniqueOrThrow({
      where: { id: existing.id },
    })

    if (TERMINAL.includes(room.status)) {
      throw new AppError(410, 'This session has ended', 'ROOM_ENDED')
    }

    const now = Date.now()
    const startsAt = room.scheduledAt.getTime()
    const endsAt = startsAt + room.durationMinutes * 60_000

    if (now < startsAt - EARLY_JOIN_MS) {
      throw new AppError(409, 'The room is not open yet', 'ROOM_NOT_OPEN')
    }

    if (now >= endsAt) {
      throw new AppError(410, 'This session has expired', 'ROOM_EXPIRED')
    }

    if (room.status === 'RECORDING') {
      throw new AppError(409, 'Recording is already in progress')
    }

    const count = await tx.participant.count({
      where: {
        roomId: room.id,
        status: { not: 'REMOVED' },
      },
    })

    if (count >= room.maxParticipants) {
      throw new AppError(409, 'This room is full', 'ROOM_FULL')
    }

    const participant = await tx.participant.create({
      data: {
        roomId: room.id,
        name,
        role: 'GUEST',
        status: room.waitingRoom ? 'WAITING' : 'ADMITTED',
      },
      select: participantSelect,
    })

    await tx.roomEvent.create({
      data: {
        roomId: room.id,
        participantId: participant.id,
        type: 'PARTICIPANT_JOINED',
      },
    })

    return participant
  })

  const token = await createSessionToken({
    roomId: existing.id,
    participantId: result.id,
    role: 'GUEST',
  })

  return {
    room: await getRoomByCode(code),
    participant: result,
    token,
  }
}

export async function recoverHost(code: string, hostSecret: string) {
  const room = await prisma.room.findUnique({
    where: { code },
  })

  if (!room || !verifySecret(hostSecret, room.hostSecretHash)) {
    throw new AppError(401, 'Invalid host credentials')
  }

  const participant = await prisma.participant.findFirst({
    where: {
      roomId: room.id,
      role: 'HOST',
      status: { not: 'REMOVED' },
    },
    select: participantSelect,
  })

  if (!participant) {
    throw new AppError(404, 'Host not found')
  }

  const token = await createSessionToken({
    roomId: room.id,
    participantId: participant.id,
    role: 'HOST',
  })

  return {
    room: await getRoomByCode(code),
    participant,
    token,
  }
}

export async function getRoomState(session: SessionClaims) {
  const room = await prisma.room.findUnique({
    where: { id: session.roomId },
    select: publicRoomSelect,
  })

  if (!room) {
    throw new AppError(404, 'Room not found')
  }

  const participant = await prisma.participant.findUnique({
    where: { id: session.participantId },
    select: participantSelect,
  })

  if (!participant || participant.status === 'REMOVED') {
    throw new AppError(403, 'Room access revoked')
  }

  const participants = await prisma.participant.findMany({
    where: {
      roomId: room.id,
      status: session.role === 'HOST'
        ? { not: 'REMOVED' }
        : { notIn: ['REMOVED', 'WAITING'] },
      ...(participant.status === 'WAITING'
        ? { id: participant.id }
        : {}),
    },
    select: participantSelect,
    orderBy: { createdAt: 'asc' },
  })

  const activeRecording =
    participant.status !== 'WAITING' &&
    room.status === 'RECORDING'
      ? await prisma.recording.findFirst({
          where: {
            roomId: room.id,
            status: 'RECORDING',
          },
        })
      : null

  return {
    room,
    participant,
    participants,
    activeRecording,
    serverTime: new Date().toISOString(),
    endsAt: new Date(
      room.scheduledAt.getTime() + room.durationMinutes * 60_000,
    ).toISOString(),
  }
}

export async function manageParticipant(
  session: SessionClaims,
  participantId: string,
  action: 'admit' | 'remove',
) {
  return prisma.$transaction(async tx => {
    await lockRoom(tx, session.roomId)

    const room = await tx.room.findUniqueOrThrow({
      where: { id: session.roomId },
    })

    if (TERMINAL.includes(room.status)) {
      throw new AppError(410, 'Session has ended')
    }

    const participant = await tx.participant.findFirst({
      where: {
        id: participantId,
        roomId: session.roomId,
        role: 'GUEST',
      },
    })

    if (!participant || participant.status === 'REMOVED') {
      throw new AppError(404, 'Participant not found')
    }

    if (action === 'admit' && (
      participant.status !== 'WAITING' ||
      room.status === 'RECORDING'
    )) {
      throw new AppError(409, 'Participant cannot be admitted')
    }

    if (action === 'remove' && room.status === 'RECORDING') {
      await tx.recording.updateMany({
        where: {
          roomId: room.id,
          status: 'RECORDING',
        },
        data: {
          status: 'INTERRUPTED',
          endedAt: new Date(),
        },
      })

      await tx.room.update({
        where: { id: room.id },
        data: { status: 'LIVE' },
      })

      await tx.participant.updateMany({
        where: { roomId: room.id },
        data: { consentedAt: null },
      })
    }

    const updated = await tx.participant.update({
      where: { id: participant.id },
      data: {
        status: action === 'admit' ? 'ADMITTED' : 'REMOVED',
      },
      select: participantSelect,
    })

    await tx.roomEvent.create({
      data: {
        roomId: session.roomId,
        participantId,
        type: action === 'admit'
          ? 'PARTICIPANT_ADMITTED'
          : 'PARTICIPANT_REMOVED',
      },
    })

    return updated
  })
}

export async function updateConsent(
  session: SessionClaims,
  consent: boolean,
) {
  return prisma.$transaction(async tx => {
    await lockRoom(tx, session.roomId)

    const room = await tx.room.findUniqueOrThrow({
      where: { id: session.roomId },
    })

    const participant = await tx.participant.findUniqueOrThrow({
      where: { id: session.participantId },
    })

    if (
      TERMINAL.includes(room.status) ||
      participant.status === 'REMOVED' ||
      participant.status === 'WAITING'
    ) {
      throw new AppError(403, 'Participant cannot change consent')
    }

    if (!consent && room.status === 'RECORDING') {
      await tx.recording.updateMany({
        where: {
          roomId: room.id,
          status: 'RECORDING',
        },
        data: {
          status: 'INTERRUPTED',
          endedAt: new Date(),
        },
      })

      await tx.room.update({
        where: { id: room.id },
        data: { status: 'LIVE' },
      })

      await tx.participant.updateMany({
        where: { roomId: room.id },
        data: { consentedAt: null },
      })

      await tx.roomEvent.create({
        data: {
          roomId: room.id,
          participantId: session.participantId,
          type: 'RECORDING_CONSENT_WITHDRAWN',
        },
      })
    }

    return tx.participant.update({
      where: { id: participant.id },
      data: {
        consentedAt: consent ? new Date() : null,
      },
      select: participantSelect,
    })
  })
}

export async function startRoom(session: SessionClaims) {
  return prisma.$transaction(async tx => {
    await lockRoom(tx, session.roomId)

    const room = await tx.room.findUniqueOrThrow({
      where: { id: session.roomId },
    })

    if (!['SCHEDULED', 'WAITING'].includes(room.status)) {
      throw new AppError(409, 'Room cannot be started')
    }

    const now = Date.now()
    const start = room.scheduledAt.getTime()
    const end = start + room.durationMinutes * 60_000

    if (now < start) {
      throw new AppError(409, 'Scheduled starting time has not arrived')
    }

    if (now >= end) {
      throw new AppError(410, 'Session has expired')
    }

    return tx.room.update({
      where: { id: room.id },
      data: {
        status: 'LIVE',
        startedAt: new Date(),
      },
      select: publicRoomSelect,
    })
  })
}

export async function finishRoom(
  roomId: string,
  status: 'COMPLETED' | 'CANCELLED' | 'EXPIRED',
) {
  return prisma.$transaction(async tx => {
    await lockRoom(tx, roomId)

    const room = await tx.room.findUniqueOrThrow({
      where: { id: roomId },
    })

    if (TERMINAL.includes(room.status)) {
      return tx.room.findUniqueOrThrow({
        where: { id: roomId },
        select: publicRoomSelect,
      })
    }

    const endedAt = new Date()

    await tx.recording.updateMany({
      where: { roomId, status: 'RECORDING' },
      data: {
        status: 'INTERRUPTED',
        endedAt,
      },
    })

    await tx.participant.updateMany({
      where: {
        roomId,
        status: { not: 'REMOVED' },
      },
      data: {
        status: 'DISCONNECTED',
        disconnectedAt: endedAt,
      },
    })

    await tx.roomEvent.create({
      data: {
        roomId,
        type: `ROOM_${status}`,
      },
    })

    return tx.room.update({
      where: { id: roomId },
      data: { status, endedAt },
      select: publicRoomSelect,
    })
  })
}

export async function expireRooms() {
  const now = new Date()

  const rooms = await prisma.$queryRaw<{ id: string }[]>`
    SELECT id FROM "Room"
    WHERE status IN ('SCHEDULED', 'WAITING', 'LIVE', 'RECORDING')
    AND "scheduledAt" + "durationMinutes" * INTERVAL '1 minute' <= ${now}
  `

  for (const room of rooms) {
    await finishRoom(room.id, 'EXPIRED')
  }

  return rooms.map(room => room.id)
}
