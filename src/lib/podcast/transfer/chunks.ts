import { getRecordingChunk } from '../storage/database'

const MAX_CHUNK_BYTES = 8 * 1024 * 1024

export interface ChunkPart {
  localSequence: number
  start: number
  end: number
}

export async function createUploadPlan(
  trackId: string,
  chunkCount: number,
  signal?: AbortSignal,
) {
  const parts: ChunkPart[] = []
  let totalBytes = 0

  for (let sequence = 0; sequence < chunkCount; sequence++) {
    signal?.throwIfAborted()

    const chunk = await getRecordingChunk(trackId, sequence)

    if (!chunk || !chunk.blob.size) {
      throw new Error('Local recording chunk is missing')
    }

    for (
      let start = 0;
      start < chunk.blob.size;
      start += MAX_CHUNK_BYTES
    ) {
      const end = Math.min(
        start + MAX_CHUNK_BYTES,
        chunk.blob.size,
      )

      parts.push({
        localSequence: sequence,
        start,
        end,
      })

      totalBytes += end - start
    }
  }

  return { parts, totalBytes }
}

export async function readUploadPart(
  trackId: string,
  part: ChunkPart,
) {
  const chunk = await getRecordingChunk(
    trackId,
    part.localSequence,
  )

  if (!chunk) {
    throw new Error('Local recording chunk is missing')
  }

  const blob = chunk.blob.slice(part.start, part.end)

  if (blob.size !== part.end - part.start) {
    throw new Error('Local recording chunk has changed')
  }

  return blob
}
