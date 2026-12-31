import assert from 'node:assert/strict'
import test from 'node:test'
import {
  biteImpactMs, brownieRevealMs, collectionMs, countedAt, creamLandingMs, cryMs, cueTrack,
  launchMs, pourEndMs, pourFadeMs, pourImpactMs, pourStartMs, rollMs, spinAt,
  sprayMs, stopMs, winSplashes,
} from '../src/soundTiming.ts'

test('cues fire once in chronological order across paths, redraws and dropped frames', () => {
  const played = []
  const advance = cueTrack([300, 0, 170, 230].map(ms => [ms, () => played.push(ms)]))
  for (const ms of [0, 0, 100, 245, 245, 160, 300]) advance(ms)
  assert.deepEqual(played, [0, 170, 230, 300])
})

test('a tab returning after a pause does not play a backlog of expired sounds', () => {
  const played = []
  const advance = cueTrack([0, 450, 490, 2600, 3100].map(ms => [ms, () => played.push(ms)]))
  advance(0)
  advance(2610)
  advance(3100)
  assert.deepEqual(played, [0, 2600, 3100])
})

test('each cream landing follows the jet within its own slice of the spray', () => {
  for (let count = 5; count <= 10; count++) {
    const slice = sprayMs / count
    for (let i = 0; i < count; i++) {
      const impact = creamLandingMs(i, count)
      assert.ok(impact > i * slice && impact < (i + 1) * slice)
      assert.ok(Math.abs((impact / slice - i) - .34) < 1e-10)
    }
  }
})

test('five brownie reveals per path interleave across three parallel paths', () => {
  const times = []
  for (let cell = 0; cell < 5; cell++) {
    for (let path = 0; path < 3; path++) times.push(brownieRevealMs(path, cell))
  }
  assert.equal(times[0], 589.5)
  assert.equal(times.at(-1), 3529.5)
  assert.ok(times.every((t, i) => !i || t > times[i - 1]))
})

test('the highest tier replaces individual win splashes with one pour', () => {
  assert.deepEqual(winSplashes['Big Win'], [860, 1600, 2340, 3080, 3820])
  assert.deepEqual(winSplashes['Mega Win'], [860, 1170, 1480, 1790, 2100, 2410, 2720, 3030, 3340, 3650, 3960])
  assert.deepEqual(winSplashes['Super Mega Win'], [])
  assert.deepEqual([pourStartMs, pourImpactMs, pourFadeMs, pourEndMs], [400, 840, 3650, 4190])
})

test('bonus bells align with pastry arrivals before the next scene', () => {
  assert.deepEqual([spinAt, stopMs, rollMs], [1350, 3280, 5780])
  for (let count = 1; count <= 36; count++) {
    const arrivals = Array.from({ length: count }, (_, i) => collectionMs(i, count))
    assert.equal(arrivals[0], 4410)
    assert.equal(arrivals.at(-1), count === 1 ? 4410 : countedAt)
    for (const [i, time] of arrivals.entries()) {
      assert.equal(time, launchMs(i, count) + 550)
      assert.ok(time > (arrivals[i - 1] ?? stopMs) && time < rollMs)
    }
  }
  assert.deepEqual([biteImpactMs, cryMs], [1800, 2450])
})
