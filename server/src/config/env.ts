import 'dotenv/config'
import { z } from 'zod'

const schema = z.object({
  NODE_ENV: z.enum([
    'development',
    'test',
    'production',
  ]).default('development'),

  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  CLIENT_URL: z.string().url(),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(64),
  MAX_ROOM_PARTICIPANTS: z.coerce.number().int().min(2).max(4).default(4),

  STUN_URL: z.string().default('stun:stun.l.google.com:19302'),
  TURN_URL: z.string().optional(),
  TURN_USERNAME: z.string().optional(),
  TURN_CREDENTIAL: z.string().optional(),

  FFMPEG_PATH: z.string().min(1).default('ffmpeg'),
  FFPROBE_PATH: z.string().min(1).default('ffprobe'),
  EXPORT_MAX_CONCURRENT: z.coerce.number().int().min(1).max(4).default(1),
  EXPORT_TIMEOUT_MS: z.coerce.number().int().positive().default(43200000),
  EXPORT_RETENTION_HOURS: z.coerce.number().int().positive().default(24),

  UPLOAD_STORAGE_DIR: z.string().min(1).default('./storage'),
  UPLOAD_MAX_TRACK_BYTES: z.coerce.number().int().positive().default(8589934592),
  UPLOAD_MAX_CHUNK_BYTES: z.coerce.number().int().min(65536).max(8388608).default(8388608),
})

const result = schema.safeParse(process.env)

if (!result.success) {
  console.error('[Config] Invalid environment variables')
  console.error(result.error.issues.map(issue => ({
    field: issue.path.join('.'),
    message: issue.message,
  })))

  process.exit(1)
}

export const env = result.data
