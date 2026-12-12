import { openDB, type DBSchema } from 'idb'
import type { SavedRecording } from '../types/library'

interface ReclyDB extends DBSchema {
  recordings: {
    key: string
    value: SavedRecording
    indexes: {
      'by-date': number
    }
  }
}

const db = openDB<ReclyDB>('recly-library', 1, {
  upgrade(database) {
    const store = database.createObjectStore('recordings', {
      keyPath: 'id',
    })

    store.createIndex('by-date', 'createdAt')
  },
})

export const LIBRARY_EVENT = 'recly-library-updated'

function notify() {
  window.dispatchEvent(new Event(LIBRARY_EVENT))
}

export async function saveRecording(blob: Blob, duration: number) {
  const database = await db

  const recording: SavedRecording = {
    id: crypto.randomUUID(),
    title: `Recording ${new Date().toLocaleString()}`,
    blob,
    mimeType: blob.type,
    duration,
    size: blob.size,
    createdAt: Date.now(),
  }

  await database.put('recordings', recording)

  notify()

  return recording
}

export async function getRecordings() {
  const database = await db
  const recordings = await database.getAllFromIndex(
    'recordings',
    'by-date',
  )

  return recordings.reverse()
}

export async function getRecording(id: string) {
  return (await db).get('recordings', id)
}

export async function deleteRecording(id: string) {
  await (await db).delete('recordings', id)
  notify()
}

export async function renameRecording(id: string, title: string) {
  const database = await db
  const transaction = database.transaction('recordings', 'readwrite')
  const recording = await transaction.store.get(id)

  if (recording) {
    await transaction.store.put({
      ...recording,
      title: title.trim() || recording.title,
    })
  }

  await transaction.done
  notify()
}

export function downloadRecording(recording: SavedRecording) {
  const url = URL.createObjectURL(recording.blob)
  const anchor = document.createElement('a')
  const extension = recording.mimeType.includes('mp4') ? 'mp4' : 'webm'

  anchor.href = url
  anchor.download = `${recording.title.replace(/[<>:"/\\|?*]/g, '-')}.${extension}`

  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()

  window.setTimeout(() => URL.revokeObjectURL(url), 30000)
}
