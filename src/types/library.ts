export interface SavedRecording {
  id: string
  title: string
  blob: Blob
  mimeType: string
  duration: number
  size: number
  createdAt: number
}
