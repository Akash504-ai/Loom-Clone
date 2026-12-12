import assert from 'node:assert/strict'

const base = 'http://localhost:4000/api/rooms'
let passed = 0

async function request(
  path: string,
  method = 'GET',
  body?: unknown,
  token?: string,
) {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  })

  return {
    status: response.status,
    data: await response.json(),
  }
}

function check(name: string, actual: unknown, expected: unknown) {
  assert.equal(actual, expected, name)
  passed++
  console.log(`[PASS] ${name}`)
}

async function main() {
  const created = await request('', 'POST', {
    title: 'Recly Podcast Integration Test',
    hostName: 'Test Host',
    durationMinutes: 120,
    maxParticipants: 3,
    waitingRoom: true,
  })

  check('Create room', created.status, 201)
  check('Host role', created.data.participant.role, 'HOST')
  check('Room duration', created.data.room.durationMinutes, 120)

  const code = created.data.room.code
  const hostToken = created.data.token

  try {
    const publicRoom = await request(`/${code}`)

    check('Public room lookup', publicRoom.status, 200)
    check(
      'Host secret hash not exposed',
      publicRoom.data.room.hostSecretHash,
      undefined,
    )

    const recovered = await request(`/${code}/recover`, 'POST', {
      hostSecret: created.data.hostSecret,
    })

    check('Host recovery', recovered.status, 200)

    const invalidRecovery = await request(
      `/${code}/recover`,
      'POST',
      { hostSecret: 'x'.repeat(64) },
    )

    check('Reject invalid host secret', invalidRecovery.status, 401)

    const unauthorized = await request('/session')
    check('Reject unauthorized session', unauthorized.status, 401)

    const guest = await request(`/${code}/join`, 'POST', {
      name: 'Guest One',
    })

    check('Guest joins room', guest.status, 201)
    check('Guest enters waiting room', guest.data.participant.status, 'WAITING')

    const guestToken = guest.data.token
    const guestId = guest.data.participant.id

    const forbidden = await request(
      '/session/start',
      'POST',
      {},
      guestToken,
    )

    check('Guest cannot start room', forbidden.status, 403)

    const admitted = await request(
      '/session/participant',
      'POST',
      { participantId: guestId, action: 'admit' },
      hostToken,
    )

    check('Host admits guest', admitted.data.status, 'ADMITTED')

    const consent = await request(
      '/session/consent',
      'POST',
      { consent: true },
      guestToken,
    )

    check('Guest grants recording consent', Boolean(consent.data.consentedAt), true)

    const guestTwo = await request(`/${code}/join`, 'POST', {
      name: 'Guest Two',
    })

    check('Second guest joins', guestTwo.status, 201)

    const full = await request(`/${code}/join`, 'POST', {
      name: 'Extra Guest',
    })

    check('Participant limit enforced', full.status, 409)

    const started = await request(
      '/session/start',
      'POST',
      {},
      hostToken,
    )

    check('Host starts session', started.data.status, 'LIVE')

    const state = await request('/session', 'GET', undefined, hostToken)

    check('Authenticated room state', state.status, 200)
    check('Room participant count', state.data.participants.length, 3)

    const removed = await request(
      '/session/participant',
      'POST',
      { participantId: guestId, action: 'remove' },
      hostToken,
    )

    check('Host removes guest', removed.data.status, 'REMOVED')

    const revoked = await request(
      '/session',
      'GET',
      undefined,
      guestToken,
    )

    check('Removed guest loses access', revoked.status, 403)

    const ended = await request(
      '/session/end',
      'POST',
      {},
      hostToken,
    )

    check('Host ends room', ended.data.status, 'COMPLETED')

    const closed = await request(`/${code}/join`, 'POST', {
      name: 'Late Guest',
    })

    check('Reject joining completed room', closed.status, 410)
  } finally {
    await request('/session/end', 'POST', {}, hostToken)
  }

  const scheduled = await request('', 'POST', {
    title: 'Scheduled Podcast Test',
    hostName: 'Test Host',
    scheduledAt: new Date(Date.now() + 3600000).toISOString(),
    durationMinutes: 240,
    maxParticipants: 4,
  })

  check('Create scheduled room', scheduled.status, 201)
  check('Scheduled room status', scheduled.data.room.status, 'SCHEDULED')

  try {
    const early = await request(
      `/${scheduled.data.room.code}/join`,
      'POST',
      { name: 'Early Guest' },
    )

    check('Reject joining too early', early.status, 409)
  } finally {
    await request(
      '/session/cancel',
      'POST',
      {},
      scheduled.data.token,
    )
  }

  console.log(`\n${passed} integration checks passed.`)
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
