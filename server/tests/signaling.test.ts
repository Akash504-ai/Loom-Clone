import assert from 'node:assert/strict'
import { io, type Socket } from 'socket.io-client'

const origin = 'http://localhost:4000'
const base = `${origin}/api/rooms`

const sockets: Socket[] = []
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
    ...(body !== undefined ? {
      body: JSON.stringify(body),
    } : {}),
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

function waitEvent<T = unknown>(socket: Socket, event: string) {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(event, handler)
      reject(new Error(`Timeout waiting for ${event}`))
    }, 10000)

    function handler(data: T) {
      clearTimeout(timer)
      resolve(data)
    }

    socket.once(event, handler)
  })
}

async function connect(token: string) {
  const socket = io(origin, {
    auth: { token },
    transports: ['websocket'],
    autoConnect: false,
    reconnection: false,
    timeout: 5000,
  })

  sockets.push(socket)

  const ready = waitEvent(socket, 'session:ready')

  socket.connect()

  await ready

  return socket
}

async function emit(socket: Socket, event: string, payload: unknown) {
  return socket.timeout(5000).emitWithAck(event, payload)
}

async function main() {
  const invalid = io(origin, {
    auth: { token: 'invalid-token' },
    autoConnect: false,
    reconnection: false,
    transports: ['websocket'],
  })

  sockets.push(invalid)

  const rejected = waitEvent(invalid, 'connect_error')
  invalid.connect()

  const authError = await rejected

  check('Reject invalid socket token', Boolean(authError), true)

  const created = await request('', 'POST', {
    title: 'Signaling Integration Test',
    hostName: 'Host',
    durationMinutes: 60,
    maxParticipants: 4,
    waitingRoom: true,
  })

  check('Create test room', created.status, 201)

  const hostToken = created.data.token
  const hostId = created.data.participant.id
  const code = created.data.room.code

  try {
    const guest = await request(`/${code}/join`, 'POST', {
      name: 'Guest',
    })

    const guestToken = guest.data.token
    const guestId = guest.data.participant.id

    const hostSocket = await connect(hostToken)
    const guestSocket = await connect(guestToken)

    check('Host socket authenticated', hostSocket.connected, true)
    check('Guest socket authenticated', guestSocket.connected, true)

    const denied = await emit(guestSocket, 'peer:signal', {
      targetId: hostId,
      description: {
        type: 'offer',
        sdp: 'test-offer',
      },
    })

    check('Waiting guest cannot signal', denied.ok, false)

    const admitted = await request(
      '/session/participant',
      'POST',
      { participantId: guestId, action: 'admit' },
      hostToken,
    )

    check('Admit guest', admitted.status, 200)

    const started = await request(
      '/session/start',
      'POST',
      {},
      hostToken,
    )

    check('Start studio', started.status, 200)

    await emit(hostSocket, 'room:refresh', {})

    const offerEvent = waitEvent<{ fromId: string; candidate: { candidate: string } }>(guestSocket, 'peer:signal')

    const offer = await emit(hostSocket, 'peer:signal', {
      targetId: guestId,
      description: {
        type: 'offer',
        sdp: 'test-offer',
      },
    })

    check('Relay WebRTC offer', offer.ok, true)

    const receivedOffer = await offerEvent

    check('Offer sender identity', receivedOffer.fromId, hostId)

    const answerEvent = waitEvent<{ fromId: string }>(hostSocket, 'peer:signal')

    const answer = await emit(guestSocket, 'peer:signal', {
      targetId: hostId,
      description: {
        type: 'answer',
        sdp: 'test-answer',
      },
    })

    check('Relay WebRTC answer', answer.ok, true)

    const receivedAnswer = await answerEvent

    check('Answer sender identity', receivedAnswer.fromId, guestId)

    const candidateEvent = waitEvent<{ fromId: string; candidate: { candidate: string } }>(guestSocket, 'peer:signal')

    const candidate = await emit(hostSocket, 'peer:signal', {
      targetId: guestId,
      candidate: {
        candidate: 'test-ice-candidate',
        sdpMid: '0',
        sdpMLineIndex: 0,
      },
    })

    check('Relay ICE candidate', candidate.ok, true)

    const receivedCandidate = await candidateEvent

    check(
      'ICE candidate received',
      receivedCandidate.candidate.candidate,
      'test-ice-candidate',
    )

    const mediaEvent = waitEvent<{ media: { microphone: boolean } }>(hostSocket, 'media:state')

    const media = await emit(guestSocket, 'media:state', {
      microphone: true,
      camera: false,
      screen: false,
    })

    check('Update media state', media.ok, true)

    const receivedMedia = await mediaEvent

    check('Broadcast microphone state', receivedMedia.media.microphone, true)

    const chatEvent = waitEvent<{ message: string }>(hostSocket, 'chat:message')

    const chat = await emit(guestSocket, 'chat:send', {
      message: 'Hello from Recly',
    })

    check('Send chat message', chat.ok, true)

    const receivedChat = await chatEvent

    check('Receive chat message', receivedChat.message, 'Hello from Recly')

    const malformed = await emit(hostSocket, 'peer:signal', {
      targetId: 'invalid',
    })

    check('Reject malformed signal', malformed.ok, false)

    const closedEvent = waitEvent(guestSocket, 'room:closed')

    await request(
      '/session/participant',
      'POST',
      { participantId: guestId, action: 'remove' },
      hostToken,
    )

    await closedEvent

    check('Removed guest socket revoked', true, true)

    const hostClosed = waitEvent(hostSocket, 'room:closed')

    await request('/session/end', 'POST', {}, hostToken)

    await hostClosed

    check('Completed room closes host socket', true, true)
  } finally {
    await request('/session/end', 'POST', {}, hostToken)
  }

  console.log(`\n${passed} signaling checks passed.`)
}

main()
  .catch(error => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => {
    for (const socket of sockets) {
      socket.disconnect()
    }
  })
