import assert from 'node:assert/strict'
import test from 'node:test'
import { BONUS_SIDE, PASTRIES, bonusWin, collect, rollBonus } from '../src/bonusRules.ts'
import { BET } from '../src/game.ts'

const last = 1 - Number.EPSILON
const menu = [0, .175, .35, .7, last]
const empty = Object.freeze({ cash: 0, multiplier: 0 })

function deal(prizes, cells, drum, omitted = last) {
  const draws = [...prizes, omitted, ...cells, drum]
  const roll = rollBonus(() => {
    assert.ok(draws.length, 'unexpected extra draw')
    return draws.shift()
  })
  assert.equal(draws.length, 0)
  return roll
}

function collectRoll(roll, totals = empty) {
  return collect(totals, roll.prizes[roll.picked], roll.matches.length)
}

test('five independent menu prizes precede the 6 × 6 grid and one drum draw', () => {
  assert.equal(BONUS_SIDE, 6)
  const cells = Array.from({ length: 36 }, (_, i) => (i % 4) / 4)
  const roll = deal(menu, cells, .4)
  assert.deepEqual(PASTRIES.map(id => [roll.prizes[id].kind, roll.prizes[id].value]), [
    ['cash', 100], ['cash', 200], ['cash', 500], ['multiplier', 2], ['multiplier', 8],
  ])
  assert.deepEqual(roll.board, Array.from({ length: 36 }, (_, i) => PASTRIES[i % 4]))
  assert.equal(roll.picked, 'chocolateMuffin')
  assert.deepEqual(roll.matches, [2, 6, 10, 14, 18, 22, 26, 30, 34])
  assert.deepEqual(collectRoll(roll), { cash: 9 * 500, multiplier: 0 })
})

test('each pastry can sit out the grid and the independent drum can still pick it', () => {
  const cells = Array.from({ length: 36 }, (_, i) => (i % 4) / 4)
  for (const [i, id] of PASTRIES.entries()) {
    const draw = (i + .5) / 5
    const miss = deal(menu, cells, draw, draw)
    assert.deepEqual([...new Set(miss.board)], PASTRIES.filter(item => item !== id))
    assert.equal(miss.picked, id)
    assert.deepEqual(miss.matches, [])
    const before = { cash: 500, multiplier: 6 }
    assert.deepEqual(collectRoll(miss, before), { cash: 500, multiplier: 6 })
    const hit = deal(menu, cells, ((i + 1) % 5 + .5) / 5, draw)
    assert.deepEqual(hit.board, miss.board)
    assert.equal(hit.matches.length, 9)
  }
})

test('all 1,000 menu tickets split 70/20/7/3 with equal chances within each tier', () => {
  const cells = Array.from({ length: 36 }, (_, i) => (i % 4) / 4)
  const counts = { cash: {}, multiplier: {} }
  let totals = empty
  let misses = 0
  for (let i = 0; i < 1000; i++) {
    const prizes = Array(5).fill((i + .5) / 1000)
    for (let j = 0; j < 5; j++) {
      const roll = deal(prizes, cells, (j + .5) / 5)
      if (j === 0) {
        const { kind, value } = roll.prizes[roll.picked]
        counts[kind][value] = (counts[kind][value] ?? 0) + 1
      }
      totals = collectRoll(roll, totals)
      if (!roll.matches.length) misses++
    }
  }
  assert.deepEqual(counts, {
    cash: { 100: 175, 200: 175, 500: 175, 1000: 175 },
    multiplier: { 2: 100, 3: 100, 5: 70, 8: 30 },
  })
  assert.equal(misses, 1000)
  assert.equal(totals.cash / 5000, 2268)
  assert.equal(totals.multiplier / 5000, 7.848)
})

test('every pastry can fill the whole grid and each roll sets fresh prizes', () => {
  for (const [i, id] of PASTRIES.entries()) {
    const draw = i === 4 ? last : i / 4
    const roll = deal(Array(5).fill(last), Array(36).fill(draw), (i + .5) / 5, i === 4 ? 0 : last)
    assert.equal(roll.picked, id)
    assert.deepEqual(roll.matches, Array.from({ length: 36 }, (_, j) => j))
    assert.deepEqual(collectRoll(roll), { cash: 0, multiplier: 36 * 8 })
  }
  const next = deal(Array(5).fill(0), Array(36).fill(0), 0)
  assert.deepEqual(collectRoll(next), { cash: 36 * 100, multiplier: 0 })
})

test('four matching 5.00 pastries pay 20.00 regardless of the triggering win', () => {
  const cells = Array(36).fill(0).fill(.5, 0, 4)
  const roll = deal(menu, cells, .4)
  const totals = collectRoll(roll)
  assert.deepEqual(totals, { cash: 2000, multiplier: 0 })
  assert.equal(bonusWin(200, totals, BET), 2000)
  assert.equal(bonusWin(0, totals, 250), 2000)
})

test('multipliers add and apply only to the triggering win or the fallback bet', () => {
  const cells = Array(36).fill(0).fill(.75, 0, 2)
  const first = collectRoll(deal(menu, cells, .6))
  const second = collectRoll(deal(Array(5).fill(.8), cells, .6), first)
  assert.deepEqual(first, { cash: 0, multiplier: 4 })
  assert.deepEqual(second, { cash: 0, multiplier: 10 })
  assert.equal(bonusWin(200, second, BET), 2000)
  const cashRoll = deal(menu, cells, 0)
  const mixed = collectRoll(cashRoll, second)
  assert.deepEqual(mixed, { cash: 3400, multiplier: 10 })
  assert.equal(bonusWin(50, mixed, BET), 3400 + 50 * 10)
  assert.equal(bonusWin(0, mixed, BET), 3400 + BET * 10)
  assert.equal(bonusWin(0, mixed, 250), 3400 + 250 * 10)
  assert.equal(bonusWin(200, empty, BET), 0)
})
