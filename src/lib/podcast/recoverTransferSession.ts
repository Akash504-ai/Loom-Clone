import {
  getTransferSession,
  getHostRooms,
  saveTransferSession,
} from './session'

import { podcastApi } from './api'

export async function recoverTransferSession(
  roomId: string,
  participantId: string,
  forceRecovery = false,
) {
  const existing = getTransferSession(
    roomId,
    participantId,
  )

  if (existing && !forceRecovery) {
    return existing
  }

  for (const room of getHostRooms()) {
    try {
      const session = await podcastApi.recoverHost(
        room.code,
        room.hostSecret,
      )

      if (
        session.room.id !== roomId ||
        session.participant.id !== participantId
      ) {
        continue
      }

      saveTransferSession(session)

      return session
    } catch {
      continue
    }
  }

  return null
}
