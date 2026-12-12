export type ExportLayout =
  | 'grid'
  | 'side-by-side'
  | 'speaker'

export type ExportResolution =
  | '720p'
  | '1080p'

export type ExportQuality =
  | 'high'
  | 'balanced'
  | 'small'

export type VideoFit = 'fit' | 'fill'

export type ExportStatus =
  | 'QUEUED'
  | 'PREPARING'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED'

export interface EditorTrack {
  trackId: string
  offsetMs: number
  volume: number
  muted: boolean
}

export interface ExportSettings {
  recordingId: string
  tracks: EditorTrack[]
  layout: ExportLayout
  primaryTrackId?: string
  resolution: ExportResolution
  quality: ExportQuality
  fit: VideoFit
  startMs: number
  endMs: number
}

export interface ExportJob {
  id: string
  recordingId: string
  status: ExportStatus
  progress: number
  sizeBytes: number
  durationMs: number
  error: string | null
  createdAt: string
  completedAt: string | null
}

export function isActiveExport(status: ExportStatus) {
  return (
    status === 'QUEUED' ||
    status === 'PREPARING' ||
    status === 'PROCESSING'
  )
}
