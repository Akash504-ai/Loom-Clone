export async function createVideo(stream: MediaStream) {
  const video = document.createElement('video')

  video.srcObject = stream
  video.muted = true
  video.playsInline = true

  await video.play()

  return video
}

export async function composeVideo(
  screen: MediaStream,
  camera: MediaStream | null,
  quality: '720p' | '1080p',
  frameRate: number,
) {
  const screenVideo = await createVideo(screen)
  const cameraVideo = camera ? await createVideo(camera) : null

  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')

  if (!context) throw new Error('Canvas is unavailable.')

  const maxWidth = quality === '1080p' ? 1920 : 1280
  const maxHeight = quality === '1080p' ? 1080 : 720

  const scale = Math.min(
    maxWidth / screenVideo.videoWidth,
    maxHeight / screenVideo.videoHeight,
    1,
  )

  canvas.width = Math.max(2, Math.floor(screenVideo.videoWidth * scale / 2) * 2)
  canvas.height = Math.max(2, Math.floor(screenVideo.videoHeight * scale / 2) * 2)

  function draw() {
    if (!context) return

    context.drawImage(
      screenVideo,
      0,
      0,
      canvas.width,
      canvas.height,
    )

    if (cameraVideo && cameraVideo.videoWidth) {
      const size = Math.round(Math.min(canvas.width, canvas.height) * 0.23)
      const margin = 24
      const x = canvas.width - size - margin
      const y = canvas.height - size - margin

      const crop = Math.min(
        cameraVideo.videoWidth,
        cameraVideo.videoHeight,
      )

      context.save()
      context.beginPath()
      context.arc(
        x + size / 2,
        y + size / 2,
        size / 2,
        0,
        Math.PI * 2,
      )
      context.clip()

      context.drawImage(
        cameraVideo,
        (cameraVideo.videoWidth - crop) / 2,
        (cameraVideo.videoHeight - crop) / 2,
        crop,
        crop,
        x,
        y,
        size,
        size,
      )

      context.restore()

      context.beginPath()
      context.arc(
        x + size / 2,
        y + size / 2,
        size / 2,
        0,
        Math.PI * 2,
      )
      context.strokeStyle = '#ffffff'
      context.lineWidth = 3
      context.stroke()
    }
  }

  draw()

  const timer = window.setInterval(draw, 1000 / frameRate)
  const stream = canvas.captureStream(frameRate)

  return {
    stream,
    cleanup() {
      window.clearInterval(timer)
      screenVideo.pause()
      screenVideo.srcObject = null

      if (cameraVideo) {
        cameraVideo.pause()
        cameraVideo.srcObject = null
      }

      stream.getTracks().forEach(track => track.stop())
    },
  }
}
