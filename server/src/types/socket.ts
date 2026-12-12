import { z } from 'zod'

export const signalSchema = z.object({
  targetId: z.uuid(),
  description: z.object({
    type: z.enum(['offer', 'answer']),
    sdp: z.string().min(1).max(100000),
  }).optional(),
  candidate: z.object({
    candidate: z.string().max(4096),
    sdpMid: z.string().nullable().optional(),
    sdpMLineIndex: z.number().int().nullable().optional(),
    usernameFragment: z.string().nullable().optional(),
  }).optional(),
}).refine(
  value => Boolean(value.description) !== Boolean(value.candidate),
  'Exactly one signaling payload is required',
)

export const mediaStateSchema = z.object({
  microphone: z.boolean(),
  camera: z.boolean(),
  screen: z.boolean().default(false),
})

export const chatMessageSchema = z.object({
  message: z.string().trim().min(1).max(2000),
})
