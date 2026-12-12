import type { SharedTrack } from '../../../types/podcast/transfer'
import type {
  EditorTrack,
  ExportSettings,
} from '../../../types/podcast/editor'

export function createEditorSettings(
  recordingId: string,
  tracks: SharedTrack[],
): ExportSettings {
  const selected = tracks.slice(0, 4)

  return {
    recordingId,
    tracks: selected.map(track => ({
      trackId: track.id,
      offsetMs: 0,
      volume: 1,
      muted: false,
    })),
    layout: 'grid',
    primaryTrackId: selected[0]?.id,
    resolution: '720p',
    quality: 'balanced',
    fit: 'fit',
    startMs: 0,
    endMs: Math.max(
      0,
      ...selected.map(track => track.durationMs),
    ),
  }
}

export function getTimelineDuration(
  tracks: SharedTrack[],
  configuration: EditorTrack[],
) {
  return Math.max(
    0,
    ...configuration.map(item => {
      const track = tracks.find(
        track => track.id === item.trackId,
      )

      return track
        ? track.durationMs + item.offsetMs
        : 0
    }),
  )
}

export function getTrackTime(
  timelineMs: number,
  offsetMs: number,
  durationMs: number,
) {
  const time = timelineMs - offsetMs

  return {
    active: time >= 0 && time < durationMs,
    timeMs: Math.max(0, Math.min(durationMs, time)),
  }
}

export function formatTimelineTime(milliseconds: number) {
  const total = Math.floor(
    Math.max(0, milliseconds) / 1000,
  )

  const hours = Math.floor(total / 3600)
  const minutes = Math.floor(total / 60) % 60
  const seconds = total % 60

  return [
    hours,
    minutes,
    seconds,
  ].map(value =>
    String(value).padStart(2, '0'),
  ).join(':')
}
