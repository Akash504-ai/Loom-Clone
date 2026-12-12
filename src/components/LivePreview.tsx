import { useEffect, useRef } from 'react'

export default function LivePreview({
  stream,
}: {
  stream: MediaStream
}) {
  const ref = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const video = ref.current

    if (video) {
      video.srcObject = stream
      void video.play().catch(console.error)
    }

    return () => {
      if (video) video.srcObject = null
    }
  }, [stream])

  return (
    <video
      ref={ref}
      autoPlay
      muted
      playsInline
      className="w-full max-h-[400px] rounded-xl bg-black object-contain"
    />
  )
}
