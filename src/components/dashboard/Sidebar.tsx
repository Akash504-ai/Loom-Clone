import { Mic } from 'lucide-react'
import {
  LayoutDashboard,
  LibraryBig,
  Settings,
  Video,
  Plus,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  X,
} from 'lucide-react'

import type { DashboardPage } from '../../types/dashboard'
import Brand from './Brand'

interface Props {
  page: DashboardPage
  collapsed: boolean
  mobileOpen: boolean
  onNavigate: (page: DashboardPage) => void
  onToggle: () => void
  onMobileClose: () => void
}

const navigation = [
  { id: 'podcast', label: 'Podcast Studio', icon: Mic },
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'recorder', label: 'Recorder', icon: Video },
  { id: 'library', label: 'My recordings', icon: LibraryBig },
  { id: 'settings', label: 'Settings', icon: Settings },
] as const

export default function Sidebar({
  page,
  collapsed,
  mobileOpen,
  onNavigate,
  onToggle,
  onMobileClose,
}: Props) {
  return (
    <>
      {mobileOpen && (
        <button
          aria-label="Close navigation"
          onClick={onMobileClose}
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r bg-[var(--surface)] border-[var(--border)] transition-[width,transform] duration-200
          ${collapsed ? 'lg:w-[76px]' : 'lg:w-[248px]'}
          w-[248px]
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        <div className="flex h-[76px] items-center justify-between px-5">
          <button onClick={() => onNavigate('overview')} aria-label="Recly home">
            <Brand collapsed={collapsed && !mobileOpen} />
          </button>

          <button
            onClick={onMobileClose}
            className="recly-muted lg:hidden"
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        <div className="px-3 pb-7">
          <button
            onClick={() => onNavigate('recorder')}
            title="New recording"
            className="recly-primary flex h-11 w-full items-center justify-center gap-2 text-sm"
          >
            <Plus size={19} />

            <span className={collapsed ? 'lg:hidden' : ''}>
              New recording
            </span>
          </button>
        </div>

        <div className="px-3">
          <p className={`recly-muted mb-3 px-3 text-[10px] font-semibold uppercase tracking-widest ${collapsed ? 'lg:hidden' : ''}`}>
            Workspace
          </p>

          <nav className="space-y-1">
            {navigation.map(item => {
              const Icon = item.icon
              const active = page === item.id

              return (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.id)}
                  title={item.label}
                  aria-current={active ? 'page' : undefined}
                  className={`flex h-11 w-full items-center gap-3 rounded-lg px-3 text-sm
                    ${collapsed ? 'lg:justify-center lg:px-0' : ''}
                    ${active
                      ? 'bg-violet-500/10 font-medium text-[#8b6bff]'
                      : 'recly-muted hover:bg-[var(--surface-hover)]'}
                  `}
                >
                  <Icon size={19} strokeWidth={1.8} />

                  <span className={collapsed ? 'lg:hidden' : ''}>
                    {item.label}
                  </span>
                </button>
              )
            })}
          </nav>
        </div>

        <div className="mt-auto space-y-3 p-3">
          <div className="rounded-xl border border-[var(--border)] p-3">
            <div className="flex items-center gap-2">
              <ShieldCheck size={18} className="shrink-0 text-emerald-500" />

              <span className={`text-xs font-medium ${collapsed ? 'lg:hidden' : ''}`}>
                Local workspace
              </span>
            </div>

            <p className={`recly-muted mt-2 text-[11px] leading-relaxed ${collapsed ? 'lg:hidden' : ''}`}>
              Your recordings stay on your device.
            </p>
          </div>

          <button
            onClick={onToggle}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="recly-muted hidden h-10 w-full items-center justify-center gap-3 rounded-lg hover:bg-[var(--surface-hover)] lg:flex"
          >
            {collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}

            {!collapsed && <span className="text-xs">Collapse sidebar</span>}
          </button>
        </div>
      </aside>
    </>
  )
}
