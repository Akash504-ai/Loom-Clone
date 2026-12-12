import {
  PODCAST_API_URL,
  PodcastApiError,
} from '../api'

import type {
  UploadInitialization,
  UploadProgress,
  SharedTrack,
} from '../../../types/podcast/transfer'

interface UploadMetadata {
  trackId: string
  recordingId: string
  mimeType: string
  durationMs: number
  sizeBytes: number
  chunkCount: number
  status: 'COMPLETED' | 'INTERRUPTED'
  transferConsent: true
}

async function request<T>(
  path: string,
  token: string,
  options: RequestInit = {},
  signal?: AbortSignal,
  timeout = 60000,
): Promise<T> {
  const headers = new Headers(options.headers)

  headers.set('Authorization', 'Bearer ' + token)

  const timeoutSignal = AbortSignal.timeout(timeout)

  const response = await fetch(PODCAST_API_URL + path, {
    ...options,
    headers,
    cache: 'no-store',
    signal: signal
      ? AbortSignal.any([signal, timeoutSignal])
      : timeoutSignal,
  })

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    throw new PodcastApiError(
      data?.error || 'Transfer request failed',
      response.status,
      data?.code,
    )
  }

  return data as T
}

export const transferApi = {
  initialize(
    token: string,
    metadata: UploadMetadata,
    signal?: AbortSignal,
  ) {
    return request<UploadInitialization>(
      '/api/uploads/initialize',
      token,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(metadata),
      },
      signal,
    )
  },

  progress(
    token: string,
    uploadId: string,
    signal?: AbortSignal,
  ) {
    return request<UploadProgress>(
      '/api/uploads/' + uploadId,
      token,
      {},
      signal,
    )
  },

  uploadChunk(
    token: string,
    uploadId: string,
    sequence: number,
    blob: Blob,
    checksum: string,
    signal?: AbortSignal,
  ) {
    return request<{
      sequence: number
      duplicate: boolean
      receivedBytes: number
    }>(
      `/api/uploads/${uploadId}/chunks/${sequence}`,
      token,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/octet-stream',
          'X-Chunk-Checksum': checksum,
        },
        body: blob,
      },
      signal,
      120000,
    )
  },

  finalize(
    token: string,
    uploadId: string,
    signal?: AbortSignal,
  ) {
    return request<{
      uploadId: string
      trackId: string
      status: 'COMPLETED'
    }>(
      `/api/uploads/${uploadId}/finalize`,
      token,
      { method: 'POST' },
      signal,
      330000,
    )
  },

  listTracks(token: string, recordingId: string) {
    return request<SharedTrack[]>(
      '/api/tracks/recording/' + recordingId,
      token,
    )
  },
}
