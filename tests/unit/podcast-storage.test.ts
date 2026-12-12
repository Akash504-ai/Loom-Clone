import { describe, expect, it, vi } from 'vitest'

vi.mock('../../src/lib/podcast/storage/database', () => ({
  getStorageEstimate: vi.fn(),
  requestPersistentStorage: vi.fn(),
}))

import {
  estimateRecordingSize,
  estimateAvailableMinutes,
  formatStorage,
} from '../../src/lib/podcast/storage/quota'

describe('Podcast storage estimation', () => {
  it('estimates one hour of audio', () => {
    expect(estimateRecordingSize(60, false))
      .toBe(69120000)
  })

  it('estimates one hour of video', () => {
    expect(estimateRecordingSize(60, true))
      .toBe(1419120000)
  })

  it('estimates four hours of video', () => {
    expect(estimateRecordingSize(240, true))
      .toBe(5676480000)
  })

  it('scales with session duration', () => {
    expect(estimateRecordingSize(120))
      .toBe(estimateRecordingSize(60) * 2)
  })

  it('formats megabytes', () => {
    expect(formatStorage(1048576)).toBe('1.0 MB')
  })

  it('formats gigabytes', () => {
    expect(formatStorage(1073741824)).toBe('1.00 GB')
  })
})


describe('Available recording time', () => {
  it('supports shorter video recordings with 2 GB quota', () => {
    expect(estimateAvailableMinutes(2147483648, true))
      .toBe(79)
  })

  it('supports longer audio recordings', () => {
    expect(estimateAvailableMinutes(2147483648, false))
      .toBeGreaterThan(240)
  })

  it('protects the storage safety buffer', () => {
    expect(estimateAvailableMinutes(268435456))
      .toBe(0)
  })

  it('handles insufficient storage', () => {
    expect(estimateAvailableMinutes(100))
      .toBe(0)
  })
})
