import { Readable } from 'node:stream'

import {
  readChunk,
  calculateChecksum,
} from '../storage/filesystem.js'

import { getDownloadableTrack } from './track.service.js'
import { AppError } from '../../types/errors.js'

import type { SessionClaims } from '../auth.service.js'

function safeFilename(value: string) {
  return value
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80) || 'recording'
}

function extension(mimeType: string) {
  if (mimeType.includes('mp4')) {
    return mimeType.startsWith('audio/') ? 'm4a' : 'mp4'
  }

  if (mimeType.includes('ogg')) return 'ogg'

  return 'webm'
}

export async function createTrackDownload(
  session: SessionClaims,
  trackId: string,
) {
  const track = await getDownloadableTrack(session, trackId)
  const upload = track.upload!

  const total = upload.chunks.reduce(
    (sum, chunk) => sum + BigInt(chunk.sizeBytes),
    BigInt(0),
  )

  if (
    upload.chunks.length !== track.chunkCount ||
    total !== track.sizeBytes ||
    upload.chunks.some((chunk, index) => chunk.sequence !== index)
  ) {
    throw new AppError(409, 'Track storage is incomplete')
  }

  async function* streamChunks() {
    for (const chunk of upload.chunks) {
      const data = await readChunk(
        upload.storageKey,
        chunk.sequence,
      )

      if (
        data.length !== chunk.sizeBytes ||
        calculateChecksum(data) !== chunk.checksum
      ) {
        throw new Error('Stored chunk integrity check failed')
      }

      yield data
    }
  }

  const filename = [
    safeFilename(track.recording.room.title),
    safeFilename(track.participant.name),
    track.id.slice(0, 8),
  ].join('-') + '.' + extension(track.mimeType)

  return {
    filename,
    mimeType: track.mimeType.split(';')[0],
    sizeBytes: Number(track.sizeBytes),
    stream: Readable.from(streamChunks()),
  }
}
