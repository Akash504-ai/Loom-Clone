import PWAUpdate from './components/PWAUpdate'
import { useOnlineStatus } from './hooks/useOnlineStatus'
import { useEffect, useState, lazy, Suspense } from 'react'
import { Video, ShieldCheck } from 'lucide-react'

import Recorder from './components/Recorder'
import Library from './components/Library'

import Sidebar from './components/dashboard/Sidebar'
import Header from './components/dashboard/Header'
import Overview from './components/dashboard/Overview'
import Settings from './components/dashboard/Settings'

import { useLocalStorage } from './hooks/useLocalStorage'
import type { DashboardPage, Theme } from './types/dashboard'

const PodcastDashboard = lazy(
  () => import('./components/podcast/PodcastDashboard'),
)

export default function App() {
  const online = useOnlineStatus()
  const [page, setPage] = useState<DashboardPage>(() => new URLSearchParams(window.location.search).has('room') ? 'podcast' : 'overview')
  const [mobileOpen, setMobileOpen] = useState(false)

  const [theme, setTheme] = useLocalStorage<Theme>('recly-theme', 'dark')
  const [collapsed, setCollapsed] = useLocalStorage('recly-sidebar', false)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  function navigate(nextPage: DashboardPage) {
    setPage(nextPage)
    setMobileOpen(false)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <Sidebar
        page={page}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onNavigate={navigate}
        onToggle={() => setCollapsed(value => !value)}
        onMobileClose={() => setMobileOpen(false)}
      />

      <div className={`min-h-screen transition-[padding] duration-200 ${
        collapsed ? 'lg:pl-[76px]' : 'lg:pl-[248px]'
      }`}>
        <Header
          page={page}
          theme={theme}
          onToggleTheme={() => setTheme(value => value === 'dark' ? 'light' : 'dark')}
          onOpenMenu={() => setMobileOpen(true)}
        />

        {!online && (
          <div role="status" className="border-b border-amber-500/20 bg-amber-500/10 px-5 py-2 text-center text-xs text-amber-600">
            Offline mode - your local recordings remain available.
          </div>
        )}

        <main className="mx-auto max-w-[1440px] px-4 py-7 sm:px-8 sm:py-10">
          <div hidden={page !== 'podcast'}>
            <Suspense fallback={
              <p className="recly-muted p-5 text-sm">
                Loading Podcast Studio...
              </p>
            }>
              <PodcastDashboard />
            </Suspense>
          </div>
          {page === 'overview' && <Overview onNavigate={navigate} />}

          <div hidden={page !== 'recorder'}>
            <div className="mx-auto max-w-4xl">
              <div className="mb-8">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1.5 text-xs text-[#8b6bff]">
                  <Video size={14} />
                  Screen recorder
                </div>

                <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                  Create a recording.
                </h1>

                <p className="recly-muted mt-2 text-sm">
                  Choose what to capture and start recording.
                </p>
              </div>

              <div className="legacy-ui">
                <Recorder />
              </div>

              <div className="recly-muted mt-6 flex items-center justify-center gap-2 text-xs">
                <ShieldCheck size={15} />
                Your recordings stay on this device.
              </div>
            </div>
          </div>

          {page === 'library' && (
            <div className="legacy-ui">
              <Library />
            </div>
          )}

          {page === 'settings' && (
            <Settings theme={theme} onThemeChange={setTheme} />
          )}

          <footer className="recly-muted mt-14 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] py-5 text-[11px]">
            <span>Recly v1.0.0</span>
            <span>Local-first. Private by default.</span>
          </footer>
        </main>
      </div>
      <PWAUpdate />
    </div>
  )
}
