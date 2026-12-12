import PWASettings from './PWASettings'
import {
  Sun,
  Moon,
  ShieldCheck,
  HardDrive,
  Keyboard,
  Info,
  ExternalLink,
} from 'lucide-react'

import type { Theme } from '../../types/dashboard'
import { useLibrary } from '../../hooks/useLibrary'
import StorageUsage from '../StorageUsage'

interface Props {
  theme: Theme
  onThemeChange: (theme: Theme) => void
}

export default function Settings({ theme, onThemeChange }: Props) {
  const { recordings } = useLibrary()
  const totalBytes = recordings.reduce((sum, item) => sum + item.size, 0)

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>

        <p className="recly-muted mt-2 text-sm">
          Manage your Recly workspace.
        </p>
      </div>

      <div className="recly-panel p-6">
        <div className="mb-5 flex items-center gap-3">
          <Sun size={20} className="recly-muted" />
          <h2 className="font-medium">Appearance</h2>
        </div>

        <p className="recly-muted mb-4 text-sm">
          Choose your preferred color theme.
        </p>

        <div className="grid grid-cols-2 gap-4">
          {(['light', 'dark'] as const).map(value => (
            <button
              key={value}
              onClick={() => onThemeChange(value)}
              aria-pressed={theme === value}
              className={`overflow-hidden rounded-xl border text-left ${
                theme === value
                  ? 'border-violet-500 ring-2 ring-violet-500/20'
                  : 'border-[var(--border)]'
              }`}
            >
              <div className={`flex h-28 gap-2 p-3 ${
                value === 'light' ? 'bg-zinc-100' : 'bg-zinc-950'
              }`}>
                <div className={`w-1/4 rounded-md ${
                  value === 'light' ? 'bg-white' : 'bg-zinc-800'
                }`} />

                <div className="flex flex-1 flex-col gap-2">
                  <div className={`h-4 rounded ${
                    value === 'light' ? 'bg-white' : 'bg-zinc-800'
                  }`} />

                  <div className="grid flex-1 grid-cols-2 gap-2">
                    <div className="rounded bg-violet-500/30" />
                    <div className={`rounded ${
                      value === 'light' ? 'bg-white' : 'bg-zinc-800'
                    }`} />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 p-3 text-sm capitalize">
                {value === 'light' ? <Sun size={16} /> : <Moon size={16} />}
                {value}

                {theme === value && (
                  <span className="ml-auto h-2 w-2 rounded-full bg-violet-500" />
                )}
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="recly-panel space-y-4 p-6">
        <div className="flex items-center gap-3">
          <HardDrive size={20} className="recly-muted" />
          <h2 className="font-medium">Storage</h2>
        </div>

        <div className="legacy-ui">
          <StorageUsage totalBytes={totalBytes} />
        </div>

        <p className="recly-muted text-xs leading-relaxed">
          Clearing browser site data may delete your recordings.
          Download important videos to keep a separate copy.
        </p>
      </div>

      <div className="recly-panel p-6">
        <div className="mb-5 flex items-center gap-3">
          <Keyboard size={20} className="recly-muted" />
          <h2 className="font-medium">Keyboard shortcuts</h2>
        </div>

        {[
          ['Pause / Resume recording', 'Alt + Shift + P'],
          ['Stop recording', 'Alt + Shift + S'],
        ].map(([label, shortcut]) => (
          <div
            key={label}
            className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] py-4 last:border-0"
          >
            <span className="text-sm">{label}</span>

            <kbd className="rounded-md border border-[var(--border)] bg-[var(--surface-hover)] px-3 py-1.5 font-mono text-xs">
              {shortcut}
            </kbd>
          </div>
        ))}

        <p className="recly-muted mt-3 text-xs">
          Shortcuts work while the Recly tab is focused.
        </p>
      </div>

      <div className="recly-panel p-6">
        <div className="mb-4 flex items-center gap-3">
          <ShieldCheck size={20} className="text-emerald-500" />
          <h2 className="font-medium">Privacy</h2>
        </div>

        <p className="recly-muted text-sm leading-relaxed">
          Recly processes and stores your recordings locally in your browser.
          No account or cloud upload is required.
        </p>
      </div>

      <div className="recly-panel p-6">
        <div className="mb-4 flex items-center gap-3">
          <Info size={20} className="recly-muted" />
          <h2 className="font-medium">About Recly</h2>
        </div>

        <p className="recly-muted text-sm">Version 1.0.0</p>

        <a
          href="https://github.com/Akash504-ai/Loom-Clone"
          target="_blank"
          rel="noreferrer"
          className="mt-4 inline-flex items-center gap-2 text-sm text-[#8b6bff]"
        >
          GitHub repository
          <ExternalLink size={14} />
        </a>
      </div>
      <PWASettings />
    </section>
  )
}
