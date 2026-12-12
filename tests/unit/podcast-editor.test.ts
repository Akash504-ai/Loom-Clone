import { describe, expect, it } from 'vitest'

import {
  createEditorSettings,
  getTimelineDuration,
  getTrackTime,
  formatTimelineTime,
} from '../../src/lib/podcast/editor/timeline'

import type { SharedTrack } from '../../src/types/podcast/transfer'

const tracks: SharedTrack[] = [
  {
    id: 'host-track',
    recordingId: 'recording',
    participantId: 'host',
    participantName: 'Host',
    mimeType: 'video/webm',
    durationMs: 17000,
    sizeBytes: 2000000,
    chunkCount: 9,
    status: 'COMPLETED',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'guest-track',
    recordingId: 'recording',
    participantId: 'guest',
    participantName: 'Guest',
    mimeType: 'video/webm',
    durationMs: 16000,
    sizeBytes: 1900000,
    chunkCount: 8,
    status: 'COMPLETED',
    createdAt: new Date().toISOString(),
  },
]

describe('Podcast editor timeline', () => {
  it('Creates default editor settings', () => {
    const settings = createEditorSettings('recording', tracks)

    expect(settings.tracks).toHaveLength(2)
    expect(settings.endMs).toBe(17000)
    expect(settings.startMs).toBe(0)
    expect(settings.fit).toBe('fit')
  })

  it('Uses longest selected track', () => {
    const settings = createEditorSettings('recording', tracks)

    expect(
      getTimelineDuration(tracks, settings.tracks),
    ).toBe(17000)
  })

  it('Accounts for positive offsets', () => {
    const settings = createEditorSettings('recording', tracks)

    settings.tracks[1].offsetMs = 3000

    expect(
      getTimelineDuration(tracks, settings.tracks),
    ).toBe(19000)
  })

  it('Accounts for negative offsets', () => {
    expect(getTrackTime(1000, -500, 17000)).toEqual({
      active: true,
      timeMs: 1500,
    })
  })

  it('Marks tracks inactive before their start', () => {
    expect(getTrackTime(1000, 2000, 17000)).toEqual({
      active: false,
      timeMs: 0,
    })
  })

  it('Marks tracks inactive after their end', () => {
    expect(getTrackTime(20000, 0, 17000)).toEqual({
      active: false,
      timeMs: 17000,
    })
  })

  it('Formats long podcast durations', () => {
    expect(formatTimelineTime(14400000)).toBe('04:00:00')
    expect(formatTimelineTime(3723000)).toBe('01:02:03')
  })

  it('Handles empty track selection', () => {
    expect(getTimelineDuration(tracks, [])).toBe(0)
  })
})
