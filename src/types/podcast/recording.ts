export type LocalRecordingStatus =
  | 'RECORDING'
  | 'COMPLETED'
  | 'INTERRUPTED'
  | 'FAILED'

export interface LocalPodcastRecording {
  id: string
  recordingId: string
  roomId: string
  participantId: string
  participantName: string
  title: string
  mimeType: string
  status: LocalRecordingStatus
  startedAt: number
  endedAt: number | null
  durationMs: number
  sizeBytes: number
  chunkCount: number
}

export interface RecordingChunk {
  trackId: string
  sequence: number
  blob: Blob
  createdAt: number
}
export interface PodcastRecording {
  id: string
  roomId: string
  status: LocalRecordingStatus
  startedAt: string
  endedAt: string | null
  createdAt: string
}
