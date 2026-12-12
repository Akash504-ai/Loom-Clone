import { useState, useEffect } from 'react'

export function useDevices() {
  const [microphones, setMicrophones] = useState<MediaDeviceInfo[]>([])
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([])

  async function refresh() {
    const devices = await navigator.mediaDevices.enumerateDevices()

    setMicrophones(devices.filter(d => d.kind === 'audioinput'))
    setCameras(devices.filter(d => d.kind === 'videoinput'))
  }

  async function requestPermissions() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: true,
      })

      stream.getTracks().forEach(track => track.stop())
    } finally {
      await refresh()
    }
  }

  useEffect(() => {
    let cancelled = false

    function loadDevices() {
      void navigator.mediaDevices.enumerateDevices()
        .then(devices => {
          if (cancelled) return

          setMicrophones(devices.filter(d => d.kind === 'audioinput'))
          setCameras(devices.filter(d => d.kind === 'videoinput'))
        })
        .catch(console.error)
    }

    loadDevices()

    navigator.mediaDevices.addEventListener('devicechange', loadDevices)

    return () => {
      cancelled = true
      navigator.mediaDevices.removeEventListener('devicechange', loadDevices)
    }
  }, [])

  return { microphones, cameras, refresh, requestPermissions }
}
