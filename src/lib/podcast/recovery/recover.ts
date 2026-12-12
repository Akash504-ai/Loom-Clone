import {
  getTracks,
  getTrack,
  finalizeTrack,
} from '../storage/database'

import { recordingLockName } from './lock'

export async function recoverInterruptedRecordings() {
  if (!navigator.locks) return []

  const tracks = await getTracks()
  const recovered: string[] = []

  for (const track of tracks) {
    if (track.status !== 'RECORDING') continue

    await navigator.locks.request(
      recordingLockName(track.id),
      { mode: 'exclusive', ifAvailable: true },
      async lock => {
        if (!lock) return

        const current = await getTrack(track.id)

        if (!current || current.status !== 'RECORDING') return

        await finalizeTrack(
          current.id,
          current.chunkCount ? 'INTERRUPTED' : 'FAILED',
          current.durationMs,
        )

        recovered.push(current.id)
      },
    )
  }

  return recovered
}
