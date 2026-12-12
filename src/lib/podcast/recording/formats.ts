export function selectRecordingMimeType(
  stream: MediaStream,
) {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Recording is unsupported in this browser')
  }

  const video = stream.getVideoTracks().length > 0

  const candidates = video
    ? [
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm',
        'video/mp4',
      ]
    : [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
      ]

  return candidates.find(
    type => MediaRecorder.isTypeSupported(type),
  ) || ''
}

export function recordingExtension(mimeType: string) {
  if (mimeType.includes('mp4')) {
    return mimeType.startsWith('audio') ? 'm4a' : 'mp4'
  }

  if (mimeType.includes('ogg')) return 'ogg'

  return 'webm'
}

export function safeFilename(value: string) {
  return value
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 100) || 'podcast'
}
