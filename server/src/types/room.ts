import { z } from 'zod'

export const roomCodeSchema = z.string().regex(/^[a-f0-9]{32}$/)

export const createRoomSchema = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().max(1000).optional(),
  hostName: z.string().trim().min(1).max(60),
  scheduledAt: z.iso.datetime({ offset: true }).optional(),
  durationMinutes: z.union([
    z.literal(60),
    z.literal(120),
    z.literal(180),
    z.literal(240),
  ]),
  maxParticipants: z.number().int().min(2).max(4).default(4),
  waitingRoom: z.boolean().default(true),
})

export const joinRoomSchema = z.object({
  name: z.string().trim().min(1).max(60),
})

export const recoverHostSchema = z.object({
  hostSecret: z.string().min(32).max(128),
})

export const participantActionSchema = z.object({
  participantId: z.uuid(),
  action: z.enum(['admit', 'remove']),
})

export const consentSchema = z.object({
  consent: z.boolean(),
})
