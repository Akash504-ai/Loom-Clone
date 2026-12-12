import type { PodcastRecording } from '../../types/podcast/recording'

import type {
  CreateRoomInput,
  PodcastSession,
  PodcastRoom,
  RoomState,
  Participant,
} from '../../types/podcast'

export const PODCAST_API_URL = (
  import.meta.env.VITE_PODCAST_API_URL ||
  'http://localhost:4000'
).replace(/\/+$/, '')

export class PodcastApiError extends Error {
  public status: number
  public code?: string

  constructor(
    message: string,
    status: number,
    code?: string,
  ) {
    super(message)
    this.name = 'PodcastApiError'
    this.status = status
    this.code = code
  }
}

async function request<T>(
  path: string,
  method = 'GET',
  body?: unknown,
  token?: string,
): Promise<T> {
  const response = await fetch(`${PODCAST_API_URL}${path}`, {
    method,
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
    headers: {
      'Content-Type': 'application/json',
      ...(token ? {
        Authorization: `Bearer ${token}`,
      } : {}),
    },
    ...(body !== undefined ? {
      body: JSON.stringify(body),
    } : {}),
  })

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    throw new PodcastApiError(
      data?.error || 'Request failed',
      response.status,
      data?.code,
    )
  }

  return data as T
}

const rooms = '/api/rooms'

export const podcastApi = {
  startRecording(token: string) {
    return request<PodcastRecording>(
      rooms + '/session/recording/start',
      'POST',
      {},
      token,
    )
  },

  stopRecording(token: string) {
    return request<PodcastRecording>(
      rooms + '/session/recording/stop',
      'POST',
      {},
      token,
    )
  },

  listRecordings(token: string) {
    return request<PodcastRecording[]>(
      rooms + '/session/recordings',
      'GET',
      undefined,
      token,
    )
  },

  createRoom(input: CreateRoomInput) {
    return request<PodcastSession>(rooms, 'POST', input)
  },

  getRoom(code: string) {
    return request<{
      room: PodcastRoom
      serverTime: string
    }>(`${rooms}/${encodeURIComponent(code)}`)
  },

  joinRoom(code: string, name: string) {
    return request<PodcastSession>(
      `${rooms}/${encodeURIComponent(code)}/join`,
      'POST',
      { name },
    )
  },

  recoverHost(code: string, hostSecret: string) {
    return request<PodcastSession>(
      `${rooms}/${encodeURIComponent(code)}/recover`,
      'POST',
      { hostSecret },
    )
  },

  getState(token: string) {
    return request<RoomState>(
      `${rooms}/session`,
      'GET',
      undefined,
      token,
    )
  },

  manageParticipant(
    token: string,
    participantId: string,
    action: 'admit' | 'remove',
  ) {
    return request<Participant>(
      `${rooms}/session/participant`,
      'POST',
      { participantId, action },
      token,
    )
  },

  consent(token: string, consent: boolean) {
    return request<Participant>(
      `${rooms}/session/consent`,
      'POST',
      { consent },
      token,
    )
  },

  startRoom(token: string) {
    return request<PodcastRoom>(
      `${rooms}/session/start`,
      'POST',
      {},
      token,
    )
  },

  endRoom(token: string) {
    return request<PodcastRoom>(
      `${rooms}/session/end`,
      'POST',
      {},
      token,
    )
  },

  cancelRoom(token: string) {
    return request<PodcastRoom>(
      `${rooms}/session/cancel`,
      'POST',
      {},
      token,
    )
  },

  getIceServers(token: string) {
    return request<{ iceServers: RTCIceServer[] }>(
      '/api/ice',
      'GET',
      undefined,
      token,
    )
  },
}
