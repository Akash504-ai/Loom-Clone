import {
  getTrack,
  getTrackBlob,
} from '../storage/database'

import {
  recordingExtension,
  safeFilename,
} from '../recording/formats'

export async function downloadPodcastTrack(id: string) {
  const track = await getTrack(id)

  if (!track) {
    throw new Error('Recording not found')
  }

  if (!track.chunkCount) {
    throw new Error('Recording contains no saved media')
  }

  const blob = await getTrackBlob(id)
  const url = URL.createObjectURL(blob)

  const anchor = document.createElement('a')

  anchor.href = url

  anchor.download = [
    safeFilename(track.title),
    safeFilename(track.participantName),
    track.id.slice(0, 8),
  ].join('-') + '.' + recordingExtension(track.mimeType)

  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()

  window.setTimeout(() => {
    URL.revokeObjectURL(url)
  }, 60000)
}
