import assert from 'node:assert/strict'

import {
  parseByteRange,
} from '../src/services/export/preview-stream.js'

let passed = 0

function test(name: string, callback: () => void) {
  callback()
  passed++
  console.log(`PASS: ${name}`)
}

test('Full media request', () => {
  assert.deepEqual(parseByteRange(undefined, 1000), {
    start: 0,
    end: 999,
    partial: false,
  })
})

test('Explicit byte range', () => {
  assert.deepEqual(parseByteRange('bytes=100-199', 1000), {
    start: 100,
    end: 199,
    partial: true,
  })
})

test('Open ended range', () => {
  assert.deepEqual(parseByteRange('bytes=500-', 1000), {
    start: 500,
    end: 999,
    partial: true,
  })
})

test('Suffix byte range', () => {
  assert.deepEqual(parseByteRange('bytes=-100', 1000), {
    start: 900,
    end: 999,
    partial: true,
  })
})

test('Range capped at media size', () => {
  assert.equal(
    parseByteRange('bytes=900-2000', 1000).end,
    999,
  )
})

test('Oversized suffix returns entire file', () => {
  assert.equal(
    parseByteRange('bytes=-2000', 1000).start,
    0,
  )
})

test('Out of bounds range rejected', () => {
  assert.throws(() =>
    parseByteRange('bytes=1000-', 1000),
  )
})

test('Reversed range rejected', () => {
  assert.throws(() =>
    parseByteRange('bytes=500-100', 1000),
  )
})

test('Multiple ranges rejected', () => {
  assert.throws(() =>
    parseByteRange('bytes=0-10,20-30', 1000),
  )
})

test('Empty range rejected', () => {
  assert.throws(() =>
    parseByteRange('bytes=-', 1000),
  )
})

test('Zero length suffix rejected', () => {
  assert.throws(() =>
    parseByteRange('bytes=-0', 1000),
  )
})

test('Empty media rejected', () => {
  assert.throws(() =>
    parseByteRange(undefined, 0),
  )
})

console.log(`\n${passed}/12 byte-range tests passed`)
