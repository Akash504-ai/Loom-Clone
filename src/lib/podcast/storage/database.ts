import { acquireRecordingLock } from '../recovery/lock'

import { openDB, type DBSchema } from 'idb'

import type {
  LocalPodcastRecording,
  RecordingChunk,
} from '../../../types/podcast/recording'

interface PodcastDatabase extends DBSchema {
  tracks: {
    key: string
    value: LocalPodcastRecording
    indexes: {
      'by-recording': string
      'by-room': string
      'by-status': string
    }
  }

  chunks: {
    key: [string, number]
    value: RecordingChunk
    indexes: {
      'by-track': string
    }
  }
}

const database = openDB<PodcastDatabase>(
  'recly-podcast-recordings',
  1,
  {
    upgrade(db) {
      const tracks = db.createObjectStore('tracks', {
        keyPath: 'id',
      })

      tracks.createIndex('by-recording', 'recordingId')
      tracks.createIndex('by-room', 'roomId')
      tracks.createIndex('by-status', 'status')

      const chunks = db.createObjectStore('chunks', {
        keyPath: ['trackId', 'sequence'],
      })

      chunks.createIndex('by-track', 'trackId')
    },
  },
)

function notify() {
  window.dispatchEvent(
    new Event('recly-podcast-recordings-updated'),
  )
}

export async function createTrack(
  track: LocalPodcastRecording,
) {
  const db = await database
  await db.add('tracks', track)
  notify()
}

export async function appendChunk(
  trackId: string,
  blob: Blob,
  durationMs: number,
) {
  if (!blob.size) return

  const db = await database

  const tx = db.transaction(
    ['tracks', 'chunks'],
    'readwrite',
  )

  const tracks = tx.objectStore('tracks')
  const chunks = tx.objectStore('chunks')

  const track = await tracks.get(trackId)

  if (!track || track.status !== 'RECORDING') {
    tx.abort()
    await tx.done.catch(() => {})
    throw new Error('Recording track is not active')
  }

  await chunks.add({
    trackId,
    sequence: track.chunkCount,
    blob,
    createdAt: Date.now(),
  })

  await tracks.put({
    ...track,
    sizeBytes: track.sizeBytes + blob.size,
    chunkCount: track.chunkCount + 1,
    durationMs: Math.max(track.durationMs, durationMs),
  })

  await tx.done
}

export async function finalizeTrack(
  trackId: string,
  status: 'COMPLETED' | 'INTERRUPTED' | 'FAILED',
  durationMs?: number,
) {
  const db = await database
  const tx = db.transaction('tracks', 'readwrite')

  const track = await tx.store.get(trackId)

  if (!track) {
    await tx.done
    return
  }

  await tx.store.put({
    ...track,
    status,
    endedAt: Date.now(),
    durationMs: durationMs ?? track.durationMs,
  })

  await tx.done
  notify()
}

export async function getTracks() {
  const db = await database

  return (await db.getAll('tracks')).sort(
    (a, b) => b.startedAt - a.startedAt,
  )
}

export async function getTrack(id: string) {
  const db = await database
  return db.get('tracks', id)
}

export async function getTrackBlob(id: string) {
  const db = await database
  const track = await db.get('tracks', id)

  if (!track) {
    throw new Error('Recording not found')
  }

  if (track.status === 'RECORDING') {
    throw new Error('Stop the recording before exporting')
  }

  const chunks = await db.getAllFromIndex(
    'chunks',
    'by-track',
    id,
  )

  chunks.sort((a, b) => a.sequence - b.sequence)

  return new Blob(
    chunks.map(chunk => chunk.blob),
    { type: track.mimeType },
  )
}

async function deleteTrackInternal(id: string) {
  const db = await database

  const tx = db.transaction(
    ['tracks', 'chunks'],
    'readwrite',
  )

  const track = await tx.objectStore('tracks').get(id)

  if (track?.status === 'RECORDING') {
    tx.abort()
    await tx.done.catch(() => {})
    throw new Error('Cannot delete an active recording')
  }

  const chunks = tx.objectStore('chunks')

  let cursor = await chunks.index('by-track').openCursor(id)

  while (cursor) {
    await cursor.delete()
    cursor = await cursor.continue()
  }

  await tx.objectStore('tracks').delete(id)
  await tx.done

  notify()
}

export async function deleteTrack(id: string) {
  const release = await acquireRecordingLock(id)

  try {
    await deleteTrackInternal(id)
  } finally {
    release()
  }
}

export async function getStorageEstimate() {
  const estimate = await navigator.storage.estimate()

  return {
    usage: estimate.usage ?? 0,
    quota: estimate.quota ?? 0,
    available: Math.max(
      0,
      (estimate.quota ?? 0) - (estimate.usage ?? 0),
    ),
  }
}

export async function requestPersistentStorage() {
  if (!navigator.storage.persist) return false

  return navigator.storage.persist()
}

export async function getRecordingChunk(
  trackId: string,
  sequence: number,
) {
  const db = await database

  return db.get('chunks', [trackId, sequence])
}
