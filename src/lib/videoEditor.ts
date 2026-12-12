import { FFmpeg } from '@ffmpeg/ffmpeg'
import { fetchFile } from '@ffmpeg/util'


async function getCachedBlobURL(url: string, mimeType: string) {
  let response: Response | undefined

  if ('caches' in window) {
    try {
      const cache = await caches.open('recly-ffmpeg-v1')
      response = await cache.match(url)
    } catch {
      // Fall back to network.
    }
  }

  if (!response) {
    response = await fetch(url)
  }

  if (!response.ok) {
    throw new Error('Unable to load the video engine.')
  }

  const buffer = await response.arrayBuffer()

  return URL.createObjectURL(
    new Blob([buffer], { type: mimeType }),
  )
}

export interface ExportOptions {
  start: number
  end: number
  format: 'mp4' | 'webm'
  quality: 'high' | 'balanced' | 'small'
  onProgress?: (progress: number) => void
}

let engine: FFmpeg | null = null
let busy = false

async function getEngine() {
  if (engine?.loaded) return engine

  const instance = new FFmpeg()
  engine = instance

  instance.on('log', ({ type, message }) => {
    console.log('[FFmpeg]', type, message)
  })

  const base = new URL(
    `${import.meta.env.BASE_URL}ffmpeg/`,
    window.location.origin,
  )

  try {
    const coreURL = await getCachedBlobURL(
      new URL('ffmpeg-core.js', base).href,
      'text/javascript',
    )

    const wasmURL = await getCachedBlobURL(
      new URL('ffmpeg-core.wasm', base).href,
      'application/wasm',
    )

    try {
      if (engine !== instance) {
        throw new Error('Export cancelled.')
      }

      await instance.load({ coreURL, wasmURL })
    } finally {
      URL.revokeObjectURL(coreURL)
      URL.revokeObjectURL(wasmURL)
    }

    return instance
  } catch (error) {
    instance.terminate()

    if (engine === instance) engine = null

    throw error
  }
}

export function cancelExport() {
  engine?.terminate()
  engine = null
}

export async function exportVideo(
  blob: Blob,
  options: ExportOptions,
): Promise<Blob> {
  if (busy) throw new Error('Another export is running.')

  if (
    !Number.isFinite(options.start) ||
    !Number.isFinite(options.end) ||
    options.start < 0 ||
    options.end <= options.start
  ) {
    throw new Error('Invalid trimming range.')
  }

  busy = true

  let ffmpeg: FFmpeg | null = null

  const input = blob.type.includes('mp4')
    ? 'input.mp4'
    : 'input.webm'

  const output = `output.${options.format}`

  const progressHandler = ({ progress }: { progress: number }) => {
    options.onProgress?.(
      Math.max(0, Math.min(99, Math.round(progress * 100))),
    )
  }

  try {
    options.onProgress?.(0)

    ffmpeg = await getEngine()

    ffmpeg.on('progress', progressHandler)

    await ffmpeg.writeFile(input, await fetchFile(blob))

    const crf = {
      high: '18',
      balanced: '23',
      small: '30',
    }[options.quality]

    const args = [
      '-y',
      '-ss', String(options.start),
      '-i', input,
      '-t', String(options.end - options.start),
      '-map', '0:v:0',
      '-map', '0:a?',
    ]

    if (options.format === 'mp4') {
      args.push(
        '-c:v', 'libx264',
        '-preset', 'ultrafast',
        '-crf', crf,
        '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2',
        '-pix_fmt', 'yuv420p',
        '-c:a', 'aac',
        '-b:a', '128k',
        '-movflags', '+faststart',
      )
    } else {
      args.push(
        '-c:v', 'libvpx-vp9',
        '-deadline', 'realtime',
        '-cpu-used', '5',
        '-crf', crf,
        '-b:v', '0',
        '-c:a', 'libopus',
      )
    }

    args.push(output)

    const exitCode = await ffmpeg.exec(args)

    if (exitCode !== 0) {
      throw new Error('Video processing failed.')
    }

    const data = await ffmpeg.readFile(output)

    if (typeof data === 'string') {
      throw new Error('Invalid video output.')
    }

    const result = new Blob(
      [new Uint8Array(data)],
      {
        type: options.format === 'mp4'
          ? 'video/mp4'
          : 'video/webm',
      },
    )

    options.onProgress?.(100)

    return result
  } finally {
    if (ffmpeg) {
      ffmpeg.off('progress', progressHandler)

      if (ffmpeg.loaded) {
        await ffmpeg.deleteFile(input).catch(() => {})
        await ffmpeg.deleteFile(output).catch(() => {})
      }
    }

    busy = false
  }
}
