import { z } from 'zod'

export const exportTrackSchema = z.object({
  trackId: z.uuid(),
  offsetMs: z.number().int().min(-60000).max(60000).default(0),
  volume: z.number().min(0).max(2).default(1),
  muted: z.boolean().default(false),
})

export const createExportSchema = z.object({
  recordingId: z.uuid(),

  tracks: z.array(exportTrackSchema).min(1).max(4),

  layout: z.enum([
    'grid',
    'side-by-side',
    'speaker',
  ]).default('grid'),

  primaryTrackId: z.uuid().optional(),

  fit: z.enum(['fit', 'fill']).default('fit'),

  resolution: z.enum([
    '720p',
    '1080p',
  ]).default('720p'),

  quality: z.enum([
    'high',
    'balanced',
    'small',
  ]).default('balanced'),

  startMs: z.number().int().min(0).default(0),

  endMs: z.number().int().positive().max(14460000),
}).superRefine((value, ctx) => {
  if (value.endMs <= value.startMs) {
    ctx.addIssue({
      code: 'custom',
      path: ['endMs'],
      message: 'Invalid export range',
    })
  }

  const ids = value.tracks.map(track => track.trackId)

  if (new Set(ids).size !== ids.length) {
    ctx.addIssue({
      code: 'custom',
      path: ['tracks'],
      message: 'Duplicate tracks are not allowed',
    })
  }

  if (
    value.layout === 'speaker' &&
    (!value.primaryTrackId || !ids.includes(value.primaryTrackId))
  ) {
    ctx.addIssue({
      code: 'custom',
      path: ['primaryTrackId'],
      message: 'Select a primary speaker',
    })
  }
})

export type CreateExportInput = z.infer<typeof createExportSchema>
