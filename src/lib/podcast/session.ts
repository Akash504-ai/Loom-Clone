import type { PodcastSession } from '../../types/podcast'

const SESSION_KEY = 'recly-podcast-session'
const HOST_KEY = 'recly-podcast-host-rooms'

export interface SavedHostRoom {
  code: string
  title: string
  hostSecret: string
  scheduledAt: string
  durationMinutes: number
}

export function saveSession(session: PodcastSession) {
  sessionStorage.setItem(
    SESSION_KEY,
    JSON.stringify(session),
  )

  if (session.hostSecret) {
    const rooms = getHostRooms().filter(
      room => room.code !== session.room.code,
    )

    rooms.unshift({
      code: session.room.code,
      title: session.room.title,
      hostSecret: session.hostSecret,
      scheduledAt: session.room.scheduledAt,
      durationMinutes: session.room.durationMinutes,
    })

    localStorage.setItem(HOST_KEY, JSON.stringify(rooms))
  }
}

export function getSession(): PodcastSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function clearSession() {
  sessionStorage.removeItem(SESSION_KEY)
}

export function getHostRooms(): SavedHostRoom[] {
  try {
    const raw = localStorage.getItem(HOST_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export function removeHostRoom(code: string) {
  localStorage.setItem(
    HOST_KEY,
    JSON.stringify(
      getHostRooms().filter(room => room.code !== code),
    ),
  )
}
