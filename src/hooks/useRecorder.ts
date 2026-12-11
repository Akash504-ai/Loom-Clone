import { useState, useRef, useEffect } from 'react'
import type { RecorderStatus } from '../types/recorder'
import { getMimeType } from '../lib/recorder'

export function useRecorder() {
  const [status, setStatus] = useState<RecorderStatus>('idle')
  const [seconds, setSeconds] = useState(0)
  const [videoUrl, setVideoUrl] = useState('')
  const [extension, setExtension] = useState('webm')
  const [error, setError] = useState('')
  const [starting, setStarting] = useState(false)

  const recorder = useRef<MediaRecorder | null>(null)
  const streams = useRef<MediaStream[]>([])
  const chunks = useRef<Blob[]>([])
  const audioContext = useRef<AudioContext | null>(null)
  const urlRef = useRef('')

  function cleanup() {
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

  function stop() {
    if (recorder.current && recorder.current.state !== 'inactive') {
      recorder.current.stop()
    }
  }

  async function start(microphone: boolean, systemAudio: boolean) {
    setError('')
    setStarting(true)

    try {
      const screen = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 30, max: 60 } },
        audio: systemAudio,
      })

      streams.current.push(screen)

      const audioTracks = [...screen.getAudioTracks()]

      if (microphone) {
        const mic = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
          },
        })

        streams.current.push(mic)
        audioTracks.push(...mic.getAudioTracks())
      }

      const combined = new MediaStream(screen.getVideoTracks())

      if (audioTracks.length > 1) {
        const context = new AudioContext()
        audioContext.current = context

        const destination = context.createMediaStreamDestination()

        audioTracks.forEach(track => {
          const source = context.createMediaStreamSource(
            new MediaStream([track])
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

      chunks.current = []

      const mimeType = getMimeType()
      const instance = new MediaRecorder(combined, {
        ...(mimeType ? { mimeType } : {}),
        videoBitsPerSecond: 4000000,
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

        if (urlRef.current) URL.revokeObjectURL(urlRef.current)

        urlRef.current = URL.createObjectURL(blob)

        setVideoUrl(urlRef.current)
        setExtension(type.includes('mp4') ? 'mp4' : 'webm')
        setStatus('stopped')

        cleanup()
        chunks.current = []
      }

      instance.onerror = () => {
        setError('Recording failed.')
        stop()
      }

      screen.getVideoTracks()[0].addEventListener('ended', stop)

      instance.start(1000)

      if (urlRef.current) {
        URL.revokeObjectURL(urlRef.current)
        urlRef.current = ''
      }

      setVideoUrl('')
      setSeconds(0)
      setStatus('recording')
    } catch (err) {
      cleanup()
      setError(err instanceof Error ? err.message : 'Unable to record.')
    } finally {
      setStarting(false)
    }
  }

  function pause() {
    if (recorder.current?.state === 'recording') {
      recorder.current.pause()
      setStatus('paused')
    }
  }

  function resume() {
    if (recorder.current?.state === 'paused') {
      recorder.current.resume()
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
    videoUrl,
    extension,
    error,
    starting,
    start,
    stop,
    pause,
    resume,
    reset,
  }
}
