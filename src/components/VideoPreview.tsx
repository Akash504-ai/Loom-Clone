import { Download, RotateCcw } from 'lucide-react'

interface Props {
  url: string
  extension: string
  onReset: () => void
}

export default function VideoPreview({ url, extension, onReset }: Props) {
  return (
    <div className="space-y-5">
      <video
        src={url}
        controls
        playsInline
        className="w-full max-h-[480px] rounded-xl bg-black"
      />

      <div className="flex flex-wrap gap-3">
        <a
          href={url}
          download={`recly-recording.${extension}`}
          className="flex items-center gap-2 rounded-lg bg-white px-5 py-3 font-medium text-black"
        >
          <Download size={18} />
          Download recording
        </a>

        <button
          onClick={onReset}
          className="flex items-center gap-2 rounded-lg border border-zinc-700 px-5 py-3"
        >
          <RotateCcw size={18} />
          New recording
        </button>
      </div>
    </div>
  )
}

