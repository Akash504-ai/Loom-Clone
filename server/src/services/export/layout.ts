export interface VideoTile {
  x: number
  y: number
  width: number
  height: number
}

export function createLayout(
  count: number,
  width: number,
  height: number,
  layout: 'grid' | 'side-by-side' | 'speaker',
  primaryIndex = 0,
): VideoTile[] {
  if (!Number.isInteger(count) || count < 1 || count > 4) {
    throw new Error('Invalid participant count')
  }

  const even = (value: number) => Math.floor(value / 2) * 2

  if (count === 1) {
    return [{ x: 0, y: 0, width, height }]
  }

  if (layout === 'speaker') {
    if (primaryIndex < 0 || primaryIndex >= count) {
      throw new Error('Invalid primary speaker')
    }

    const mainWidth = even(width * 0.75)
    const sideWidth = width - mainWidth
    const sideHeight = even(height / (count - 1))

    let sideIndex = 0

    return Array.from({ length: count }, (_, index) => {
      if (index === primaryIndex) {
        return {
          x: 0,
          y: 0,
          width: mainWidth,
          height,
        }
      }

      return {
        x: mainWidth,
        y: sideIndex++ * sideHeight,
        width: sideWidth,
        height: sideHeight,
      }
    })
  }

  if (layout === 'side-by-side' || count === 2) {
    const tileWidth = even(width / count)

    return Array.from({ length: count }, (_, index) => ({
      x: index * tileWidth,
      y: 0,
      width: tileWidth,
      height,
    }))
  }

  const tileWidth = even(width / 2)
  const tileHeight = even(height / 2)

  return Array.from({ length: count }, (_, index) => ({
    x: count === 3 && index === 2
      ? even(tileWidth / 2)
      : (index % 2) * tileWidth,
    y: Math.floor(index / 2) * tileHeight,
    width: tileWidth,
    height: tileHeight,
  }))
}
