import assert from 'node:assert/strict'
import test from 'node:test'
import { avalanche, evaluate, HIGH_SYMBOLS, PAYTABLE, SIDE, spinBoard, startRound } from '../src/game.ts'

const cells = SIDE * SIDE
const last = 1 - Number.EPSILON

test('Creamy triggers below 5% and a new ordinary spin has no held cells', () => {
  const rolls = [.05 - Number.EPSILON, ...Array(cells + 2).fill(last), .05, ...Array(cells).fill(0)]
  const random = () => rolls.shift()
  const first = startRound(random)
  assert.equal(first.creamy.positions.length, 10)
  assert.equal(first.creamy.symbol, 'semla')
  assert.deepEqual(startRound(random), { board: spinBoard(() => 0), creamy: null, codeBrown: null })
  assert.equal(rolls.length, 0)
})

test('all six cell counts and four shared highs work with distinct, ordered cream positions', () => {
  assert.deepEqual(HIGH_SYMBOLS, ['croissant', 'cinnamon', 'muffin', 'semla'])
  const picks = [last, .4, .75, 0, .19, .87, .31, .68, .47, .12]
  for (let count = 5; count <= 10; count++) {
    for (const [index, high] of HIGH_SYMBOLS.entries()) {
      const regular = Array.from({ length: cells }, (_, i) => (i + .5) / cells)
      const rolls = [0, (count - 5 + .5) / 6, ...picks.slice(0, count), (index + .5) / 4, ...regular.slice(0, cells - count)]
      const expected = spinBoard(() => regular.shift()).slice(0, cells - count)
      const { creamy, board } = startRound(() => rolls.shift())
      assert.equal(rolls.length, 0)
      assert.equal(creamy.symbol, high)
      assert.equal(creamy.positions.length, count)
      assert.deepEqual(creamy.positions, [...new Set(creamy.positions)].sort((a, b) => a - b))
      assert.equal(creamy.positions[0], 0)
      assert.equal(creamy.positions.at(-1), cells - 1)
      for (const position of creamy.positions) assert.equal(board[position], high)
      assert.deepEqual(board.filter((_, i) => !creamy.positions.includes(i)), expected)
    }
  }
})

test('a creamed five pays once and its symbols clear in the normal avalanche', () => {
  const rolls = [0, 0, 0, 0, 0, 0, 0, 0]
  // Alternate ordinary symbols below the locked row to isolate its win.
  rolls.push(...Array.from({ length: cells - SIDE }, (_, i) => i % 2 ? .5 : 0))
  const { board, creamy } = startRound(() => rolls.shift())
  assert.deepEqual(creamy.positions, [0, 1, 2, 3, 4])
  const result = evaluate(board)
  assert.equal(result.win, PAYTABLE.croissant[2])
  assert.deepEqual(result.positions, creamy.positions)
  const refill = avalanche(board, result.positions, () => last)
  assert.deepEqual(refill.board, [...Array(SIDE).fill('scatter'), ...board.slice(SIDE)])
  assert.equal(evaluate(refill.board).win, 0)
})
