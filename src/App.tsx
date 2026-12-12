import { useState } from 'react'
import { Video, LibraryBig, Circle, ShieldCheck } from 'lucide-react'
import Recorder from './components/Recorder'
import Library from './components/Library'

type Page = 'recorder' | 'library'

export default function App() {
  const [page, setPage] = useState<Page>('recorder')

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="sticky top-0 z-30 border-b border-zinc-800 bg-zinc-950/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <button
            onClick={() => setPage('recorder')}
            className="flex items-center gap-3"
          >
            <div className="rounded-lg bg-white p-2 text-black">
              <Video size={22} />
            </div>

            <span className="text-xl font-bold tracking-tight">
              recly.
            </span>
          </button>

          <nav className="flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900 p-1">
            <button
              onClick={() => setPage('recorder')}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm ${
                page === 'recorder'
                  ? 'bg-zinc-800 text-white'
                  : 'text-zinc-500'
              }`}
            >
              <Circle size={15} />
              Record
            </button>

            <button
              onClick={() => setPage('library')}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm ${
                page === 'library'
                  ? 'bg-zinc-800 text-white'
                  : 'text-zinc-500'
              }`}
            >
              <LibraryBig size={16} />
              Library
            </button>
          </nav>

          <span className="flex items-center gap-2 text-xs text-zinc-500">
            <ShieldCheck size={15} />
            Local workspace
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-12">
        <div hidden={page !== 'recorder'}>
          <div className="mb-10 text-center">
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
              Record anything.
            </h1>

            <p className="mt-4 text-zinc-400">
              Unlimited recordings. No accounts. No subscriptions.
            </p>
          </div>

          <Recorder />
        </div>

        {page === 'library' && <Library />}

        <footer className="mt-12 text-center text-xs text-zinc-600">
          Recly v0.5.0
        </footer>
      </main>
    </div>
  )
}

