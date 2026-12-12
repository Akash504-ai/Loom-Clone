import { useEffect, useState } from 'react'
import {
  Download,
  CheckCircle2,
  AlertCircle,
  WifiOff,
  Monitor,
  Loader2,
  ShieldCheck,
  HardDrive,
} from 'lucide-react'

import { useInstallApp } from '../../hooks/useInstallApp'
import { useOnlineStatus } from '../../hooks/useOnlineStatus'
import { getBrowserCapabilities } from '../../lib/capabilities'
import {
  isOfflineEngineReady,
  prepareOfflineEngine,
} from '../../lib/offlineEngine'

export default function PWASettings() {
  const { canInstall, installed, install } = useInstallApp()
  const online = useOnlineStatus()

  const [ready, setReady] = useState(false)
  const [preparing, setPreparing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')
  const [persistent, setPersistent] = useState(false)
  const [storageMessage, setStorageMessage] = useState('')

  const capabilities = getBrowserCapabilities()

  useEffect(() => {
    void isOfflineEngineReady()
      .then(setReady)
      .catch(() => {})

    if (navigator.storage?.persisted) {
      void navigator.storage.persisted()
        .then(setPersistent)
        .catch(() => {})
    }
  }, [])

  async function prepare() {
    setPreparing(true)
    setProgress(0)
    setError('')

    try {
      await prepareOfflineEngine(setProgress)
      setReady(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setPreparing(false)
    }
  }

  async function protectStorage() {
    try {
      const granted = await navigator.storage.persist()

      setPersistent(granted)

      setStorageMessage(
        granted
          ? 'Persistent storage enabled.'
          : 'The browser did not grant persistent storage.',
      )
    } catch {
      setStorageMessage('Persistent storage is unavailable.')
    }
  }

  const checks = [
    ['Secure connection', capabilities.secureContext],
    ['Screen capture', capabilities.screenRecording],
    ['MediaRecorder', capabilities.mediaRecorder],
    ['Camera and microphone API', capabilities.microphone],
    ['Local recording database', capabilities.indexedDB],
    ['WebAssembly video engine', capabilities.webAssembly],
    ['Service worker API', capabilities.serviceWorker],
    ['Offline cache API', capabilities.offlineCache],
  ] as const

  return (
    <div className="space-y-6">
      <section className="recly-panel space-y-4 p-6">
        <div className="flex items-center gap-3">
          <Monitor size={20} className="recly-muted" />
          <h2 className="font-medium">Install Recly</h2>
        </div>

        <p className="recly-muted text-sm leading-relaxed">
          Open Recly in its own window directly from your desktop.
          No separate desktop application is required.
        </p>

        {installed ? (
          <p className="flex items-center gap-2 text-sm text-emerald-500">
            <CheckCircle2 size={17} />
            Recly is installed
          </p>
        ) : canInstall ? (
          <button
            onClick={() => void install()}
            className="recly-primary flex items-center gap-2 px-4 py-3 text-sm"
          >
            <Download size={17} />
            Install Recly
          </button>
        ) : (
          <p className="recly-muted text-xs">
            Use the install option in your browser menu when available.
          </p>
        )}
      </section>

      <section className="recly-panel space-y-4 p-6">
        <div className="flex items-center gap-3">
          <WifiOff size={20} className="recly-muted" />
          <h2 className="font-medium">Offline video editing</h2>
        </div>

        <p className="recly-muted text-sm leading-relaxed">
          Cache the video engine once to export videos without
          an internet connection. Requires approximately 32 MB.
        </p>

        {ready ? (
          <p className="flex items-center gap-2 text-sm text-emerald-500">
            <CheckCircle2 size={17} />
            Video engine cached
          </p>
        ) : (
          <button
            disabled={!online || preparing}
            onClick={() => void prepare()}
            className="recly-primary flex items-center gap-2 px-4 py-3 text-sm"
          >
            {preparing
              ? <Loader2 size={17} className="animate-spin" />
              : <Download size={17} />}

            {preparing ? `Preparing... ${progress}%` : 'Prepare offline editing'}
          </button>
        )}

        {preparing && (
          <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-hover)]">
            <div
              className="h-full bg-violet-500 transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}

        {error && <p className="text-xs text-red-500">{error}</p>}
      </section>

      <section className="recly-panel space-y-4 p-6">
        <div className="flex items-center gap-3">
          <HardDrive size={20} className="recly-muted" />
          <h2 className="font-medium">Storage protection</h2>
        </div>

        <p className="recly-muted text-sm">
          Reduce the risk of automatic browser storage eviction.
        </p>

        {persistent ? (
          <p className="flex items-center gap-2 text-sm text-emerald-500">
            <ShieldCheck size={17} />
            Persistent storage enabled
          </p>
        ) : (
          <button
            onClick={() => void protectStorage()}
            className="recly-secondary px-4 py-3 text-sm"
          >
            Protect local storage
          </button>
        )}

        {storageMessage && (
          <p className="recly-muted text-xs">{storageMessage}</p>
        )}
      </section>

      <section className="recly-panel p-6">
        <h2 className="mb-4 font-medium">Browser compatibility</h2>

        {checks.map(([label, supported]) => (
          <div
            key={label}
            className="flex items-center justify-between gap-3 border-b border-[var(--border)] py-3 last:border-0"
          >
            <span className="text-sm">{label}</span>

            {supported ? (
              <span className="flex items-center gap-2 text-xs text-emerald-500">
                <CheckCircle2 size={15} />
                Available
              </span>
            ) : (
              <span className="flex items-center gap-2 text-xs text-amber-500">
                <AlertCircle size={15} />
                Unavailable
              </span>
            )}
          </div>
        ))}
      </section>
    </div>
  )
}
