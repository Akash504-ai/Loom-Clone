import {
  PODCAST_API_URL,
  PodcastApiError,
} from '../api'

import type {
  ExportSettings,
  ExportJob,
} from '../../../types/podcast/editor'

async function request<T>(
  path: string,
  token: string,
  method = 'GET',
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const timeout = AbortSignal.timeout(30000)

  const response = await fetch(
    `${PODCAST_API_URL}/api/exports${path}`,
    {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body !== undefined ? {
          'Content-Type': 'application/json',
        } : {}),
      },
      body: body !== undefined
        ? JSON.stringify(body)
        : undefined,
      signal: signal
        ? AbortSignal.any([signal, timeout])
        : timeout,
      cache: 'no-store',
    },
  )

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))

    throw new PodcastApiError(
      error.error || 'Export request failed',
      response.status,
      error.code,
    )
  }

  return response.json() as Promise<T>
}

export const exportApi = {
  create(
    token: string,
    settings: ExportSettings,
    signal?: AbortSignal,
  ) {
    return request<ExportJob>(
      '',
      token,
      'POST',
      settings,
      signal,
    )
  },

  get(
    token: string,
    jobId: string,
    signal?: AbortSignal,
  ) {
    return request<ExportJob>(
      `/${jobId}`,
      token,
      'GET',
      undefined,
      signal,
    )
  },

  list(
    token: string,
    recordingId: string,
    signal?: AbortSignal,
  ) {
    return request<ExportJob[]>(
      `/recording/${recordingId}`,
      token,
      'GET',
      undefined,
      signal,
    )
  },

  cancel(token: string, jobId: string) {
    return request<ExportJob>(
      `/${jobId}/cancel`,
      token,
      'POST',
    )
  },
}
