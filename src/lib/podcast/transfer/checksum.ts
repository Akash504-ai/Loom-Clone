export async function calculateBlobChecksum(blob: Blob) {
  const buffer = await blob.arrayBuffer()

  const hash = await crypto.subtle.digest(
    'SHA-256',
    buffer,
  )

  return Array.from(new Uint8Array(hash))
    .map(value => value.toString(16).padStart(2, '0'))
    .join('')
}
