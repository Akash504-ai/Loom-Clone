export function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60

  return [h, m, s]
    .map(value => String(value).padStart(2, '0'))
    .join(':')
}

export function getMimeType(): string {
  return [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
    'video/mp4',
  ].find(type => MediaRecorder.isTypeSupported(type)) ?? ''
}
