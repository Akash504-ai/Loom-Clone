import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'

export function useEditorPlayback(
  startMs: number,
  endMs: number,
) {
  const [position, setPosition] = useState(startMs)
  const [playing, setPlaying] = useState(false)

  const positionRef = useRef(startMs)

  const seek = useCallback((value: number) => {
    const next = Math.max(
      startMs,
      Math.min(endMs, value),
    )

    positionRef.current = next
    setPosition(next)
  }, [startMs, endMs])

  const toggle = useCallback(() => {
    if (playing) {
      setPlaying(false)
      return
    }

    if (endMs <= startMs) return

    if (
      positionRef.current >= endMs ||
      positionRef.current < startMs
    ) {
      seek(startMs)
    }

    setPlaying(true)
  }, [playing, startMs, endMs, seek])

  useEffect(() => {
    if (!playing) return

    let frame = 0
    const initialTime = performance.now()
    const initialPosition = positionRef.current

    function tick(now: number) {
      const next = Math.min(
        endMs,
        initialPosition + now - initialTime,
      )

      positionRef.current = next
      setPosition(next)

      if (next >= endMs) {
        setPlaying(false)
        return
      }

      frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)

    return () => cancelAnimationFrame(frame)
  }, [playing, endMs])

  return {
    position,
    playing,
    seek,
    toggle,
    pause: () => setPlaying(false),
  }
}
