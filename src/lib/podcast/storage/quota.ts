import {
  getStorageEstimate,
  requestPersistentStorage,
} from '../storage/database'

const MB = 1024 * 1024

export const SAFETY_BUFFER = 256 * MB
export const MIN_RECORDING_MINUTES = 5

export function estimateRecordingSize(
  durationMinutes: number,
  video = true,
) {
  const bitrate = video ? 2_628_000 : 128_000

  return Math.ceil(
    bitrate * durationMinutes * 60 / 8 * 1.2,
  )
}

export function estimateAvailableMinutes(
  availableBytes: number,
  video = true,
) {
  const usableBytes = Math.max(
    0,
    availableBytes - SAFETY_BUFFER,
  )

  return Math.floor(
    usableBytes / estimateRecordingSize(1, video),
  )
}

export async function checkRecordingStorage(
  durationMinutes: number,
  video = true,
) {
  const storage = await getStorageEstimate()

  const required = estimateRecordingSize(
    durationMinutes,
    video,
  ) + SAFETY_BUFFER

  const availableMinutes = estimateAvailableMinutes(
    storage.available,
    video,
  )

  return {
    ...storage,
    required,
    availableMinutes,
    sufficient: storage.available >= required,
    canRecord: availableMinutes >= Math.min(
      MIN_RECORDING_MINUTES,
      durationMinutes,
    ),
    persistent: await navigator.storage.persisted()
      .catch(() => false),
  }
}

export async function prepareRecordingStorage(
  durationMinutes: number,
  video = true,
) {
  await requestPersistentStorage().catch(() => false)

  const result = await checkRecordingStorage(
    durationMinutes,
    video,
  )

  if (!result.canRecord) {
    throw new Error(
      'Not enough browser storage for a safe recording.',
    )
  }

  return result
}

export function formatStorage(bytes: number) {
  if (bytes >= 1024 * MB) {
    return (bytes / (1024 * MB)).toFixed(2) + ' GB'
  }

  return (bytes / MB).toFixed(1) + ' MB'
}
