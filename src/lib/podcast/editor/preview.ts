import { PODCAST_API_URL } from '../api'

interface PreviewResponse {
  token: string
  expiresIn: number
}

export async function getTrackPreview(
  token: string,
  trackId: string,
  signal?: AbortSignal,
) {
  const response = await fetch(
    `${PODCAST_API_URL}/api/preview/${trackId}/token`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      signal,
      cache: 'no-store',
    },
  )

  if (!response.ok) {
    throw new Error('Unable to authorize track preview')
  }

  const result = await response.json() as PreviewResponse

  return {
    url: `${PODCAST_API_URL}/api/preview/${trackId}/media?token=${encodeURIComponent(result.token)}`,
    expiresAt: Date.now() + result.expiresIn * 1000,
  }
}
