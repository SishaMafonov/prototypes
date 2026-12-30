import { avalanche, BET, drawSymbolId, evaluate, freeRolls, scatterPositions, startRound, TOTAL_WEIGHT, WEIGHTS } from '../src/game.ts'
import { BONUS_SIDE, bonusWin, collect, MENU_PRIZES, PASTRIES, rollBonus } from '../src/bonusRules.ts'

// Run with Node.js 26: node tools/simulate.mjs [rounds] [seed] [--precision]
const rounds = Number(process.argv[2] ?? 1_000_000)
const seed = Number(process.argv[3] ?? 42)
if (!Number.isSafeInteger(rounds) || rounds < 2 || !Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) {
  throw new Error('Expected at least two rounds and an unsigned 32-bit seed')
}

// Separate SFC32 streams let us compare bonus changes on identical paid spins.
// The browser uses Math.random. These seeds only affect the simulation.
function stream(seed, channel) {
  let a = seed | 0, b = 0x243f6a88, c = channel, d = 1
  function draw() {
    const t = (a + b + d) | 0
    d = (d + 1) | 0
    a = b ^ (b >>> 9)
    b = (c + (c << 3)) | 0
    c = (((c << 21) | (c >>> 11)) + t) | 0
    return (t >>> 0) / 4294967296
  }
  for (let i = 0; i < 20; i++) draw()
  return draw
}
const random = stream(seed, 0)
const bonusRandom = stream(seed, 1)

function settle(opening, rng, draw = drawSymbolId) {
  let board = opening.board
  let win = 0
  let cascades = 0
  for (;;) {
    const result = evaluate(board)
    if (!result.positions.length) break
    win += result.win
    cascades++
    board = avalanche(board, result.positions, rng, draw).board
  }
  return { win, cascades, rolls: freeRolls(scatterPositions(board).length) }
}

// Each observation is one paid round, including all its avalanches and free
// rolls. Summing both prizes before squaring preserves their covariance.
function sample() {
  return { hits: 0, paid: 0, squared: 0 }
}
function record(stats, win) {
  if (win > 0) stats.hits++
  stats.paid += win
  stats.squared += win * win
}

const base = sample()
const bonus = sample()
const overall = sample()
const regular = { rounds: 0, paid: 0, hits: 0 }
const creamy = { rounds: 0, paid: 0, hits: 0 }
const codeBrown = { rounds: 0, paid: 0, hits: 0 }
const awards = new Map([10, 15, 20].map(rolls => [rolls, 0]))
let triggers = 0
let free = 0
let missed = 0
let cascades = 0
for (let round = 0; round < rounds; round++) {
  const opening = startRound(random)
  const group = opening.creamy ? creamy : opening.codeBrown ? codeBrown : regular
  const { win, rolls, cascades: drops } = settle(opening, random)
  cascades += drops
  let extra = 0
  if (rolls) {
    triggers++
    free += rolls
    awards.set(rolls, awards.get(rolls) + 1)
    let totals = { cash: 0, multiplier: 0 }
    for (let i = 0; i < rolls; i++) {
      const { matches, prizes, picked } = rollBonus(bonusRandom)
      if (!matches.length) missed++
      totals = collect(totals, prizes[picked], matches.length)
    }
    extra = bonusWin(win, totals, BET)
  }
  group.rounds++
  if (win > 0) group.hits++
  group.paid += win
  record(base, win)
  record(bonus, extra)
  record(overall, win + extra)
}

const pct = (n, total) => total ? (100 * n / total).toFixed(4) + '%' : 'n/a'
console.log(`${rounds} paid rounds, seed ${seed}, ${cascades} avalanches`)
for (const [label, group] of [['Regular', regular], ['Creamy', creamy], ['Code brown', codeBrown]]) {
  console.log(`${label}: ${group.rounds} rounds (${pct(group.rounds, rounds)}), ` +
    `${pct(group.hits, group.rounds)} hit rate, ${pct(group.paid, group.rounds * BET)} within-group RTP, ` +
    `${pct(group.paid, rounds * BET)} base contribution`)
}
console.log(`Bonus triggers: ${triggers} (${pct(triggers, rounds)})`)
for (const [rolls, count] of awards) {
  console.log(`${rolls} free rolls: ${count} rounds (${pct(count, rounds)})`)
}
console.log(`Free rolls with no match: ${missed} of ${free} (${pct(missed, free)})`)
function estimate(stats) {
  const mean = stats.paid / rounds
  const variance = Math.max(0, stats.squared - stats.paid * mean) / (rounds - 1)
  return { mean, margin: 1.96 * Math.sqrt(variance / rounds) }
}
function interval({ mean, margin }) {
  return `${pct(mean, BET)} (approximate 95% CI ${pct(mean - margin, BET)} to ${pct(mean + margin, BET)})`
}
for (const [label, stats] of [['Base', base], ['Bonus', bonus], ['Overall', overall]]) {
  console.log(`${label} RTP ${interval(estimate(stats))}, ` +
    `${pct(stats.hits, rounds)} of paid rounds won`)
}

// Rare triggers make the bonus estimate noisy even in millions of ordinary
// rounds. Optionally estimate it again by importance sampling. Only this
// second, independent run changes the eligible Scatter probability.
if (process.argv.includes('--precision')) {
  const rng = stream(seed, 2)
  const p = WEIGHTS.scatter / TOTAL_WEIGHT
  const q = .09
  let likelihood = 1
  function draw(random, blocked) {
    if (!blocked) {
      if (random() < q) {
        likelihood *= p / q
        return 'scatter'
      }
      likelihood *= (1 - p) / (1 - q)
    }
    return drawSymbolId(random, true)
  }

  // Independent uniform drum: every cell has a 1/5 chance of matching,
  // including when one of the pastries is missing from the entire board.
  const meanMatches = BONUS_SIDE ** 2 / PASTRIES.length
  const tickets = MENU_PRIZES.reduce((sum, prize) => sum + prize.weight, 0)
  const meanRoll = MENU_PRIZES.reduce((totals, prize) =>
    collect(totals, prize, meanMatches * prize.weight / tickets), { cash: 0, multiplier: 0 })
  const weighted = sample()
  let frequency = 0
  for (let i = 0; i < rounds; i++) {
    likelihood = 1
    const { win, rolls } = settle(startRound(rng, draw), rng, draw)
    if (rolls) frequency += likelihood
    record(weighted, likelihood * rolls * bonusWin(win, meanRoll, BET))
  }
  const a = estimate(base)
  const b = estimate(weighted)
  console.log(`Weighted bonus trigger rate ${pct(frequency, rounds)} (1 in ${Math.round(rounds / frequency)})`)
  console.log(`Weighted bonus RTP ${interval(b)}`)
  console.log(`Base plus weighted bonus RTP ${interval({
    mean: a.mean + b.mean, margin: Math.hypot(a.margin, b.margin),
  })}`)
}
