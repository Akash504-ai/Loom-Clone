import { useEffect, useState } from 'react'

export function useSessionTimer(endsAt: string) {
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now())
    }, 1000)

    return () => window.clearInterval(timer)
  }, [])

  const remaining = Math.max(
    0,
    Math.floor((new Date(endsAt).getTime() - now) / 1000),
  )

  const hours = Math.floor(remaining / 3600)
  const minutes = Math.floor((remaining % 3600) / 60)
  const seconds = remaining % 60

  return {
    remaining,
    expired: remaining === 0,
    formatted: [hours, minutes, seconds]
      .map(value => String(value).padStart(2, '0'))
      .join(':'),
  }
}
