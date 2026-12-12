import { describe, expect, it } from 'vitest'
import { formatTime } from '../../src/lib/recorder'
import { formatBytes } from '../../src/lib/formatBytes'

describe('Recording duration formatting', () => {
  it('formats zero seconds', () => {
    expect(formatTime(0)).toBe('00:00:00')
  })

  it('formats minutes and seconds', () => {
    expect(formatTime(65)).toBe('00:01:05')
  })

  it('formats hours', () => {
    expect(formatTime(3661)).toBe('01:01:01')
  })
})

describe('Storage size formatting', () => {
  it('formats zero bytes', () => {
    expect(formatBytes(0)).toBe('0 B')
  })

  it('formats kilobytes', () => {
    expect(formatBytes(1024)).toBe('1.0 KB')
  })

  it('formats megabytes', () => {
    expect(formatBytes(1024 * 1024)).toBe('1.0 MB')
  })
})
