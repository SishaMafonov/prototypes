import assert from 'node:assert/strict'
import test from 'node:test'
import { avalanche, BET, drawSymbolId, evaluate, PAYTABLE, SIDE, spinBoard, TOTAL_WEIGHT, WEIGHTS, winTier } from '../src/game.ts'

// Scatter blockers isolate the runs under test. Freeze inputs to catch accidental mutation.
function board(placements = {}) {
  const cells = Array(SIDE * SIDE).fill('scatter')
  for (const [symbol, positions] of Object.entries(placements)) {
    for (const i of positions) cells[i] = symbol
  }
  return Object.freeze(cells)
}

const totalWeight = Object.values(WEIGHTS).reduce((a, b) => a + b, 0)
function rollFor(symbol) {
  let start = 0
  for (const [id, weight] of Object.entries(WEIGHTS)) {
    if (id === symbol) return (start + weight / 2) / totalWeight
    start += weight
  }
  assert.fail('Unknown symbol ' + symbol)
}

test('the base bet is 1.00 and a spin takes 25 weighted draws', () => {
  assert.equal(BET, 100)
  assert.equal(SIDE, 5)
  assert.equal(totalWeight, TOTAL_WEIGHT)
  const ids = Object.keys(WEIGHTS)
  assert.equal(ids.length, 14)
  const expected = Array.from({ length: 25 }, (_, i) => ids[i % ids.length])
  let draws = 0
  const dealt = spinBoard(() => rollFor(expected[draws++]))
  assert.equal(draws, 25)
  assert.deepEqual(dealt, expected)
})

test('only the highest celebration earned by the round total plays, relative to the bet', () => {
  for (const bet of [BET, 25, 250]) {
    assert.equal(winTier(0, bet), null)
    assert.equal(winTier(8 * bet - 1, bet), null)
    assert.equal(winTier(8 * bet, bet), 'Big Win')
    assert.equal(winTier(12 * bet - 1, bet), 'Big Win')
    assert.equal(winTier(12 * bet, bet), 'Mega Win')
    assert.equal(winTier(15 * bet - 1, bet), 'Mega Win')
    assert.equal(winTier(15 * bet, bet), 'Super Mega Win')
    assert.equal(winTier(700 * bet, bet), 'Super Mega Win')
  }
})

test('only eligible draws include the tuned Scatter interval', () => {
  const threshold = 1 - WEIGHTS.scatter / totalWeight
  assert.equal(WEIGHTS.scatter, 86.2)
  assert.equal(drawSymbolId(() => threshold - 1e-8, false), 'wild')
  assert.equal(drawSymbolId(() => threshold + 1e-8, false), 'scatter')
  assert.equal(drawSymbolId(() => 1 - Number.EPSILON, true), 'wild')
})

test('each 3, 4 or 5 in a row or column pays just its longest run, in integer cents', () => {
  for (const symbol of Object.keys(WEIGHTS)) {
    if (symbol === 'scatter') continue
    for (const length of [3, 4, 5]) {
      for (const stride of [1, SIDE]) {
        const positions = Array.from({ length }, (_, i) => 24 - (length - 1 - i) * stride)
        const result = evaluate(board({ [symbol]: positions }))
        const win = PAYTABLE[symbol][length - 3]
        assert.ok(Number.isInteger(win) && win > 0)
        assert.equal(result.win, win)
        assert.deepEqual(result.positions, positions)
        assert.deepEqual(result.matches, [{ symbol, positions, win }])
      }
    }
  }
})

test('diagonals, row wraps, gaps and Scatters with a Wild do not pay', () => {
  const cells = board({ dough: [3, 4, 5], cookie: [0, 6, 12, 18, 24], sugar: [10, 11, 13], wild: [22] })
  assert.deepEqual(evaluate(cells), { positions: [], matches: [], win: 0 })
})

test('crossing wins add both awards, clearing their shared Wild only once', () => {
  const result = evaluate(board({ recipe: [10, 11, 13], wild: [12], muffin: [7, 17] }))
  assert.equal(result.matches.length, 2)
  assert.equal(result.win, PAYTABLE.recipe[1] + PAYTABLE.muffin[0])
  assert.deepEqual(result.positions.toSorted((a, b) => a - b), [7, 10, 11, 12, 13, 17])
})

test('a Wild completes distinct wins on either side but joins equal symbols into one run', () => {
  const split = evaluate(board({ dough: [5, 6], wild: [7], bread: [8, 9] }))
  assert.equal(split.win, PAYTABLE.dough[0] + PAYTABLE.bread[0])
  assert.deepEqual(split.positions, [5, 6, 7, 8, 9])
  const joined = evaluate(board({ dough: [5, 6, 8, 9], wild: [7] }))
  assert.equal(joined.win, PAYTABLE.dough[2])
  assert.equal(joined.matches.length, 1)
})

test('isolated Wilds pay the highest regular symbol for their length', () => {
  const regular = Object.keys(WEIGHTS).filter(id => id !== 'wild' && id !== 'scatter')
  for (const length of [3, 4, 5]) {
    const positions = [0, 1, 2, 3, 4].slice(0, length)
    const result = evaluate(board({ wild: positions }))
    assert.equal(result.win, Math.max(...regular.map(id => PAYTABLE[id][length - 3])))
    assert.equal(result.matches.length, 1)
  }
})

test('Wilds in a longer natural match do not pay an extra Wild-only award', () => {
  const result = evaluate(board({ semla: [0], wild: [5, 10, 15], sugar: [20] }))
  assert.equal(result.win, PAYTABLE.semla[1] + PAYTABLE.sugar[1])
  assert.equal(result.matches.length, 2)
  assert.deepEqual(result.positions, [0, 5, 10, 15, 20])
})

test('gravity preserves survivor order and moves each refill from above the board', () => {
  const before = board({ cookie: [0], bread: [15], sugar: [5, 10, 20] })
  const { board: after, drops } = avalanche(before, [5, 10, 20], () => rollFor('dough'))
  assert.deepEqual(after, board({ dough: [0, 5, 10], cookie: [15], bread: [20] }))
  const distances = Array(25).fill(0)
  distances[0] = distances[5] = distances[10] = distances[15] = 3
  distances[20] = 1
  assert.deepEqual(drops, distances)
})

test('a vertical win drops a horizontal win into place, then the chain settles', () => {
  const before = board({ sugar: [6, 11, 16], dough: [1, 17, 18] })
  const queue = ['bread', 'cinnamon', 'muffin', 'recipe', 'cookie', 'sugar']
  const random = () => rollFor(queue.shift())
  const first = evaluate(before)
  assert.deepEqual(first.positions, [6, 11, 16])
  const second = avalanche(before, first.positions, random).board
  const next = evaluate(second)
  assert.deepEqual(next.positions, [16, 17, 18])
  assert.equal(first.win + next.win, PAYTABLE.sugar[0] + PAYTABLE.dough[0])
  const settled = avalanche(second, next.positions, random).board
  assert.equal(evaluate(settled).win, 0)
  assert.equal(queue.length, 0)
})
