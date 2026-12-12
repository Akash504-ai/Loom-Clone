import { useEffect, useState } from 'react'

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{
    outcome: 'accepted' | 'dismissed'
    platform: string
  }>
}

export function useInstallApp() {
  const [promptEvent, setPromptEvent] =
    useState<InstallPromptEvent | null>(null)

  const [installed, setInstalled] = useState(
    () => window.matchMedia('(display-mode: standalone)').matches,
  )

  useEffect(() => {
    function handlePrompt(event: Event) {
      event.preventDefault()
      setPromptEvent(event as InstallPromptEvent)
    }

    function handleInstalled() {
      setInstalled(true)
      setPromptEvent(null)
    }

    window.addEventListener('beforeinstallprompt', handlePrompt)
    window.addEventListener('appinstalled', handleInstalled)

    return () => {
      window.removeEventListener('beforeinstallprompt', handlePrompt)
      window.removeEventListener('appinstalled', handleInstalled)
    }
  }, [])

  async function install() {
    if (!promptEvent) return

    try {
      await promptEvent.prompt()

      const choice = await promptEvent.userChoice

      if (choice.outcome === 'accepted') {
        setInstalled(true)
      }
    } finally {
      setPromptEvent(null)
    }
  }

  return {
    canInstall: Boolean(promptEvent) && !installed,
    installed,
    install,
  }
}
