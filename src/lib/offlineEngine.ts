const CACHE_NAME = 'recly-ffmpeg-v1'

function getAssets() {
  const base = new URL(
    `${import.meta.env.BASE_URL}ffmpeg/`,
    window.location.origin,
  )

  return [
    new URL('ffmpeg-core.js', base).href,
    new URL('ffmpeg-core.wasm', base).href,
  ]
}

export async function isOfflineEngineReady() {
  if (!('caches' in window)) return false

  const cache = await caches.open(CACHE_NAME)

  const results = await Promise.all(
    getAssets().map(url => cache.match(url)),
  )

  return results.every(Boolean)
}

export async function prepareOfflineEngine(
  onProgress?: (progress: number) => void,
) {
  if (!('caches' in window)) {
    throw new Error('Offline storage is unavailable.')
  }

  const cache = await caches.open(CACHE_NAME)
  const assets = getAssets()

  for (let index = 0; index < assets.length; index++) {
    const url = assets[index]

    if (!(await cache.match(url))) {
      const response = await fetch(url)

      if (!response.ok) {
        throw new Error('Unable to download the video engine.')
      }

      await cache.put(url, response)
    }

    onProgress?.(Math.round((index + 1) / assets.length * 100))
  }
}
