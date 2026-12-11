import { Video } from 'lucide-react'
import Recorder from './components/Recorder'

export default function App() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="border-b border-zinc-800">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-white p-2 text-black">
              <Video size={22} />
            </div>

            <span className="text-xl font-bold tracking-tight">
              recly.
            </span>
          </div>

          <span className="rounded-full border border-zinc-800 px-3 py-1 text-xs text-zinc-400">
            Local workspace
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-16">
        <div className="mb-10 text-center">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            Record anything.
          </h1>

          <p className="mt-4 text-zinc-400">
            Unlimited recordings. No accounts. No subscriptions.
          </p>
        </div>

        <Recorder />

        <p className="mt-8 text-center text-xs text-zinc-600">
          Recly v0.1.0
        </p>
      </main>
    </div>
  )
}
