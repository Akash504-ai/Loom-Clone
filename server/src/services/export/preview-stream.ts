import { Readable } from 'node:stream'

import {
  readChunk,
  calculateChecksum,
} from '../storage/filesystem.js'

import { getDownloadableTrack } from '../recording/track.service.js'
import { AppError } from '../../types/errors.js'

import type { SessionClaims } from '../auth.service.js'

export function parseByteRange(
  range: string | undefined,
  size: number,
) {
  if (!Number.isSafeInteger(size) || size <= 0) {
    throw new AppError(416, 'Invalid media size')
  }

  if (!range) {
    return {
      start: 0,
      end: size - 1,
      partial: false,
    }
  }

  const match = /^bytes=(\d*)-(\d*)$/.exec(range)

  if (!match || (!match[1] && !match[2])) {
    throw new AppError(416, 'Invalid byte range')
  }

  let start: number
  let end: number

  if (!match[1]) {
    const suffix = Number(match[2])

    if (!Number.isSafeInteger(suffix) || suffix <= 0) {
      throw new AppError(416, 'Invalid byte range')
    }

    start = Math.max(0, size - suffix)
    end = size - 1
  } else {
    start = Number(match[1])
    end = match[2]
      ? Math.min(Number(match[2]), size - 1)
      : size - 1
  }

  if (
    !Number.isSafeInteger(start) ||
    !Number.isSafeInteger(end) ||
    start < 0 ||
    start >= size ||
    end < start
  ) {
    throw new AppError(416, 'Byte range not satisfiable')
  }

  return { start, end, partial: true }
}

export async function createTrackPreview(
  session: SessionClaims,
  trackId: string,
  rangeHeader?: string,
) {
  const track = await getDownloadableTrack(session, trackId)
  const upload = track.upload!
  const size = Number(track.sizeBytes)

  const total = upload.chunks.reduce(
    (sum, chunk) => sum + chunk.sizeBytes,
    0,
  )

  if (
    total !== size ||
    upload.chunks.length !== track.chunkCount ||
    upload.chunks.some((chunk, index) =>
      chunk.sequence !== index,
    )
  ) {
    throw new AppError(409, 'Track storage is incomplete')
  }

  const range = parseByteRange(rangeHeader, size)

  async function* streamRange() {
    let position = 0

    for (const chunk of upload.chunks) {
      const chunkStart = position
      const chunkEnd = position + chunk.sizeBytes - 1

      position += chunk.sizeBytes

      if (chunkEnd < range.start) continue
      if (chunkStart > range.end) break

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

      const start = Math.max(
        0,
        range.start - chunkStart,
      )

      const end = Math.min(
        data.length,
        range.end - chunkStart + 1,
      )

      yield data.subarray(start, end)
    }
  }

  return {
    ...range,
    size,
    length: range.end - range.start + 1,
    mimeType: track.mimeType.split(';')[0],
    stream: Readable.from(streamRange()),
  }
}
