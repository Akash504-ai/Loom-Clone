import type { PodcastRecording } from './recording'

export type RoomStatus =
  | 'SCHEDULED'
  | 'WAITING'
  | 'LIVE'
  | 'RECORDING'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'EXPIRED'

export type ParticipantRole = 'HOST' | 'GUEST'

export type ParticipantStatus =
  | 'WAITING'
  | 'ADMITTED'
  | 'CONNECTED'
  | 'DISCONNECTED'
  | 'REMOVED'

export interface PodcastRoom {
  id: string
  code: string
  title: string
  description: string | null
  scheduledAt: string
  durationMinutes: number
  maxParticipants: number
  waitingRoom: boolean
  status: RoomStatus
  startedAt: string | null
  endedAt: string | null
  createdAt: string
}

export interface Participant {
  id: string
  name: string
  role: ParticipantRole
  status: ParticipantStatus
  consentedAt: string | null
  joinedAt: string | null
}

export interface PodcastSession {
  room: PodcastRoom
  participant: Participant
  token: string
  hostSecret?: string
  inviteUrl?: string
}

export interface RoomState {
  room: PodcastRoom
  participant: Participant
  participants: Participant[]
  activeRecording: PodcastRecording | null
  serverTime: string
  endsAt: string
}

export interface CreateRoomInput {
  title: string
  description?: string
  hostName: string
  scheduledAt?: string
  durationMinutes: 60 | 120 | 180 | 240
  maxParticipants: number
  waitingRoom: boolean
}

export interface MediaState {
  microphone: boolean
  camera: boolean
  screen: boolean
}

export interface Peer {
  participantId: string
  media: MediaState
}

export interface PeerSignal {
  fromId: string
  description?: RTCSessionDescriptionInit
  candidate?: RTCIceCandidateInit
}

export interface ChatMessage {
  id: string
  participantId: string
  name: string
  message: string
  timestamp: string
}

export interface StudioAccess {
  allowed: boolean
  waiting: boolean
}
