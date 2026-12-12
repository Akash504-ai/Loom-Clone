import { CircleDot } from 'lucide-react'

export default function Brand({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#7c5cfc] text-white">
        <CircleDot size={23} strokeWidth={2.5} />
      </div>

      {!collapsed && (
        <span className="text-2xl font-bold tracking-[-0.07em]">
          recly.
        </span>
      )}
    </div>
  )
}
