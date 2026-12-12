import type { Socket } from 'socket.io-client'
import type { PeerSignal } from '../../types/podcast'

interface PeerConnection {
  pc: RTCPeerConnection
  polite: boolean
  makingOffer: boolean
  ignoreOffer: boolean
  settingRemoteAnswer: boolean
  pendingCandidates: RTCIceCandidateInit[]
  remoteStream: MediaStream
  queue: Promise<void>
}

export class WebRTCMesh {
  private connections = new Map<string, PeerConnection>()
  private localStream: MediaStream | null = null
  private destroyed = false

  private socket: Socket
  private participantId: string
  private iceServers: RTCIceServer[]
  private onStream: (id: string, stream: MediaStream | null) => void
  private onState: (id: string, state: RTCPeerConnectionState) => void
  private onError: (message: string) => void

  constructor(
    socket: Socket,
    participantId: string,
    iceServers: RTCIceServer[],
    onStream: (id: string, stream: MediaStream | null) => void,
    onState: (id: string, state: RTCPeerConnectionState) => void,
    onError: (message: string) => void,
  ) {
    this.socket = socket
    this.participantId = participantId
    this.iceServers = iceServers
    this.onStream = onStream
    this.onState = onState
    this.onError = onError

    socket.on('peer:signal', this.handleSignal)
  }

  private async send(targetId: string, payload: object) {
    if (this.destroyed || !this.socket.connected) return

    const result = await this.socket
      .timeout(5000)
      .emitWithAck('peer:signal', {
        targetId,
        ...payload,
      })

    if (!result.ok) {
      throw new Error(result.error || 'Signaling failed')
    }
  }

  private createPeer(id: string) {
    const existing = this.connections.get(id)

    if (existing) return existing

    const pc = new RTCPeerConnection({
      iceServers: this.iceServers,
      bundlePolicy: 'max-bundle',
    })

    const peer: PeerConnection = {
      pc,
      polite: this.participantId.localeCompare(id) > 0,
      makingOffer: false,
      ignoreOffer: false,
      settingRemoteAnswer: false,
      pendingCandidates: [],
      remoteStream: new MediaStream(),
      queue: Promise.resolve(),
    }

    this.connections.set(id, peer)

    pc.addTransceiver('audio', { direction: 'sendrecv' })
    pc.addTransceiver('video', { direction: 'sendrecv' })

    pc.ontrack = event => {
      if (!peer.remoteStream.getTrackById(event.track.id)) {
        peer.remoteStream.addTrack(event.track)
      }

      this.onStream(id, peer.remoteStream)
    }

    pc.onicecandidate = event => {
      if (!event.candidate) return

      void this.send(id, {
        candidate: event.candidate.toJSON(),
      }).catch(error => this.onError(error.message))
    }

    pc.onconnectionstatechange = () => {
      this.onState(id, pc.connectionState)

      if (pc.connectionState === 'failed') {
        pc.restartIce()
      }
    }

    pc.onnegotiationneeded = async () => {
      try {
        peer.makingOffer = true

        await pc.setLocalDescription()

        if (pc.localDescription) {
          await this.send(id, {
            description: pc.localDescription.toJSON(),
          })
        }
      } catch (error) {
        if (!this.destroyed) {
          this.onError(String(error))
        }
      } finally {
        peer.makingOffer = false
      }
    }

    void this.attachTracks(peer).catch(
      error => this.onError(String(error)),
    )

    return peer
  }

  private async attachTracks(peer: PeerConnection) {
    for (const transceiver of peer.pc.getTransceivers()) {
      const kind = transceiver.receiver.track.kind

      const track = this.localStream
        ?.getTracks()
        .find(item => item.kind === kind) || null

      await transceiver.sender.replaceTrack(track)
    }
  }

  async setLocalStream(stream: MediaStream | null) {
    this.localStream = stream

    await Promise.all(
      [...this.connections.values()].map(
        peer => this.attachTracks(peer),
      ),
    )
  }

  updatePeers(ids: string[]) {
    if (this.destroyed) return

    const active = new Set(
      ids.filter(id => id !== this.participantId),
    )

    for (const id of this.connections.keys()) {
      if (!active.has(id)) {
        this.removePeer(id)
      }
    }

    for (const id of active) {
      this.createPeer(id)
    }
  }

  private handleSignal = (signal: PeerSignal) => {
    if (this.destroyed || signal.fromId === this.participantId) return

    const peer = this.createPeer(signal.fromId)

    peer.queue = peer.queue
      .then(() => this.processSignal(peer, signal))
      .catch(error => {
        if (!this.destroyed) {
          this.onError(String(error))
        }
      })
  }

  private async processSignal(
    peer: PeerConnection,
    signal: PeerSignal,
  ) {
    const { pc } = peer

    if (pc.signalingState === 'closed') return

    if (signal.description) {
      const description = signal.description

      const readyForOffer =
        !peer.makingOffer &&
        (
          pc.signalingState === 'stable' ||
          peer.settingRemoteAnswer
        )

      const collision =
        description.type === 'offer' &&
        !readyForOffer

      peer.ignoreOffer = !peer.polite && collision

      if (peer.ignoreOffer) {
        peer.pendingCandidates = []
        return
      }

      peer.settingRemoteAnswer = description.type === 'answer'

      try {
        await pc.setRemoteDescription(description)
      } finally {
        peer.settingRemoteAnswer = false
      }

      for (const candidate of peer.pendingCandidates) {
        await pc.addIceCandidate(candidate).catch(() => {})
      }

      peer.pendingCandidates = []

      if (description.type === 'offer') {
        await pc.setLocalDescription()

        if (pc.localDescription) {
          await this.send(signal.fromId, {
            description: pc.localDescription.toJSON(),
          })
        }
      }
    }

    if (signal.candidate) {
      if (peer.ignoreOffer) return

      if (!pc.remoteDescription) {
        peer.pendingCandidates.push(signal.candidate)
        return
      }

      await pc.addIceCandidate(signal.candidate)
    }
  }

  removePeer(id: string) {
    const peer = this.connections.get(id)

    if (!peer) return

    peer.pc.ontrack = null
    peer.pc.onicecandidate = null
    peer.pc.onnegotiationneeded = null
    peer.pc.onconnectionstatechange = null

    peer.pc.close()

    this.connections.delete(id)

    this.onStream(id, null)
    this.onState(id, 'closed')
  }

  destroy() {
    this.destroyed = true

    this.socket.off('peer:signal', this.handleSignal)

    for (const id of this.connections.keys()) {
      this.removePeer(id)
    }
  }
}
