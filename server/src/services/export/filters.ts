import { createLayout } from './layout.js'

import type { PreparedTrack } from './prepare.js'
import type { CreateExportInput } from '../../types/export.js'

export function buildExportCommand(
  tracks: PreparedTrack[],
  settings: CreateExportInput,
  output: string,
): string[] {
  if (!tracks.length || tracks.length > 4) {
    throw new Error('Invalid number of tracks')
  }

  const width = settings.resolution === '1080p'
    ? 1920
    : 1280

  const height = settings.resolution === '1080p'
    ? 1080
    : 720

  const duration = (settings.endMs - settings.startMs) / 1000
  const timelineEnd = settings.endMs / 1000
  const trimStart = settings.startMs / 1000

  const primaryIndex = Math.max(
    0,
    tracks.findIndex(track =>
      track.trackId === settings.primaryTrackId,
    ),
  )

  const tiles = createLayout(
    tracks.length,
    width,
    height,
    settings.layout,
    primaryIndex,
  )

  const args = [
    '-hide_banner',
    '-nostdin',
    '-y',
    '-loglevel', 'error',
    '-filter_complex_threads', '2',
  ]

  for (const track of tracks) {
    args.push(
      '-protocol_whitelist', 'file',
      '-threads', '2',
      '-i', track.filename,
    )
  }

  const filters: string[] = []
  const audioLabels: string[] = []

  filters.push(
    `color=c=black:s=${width}x${height}:r=30:d=${timelineEnd}[base]`,
  )

  tracks.forEach((track, index) => {
    const tile = tiles[index]
    const delay = Math.max(0, track.offsetMs) / 1000
    const skip = Math.max(0, -track.offsetMs) / 1000

    if (track.media.hasVideo) {
      filters.push([
        `[${index}:v:0]trim=start=${skip}`,
        'setpts=PTS-STARTPTS',
        'fps=30',
        ...(settings.fit === 'fill' ? [
          `scale=${tile.width}:${tile.height}:force_original_aspect_ratio=increase:force_divisible_by=2`,
          `crop=${tile.width}:${tile.height}`,
        ] : [
          `scale=${tile.width}:${tile.height}:force_original_aspect_ratio=decrease:force_divisible_by=2`,
          `pad=${tile.width}:${tile.height}:(ow-iw)/2:(oh-ih)/2:color=black`,
        ]),
        'setsar=1',
        'format=yuv420p',
        `tpad=start_duration=${delay}:start_mode=add:stop_duration=${timelineEnd}:stop_mode=add:color=black`,
        `trim=duration=${timelineEnd}`,
      ].join(',') + `[v${index}]`)
    } else {
      filters.push(
        `color=c=0x171717:s=${tile.width}x${tile.height}:r=30:d=${timelineEnd}[v${index}]`,
      )
    }

    if (track.media.hasAudio && !track.muted && track.volume > 0) {
      filters.push([
        `[${index}:a:0]atrim=start=${skip}`,
        'asetpts=PTS-STARTPTS',
        'aresample=48000',
        'aformat=channel_layouts=stereo',
        `volume=${track.volume}`,
        `adelay=${Math.max(0, track.offsetMs)}:all=1`,
        `apad=whole_dur=${timelineEnd}`,
        `atrim=duration=${timelineEnd}`,
      ].join(',') + `[a${index}]`)

      audioLabels.push(`[a${index}]`)
    }
  })

  let previous = 'base'

  tiles.forEach((tile, index) => {
    const next = `canvas${index}`

    filters.push(
      `[${previous}][v${index}]overlay=x=${tile.x}:y=${tile.y}:eof_action=pass:repeatlast=0[${next}]`,
    )

    previous = next
  })

  filters.push(
    `[${previous}]trim=start=${trimStart}:duration=${duration},setpts=PTS-STARTPTS[outv]`,
  )

  if (audioLabels.length) {
    filters.push(
      `${audioLabels.join('')}amix=inputs=${audioLabels.length}:duration=longest:normalize=0,alimiter=limit=0.95:latency=1,atrim=start=${trimStart}:duration=${duration},asetpts=PTS-STARTPTS[outa]`,
    )
  } else {
    filters.push(
      `anullsrc=r=48000:cl=stereo,atrim=duration=${duration}[outa]`,
    )
  }

  const crf = {
    high: '18',
    balanced: '23',
    small: '30',
  }[settings.quality]

  args.push(
    '-filter_complex', filters.join(';'),
    '-map', '[outv]',
    '-map', '[outa]',
    '-map_metadata', '-1',
    '-map_chapters', '-1',
    '-t', String(duration),
    '-c:v', 'libx264',
    '-preset', 'veryfast',
    '-crf', crf,
    '-threads', '4',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-ar', '48000',
    '-movflags', '+faststart',
    '-progress', 'pipe:1',
    '-nostats',
    '-f', 'mp4',
    output,
  )

  return args
}
