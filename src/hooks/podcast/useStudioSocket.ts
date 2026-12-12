import { useEffect, useState, useRef, useCallback } from 'react'
import { io, type Socket } from 'socket.io-client'
import { PODCAST_API_URL } from '../../lib/podcast/api'
import type {
  RoomState,
  Peer,
  ChatMessage,
  StudioAccess,
  MediaState,
} from '../../types/podcast'

export function useStudioSocket(token: string) {
  const socketRef = useRef<Socket | null>(null)

  const [socket, setSocket] = useState<Socket | null>(null)
  const [connected, setConnected] = useState(false)
  const [roomState, setRoomState] = useState<RoomState | null>(null)
  const [peers, setPeers] = useState<Peer[]>([])
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [error, setError] = useState('')
  const [closed, setClosed] = useState(false)

  const [access, setAccess] = useState<StudioAccess>({
    allowed: false,
    waiting: false,
  })

  useEffect(() => {
    const connection = io(PODCAST_API_URL, {
      auth: { token },
      autoConnect: false,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
      timeout: 10000,
    })

    socketRef.current = connection

    connection.on('connect', () => {
      setSocket(connection)
      setConnected(true)
      setError('')
      setClosed(false)
    })

    connection.on('disconnect', () => {
      setConnected(false)
      setPeers([])
      setAccess({ allowed: false, waiting: false })
    })

    connection.on('connect_error', error => {
      setError(error.message)
    })

    connection.on('room:state', setRoomState)
    connection.on('studio:access', setAccess)
    connection.on('studio:peers', setPeers)

    connection.on('peer:left', ({ participantId }) => {
      setPeers(previous => previous.filter(
        peer => peer.participantId !== participantId,
      ))
    })

    connection.on('media:state', (
      { participantId, media }: {
        participantId: string
        media: MediaState
      },
    ) => {
      setPeers(previous => previous.map(peer =>
        peer.participantId === participantId
          ? { ...peer, media }
          : peer,
      ))
    })

    connection.on('chat:message', (message: ChatMessage) => {
      setMessages(previous => [
        ...previous.slice(-499),
        message,
      ])
    })

    connection.on('room:closed', ({ message }) => {
      setClosed(true)
      setError(message)
      setAccess({ allowed: false, waiting: false })
      connection.disconnect()
    })

    connection.on('session:replaced', () => {
      setClosed(true)
      setError('This session was opened in another tab.')
      setAccess({ allowed: false, waiting: false })
      setPeers([])
      connection.disconnect()
    })

    connection.connect()

    return () => {
      connection.removeAllListeners()
      connection.disconnect()
      socketRef.current = null
    }
  }, [token])

  const emit = useCallback(async (
    event: string,
    payload: unknown,
  ) => {
    const connection = socketRef.current

    if (!connection?.connected) {
      throw new Error('Studio is disconnected')
    }

    const response = await connection
      .timeout(5000)
      .emitWithAck(event, payload)

    if (!response.ok) {
      throw new Error(response.error || 'Request failed')
    }

    return response.data
  }, [])

  const refresh = useCallback(
    () => emit('room:refresh', {}),
    [emit],
  )

  const sendMessage = useCallback(
    (message: string) => emit('chat:send', { message }),
    [emit],
  )

  const updateMedia = useCallback(
    (media: MediaState) => emit('media:state', media),
    [emit],
  )

  return {
    socket,
    connected,
    roomState,
    peers,
    messages,
    access,
    error,
    closed,
    refresh,
    sendMessage,
    updateMedia,
  }
}
