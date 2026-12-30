import assert from 'node:assert/strict'
import test from 'node:test'
import { avalanche, evaluate, freeRolls, scatterPositions, SIDE, startRound } from '../src/game.ts'

const last = 1 - Number.EPSILON
const alternating = () => Array.from({ length: SIDE * SIDE }, (_, i) => i % 2 ? 'sugar' : 'dough')

function assertScatters(board, expected) {
  // Inspect the raw count as well so a duplicate hidden by column scanning fails.
  assert.equal(board.filter(id => id === 'scatter').length, expected.length)
  assert.deepEqual(scatterPositions(board), expected)
}

test('Scatters count across gaps and arbitrary rows, with a single award for each tier', () => {
  const placements = [[], [22], [15, 9], [20, 2, 14], [5, 21, 3, 24], [20, 1, 17, 8, 14]]
  for (const [count, positions] of placements.entries()) {
    const board = alternating()
    for (const i of positions) board[i] = 'scatter'
    assertScatters(board, positions)
    assert.equal(freeRolls(scatterPositions(board).length), [0, 0, 0, 10, 15, 20][count])
    assert.equal(evaluate(board).win, 0)
  }
})

test('opening draws allow only one Scatter per available column, even on repeated Scatter attempts', () => {
  for (const [prefix, unlocked, expected] of [
    [[.5], 25, [0, 1, 2, 3, 4]],
    [Array(8).fill(0), 20, [5, 6, 7, 8, 9]],           // Creamy holds row 0.
    [[.95, .9, 0, 0, 0, 0, 0], 15, [2, 3, 4]],         // Brownies hold columns 0 and 1.
    [[.95, .9, .5, 0, 0, 0, 0], 15, [10, 11, 12, 13, 14]], // Brownies hold rows 0 and 1.
  ]) {
    const draws = [...prefix, ...Array(unlocked).fill(last)]
    const { board } = startRound(() => {
      assert.ok(draws.length, 'unexpected extra draw')
      return draws.shift()
    })
    assert.equal(draws.length, 0)
    assertScatters(board, expected)
  }
})

test('a falling Scatter blocks its own column while fresh Scatters can upgrade the settled award', () => {
  const before = alternating()
  before[0] = before[4] = 'scatter'
  before[10] = before[11] = before[12] = 'muffin'
  assert.equal(freeRolls(scatterPositions(before).length), 0)
  const win = evaluate(before)
  assert.deepEqual(win.positions, [10, 11, 12])
  const { board, drops } = avalanche(before, win.positions, () => last)
  assert.equal(drops[5], 1)
  assertScatters(board, [5, 1, 2, 4])
  assert.equal(evaluate(board).win, 0)
  assert.equal(freeRolls(scatterPositions(board).length), 15)
})

test('a refill can add only one Scatter even with three gaps in the same column', () => {
  const before = alternating()
  before[0] = before[7] = before[13] = before[24] = 'scatter'
  assert.equal(freeRolls(scatterPositions(before).length), 15)
  before[11] = before[16] = before[21] = 'cookie'
  const { positions } = evaluate(before)
  assert.deepEqual(positions, [11, 16, 21])
  const { board } = avalanche(before, positions, () => last)
  assertScatters(board, [0, 11, 7, 13, 24])
  assert.equal(freeRolls(scatterPositions(board).length), 20)
})
