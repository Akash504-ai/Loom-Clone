import { useEffect, useRef, useState } from 'react'
import type { Socket } from 'socket.io-client'
import type { Peer } from '../../types/podcast'
import { WebRTCMesh } from '../../lib/podcast/webrtc'

interface Options {
  socket: Socket | null
  participantId: string
  iceServers: RTCIceServer[]
  localStream: MediaStream | null
  peers: Peer[]
  enabled: boolean
}

export function useWebRTC({
  socket,
  participantId,
  iceServers,
  localStream,
  peers,
  enabled,
}: Options) {
  const meshRef = useRef<WebRTCMesh | null>(null)

  const [remoteStreams, setRemoteStreams] = useState<
    Record<string, MediaStream>
  >({})

  const [connectionStates, setConnectionStates] = useState<
    Record<string, RTCPeerConnectionState>
  >({})

  const [error, setError] = useState('')

  useEffect(() => {
    if (!socket || !enabled || !iceServers.length) return

    const mesh = new WebRTCMesh(
      socket,
      participantId,
      iceServers,

      (id, stream) => {
        setRemoteStreams(previous => {
          const next = { ...previous }

          if (stream) {
            next[id] = stream
          } else {
            delete next[id]
          }

          return next
        })
      },

      (id, state) => {
        setConnectionStates(previous => ({
          ...previous,
          [id]: state,
        }))
      },

      setError,
    )

    meshRef.current = mesh

    return () => {
      mesh.destroy()
      meshRef.current = null
    }
  }, [socket, participantId, iceServers, enabled])

  useEffect(() => {
    void meshRef.current
      ?.setLocalStream(localStream)
      .catch(error => setError(String(error)))
  }, [localStream, socket, enabled, iceServers])

  useEffect(() => {
    meshRef.current?.updatePeers(
      peers.map(peer => peer.participantId),
    )
  }, [peers, socket, enabled, iceServers])

  return {
    remoteStreams,
    connectionStates,
    error,
  }
}
