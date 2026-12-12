import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'

interface Props {
  children: ReactNode
}

interface State {
  failed: boolean
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = {
    failed: false,
  }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[Recly application error]', error, info)
  }

  render() {
    if (!this.state.failed) {
      return this.props.children
    }

    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <div className="recly-panel w-full max-w-md space-y-5 p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-red-500/10 text-red-500">
            <AlertTriangle size={26} />
          </div>

          <h1 className="text-2xl font-semibold">
            Something went wrong.
          </h1>

          <p className="recly-muted text-sm leading-relaxed">
            Recly encountered an unexpected error.
            Previously saved recordings should remain in local storage.
            Any unsaved recording may be lost.
          </p>

          <button
            onClick={() => window.location.reload()}
            className="recly-primary mx-auto flex items-center gap-2 px-5 py-3 text-sm"
          >
            <RefreshCw size={17} />
            Reload Recly
          </button>
        </div>
      </main>
    )
  }
}
