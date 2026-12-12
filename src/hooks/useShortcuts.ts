import { useEffect } from 'react'

interface ShortcutOptions {
  active: boolean
  paused: boolean
  onPause: () => void
  onResume: () => void
  onStop: () => void
}

export function useShortcuts({
  active,
  paused,
  onPause,
  onResume,
  onStop,
}: ShortcutOptions) {
  useEffect(() => {
    function handler(event: KeyboardEvent) {
      if (!active || event.repeat) return
      if (!event.altKey || !event.shiftKey) return

      if (event.code === 'KeyP') {
        event.preventDefault()

        if (paused) onResume()
        else onPause()
      }

      if (event.code === 'KeyS') {
        event.preventDefault()
        onStop()
      }
    }

    window.addEventListener('keydown', handler)

    return () => {
      window.removeEventListener('keydown', handler)
    }
  }, [active, paused, onPause, onResume, onStop])
}
