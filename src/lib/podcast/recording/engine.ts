import { acquireRecordingLock } from '../recovery/lock'

import {
  createTrack,
  appendChunk,
  finalizeTrack,
} from '../storage/database'

import { selectRecordingMimeType } from './formats'

import type {
  LocalPodcastRecording,
} from '../../../types/podcast/recording'

interface RecordingOptions {
  recordingId: string
  roomId: string
  participantId: string
  participantName: string
  title: string
  stream: MediaStream
}

export class LocalRecordingEngine {
  private recorder: MediaRecorder | null = null
  private track: LocalPodcastRecording | null = null
  private queue: Promise<void> = Promise.resolve()
  private stopping: Promise<void> | null = null
  private startedAt = 0
  private bytes = 0
  private pendingBytes = 0
  private failed = false
  private releaseLock: (() => void) | null = null

  private onError: (message: string) => void

  constructor(onError: (message: string) => void) {
    this.onError = onError
  }

  get active() {
    return this.recorder !== null
  }

  get sizeBytes() {
    return this.bytes
  }

  get durationMs() {
    return this.startedAt
      ? Math.round(performance.now() - this.startedAt)
      : 0
  }

  async start(options: RecordingOptions) {
    if (this.recorder || this.track) {
      throw new Error('Create a new recording engine for each track')
    }

    const tracks = options.stream.getTracks().filter(
      track => track.readyState === 'live',
    )

    if (!tracks.length) {
      throw new Error('Enable your microphone or camera first')
    }

    const stream = new MediaStream(tracks)
    const mimeType = selectRecordingMimeType(stream)

    const recorder = new MediaRecorder(stream, {
      ...(mimeType ? { mimeType } : {}),
      audioBitsPerSecond: 128000,
      ...(stream.getVideoTracks().length
        ? { videoBitsPerSecond: 2500000 }
        : {}),
    })

    const track: LocalPodcastRecording = {
      id: crypto.randomUUID(),
      recordingId: options.recordingId,
      roomId: options.roomId,
      participantId: options.participantId,
      participantName: options.participantName,
      title: options.title,
      mimeType: recorder.mimeType,
      status: 'RECORDING',
      startedAt: Date.now(),
      endedAt: null,
      durationMs: 0,
      sizeBytes: 0,
      chunkCount: 0,
    }

    this.releaseLock = await acquireRecordingLock(track.id)

    try {
      await createTrack(track)
    } catch (error) {
      this.releaseLock?.()
      this.releaseLock = null
      throw error
    }

    this.track = track
    this.recorder = recorder
    this.startedAt = performance.now()

    recorder.addEventListener('dataavailable', event => {
      if (!event.data.size || this.failed) return

      const blob = event.data
      const duration = this.durationMs

      this.pendingBytes += blob.size

      this.queue = this.queue.then(async () => {
        if (this.failed) return

        await appendChunk(track.id, blob, duration)
        this.bytes += blob.size
      }).catch(error => {
        this.fail(error)
      }).finally(() => {
        this.pendingBytes -= blob.size
      })

      if (this.pendingBytes > 64 * 1024 * 1024) {
        this.fail(new Error('Recording storage cannot keep up'))
      }
    })

    recorder.addEventListener('error', () => {
      this.fail(new Error('MediaRecorder failed'))
    })

    recorder.addEventListener('stop', () => {
      if (!this.stopping) {
        void this.stop('INTERRUPTED').catch(error => {
          this.onError(String(error))
        })
      }
    })

    try {
      recorder.start(2000)
    } catch (error) {
      this.failed = true
      try {
        await finalizeTrack(track.id, 'FAILED')
      } finally {
        this.recorder = null
        this.releaseLock?.()
        this.releaseLock = null
      }

      throw error
    }

    return track
  }

  private fail(error: unknown) {
    if (this.failed) return

    this.failed = true

    this.onError(
      error instanceof Error
        ? error.message
        : String(error),
    )

    void this.stop('FAILED').catch(error => {
      this.onError(String(error))
    })
  }

  stop(
    status: 'COMPLETED' | 'INTERRUPTED' | 'FAILED' = 'COMPLETED',
  ) {
    if (this.stopping) return this.stopping

    this.stopping = this.finish(status)

    return this.stopping
  }

  private async finish(
    status: 'COMPLETED' | 'INTERRUPTED' | 'FAILED',
  ) {
    const recorder = this.recorder
    const track = this.track

    if (!recorder || !track) return

    const duration = this.durationMs

    try {
      if (recorder.state !== 'inactive') {
        await new Promise<void>((resolve, reject) => {
          recorder.addEventListener(
            'stop',
            () => resolve(),
            { once: true },
          )

          try {
            recorder.stop()
          } catch (error) {
            reject(error)
          }
        })
      }

      await this.queue

      await finalizeTrack(
        track.id,
        this.failed ? 'FAILED' : status,
        duration,
      )
    } finally {
      this.recorder = null
      this.releaseLock?.()
      this.releaseLock = null
    }
  }
}
