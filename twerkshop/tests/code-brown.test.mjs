import assert from 'node:assert/strict'
import test from 'node:test'
import { avalanche, evaluate, PAYTABLE, SIDE, startRound } from '../src/game.ts'

const last = 1 - Number.EPSILON
const brownie = (line, multiplier) => Object.freeze({ kind: 'brownie', line, multiplier })
const board = cells => Object.freeze(Object.assign(Array(SIDE * SIDE).fill('scatter'), cells))

test('one trigger draw gives Creamy 5%, ordinary spins 90% and Code brown 5%', () => {
  for (const roll of [0, .05 - Number.EPSILON, .05, .95 - Number.EPSILON, .95, last]) {
    const { creamy, codeBrown } = startRound(() => roll)
    assert.equal(Boolean(creamy), roll < .05)
    assert.equal(Boolean(codeBrown), roll >= .95)
  }
})

test('Code brown weights one, two and three paths separately from the line multiplier', () => {
  const counts = [0, 0, 0]
  const factors = { 2: 0, 3: 0, 5: 0 }
  for (let i = 0; i < 1000; i++) {
    const draw = (i + .5) / 1000
    const rolls = [.95, draw, 0, 0, draw]
    const { codeBrown } = startRound(() => rolls.shift() ?? 0)
    counts[codeBrown.paths.length - 1]++
    factors[codeBrown.paths[0].symbol.multiplier]++
  }
  assert.deepEqual(counts, [802, 178, 20])
  assert.deepEqual(factors, { 2: 750, 3: 200, 5: 50 })
})

test('one to three parallel paths each cover five cells from the starting edge with a shared multiplier', () => {
  for (const vertical of [false, true]) {
    for (const count of [1, 2, 3]) {
      // Repeatedly picking the first remaining line must still give distinct lines.
      const picks = [0, 0, 0, .75, last, .95].slice(0, 2 * count)
      const rolls = [.95, [0, .802, .98][count - 1], vertical ? 0 : .5, ...picks]
      const { codeBrown, board: cells } = startRound(() => rolls.shift() ?? last)
      assert.equal(codeBrown.vertical, vertical)
      assert.equal(codeBrown.paths.length, count)
      for (const [i, path] of codeBrown.paths.entries()) {
        const line = [0, 1, 4][i]
        const expected = brownie(line, [2, 3, 5][i])
        assert.deepEqual(path.symbol, expected)
        const positions = Array.from({ length: SIDE }, (_, j) => vertical ? j * SIDE + line : line * SIDE + j)
        assert.deepEqual(path.positions, positions)
        for (const position of positions) assert.deepEqual(cells[position], expected)
      }
      assert.equal(cells.filter(id => id === 'scatter').length, vertical ? SIDE - count : SIDE)
      // Isolate the brownies from any ordinary Wild runs in the rest of the deal.
      const isolated = cells.map(id => typeof id === 'string' ? 'scatter' : id)
      assert.deepEqual(evaluate(isolated), { matches: [], positions: [], win: 0 })
    }
  }
})

test('brownies and regular Wilds need a paying natural to form a multiplied win', () => {
  const cells = board({
    0: brownie(0, 2), 1: 'wild', 2: brownie(2, 3), 3: 'wild', 4: brownie(4, 5),
    11: 'wild', 12: brownie(2, 3), 13: 'wild',
  })
  assert.deepEqual(evaluate(cells), { matches: [], positions: [], win: 0 })
})

test('different contributing paths add their multipliers even when two have the same value', () => {
  const cells = board({ 0: brownie(0, 2), 1: brownie(1, 2), 2: 'bread', 3: brownie(3, 5), 4: 'wild' })
  const result = evaluate(cells)
  assert.equal(result.matches.length, 1)
  assert.equal(result.matches[0].multiplier, 9)
  assert.equal(result.win, PAYTABLE.bread[2] * 9)
})

test('a path counts once per match, including overlapping horizontal and vertical matches', () => {
  const cells = board({
    1: 'muffin', 6: 'muffin',
    10: 'dough', 11: brownie(2, 3), 12: brownie(2, 3), 13: 'bread', 14: 'bread',
    23: brownie(4, 5),
  })
  const result = evaluate(cells)
  assert.equal(result.matches.length, 3)
  assert.equal(result.win, 3 * (PAYTABLE.dough[0] + PAYTABLE.bread[1] + PAYTABLE.muffin[0]))
  assert.deepEqual(result.positions.toSorted((a, b) => a - b), [1, 6, 10, 11, 12, 13, 14])
})

test('unused brownies keep their original path through a fall and clear normally after winning', () => {
  const cells = board({
    0: brownie(0, 2), 10: 'muffin', 15: 'muffin', 20: 'muffin',
    16: brownie(3, 5), 17: 'sugar',
  })
  const first = evaluate(cells)
  assert.equal(first.win, PAYTABLE.muffin[0])
  const refills = [0, .5, 0, .5, 0, .5]
  const fallen = avalanche(cells, first.positions, () => refills.shift()).board
  assert.deepEqual(fallen[15], brownie(0, 2))
  const second = evaluate(fallen)
  assert.equal(second.win, PAYTABLE.sugar[0] * 7)
  assert.deepEqual(second.positions, [15, 16, 17])
  const settled = avalanche(fallen, second.positions, () => refills.shift()).board
  assert.deepEqual(settled, board({
    0: 'baguette', 1: 'dough', 2: 'baguette', 5: 'dough', 10: 'baguette', 15: 'dough',
  }))
  assert.equal(evaluate(settled).win, 0)
})
