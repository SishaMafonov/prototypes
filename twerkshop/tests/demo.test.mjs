import assert from 'node:assert/strict'
import test from 'node:test'
import { freeRolls, scatterPositions, SIDE, startDemoRound, startRound } from '../src/game.ts'

const last = 1 - Number.EPSILON

for (const [feature, trigger] of [['creamy', 0], ['codeBrown', last]]) {
  test(`the ${feature} demo skips only the feature trigger draw`, () => {
    const outcomes = [0, last].map(first => {
      // Feed the same changing sequence to both deals after the ordinary trigger.
      const draws = [first, ...Array.from({ length: 30 }, (_, i) => (i * 13 % 31) / 31)]
      const natural = [trigger, ...draws]
      const expected = startRound(() => natural.shift())
      const demo = startDemoRound(feature, () => draws.shift())
      assert.ok(demo[feature])
      assert.deepEqual(demo, expected)
      assert.deepEqual(draws, natural)
      return demo[feature]
    })
    assert.notDeepEqual(outcomes[0], outcomes[1])
  })
}

test('the bonus demo reserves three columns and leaves all 22 other cells random', () => {
  // Even the first row can try to land Scatters above all three reserved cells.
  for (const [prefix, fill, positions, rolls] of [
    [[], 0, [5, 17, 9], 10],
    [[last, last, last, 0, last], 0, [5, 1, 17, 9], 15],
    [[], last, [5, 1, 17, 3, 9], 20],
  ]) {
    let count = 0
    const { board, creamy, codeBrown } = startDemoRound('bonus', () => prefix[count++] ?? fill)
    assert.equal(count, SIDE * SIDE - 3)
    assert.equal(creamy, null)
    assert.equal(codeBrown, null)
    assert.deepEqual(scatterPositions(board), positions)
    assert.equal(board.filter(id => id === 'scatter').length, positions.length)
    assert.equal(freeRolls(positions.length), rolls)
    assert.equal(board[0], rolls === 10 ? 'dough' : 'wild')
  }
})

test('a demo does not force the next ordinary spin', () => {
  for (const feature of ['creamy', 'codeBrown', 'bonus']) {
    startDemoRound(feature, () => .5)
    const normal = startRound(() => .5)
    assert.equal(normal.creamy, null)
    assert.equal(normal.codeBrown, null)
    assert.deepEqual(scatterPositions(normal.board), [])
  }
})
