import assert from 'node:assert/strict'
import { createLayout } from '../src/services/export/layout.js'

let passed = 0

function test(name: string, callback: () => void) {
  callback()
  passed++
  console.log(`PASS: ${name}`)
}

test('Single participant fills canvas', () => {
  assert.deepEqual(
    createLayout(1, 1280, 720, 'grid'),
    [{ x: 0, y: 0, width: 1280, height: 720 }],
  )
})

test('Two participants appear side by side', () => {
  assert.deepEqual(
    createLayout(2, 1280, 720, 'grid'),
    [
      { x: 0, y: 0, width: 640, height: 720 },
      { x: 640, y: 0, width: 640, height: 720 },
    ],
  )
})

test('Three participants use centered grid', () => {
  const tiles = createLayout(3, 1280, 720, 'grid')

  assert.equal(tiles.length, 3)
  assert.equal(tiles[2].x, 320)
  assert.equal(tiles[2].y, 360)
})

test('Four participants use 2x2 grid', () => {
  const tiles = createLayout(4, 1920, 1080, 'grid')

  assert.equal(tiles.length, 4)
  assert.equal(tiles[3].x, 960)
  assert.equal(tiles[3].y, 540)
})

test('Primary speaker receives larger tile', () => {
  const tiles = createLayout(4, 1280, 720, 'speaker', 2)

  assert.equal(tiles[2].width, 960)
  assert.equal(tiles[2].height, 720)
})

test('All tiles remain inside canvas', () => {
  for (const [width, height] of [[1280, 720], [1920, 1080]]) {
    for (let count = 1; count <= 4; count++) {
      for (const layout of ['grid', 'side-by-side', 'speaker'] as const) {
        const tiles = createLayout(count, width, height, layout)

        for (const tile of tiles) {
          assert.ok(tile.x >= 0)
          assert.ok(tile.y >= 0)
          assert.ok(tile.x + tile.width <= width)
          assert.ok(tile.y + tile.height <= height)
          assert.equal(tile.width % 2, 0)
          assert.equal(tile.height % 2, 0)
        }
      }
    }
  }
})

test('Invalid participant counts rejected', () => {
  assert.throws(() => createLayout(0, 1280, 720, 'grid'))
  assert.throws(() => createLayout(5, 1280, 720, 'grid'))
})

console.log(`\n${passed}/7 layout tests passed`)
