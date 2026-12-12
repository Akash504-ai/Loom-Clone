import { getTrack } from '../storage/database'
import { acquireRecordingLock } from '../recovery/lock'
import { PodcastApiError } from '../api'
import { transferApi } from './api'
import { calculateBlobChecksum } from './checksum'
import { createUploadPlan, readUploadPart } from './chunks'

import type {
  TransferProgress,
} from '../../../types/podcast/transfer'

interface UploadOptions {
  trackId: string
  token: string
  roomId: string
  participantId: string
  signal: AbortSignal
  onProgress: (progress: TransferProgress) => void
}

async function retry<T>(
  callback: () => Promise<T>,
  signal: AbortSignal,
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    signal.throwIfAborted()

    try {
      return await callback()
    } catch (error) {
      signal.throwIfAborted()

      if (
        error instanceof PodcastApiError &&
        error.status < 500 &&
        error.status !== 429
      ) {
        throw error
      }

      if (attempt >= 4) throw error

      const delay =
        error instanceof PodcastApiError &&
        error.status === 429
          ? 60000
          : Math.min(1000 * 2 ** attempt, 10000)

      await new Promise<void>((resolve, reject) => {
        const abort = () => {
          window.clearTimeout(timer)
          reject(signal.reason)
        }

        const timer = window.setTimeout(() => {
          signal.removeEventListener('abort', abort)
          resolve()
        }, delay)

        signal.addEventListener('abort', abort, { once: true })

        if (signal.aborted) abort()
      })
    }
  }
}

export async function uploadRecording(options: UploadOptions) {
  const {
    trackId,
    token,
    roomId,
    participantId,
    signal,
    onProgress,
  } = options

  const release = await acquireRecordingLock(trackId)

  try {
    signal.throwIfAborted()

    const track = await getTrack(trackId)

    if (!track) {
      throw new Error('Recording not found')
    }

    if (
      track.roomId !== roomId ||
      track.participantId !== participantId
    ) {
      throw new Error('Open the original podcast session first')
    }

    if (
      track.status !== 'COMPLETED' &&
      track.status !== 'INTERRUPTED'
    ) {
      throw new Error('Recording is not ready for transfer')
    }

    function report(
      phase: TransferProgress['phase'],
      uploadedBytes: number,
    ) {
      onProgress({
        phase,
        uploadedBytes,
        totalBytes: track!.sizeBytes,
        percentage: Math.min(
          100,
          Math.round(
            uploadedBytes / Math.max(1, track!.sizeBytes) * 100,
          ),
        ),
      })
    }

    report('preparing', 0)

    const plan = await createUploadPlan(
      track.id,
      track.chunkCount,
      signal,
    )

    if (
      plan.totalBytes !== track.sizeBytes ||
      !plan.parts.length ||
      plan.parts.length > 20000
    ) {
      throw new Error('Invalid local recording data')
    }

    const initialized = await retry(
      () => transferApi.initialize(token, {
        trackId: track.id,
        recordingId: track.recordingId,
        mimeType: track.mimeType,
        durationMs: track.durationMs,
        sizeBytes: plan.totalBytes,
        chunkCount: plan.parts.length,
        status: track.status as 'COMPLETED' | 'INTERRUPTED',
        transferConsent: true,
      }, signal),
      signal,
    )

    if (initialized.status === 'COMPLETED') {
      report('completed', track.sizeBytes)
      return initialized.uploadId
    }

    const progress = await retry(
      () => transferApi.progress(
        token,
        initialized.uploadId,
        signal,
      ),
      signal,
    )

    const existing = new Map(
      progress.chunks.map(chunk => [chunk.sequence, chunk]),
    )

    let uploadedBytes = progress.receivedBytes

    report('uploading', uploadedBytes)

    for (let sequence = 0; sequence < plan.parts.length; sequence++) {
      signal.throwIfAborted()

      const blob = await readUploadPart(
        track.id,
        plan.parts[sequence],
      )

      const checksum = await calculateBlobChecksum(blob)
      const previous = existing.get(sequence)

      if (previous) {
        if (
          previous.checksum !== checksum ||
          previous.sizeBytes !== blob.size
        ) {
          throw new Error('Existing upload does not match local data')
        }
      }

      const result = await retry(
        () => transferApi.uploadChunk(
          token,
          initialized.uploadId,
          sequence,
          blob,
          checksum,
          signal,
        ),
        signal,
      )

      uploadedBytes = result.receivedBytes

      report('uploading', uploadedBytes)
    }

    report('finalizing', uploadedBytes)

    await retry(
      () => transferApi.finalize(
        token,
        initialized.uploadId,
        signal,
      ),
      signal,
    )

    report('completed', track.sizeBytes)

    return initialized.uploadId
  } finally {
    release()
  }
}
