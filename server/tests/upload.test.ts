import assert from 'node:assert/strict'
import { randomUUID, createHash } from 'node:crypto'

const base = 'http://localhost:4000/api'

let passed = 0

async function request(
  path: string,
  method = 'GET',
  body?: unknown,
  token?: string,
) {
  const response = await fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? {
        Authorization: `Bearer ${token}`,
      } : {}),
    },
    ...(body !== undefined ? {
      body: JSON.stringify(body),
    } : {}),
  })

  return {
    status: response.status,
    data: await response.json(),
  }
}

function check(
  name: string,
  actual: unknown,
  expected: unknown,
) {
  assert.equal(actual, expected, name)
  passed++
  console.log(`[PASS] ${name}`)
}

async function sendChunk(
  uploadId: string,
  sequence: number,
  data: Uint8Array<ArrayBuffer>,
  token: string,
  checksum?: string,
) {
  const response = await fetch(
    `${base}/uploads/${uploadId}/chunks/${sequence}`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/octet-stream',
        'X-Chunk-Checksum': checksum ??
          createHash('sha256').update(data).digest('hex'),
      },
      body: data,
    },
  )

  return {
    status: response.status,
    data: await response.json(),
  }
}

async function main() {
  const created = await request('/rooms', 'POST', {
    title: 'Upload Integration Test',
    hostName: 'Host',
    durationMinutes: 60,
    maxParticipants: 4,
    waitingRoom: false,
  })

  check('Create upload test room', created.status, 201)

  const host = created.data.token
  const code = created.data.room.code

  try {
    const guest = await request(
      `/rooms/${code}/join`,
      'POST',
      { name: 'Guest' },
    )

    check('Guest joins room', guest.status, 201)

    const token = guest.data.token

    const live = await request(
      '/rooms/session/start', 'POST', {}, host,
    )

    check('Start studio', live.status, 200)

    await request(
      '/rooms/session/consent',
      'POST', { consent: true }, host,
    )

    await request(
      '/rooms/session/consent',
      'POST', { consent: true }, token,
    )

    const recording = await request(
      '/rooms/session/recording/start',
      'POST', {}, host,
    )

    check('Start recording', recording.status, 201)

    const chunk1 = new TextEncoder().encode('test-chunk-one')
    const chunk2 = new TextEncoder().encode('test-chunk-two')

    const metadata = {
      trackId: randomUUID(),
      recordingId: recording.data.id,
      mimeType: 'video/webm',
      durationMs: 10000,
      sizeBytes: chunk1.length + chunk2.length,
      chunkCount: 2,
      status: 'COMPLETED',
      transferConsent: true,
    }

    const unauthorized = await request(
      '/uploads/initialize', 'POST', metadata,
    )

    check('Reject unauthenticated upload', unauthorized.status, 401)

    const premature = await request(
      '/uploads/initialize', 'POST', metadata, token,
    )

    check('Reject upload during recording', premature.status, 409)

    const stopped = await request(
      '/rooms/session/recording/stop',
      'POST', {}, host,
    )

    check('Stop recording', stopped.status, 200)

    const noConsent = await request(
      '/uploads/initialize',
      'POST',
      { ...metadata, transferConsent: false },
      token,
    )

    check('Reject missing transfer consent', noConsent.status, 400)

    const initialized = await request(
      '/uploads/initialize', 'POST', metadata, token,
    )

    check('Initialize upload', initialized.status, 201)
    check('Upload pending', initialized.data.status, 'PENDING')

    const uploadId = initialized.data.uploadId

    const resumed = await request(
      '/uploads/initialize', 'POST', metadata, token,
    )

    check('Resume existing upload', resumed.status, 201)
    check('Same upload ID', resumed.data.uploadId, uploadId)

    const mismatch = await request(
      '/uploads/initialize',
      'POST',
      { ...metadata, durationMs: 20000 },
      token,
    )

    check('Reject metadata mismatch', mismatch.status, 409)

    const denied = await request(
      `/uploads/${uploadId}`, 'GET', undefined, host,
    )

    check('Reject access to another participant upload', denied.status, 404)

    const badChecksum = await sendChunk(
      uploadId, 0, chunk1, token, '0'.repeat(64),
    )

    check('Reject invalid checksum', badChecksum.status, 400)

    const badSequence = await sendChunk(
      uploadId, 2, chunk1, token,
    )

    check('Reject invalid sequence', badSequence.status, 400)

    const first = await sendChunk(
      uploadId, 0, chunk1, token,
    )

    check('Upload first chunk', first.status, 200)
    check('First chunk byte count', first.data.receivedBytes, chunk1.length)

    const duplicate = await sendChunk(
      uploadId, 0, chunk1, token,
    )

    check('Accept identical duplicate', duplicate.status, 200)
    check('Duplicate detected', duplicate.data.duplicate, true)
    check('Duplicate does not increase size', duplicate.data.receivedBytes, chunk1.length)

    const conflicting = await sendChunk(
      uploadId, 0, chunk2, token,
    )

    check('Reject conflicting duplicate', conflicting.status, 409)

    const progress = await request(
      `/uploads/${uploadId}`, 'GET', undefined, token,
    )

    check('Get upload progress', progress.status, 200)
    check('One chunk received', progress.data.receivedChunks, 1)

    const incomplete = await request(
      `/uploads/${uploadId}/finalize`, 'POST', {}, token,
    )

    check('Reject incomplete finalization', incomplete.status, 409)

    const second = await sendChunk(
      uploadId, 1, chunk2, token,
    )

    check('Upload second chunk', second.status, 200)
    check('All bytes received', second.data.receivedBytes, metadata.sizeBytes)

    const finalized = await request(
      `/uploads/${uploadId}/finalize`, 'POST', {}, token,
    )

    check('Finalize upload', finalized.status, 200)
    check('Upload completed', finalized.data.status, 'COMPLETED')

    const repeatFinalize = await request(
      `/uploads/${uploadId}/finalize`, 'POST', {}, token,
    )

    check('Finalization is idempotent', repeatFinalize.status, 200)

    const immutable = await sendChunk(
      uploadId, 0, chunk1, token,
    )

    check('Completed upload is immutable', immutable.status, 409)

    const completed = await request(
      `/uploads/${uploadId}`, 'GET', undefined, token,
    )

    check('Completed progress retained', completed.data.status, 'COMPLETED')
    check('Both chunks retained', completed.data.receivedChunks, 2)


    const hostTracks = await request(
      '/tracks/recording/' + recording.data.id,
      'GET',
      undefined,
      host,
    )

    check('Host can list shared tracks', hostTracks.status, 200)
    check('Shared track count', hostTracks.data.length, 1)
    check('Shared track identity', hostTracks.data[0].id, metadata.trackId)
    check('Shared track size', hostTracks.data[0].sizeBytes, metadata.sizeBytes)

    const guestTracks = await request(
      '/tracks/recording/' + recording.data.id,
      'GET',
      undefined,
      token,
    )

    check('Guest can list own shared tracks', guestTracks.status, 200)
    check('Guest owns shared track', guestTracks.data.length, 1)

    const downloadUrl =
      base + '/tracks/' + metadata.trackId + '/download'

    const unauthorizedDownload = await fetch(downloadUrl)

    check('Reject unauthorized download', unauthorizedDownload.status, 401)

    const downloaded = await fetch(downloadUrl, {
      headers: {
        Authorization: 'Bearer ' + host,
      },
    })

    check('Host downloads participant track', downloaded.status, 200)

    const downloadedBytes = Buffer.from(
      await downloaded.arrayBuffer(),
    )

    const expectedBytes = Buffer.concat([
      Buffer.from(chunk1),
      Buffer.from(chunk2),
    ])

    check('Downloaded size matches', downloadedBytes.length, expectedBytes.length)

    check(
      'Downloaded binary integrity',
      downloadedBytes.equals(expectedBytes),
      true,
    )

    check(
      'Download attachment header',
      downloaded.headers.get('content-disposition')?.startsWith('attachment;'),
      true,
    )

    const ownerDownload = await fetch(downloadUrl, {
      headers: {
        Authorization: 'Bearer ' + token,
      },
    })

    check('Participant downloads own track', ownerDownload.status, 200)

    await ownerDownload.arrayBuffer()

    const outsider = await request(
      '/rooms/' + code + '/join',
      'POST',
      { name: 'Other Guest' },
    )

    check('Other guest joins', outsider.status, 201)

    const outsiderDownload = await fetch(downloadUrl, {
      headers: {
        Authorization: 'Bearer ' + outsider.data.token,
      },
    })

    check('Reject other guest download', outsiderDownload.status, 404)

    const outsiderTracks = await request(
      '/tracks/recording/' + recording.data.id,
      'GET',
      undefined,
      outsider.data.token,
    )

    check('Other guest cannot list private tracks', outsiderTracks.data.length, 0)

  } finally {
    await request('/rooms/session/end', 'POST', {}, host)
  }

  console.log(`\n${passed} upload integration checks passed.`)
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
