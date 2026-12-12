import { z } from 'zod'
import { env } from '../config/env.js'

export const initializeUploadSchema = z.object({
  trackId: z.uuid(),
  recordingId: z.uuid(),

  mimeType: z.string().max(150).refine(
    value => /^(audio|video)\/(webm|mp4|ogg)(;.*)?$/i.test(value),
    'Unsupported recording format',
  ),

  durationMs: z.number().int().min(1).max(14460000),

  sizeBytes: z.number().int().positive()
    .max(env.UPLOAD_MAX_TRACK_BYTES),

  chunkCount: z.number().int().min(1).max(20000),

  status: z.enum(['COMPLETED', 'INTERRUPTED']),

  transferConsent: z.literal(true),
})

export const uploadIdSchema = z.uuid()

export const sequenceSchema = z.coerce.number()
  .int().min(0).max(19999)

export const checksumSchema = z.string()
  .regex(/^[a-f0-9]{64}$/)

export type InitializeUploadInput = z.infer<
  typeof initializeUploadSchema
>
