import { useState, useRef, useEffect } from 'react'
import type { RecorderStatus, RecordingOptions } from '../types/recorder'
import { getMimeType } from '../lib/recorder'
import { composeVideo } from '../lib/compositor'
import { saveRecording } from '../lib/library'

export function useRecorder() {
  const [status, setStatus] = useState<RecorderStatus>('idle')
  const [seconds, setSeconds] = useState(0)
  const [countdown, setCountdown] = useState(0)
  const [videoUrl, setVideoUrl] = useState('')
  const [extension, setExtension] = useState('webm')
  const [error, setError] = useState('')
  const [starting, setStarting] = useState(false)
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle')
  const [saveError, setSaveError] = useState('')

  const recordedBlob = useRef<Blob | null>(null)
  const durationRef = useRef(0)
  const startedAt = useRef(0)
  const [preview, setPreview] = useState<MediaStream | null>(null)

  const recorder = useRef<MediaRecorder | null>(null)
  const streams = useRef<MediaStream[]>([])
  const chunks = useRef<Blob[]>([])
  const audioContext = useRef<AudioContext | null>(null)
  const compositorCleanup = useRef<(() => void) | null>(null)
  const urlRef = useRef('')

  function cleanup() {
    compositorCleanup.current?.()
    compositorCleanup.current = null

    streams.current.forEach(stream => {
      stream.getTracks().forEach(track => track.stop())
    })

    streams.current = []

    if (audioContext.current) {
      void audioContext.current.close()
      audioContext.current = null
    }
  }

  useEffect(() => {
    if (status !== 'recording') return

    const timer = window.setInterval(() => {
      setSeconds(value => value + 1)
    }, 1000)

    return () => window.clearInterval(timer)
  }, [status])

  useEffect(() => {
    return () => {
      if (recorder.current && recorder.current.state !== 'inactive') {
        recorder.current.onstop = null
        recorder.current.stop()
      }

      cleanup()

      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    }
  }, [])

  async function persistRecording(blob: Blob, duration: number) {
    setSaveStatus('saving')
    setSaveError('')

    try {
      await saveRecording(blob, duration)
      setSaveStatus('saved')
    } catch (err) {
      setSaveStatus('failed')
      setSaveError(
        err instanceof Error ? err.message : 'Unable to save recording.',
      )
    }
  }

  function retrySave() {
    if (recordedBlob.current && saveStatus === 'failed') {
      void persistRecording(
        recordedBlob.current,
        Math.round(durationRef.current / 1000),
      )
    }
  }

  function stop() {
    if (recorder.current && recorder.current.state !== 'inactive') {
      if (recorder.current.state === 'recording') {
        durationRef.current += performance.now() - startedAt.current
      }

      recorder.current.stop()
    }
  }

  async function start(options: RecordingOptions) {
    setError('')
    setStarting(true)
    setSaveStatus('idle')
    setSaveError('')
    recordedBlob.current = null
    durationRef.current = 0

    try {
      const screen = await navigator.mediaDevices.getDisplayMedia({
        video: {
          frameRate: { ideal: options.frameRate },
        },
        audio: options.systemAudio,
      })

      streams.current.push(screen)

      const audioTracks = [...screen.getAudioTracks()]

      if (options.microphone) {
        const mic = await navigator.mediaDevices.getUserMedia({
          audio: {
            ...(options.microphoneId
              ? { deviceId: { exact: options.microphoneId } }
              : {}),
            echoCancellation: true,
            noiseSuppression: true,
          },
        })

        streams.current.push(mic)
        audioTracks.push(...mic.getAudioTracks())
      }

      let camera: MediaStream | null = null

      if (options.webcam) {
        camera = await navigator.mediaDevices.getUserMedia({
          video: {
            ...(options.cameraId
              ? { deviceId: { exact: options.cameraId } }
              : {}),
            width: { ideal: 640 },
            height: { ideal: 480 },
          },
          audio: false,
        })

        streams.current.push(camera)
      }

      const compositor = await composeVideo(
        screen,
        camera,
        options.quality,
        options.frameRate,
      )

      compositorCleanup.current = compositor.cleanup

      const combined = new MediaStream(
        compositor.stream.getVideoTracks(),
      )

      if (audioTracks.length > 1) {
        const context = new AudioContext()
        audioContext.current = context

        const destination = context.createMediaStreamDestination()

        audioTracks.forEach(track => {
          const source = context.createMediaStreamSource(
            new MediaStream([track]),
          )

          source.connect(destination)
        })

        await context.resume()

        destination.stream.getAudioTracks().forEach(track => {
          combined.addTrack(track)
        })

        streams.current.push(destination.stream)
      } else if (audioTracks.length === 1) {
        combined.addTrack(audioTracks[0])
      }

      if (screen.getVideoTracks()[0].readyState === 'ended') {
        throw new Error('Screen sharing was stopped.')
      }

      chunks.current = []

      const mimeType = getMimeType()

      const instance = new MediaRecorder(combined, {
        ...(mimeType ? { mimeType } : {}),
        videoBitsPerSecond:
          options.quality === '1080p' ? 6000000 : 3000000,
      })

      recorder.current = instance

      instance.ondataavailable = event => {
        if (event.data.size > 0) {
          chunks.current.push(event.data)
        }
      }

      instance.onstop = () => {
        const type = instance.mimeType || 'video/webm'
        const blob = new Blob(chunks.current, { type })

        recordedBlob.current = blob

        if (blob.size > 0) {
          void persistRecording(
            blob,
            Math.round(durationRef.current / 1000),
          )
        } else {
          setSaveStatus('failed')
          setSaveError('The recording is empty.')
        }

        if (urlRef.current) URL.revokeObjectURL(urlRef.current)

        urlRef.current = URL.createObjectURL(blob)

        setVideoUrl(urlRef.current)
        setExtension(type.includes('mp4') ? 'mp4' : 'webm')
        setStatus('stopped')
        setPreview(null)

        cleanup()
        chunks.current = []
      }

      instance.onerror = () => {
        setError('Recording failed.')
        stop()
      }

      screen.getVideoTracks()[0].addEventListener('ended', stop)

      const delay = Math.max(0, Math.min(10, options.countdown ?? 3))

      if (delay > 0) {
        setStatus('countdown')

        for (let remaining = delay; remaining > 0; remaining--) {
          setCountdown(remaining)

          await new Promise<void>(resolve => {
            window.setTimeout(resolve, 1000)
          })

          if (screen.getVideoTracks()[0].readyState === 'ended') {
            throw new Error('Screen sharing was stopped.')
          }
        }

        setCountdown(0)
      }

      instance.start(1000)
      startedAt.current = performance.now()

      if (urlRef.current) {
        URL.revokeObjectURL(urlRef.current)
        urlRef.current = ''
      }

      setVideoUrl('')
      setSeconds(0)
      setPreview(combined)
      setStatus('recording')
    } catch (err) {
      cleanup()
      setPreview(null)
      setCountdown(0)
      setStatus("idle")
      setError(err instanceof Error ? err.message : 'Unable to record.')
    } finally {
      setStarting(false)
    }
  }

  function pause() {
    if (recorder.current?.state === 'recording') {
      durationRef.current += performance.now() - startedAt.current
      recorder.current.pause()
      setStatus('paused')
    }
  }

  function resume() {
    if (recorder.current?.state === 'paused') {
      recorder.current.resume()
      startedAt.current = performance.now()
      setStatus('recording')
    }
  }

  function reset() {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)

    urlRef.current = ''
    setVideoUrl('')
    setSeconds(0)
    setError('')
    setStatus('idle')
  }

  return {
    status,
    seconds,
    countdown,
    videoUrl,
    extension,
    error,
    starting,
    saveStatus,
    saveError,
    retrySave,
    preview,
    start,
    stop,
    pause,
    resume,
    reset,
  }
}
