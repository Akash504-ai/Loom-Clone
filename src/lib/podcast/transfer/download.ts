import { PODCAST_API_URL } from '../api'
import type { SharedTrack } from '../../../types/podcast/transfer'

interface FileHandle {
  createWritable(): Promise<WritableStream<Uint8Array>>
}

interface SavePickerWindow extends Window {
  showSaveFilePicker?: (options: {
    suggestedName: string
  }) => Promise<FileHandle>
}

export async function downloadSharedTrack(
  token: string,
  track: SharedTrack,
  signal?: AbortSignal,
) {
  const extension = track.mimeType.includes('mp4')
    ? track.mimeType.startsWith('audio/') ? 'm4a' : 'mp4'
    : track.mimeType.includes('ogg') ? 'ogg' : 'webm'

  const filename = track.participantName
    .replace(/[^a-zA-Z0-9_-]/g, '-') +
    '-' + track.id.slice(0, 8) + '.' + extension

  const picker = (window as SavePickerWindow).showSaveFilePicker

  if (!picker && track.sizeBytes > 256 * 1024 * 1024) {
    throw new Error(
      'Use Chrome or Edge with file saving support for large tracks.',
    )
  }

  const handle = picker
    ? await picker.call(window, { suggestedName: filename })
    : null

  const response = await fetch(
    PODCAST_API_URL + '/api/tracks/' + track.id + '/download',
    {
      headers: {
        Authorization: 'Bearer ' + token,
      },
      cache: 'no-store',
      signal,
    },
  )

  if (!response.ok || !response.body) {
    throw new Error('Track download failed: ' + response.status)
  }

  if (handle) {
    const writable = await handle.createWritable()

    await response.body.pipeTo(writable, { signal })

    return
  }

  const blob = await response.blob()
  const url = URL.createObjectURL(blob)

  const anchor = document.createElement('a')

  anchor.href = url
  anchor.download = filename

  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()

  window.setTimeout(() => URL.revokeObjectURL(url), 60000)
}
