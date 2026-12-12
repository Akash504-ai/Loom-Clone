import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtemp, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { env } from '../src/config/env.js'
import { runMediaProcess } from '../src/services/export/process.js'
import { inspectMedia } from '../src/services/export/probe.js'
import { buildExportCommand } from '../src/services/export/filters.js'
import { createExportSchema } from '../src/types/export.js'

import type { PreparedTrack } from '../src/services/export/prepare.js'
import type { CreateExportInput } from '../src/types/export.js'

const workspace = await mkdtemp(join(tmpdir(), 'recly-export-'))

let passed = 0

async function test(
  name: string,
  callback: () => Promise<void>,
) {
  await callback()
  passed++
  console.log(`PASS: ${name}`)
}

async function createSample(
  name: string,
  color: string,
  frequency: number,
  audioOnly = false,
): Promise<PreparedTrack> {
  const filename = join(workspace, `${name}.webm`)

  const args = [
    '-hide_banner',
    '-loglevel', 'error',
    '-y',
  ]

  if (!audioOnly) {
    args.push(
      '-f', 'lavfi',
      '-i', `color=c=${color}:s=640x360:r=30:d=3`,
    )
  }

  args.push(
    '-f', 'lavfi',
    '-i', `sine=frequency=${frequency}:duration=3`,
  )

  if (!audioOnly) {
    args.push(
      '-c:v', 'libvpx-vp9',
      '-deadline', 'realtime',
      '-cpu-used', '5',
    )
  }

  args.push(
    '-c:a', 'libopus',
    '-t', '3',
    filename,
  )

  await runMediaProcess(env.FFMPEG_PATH, args)

  return {
    trackId: randomUUID(),
    filename,
    offsetMs: 0,
    volume: 1,
    muted: false,
    media: await inspectMedia(filename),
  }
}

function settingsFor(
  tracks: PreparedTrack[],
  overrides: Partial<CreateExportInput> = {},
) {
  return createExportSchema.parse({
    recordingId: randomUUID(),
    tracks: tracks.map(track => ({
      trackId: track.trackId,
      offsetMs: track.offsetMs,
      volume: track.volume,
      muted: track.muted,
    })),
    layout: 'grid',
    resolution: '720p',
    quality: 'balanced',
    startMs: 0,
    endMs: 3000,
    ...overrides,
  })
}

async function render(
  name: string,
  tracks: PreparedTrack[],
  overrides: Partial<CreateExportInput> = {},
) {
  const settings = settingsFor(tracks, overrides)
  const output = join(workspace, `${name}.mp4`)

  await runMediaProcess(
    env.FFMPEG_PATH,
    buildExportCommand(tracks, settings, output),
    { timeoutMs: 120000 },
  )

  const media = await inspectMedia(output)
  const file = await stat(output)

  assert.ok(media.hasVideo)
  assert.ok(media.hasAudio)
  assert.ok(file.size > 0)

  assert.equal(
    media.width,
    settings.resolution === '1080p' ? 1920 : 1280,
  )

  assert.equal(
    media.height,
    settings.resolution === '1080p' ? 1080 : 720,
  )

  assert.ok(media.durationMs !== null)

  assert.ok(
    Math.abs(
      media.durationMs -
      (settings.endMs - settings.startMs),
    ) < 150,
  )

  return media
}

try {
  const host = await createSample('host', 'red', 440)
  const guest = await createSample('guest', 'blue', 660)
  const third = await createSample('third', 'green', 880)
  const fourth = await createSample('fourth', 'yellow', 220)

  const audioOnly = await createSample(
    'audio-only',
    'black',
    330,
    true,
  )

  await test('Media inspection detects video and audio', async () => {
    assert.equal(host.media.hasVideo, true)
    assert.equal(host.media.hasAudio, true)
    assert.equal(audioOnly.media.hasVideo, false)
    assert.equal(audioOnly.media.hasAudio, true)
  })

  await test('Single participant MP4 export', async () => {
    await render('single', [host])
  })

  await test('Two participant combined MP4 export', async () => {
    await render('two', [host, guest])
  })

  await test('Three participant grid export', async () => {
    await render('three', [host, guest, third])
  })

  await test('Four participant grid export', async () => {
    await render('four', [host, guest, third, fourth])
  })

  await test('1080p export', async () => {
    await render('1080p', [host, guest], {
      resolution: '1080p',
    })
  })

  await test('Primary speaker layout export', async () => {
    await render('speaker', [host, guest, third], {
      layout: 'speaker',
      primaryTrackId: guest.trackId,
    })
  })

  await test('Side-by-side layout export', async () => {
    await render('side-by-side', [host, guest, third], {
      layout: 'side-by-side',
    })
  })

  await test('Fit layout export', async () => {
    await render('fit', [host, guest], {
      fit: 'fit',
    })
  })

  await test('Fill layout export', async () => {
    await render('fill', [host, guest], {
      fit: 'fill',
    })
  })

  await test('Positive synchronization offset', async () => {
    await render('positive-offset', [
      host,
      { ...guest, offsetMs: 500 },
    ])
  })

  await test('Negative synchronization offset', async () => {
    await render('negative-offset', [
      host,
      { ...guest, offsetMs: -500 },
    ])
  })

  await test('Timeline trimming', async () => {
    await render('trimmed', [host, guest], {
      startMs: 500,
      endMs: 2000,
    })
  })

  await test('Independent volume controls', async () => {
    await render('volume', [
      { ...host, volume: 0.5 },
      { ...guest, volume: 1.5 },
    ])
  })

  await test('Muted participant export', async () => {
    await render('muted', [
      host,
      { ...guest, muted: true },
    ])
  })

  await test('All participants muted', async () => {
    await render('silent', [
      { ...host, muted: true },
      { ...guest, muted: true },
    ])
  })

  await test('Audio-only participant support', async () => {
    await render('audio-only-mixed', [host, audioOnly])
  })

  await test('Invalid trimming range rejected', async () => {
    assert.throws(() => settingsFor([host], {
      startMs: 2000,
      endMs: 1000,
    }))
  })

  await test('Duplicate tracks rejected', async () => {
    assert.throws(() => settingsFor([host, host]))
  })

  await test('Invalid primary speaker rejected', async () => {
    assert.throws(() => settingsFor([host, guest], {
      layout: 'speaker',
      primaryTrackId: randomUUID(),
    }))
  })

  await test('Cancelled media process rejected', async () => {
    const controller = new AbortController()
    controller.abort()

    await assert.rejects(
      runMediaProcess(
        env.FFMPEG_PATH,
        ['-version'],
        { signal: controller.signal },
      ),
    )
  })

  console.log(`\n${passed}/21 media rendering tests passed`)
} finally {
  await rm(workspace, {
    recursive: true,
    force: true,
  })
}
