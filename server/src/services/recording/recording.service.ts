import { prisma } from '../../config/database.js'
import { AppError } from '../../types/errors.js'
import { lockRoom } from '../room.service.js'
import type { SessionClaims } from '../auth.service.js'

export async function startRecording(session: SessionClaims) {
  return prisma.$transaction(async tx => {
    await lockRoom(tx, session.roomId)

    const room = await tx.room.findUniqueOrThrow({
      where: { id: session.roomId },
    })

    if (session.role !== 'HOST') {
      throw new AppError(403, 'Only the host can start recording')
    }

    if (room.status !== 'LIVE') {
      throw new AppError(409, 'Studio must be live')
    }

    const endsAt =
      room.scheduledAt.getTime() +
      room.durationMinutes * 60000

    if (Date.now() >= endsAt) {
      throw new AppError(410, 'Session has expired')
    }

    const participants = await tx.participant.findMany({
      where: {
        roomId: room.id,
        status: {
          in: ['ADMITTED', 'CONNECTED', 'DISCONNECTED'],
        },
      },
    })

    if (
      !participants.length ||
      participants.some(participant => !participant.consentedAt)
    ) {
      throw new AppError(
        409,
        'All admitted participants must consent to recording',
        'CONSENT_REQUIRED',
      )
    }

    const recording = await tx.recording.create({
      data: {
        roomId: room.id,
        status: 'RECORDING',
      },
    })

    await tx.recordingConsent.createMany({
      data: participants.map(participant => ({
        recordingId: recording.id,
        participantId: participant.id,
        consentedAt: participant.consentedAt!,
      })),
    })

    await tx.room.update({
      where: { id: room.id },
      data: { status: 'RECORDING' },
    })

    await tx.roomEvent.create({
      data: {
        roomId: room.id,
        participantId: session.participantId,
        type: 'RECORDING_STARTED',
        payload: { recordingId: recording.id },
      },
    })

    return recording
  })
}

export async function stopRecording(session: SessionClaims) {
  return prisma.$transaction(async tx => {
    await lockRoom(tx, session.roomId)

    if (session.role !== 'HOST') {
      throw new AppError(403, 'Only the host can stop recording')
    }

    const room = await tx.room.findUniqueOrThrow({
      where: { id: session.roomId },
    })

    if (room.status !== 'RECORDING') {
      throw new AppError(409, 'No active recording')
    }

    const recording = await tx.recording.findFirst({
      where: {
        roomId: room.id,
        status: 'RECORDING',
      },
    })

    if (!recording) {
      throw new AppError(409, 'Recording not found')
    }

    const updated = await tx.recording.update({
      where: { id: recording.id },
      data: {
        status: 'COMPLETED',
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
        type: 'RECORDING_STOPPED',
        payload: { recordingId: recording.id },
      },
    })

    return updated
  })
}

export async function listRecordings(session: SessionClaims) {
  const participant = await prisma.participant.findFirst({
    where: {
      id: session.participantId,
      roomId: session.roomId,
      status: { notIn: ['REMOVED', 'WAITING'] },
    },
  })

  if (!participant) {
    throw new AppError(403, 'Recording access denied')
  }

  return prisma.recording.findMany({
    where: { roomId: session.roomId },
    orderBy: { startedAt: 'desc' },
  })
}
