import assert from 'node:assert/strict'

const base = 'http://localhost:4000/api/rooms'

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

async function main() {
  const created = await request('', 'POST', {
    title: 'Recording Integration Test',
    hostName: 'Host',
    durationMinutes: 120,
    maxParticipants: 4,
    waitingRoom: false,
  })

  check('Create recording test room', created.status, 201)

  const host = created.data.token
  const code = created.data.room.code

  try {
    const guest = await request(`/${code}/join`, 'POST', {
      name: 'Guest',
    })

    check('Guest joins studio', guest.status, 201)

    const guestToken = guest.data.token

    const premature = await request(
      '/session/recording/start', 'POST', {}, host,
    )

    check('Reject recording before live session', premature.status, 409)

    const live = await request(
      '/session/start', 'POST', {}, host,
    )

    check('Start live studio', live.status, 200)

    const denied = await request(
      '/session/recording/start', 'POST', {}, guestToken,
    )

    check('Guest cannot start recording', denied.status, 403)

    const missingConsent = await request(
      '/session/recording/start', 'POST', {}, host,
    )

    check('Reject recording without consent', missingConsent.status, 409)

    const hostConsent = await request(
      '/session/consent', 'POST', { consent: true }, host,
    )

    check('Host grants consent', hostConsent.status, 200)

    const partialConsent = await request(
      '/session/recording/start', 'POST', {}, host,
    )

    check('Reject partial consent', partialConsent.status, 409)

    const guestConsent = await request(
      '/session/consent', 'POST', { consent: true }, guestToken,
    )

    check('Guest grants consent', guestConsent.status, 200)

    const started = await request(
      '/session/recording/start', 'POST', {}, host,
    )

    check('Start recording', started.status, 201)
    check('Recording active', started.data.status, 'RECORDING')

    const recordingId = started.data.id

    const duplicate = await request(
      '/session/recording/start', 'POST', {}, host,
    )

    check('Reject duplicate recording', duplicate.status, 409)

    const state = await request(
      '/session', 'GET', undefined, guestToken,
    )

    check('Guest sees recording status', state.data.room.status, 'RECORDING')
    check('Recording ID synchronized', state.data.activeRecording.id, recordingId)

    const lateGuest = await request(`/${code}/join`, 'POST', {
      name: 'Late Guest',
    })

    check('Reject joining during recording', lateGuest.status, 409)

    const guestStop = await request(
      '/session/recording/stop', 'POST', {}, guestToken,
    )

    check('Guest cannot use host stop control', guestStop.status, 403)

    const withdrawn = await request(
      '/session/consent', 'POST', { consent: false }, guestToken,
    )

    check('Guest can withdraw consent', withdrawn.status, 200)

    const interrupted = await request(
      '/session', 'GET', undefined, host,
    )

    check('Withdrawal returns room to live', interrupted.data.room.status, 'LIVE')
    check('Active recording cleared', interrupted.data.activeRecording, null)
    check('Host consent reset', interrupted.data.participant.consentedAt, null)

    const history = await request(
      '/session/recordings', 'GET', undefined, host,
    )

    check('Interrupted recording retained', history.data[0].status, 'INTERRUPTED')

    await request(
      '/session/consent', 'POST', { consent: true }, host,
    )

    await request(
      '/session/consent', 'POST', { consent: true }, guestToken,
    )

    const restarted = await request(
      '/session/recording/start', 'POST', {}, host,
    )

    check('Start second recording', restarted.status, 201)

    const stopped = await request(
      '/session/recording/stop', 'POST', {}, host,
    )

    check('Host stops recording', stopped.status, 200)
    check('Recording session completed', stopped.data.status, 'COMPLETED')

    const finalState = await request(
      '/session', 'GET', undefined, host,
    )

    check('Room remains live', finalState.data.room.status, 'LIVE')
    check('No active recording remains', finalState.data.activeRecording, null)
    check('Consent reset after recording', finalState.data.participant.consentedAt, null)

    const finalHistory = await request(
      '/session/recordings', 'GET', undefined, host,
    )

    check('Both recording sessions retained', finalHistory.data.length, 2)

  } finally {
    await request('/session/end', 'POST', {}, host)
  }

  console.log(`\n${passed} recording integration checks passed.`)
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
