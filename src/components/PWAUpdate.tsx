import { useRegisterSW } from 'virtual:pwa-register/react'
import { RefreshCw, X, CheckCircle2 } from 'lucide-react'

export default function PWAUpdate() {
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisterError(error) {
      console.error('[Recly service worker]', error)
    },
  })

  if (!offlineReady && !needRefresh) return null

  function dismiss() {
    setOfflineReady(false)
    setNeedRefresh(false)
  }

  return (
    <div
      role="status"
      className="recly-panel fixed bottom-5 right-5 z-[100] w-[340px] max-w-[calc(100vw-40px)] p-5 shadow-xl"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          {needRefresh
            ? <RefreshCw size={18} className="text-violet-500" />
            : <CheckCircle2 size={18} className="text-emerald-500" />}

          <h3 className="text-sm font-medium">
            {needRefresh ? 'Update available' : 'Offline app ready'}
          </h3>
        </div>

        <button onClick={dismiss} aria-label="Dismiss notification">
          <X size={17} />
        </button>
      </div>

      <p className="recly-muted mt-3 text-xs leading-relaxed">
        {needRefresh
          ? 'A new version of Recly is available. Finish recording and exporting before updating.'
          : 'Recly can now open offline. Prepare the video engine in Settings for offline exports.'}
      </p>

      {needRefresh && (
        <button
          onClick={async () => {
            try {
              if (!navigator.locks) {
                window.alert('Close your recording session before updating.')
                return
              }

              const locks = await navigator.locks.query()

              const recordingActive = locks.held?.some(
                lock => lock.name?.startsWith('recly-podcast-track:'),
              )

              if (recordingActive) {
                window.alert('Stop your active podcast recording before updating.')
                return
              }

              if (window.confirm('Have you finished all recordings and exports? Updating reloads the application.')) {
                await updateServiceWorker(true)
              }
            } catch (error) {
              console.error(error)
            }
          }}
          className="recly-primary mt-4 px-4 py-2 text-xs"
        >
          Update now
        </button>
      )}
    </div>
  )
}
