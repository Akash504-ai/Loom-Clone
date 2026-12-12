import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Send } from 'lucide-react'
import type { ChatMessage } from '../../../types/podcast'

interface Props {
  messages: ChatMessage[]
  participantId: string
  onSend: (message: string) => Promise<unknown>
  disabled: boolean
}

export default function StudioChat({
  messages,
  participantId,
  onSend,
  disabled,
}: Props) {
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const bottom = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'nearest' })
  }, [messages])

  async function submit(event: FormEvent) {
    event.preventDefault()

    if (!message.trim() || sending) return

    setSending(true)
    setError('')

    try {
      await onSend(message.trim())
      setMessage('')
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Message failed')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="recly-panel flex min-h-[360px] flex-col rounded-2xl">
      <div className="border-b border-[var(--border)] p-4">
        <h3 className="font-medium">Studio chat</h3>
      </div>

      <div className="max-h-[400px] flex-1 space-y-4 overflow-y-auto p-4">
        {!messages.length && (
          <p className="recly-muted text-center text-sm">
            No messages yet.
          </p>
        )}

        {messages.map(item => (
          <div key={item.id}>
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="text-xs font-medium">
                {item.participantId === participantId ? 'You' : item.name}
              </span>

              <span className="recly-muted text-[10px]">
                {new Date(item.timestamp).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>

            <p className="break-words rounded-xl bg-violet-500/10 p-3 text-sm">
              {item.message}
            </p>
          </div>
        ))}

        <div ref={bottom} />
      </div>

      {error && <p className="px-4 text-xs text-red-500">{error}</p>}

      <form
        onSubmit={submit}
        className="flex gap-2 border-t border-[var(--border)] p-3"
      >
        <input
          value={message}
          onChange={e => setMessage(e.target.value)}
          placeholder="Send a message..."
          maxLength={2000}
          disabled={disabled || sending}
          className="min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-transparent px-3 text-sm outline-none"
        />

        <button
          aria-label="Send message"
          disabled={disabled || sending || !message.trim()}
          className="rounded-xl bg-violet-600 p-3 text-white disabled:opacity-40"
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  )
}
