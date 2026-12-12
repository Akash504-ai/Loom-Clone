export type RecorderStatus =
  | 'idle'
  | 'countdown'
  | 'recording'
  | 'paused'
  | 'stopped'

export interface RecordingOptions {
  microphone: boolean
  systemAudio: boolean
  webcam: boolean
  microphoneId: string
  cameraId: string
  quality: '720p' | '1080p'
  frameRate: number
  countdown?: number
}
