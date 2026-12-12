import { env } from '../../config/env.js'
import { runMediaProcess } from './process.js'

interface ProbeStream {
  codec_type?: string
  codec_name?: string
  width?: number
  height?: number
  duration?: string
}

interface ProbeResult {
  streams?: ProbeStream[]
  format?: {
    duration?: string
    size?: string
  }
}

export interface MediaInfo {
  hasVideo: boolean
  hasAudio: boolean
  width: number
  height: number
  durationMs: number | null
  sizeBytes: number
}

export async function inspectMedia(
  filename: string,
  signal?: AbortSignal,
): Promise<MediaInfo> {
  const output = await runMediaProcess(
    env.FFPROBE_PATH,
    [
      '-v', 'error',
      '-protocol_whitelist', 'file',
      '-show_streams',
      '-show_format',
      '-of', 'json',
      filename,
    ],
    {
      signal,
      timeoutMs: 120000,
    },
  )

  const result = JSON.parse(output) as ProbeResult

  const video = result.streams?.find(
    stream => stream.codec_type === 'video',
  )

  const audio = result.streams?.find(
    stream => stream.codec_type === 'audio',
  )

  if (!video && !audio) {
    throw new Error('No valid audio or video streams found')
  }

  const duration = Number(
    result.format?.duration ??
    video?.duration ??
    audio?.duration,
  )

  return {
    hasVideo: Boolean(video),
    hasAudio: Boolean(audio),
    width: video?.width ?? 0,
    height: video?.height ?? 0,
    durationMs: Number.isFinite(duration) && duration > 0
      ? Math.round(duration * 1000)
      : null,
    sizeBytes: Number(result.format?.size ?? 0),
  }
}
