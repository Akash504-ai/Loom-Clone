import { useEffect, useRef } from 'react'

export default function Countdown({ seconds }: { seconds: number }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    ref.current?.animate(
      [
        { transform: 'scale(0.7)', opacity: 0.3 },
        { transform: 'scale(1)', opacity: 1 },
      ],
      { duration: 300, easing: 'ease-out' },
    )
  }, [seconds])

  return (
    <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950">
      <p className="mb-6 text-sm text-zinc-400">
        Recording starts in
      </p>

      <div ref={ref} className="font-mono text-8xl font-bold text-white">
        {seconds}
      </div>

      <p className="mt-6 text-sm text-zinc-500">
        Get ready...
      </p>
    </div>
  )
}
