import { PODCAST_API_URL } from '../api'
import type { ExportJob } from '../../../types/podcast/editor'

interface FileHandle {
  createWritable(): Promise<WritableStream<Uint8Array>>
}

interface SavePickerWindow extends Window {
  showSaveFilePicker?: (options: {
    suggestedName: string
    types: {
      description: string
      accept: Record<string, string[]>
    }[]
  }) => Promise<FileHandle>
}

const MAX_BLOB_BYTES = 256 * 1024 * 1024

export async function downloadExport(
  token: string,
  job: ExportJob,
  signal?: AbortSignal,
) {
  if (job.status !== 'COMPLETED') {
    throw new Error('Export is not ready')
  }

  const filename = `recly-podcast-${job.id.slice(0, 8)}.mp4`
  const picker = window as SavePickerWindow

  let handle: FileHandle | undefined

  if (picker.showSaveFilePicker) {
    handle = await picker.showSaveFilePicker({
      suggestedName: filename,
      types: [{
        description: 'MP4 Video',
        accept: {
          'video/mp4': ['.mp4'],
        },
      }],
    })
  } else if (job.sizeBytes > MAX_BLOB_BYTES) {
    throw new Error(
      'Use a browser supporting streaming file downloads for large exports.',
    )
  }

  const response = await fetch(
    `${PODCAST_API_URL}/api/exports/${job.id}/download`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      signal,
      cache: 'no-store',
    },
  )

  if (!response.ok || !response.body) {
    throw new Error('Unable to download export')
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

  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
