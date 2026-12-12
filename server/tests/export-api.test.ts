import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { createWriteStream } from 'node:fs'
import { mkdtemp, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'

import {
  prisma,
  disconnectDatabase,
} from '../src/config/database.js'

import { env } from '../src/config/env.js'
import { createSessionToken } from '../src/services/auth.service.js'
import { inspectMedia } from '../src/services/export/probe.js'

const base = `http://localhost:${env.PORT}/api`
const workspace = await mkdtemp(join(tmpdir(), 'recly-export-api-'))

let passed = 0

async function test(
  name: string,
  callback: () => Promise<void>,
) {
  await callback()
  passed++
  console.log(`PASS: ${name}`)
}

async function request(
  path: string,
  token?: string,
  method = 'GET',
  body?: unknown,
) {
  return fetch(`${base}${path}`, {
    method,
    headers: {
      ...(token ? {
        Authorization: `Bearer ${token}`,
      } : {}),
      ...(body !== undefined ? {
        'Content-Type': 'application/json',
      } : {}),
    },
    body: body !== undefined
      ? JSON.stringify(body)
      : undefined,
    signal: AbortSignal.timeout(30000),
  })
}

interface ExportJob {
  id: string
  status: string
  progress: number
  durationMs: number
  sizeBytes: number
  error: string | null
}

async function waitForExport(
  jobId: string,
  token: string,
) {
  const deadline = Date.now() + 180000

  while (Date.now() < deadline) {
    const response = await request(
      `/exports/${jobId}`,
      token,
    )

    assert.equal(response.status, 200)

    const job = await response.json() as ExportJob

    console.log(
      `[Export] ${job.status}: ${job.progress}%`,
    )

    if ([
      'COMPLETED',
      'FAILED',
      'CANCELLED',
    ].includes(job.status)) {
      return job
    }

    await new Promise(resolve =>
      setTimeout(resolve, 1500),
    )
  }

  throw new Error('Export test timed out')
}

try {
  const recordings = await prisma.recording.findMany({
    where: {
      status: {
        in: ['COMPLETED', 'INTERRUPTED'],
      },
    },
    include: {
      room: {
        include: {
          participants: true,
        },
      },
      tracks: {
        where: {
          upload: {
            is: { status: 'COMPLETED' },
          },
          sizeBytes: { gt: 1024 },
          durationMs: { gte: 3000 },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  })

  const recording = recordings.find(item =>
    item.tracks.length >= 2 &&
    item.room.participants.some(participant =>
      participant.role === 'HOST' &&
      participant.status !== 'REMOVED',
    ) &&
    item.room.participants.some(participant =>
      participant.role === 'GUEST' &&
      participant.status !== 'REMOVED' &&
      participant.status !== 'WAITING',
    ),
  )

  assert.ok(
    recording,
    'No suitable shared podcast recording found',
  )

  const host = recording.room.participants.find(
    participant =>
      participant.role === 'HOST' &&
      participant.status !== 'REMOVED',
  )!

  const guest = recording.room.participants.find(
    participant =>
      participant.role === 'GUEST' &&
      participant.status !== 'REMOVED' &&
      participant.status !== 'WAITING',
  )!

  const hostToken = await createSessionToken({
    roomId: recording.roomId,
    participantId: host.id,
    role: 'HOST',
  })

  const guestToken = await createSessionToken({
    roomId: recording.roomId,
    participantId: guest.id,
    role: 'GUEST',
  })

  const tracks = recording.tracks.slice(0, 4)

  const settings = {
    recordingId: recording.id,
    tracks: tracks.map(track => ({
      trackId: track.id,
      offsetMs: 0,
      volume: 1,
      muted: false,
    })),
    layout: 'grid',
    resolution: '720p',
    quality: 'balanced',
    startMs: 0,
    endMs: 3000,
  }

  console.log(`Room: ${recording.room.title}`)
  console.log(`Recording: ${recording.id}`)
  console.log(`Tracks: ${tracks.length}`)

  let jobId = ''

  await test('Unauthenticated export rejected', async () => {
    const response = await request(
      '/exports',
      undefined,
      'POST',
      settings,
    )

    assert.equal(response.status, 401)
  })

  await test('Guest cannot create exports', async () => {
    const response = await request(
      '/exports',
      guestToken,
      'POST',
      settings,
    )

    assert.equal(response.status, 403)
  })

  await test('Invalid recording rejected', async () => {
    const response = await request(
      '/exports',
      hostToken,
      'POST',
      {
        ...settings,
        recordingId: randomUUID(),
      },
    )

    assert.equal(response.status, 404)
  })

  await test('Unavailable track rejected', async () => {
    const response = await request(
      '/exports',
      hostToken,
      'POST',
      {
        ...settings,
        tracks: [{
          trackId: randomUUID(),
        }],
      },
    )

    assert.equal(response.status, 400)
  })

  await test('Duplicate tracks rejected', async () => {
    const response = await request(
      '/exports',
      hostToken,
      'POST',
      {
        ...settings,
        tracks: [
          settings.tracks[0],
          settings.tracks[0],
        ],
      },
    )

    assert.equal(response.status, 400)
  })

  await test('Invalid timeline rejected', async () => {
    const response = await request(
      '/exports',
      hostToken,
      'POST',
      {
        ...settings,
        startMs: 2000,
        endMs: 1000,
      },
    )

    assert.equal(response.status, 400)
  })

  await test('Host creates persistent export job', async () => {
    const response = await request(
      '/exports',
      hostToken,
      'POST',
      settings,
    )

    assert.equal(response.status, 202)

    const job = await response.json() as ExportJob

    jobId = job.id

    assert.ok(jobId)
    assert.equal(job.status, 'QUEUED')
  })

  await test('Host can retrieve export status', async () => {
    const response = await request(
      `/exports/${jobId}`,
      hostToken,
    )

    assert.equal(response.status, 200)
  })

  await test('Guest cannot access export status', async () => {
    const response = await request(
      `/exports/${jobId}`,
      guestToken,
    )

    assert.equal(response.status, 403)
  })

  await test('Export appears in recording history', async () => {
    const response = await request(
      `/exports/recording/${recording.id}`,
      hostToken,
    )

    assert.equal(response.status, 200)

    const jobs = await response.json() as ExportJob[]

    assert.ok(jobs.some(job => job.id === jobId))
  })

  await test('Worker renders actual podcast tracks', async () => {
    const job = await waitForExport(jobId, hostToken)

    assert.equal(
      job.status,
      'COMPLETED',
      job.error ?? undefined,
    )

    assert.equal(job.progress, 100)
    assert.ok(job.sizeBytes > 0)
    assert.ok(Math.abs(job.durationMs - 3000) < 150)
  })

  await test('Guest cannot download combined podcast', async () => {
    const response = await request(
      `/exports/${jobId}/download`,
      guestToken,
    )

    assert.equal(response.status, 403)
  })

  await test('Unauthenticated download rejected', async () => {
    const response = await request(
      `/exports/${jobId}/download`,
    )

    assert.equal(response.status, 401)
  })

  await test('Host downloads valid combined MP4', async () => {
    const response = await request(
      `/exports/${jobId}/download`,
      hostToken,
    )

    assert.equal(response.status, 200)
    assert.equal(
      response.headers.get('content-type'),
      'video/mp4',
    )

    assert.ok(response.body)

    const filename = join(workspace, 'podcast.mp4')

    await pipeline(
      Readable.fromWeb(
        response.body as import('node:stream/web').ReadableStream,
      ),
      createWriteStream(filename),
    )

    const file = await stat(filename)
    const media = await inspectMedia(filename)

    assert.ok(file.size > 0)
    assert.ok(media.hasVideo)
    assert.ok(media.hasAudio)
    assert.equal(media.width, 1280)
    assert.equal(media.height, 720)

    console.log(`MP4 size: ${file.size} bytes`)
    console.log(`Duration: ${media.durationMs} ms`)
  })

  await test('Unknown export job rejected', async () => {
    const response = await request(
      `/exports/${randomUUID()}`,
      hostToken,
    )

    assert.equal(response.status, 404)
  })

  await test('Completed export cannot be cancelled', async () => {
    const response = await request(
      `/exports/${jobId}/cancel`,
      hostToken,
      'POST',
    )

    assert.equal(response.status, 200)

    const job = await response.json() as ExportJob

    assert.equal(job.status, 'COMPLETED')
  })

  console.log(`\nExport job ID: ${jobId}`)
  console.log(`\n${passed}/16 export API tests passed`)
} finally {
  await rm(workspace, {
    recursive: true,
    force: true,
  })

  await disconnectDatabase()
}
