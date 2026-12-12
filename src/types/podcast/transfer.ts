export type UploadStatus =
  | 'PENDING'
  | 'UPLOADING'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED'

export interface UploadInitialization {
  uploadId: string
  trackId: string
  status: UploadStatus
  receivedBytes: number
}

export interface UploadedChunk {
  sequence: number
  sizeBytes: number
  checksum: string
}

export interface UploadProgress {
  uploadId: string
  trackId: string
  status: UploadStatus
  expectedBytes: number
  receivedBytes: number
  expectedChunks: number
  receivedChunks: number
  chunks: UploadedChunk[]
}

export interface TransferProgress {
  phase: 'preparing' | 'uploading' | 'finalizing' | 'completed'
  uploadedBytes: number
  totalBytes: number
  percentage: number
}

export interface SharedTrack {
  id: string
  recordingId: string
  participantId: string
  participantName: string
  mimeType: string
  durationMs: number
  sizeBytes: number
  chunkCount: number
  status: 'COMPLETED' | 'INTERRUPTED'
  createdAt: string
}
