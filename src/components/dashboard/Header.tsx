import { Menu, Moon, Sun, ChevronRight } from 'lucide-react'
import type { DashboardPage, Theme } from '../../types/dashboard'

interface Props {
  page: DashboardPage
  theme: Theme
  onToggleTheme: () => void
  onOpenMenu: () => void
}

const titles: Record<DashboardPage, string> = {
  overview: 'Overview',
  recorder: 'Recorder',
  library: 'My recordings',
  podcast: 'Podcast Studio',
  settings: 'Settings',
}

export default function Header({
  page,
  theme,
  onToggleTheme,
  onOpenMenu,
}: Props) {
  return (
    <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-4 sm:px-8">
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMenu}
          className="recly-muted lg:hidden"
          aria-label="Open navigation"
        >
          <Menu size={22} />
        </button>

        <div className="flex items-center gap-2 text-sm">
          <span className="recly-muted hidden sm:inline">Workspace</span>
          <ChevronRight size={14} className="recly-muted hidden sm:block" />
          <span className="font-medium">{titles[page]}</span>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="hidden items-center gap-2 sm:flex">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          <span className="recly-muted text-xs">Local mode</span>
        </div>

        <button
          onClick={onToggleTheme}
          aria-label="Toggle color theme"
          className="recly-secondary flex h-9 w-9 items-center justify-center"
        >
          {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
        </button>
      </div>
    </header>
  )
}
