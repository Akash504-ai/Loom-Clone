import { useCallback, useEffect, useRef, useState } from 'react'

export function useStudioMedia() {
  const streamRef = useRef<MediaStream | null>(null)
  const generation = useRef(0)

  const [stream, setStream] = useState<MediaStream | null>(null)
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([])
  const [microphone, setMicrophone] = useState(false)
  const [camera, setCamera] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices) return

    setDevices(await navigator.mediaDevices.enumerateDevices())
  }, [])

  const stop = useCallback(() => {
    generation.current++
    streamRef.current?.getTracks().forEach(track => track.stop())
    streamRef.current = null
    setStream(null)
    setMicrophone(false)
    setCamera(false)
    setLoading(false)
  }, [])

  const initialize = useCallback(async (
    microphoneId?: string,
    cameraId?: string,
    audio = true,
    video = true,
  ) => {
    const current = ++generation.current

    setLoading(true)
    setError('')

    try {
      if (!navigator.mediaDevices) {
        throw new Error('Camera and microphone require HTTPS or localhost')
      }

      const next = await navigator.mediaDevices.getUserMedia({
        audio: audio ? {
          ...(microphoneId ? {
            deviceId: { exact: microphoneId },
          } : {}),
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        } : false,

        video: video ? {
          ...(cameraId ? {
            deviceId: { exact: cameraId },
          } : {}),
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30, max: 30 },
        } : false,
      })

      if (current !== generation.current) {
        next.getTracks().forEach(track => track.stop())
        return
      }

      streamRef.current?.getTracks().forEach(track => track.stop())
      streamRef.current = next

      setStream(next)
      setMicrophone(next.getAudioTracks().length > 0)
      setCamera(next.getVideoTracks().length > 0)

      await refreshDevices()
    } catch (error) {
      if (current !== generation.current) return

      setError(error instanceof Error
        ? error.message
        : 'Could not access media devices')
    } finally {
      if (current === generation.current) {
        setLoading(false)
      }
    }
  }, [refreshDevices])

  const toggleMicrophone = useCallback(() => {
    const tracks = streamRef.current?.getAudioTracks() || []

    if (!tracks.length) return

    const enabled = !tracks[0].enabled

    tracks.forEach(track => {
      track.enabled = enabled
    })

    setMicrophone(enabled)
  }, [])

  const toggleCamera = useCallback(() => {
    const tracks = streamRef.current?.getVideoTracks() || []

    if (!tracks.length) return

    const enabled = !tracks[0].enabled

    tracks.forEach(track => {
      track.enabled = enabled
    })

    setCamera(enabled)
  }, [])

  useEffect(() => {
    let active = true
    const generationRef = generation
    const mediaStreamRef = streamRef
    const mediaDevices = navigator.mediaDevices

    function updateDevices() {
      if (!mediaDevices) return

      void mediaDevices.enumerateDevices()
        .then(nextDevices => {
          if (active) {
            setDevices(nextDevices)
          }
        })
        .catch(() => {})
    }

    updateDevices()

    mediaDevices?.addEventListener(
      'devicechange',
      updateDevices,
    )

    return () => {
      active = false

      mediaDevices?.removeEventListener(
        'devicechange',
        updateDevices,
      )

      generationRef.current++

      mediaStreamRef.current?.getTracks().forEach(
        track => track.stop(),
      )

      mediaStreamRef.current = null
    }
  }, [])

  return {
    stream,
    microphone,
    camera,
    devices,
    error,
    loading,
    initialize,
    toggleMicrophone,
    toggleCamera,
    stop,
  }
}
