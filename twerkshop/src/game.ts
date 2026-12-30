import type { SymbolId } from './symbols'

export const SIDE = 5
export const BET = 100 // All stake and prize amounts are integer cents.

export type WinTier = 'Big Win' | 'Mega Win' | 'Super Mega Win'

export function winTier(roundWin: number, bet = BET): WinTier | null {
  if (roundWin >= 15 * bet) return 'Super Mega Win'
  if (roundWin >= 12 * bet) return 'Mega Win'
  if (roundWin >= 8 * bet) return 'Big Win'
  return null
}

// Relative weights for ordinary positions and all avalanche refills.
export const WEIGHTS = {
  dough: 1160, sugar: 1160, sweeteners: 1160, recipe: 1160,
  baguette: 780, sandwich: 780, cookie: 780, bread: 780,
  croissant: 440, cinnamon: 440, muffin: 440, semla: 440,
  wild: 397, scatter: 86.2,
} as const satisfies Record<SymbolId, number>

// Entries are for a single maximal match of 3, 4 or 5. Scatters are reserved for the bonus.
const low = [20, 50, 150] as const
const medium = [40, 100, 300] as const
const high = [80, 200, 600] as const
export const PAYTABLE = {
  dough: low, sugar: low, sweeteners: low, recipe: low,
  baguette: medium, sandwich: medium, cookie: medium, bread: medium,
  croissant: high, cinnamon: high, muffin: high, semla: high,
  wild: high, scatter: [0, 0, 0],
} as const satisfies Record<SymbolId, readonly [number, number, number]>

// Give Scatter its own interval so its frequency can be tuned independently
// without expanding the pool or changing the mix in a blocked column.
const withoutScatter = (Object.keys(WEIGHTS) as SymbolId[]).flatMap(id =>
  id === 'scatter' ? [] : Array<SymbolId>(WEIGHTS[id]).fill(id))
export const TOTAL_WEIGHT = withoutScatter.length + WEIGHTS.scatter

export function drawSymbolId(random: () => number, hasScatter: boolean): SymbolId {
  const draw = random() * (hasScatter ? withoutScatter.length : TOTAL_WEIGHT)
  return draw >= withoutScatter.length ? 'scatter' : withoutScatter[Math.floor(draw)]
}

// Regular and feature deals all fill the unlocked cells in row order.
// One random draw per cell, even when its column already has a Scatter.
function fillOpening(board: BoardSymbol[], random: () => number, draw: typeof drawSymbolId, scatters: number[] = []) {
  const occupied = Array<boolean>(SIDE).fill(false)
  // Reserve the entire column before drawing any cells above a demo cake.
  for (const i of scatters) {
    board[i] = 'scatter'
    occupied[i % SIDE] = true
  }
  for (let i = 0; i < board.length; i++) {
    const col = i % SIDE
    board[i] ??= draw(random, occupied[col])
    if (board[i] === 'scatter') occupied[col] = true
  }
}

export function spinBoard(random = Math.random, draw = drawSymbolId): SymbolId[] {
  const board = new Array<SymbolId>(SIDE * SIDE)
  fillOpening(board, random, draw)
  return board
}

export const HIGH_SYMBOLS = ['croissant', 'cinnamon', 'muffin', 'semla'] as const satisfies readonly SymbolId[]
export type Creamy = { positions: number[], symbol: typeof HIGH_SYMBOLS[number] }
export type Brownie = { kind: 'brownie', multiplier: 2 | 3 | 5, line: number }
export type BoardSymbol = SymbolId | Brownie
export type CodeBrown = { vertical: boolean, paths: { positions: number[], symbol: Brownie }[] }
type Opening = { board: BoardSymbol[], creamy: Creamy | null, codeBrown: CodeBrown | null }
const cells = Array.from({ length: SIDE * SIDE }, (_, index) => index)
const axis = Array.from({ length: SIDE }, (_, index) => index)
const lines = [
  ...axis.map(row => axis.map(col => row * SIDE + col)),
  ...axis.map(col => axis.map(row => row * SIDE + col)),
]

// Return board indices in reel landing order, regardless of row or gaps.
export function scatterPositions(board: readonly BoardSymbol[]): number[] {
  const positions: number[] = []
  for (let col = 0; col < SIDE; col++) {
    for (let i = col; i < board.length; i += SIDE) {
      if (board[i] !== 'scatter') continue
      positions.push(i)
      break
    }
  }
  return positions
}

export function freeRolls(scatterCount: number): number {
  if (scatterCount >= 5) return 20
  if (scatterCount === 4) return 15
  return scatterCount === 3 ? 10 : 0
}

function codeBrownRound(random: () => number, draw: typeof drawSymbolId): Opening {
  // Two or three parallel Wild lines pay much more than a single line.
  const pathsDraw = random()
  const count = pathsDraw < .802 ? 1 : pathsDraw < .98 ? 2 : 3
  const vertical = random() < .5
  const available = axis.slice()
  const paths: CodeBrown['paths'] = []
  const board = new Array<BoardSymbol>(cells.length)
  for (let i = 0; i < count; i++) {
    const [line] = available.splice(Math.floor(random() * available.length), 1)
    const positions = lines[line + (vertical ? SIDE : 0)].slice()
    const factorDraw = random()
    const multiplier = factorDraw < .75 ? 2 : factorDraw < .95 ? 3 : 5
    const symbol: Brownie = { kind: 'brownie', multiplier, line }
    paths.push({ positions, symbol })
    for (const index of positions) board[index] = symbol
  }
  fillOpening(board, random, draw)
  return { board, creamy: null, codeBrown: { vertical, paths } }
}

function creamyRound(random: () => number, draw: typeof drawSymbolId): Opening {
  const count = 5 + Math.floor(random() * 6)
  const remaining = cells.slice()
  const positions: number[] = []
  for (let i = 0; i < count; i++) {
    const index = Math.floor(random() * remaining.length)
    positions.push(remaining.splice(index, 1)[0])
  }
  positions.sort((a, b) => a - b)

  const symbol = HIGH_SYMBOLS[Math.floor(random() * HIGH_SYMBOLS.length)]
  const board = new Array<SymbolId>(cells.length)
  for (const i of positions) board[i] = symbol
  fillOpening(board, random, draw)
  return { board, creamy: { positions, symbol }, codeBrown: null }
}

// One draw gives each feature a disjoint 5% interval. Refills never retrigger.
export function startRound(random = Math.random, draw = drawSymbolId): Opening {
  const trigger = random()
  if (trigger >= .95) return codeBrownRound(random, draw)
  if (trigger < .05) return creamyRound(random, draw)
  return { board: spinBoard(random, draw), creamy: null, codeBrown: null }
}

export type DemoFeature = 'creamy' | 'codeBrown' | 'bonus'

// Replace only the trigger. Natural Scatters in the other two columns or
// in an avalanche can still upgrade the guaranteed ten rolls to 15 or 20.
export function startDemoRound(feature: DemoFeature, random = Math.random): Opening {
  if (feature === 'creamy') return creamyRound(random, drawSymbolId)
  if (feature === 'codeBrown') return codeBrownRound(random, drawSymbolId)
  const board = new Array<SymbolId>(cells.length)
  fillOpening(board, random, drawSymbolId, [5, 17, 9])
  return { board, creamy: null, codeBrown: null }
}

export type Match = { symbol: SymbolId, positions: number[], win: number, multiplier?: number }

function isWild(symbol: BoardSymbol) {
  return symbol === 'wild' || typeof symbol === 'object'
}

// After a drop, two brownies from the same original path can land in one
// match. Count their line once, even when other lines have the same value.
function brownieMultiplier(board: readonly BoardSymbol[], positions: number[]) {
  const counted = new Set<number>()
  let multiplier = 0
  for (const i of positions) {
    const symbol = board[i]
    if (typeof symbol === 'string' || counted.has(symbol.line)) continue
    counted.add(symbol.line)
    multiplier += symbol.multiplier
  }
  return multiplier
}

export function evaluate(board: readonly BoardSymbol[]) {
  const matches: Match[] = []
  const removed = new Set<number>()
  let win = 0

  for (const line of lines) {
    for (let i = 0; i < SIDE; i++) {
      const symbol = board[line[i]]
      if (typeof symbol !== 'string' || symbol === 'scatter') continue

      // Start only at the first natural in the run, including any leading Wilds.
      // A A W A A pays the five once. A A W B B pays two distinct threes.
      let start = i
      while (start > 0 && isWild(board[line[start - 1]])) start--
      if (start < i && symbol === 'wild') continue
      if (start > 0 && board[line[start - 1]] === symbol) continue

      let end = i + 1
      while (end < SIDE && (board[line[end]] === symbol || isWild(board[line[end]]))) end++
      const length = end - start
      if (length < 3) continue

      // Isolated all-Wild runs stand in for the highest ordinary symbol. If an
      // adjacent natural can use these Wilds, the longer match already pays.
      if (symbol === 'wild' && (
        (start > 0 && board[line[start - 1]] !== 'scatter') ||
        (end < SIDE && board[line[end]] !== 'scatter')
      )) continue

      const positions = line.slice(start, end)
      const multiplier = brownieMultiplier(board, positions)
      // Brownies may extend a natural win, never an all-substitute award.
      if (symbol === 'wild' && multiplier) continue
      const prize = PAYTABLE[symbol][length - 3] * (multiplier || 1)
      const match: Match = { symbol, positions, win: prize }
      if (multiplier) match.multiplier = multiplier
      matches.push(match)
      win += prize
      for (const position of positions) removed.add(position)
    }
  }
  return { matches, positions: [...removed], win }
}

// drops[to] is the travel distance in rows. New symbols start above row zero.
export function avalanche(board: readonly BoardSymbol[], positions: readonly number[], random = Math.random, draw = drawSymbolId) {
  const next = new Array<BoardSymbol>(board.length)
  const drops = new Array<number>(board.length)
  for (let col = 0; col < SIDE; col++) {
    let gaps = 0
    let hasScatter = false
    for (let row = SIDE - 1; row >= 0; row--) {
      const from = row * SIDE + col
      if (positions.includes(from)) {
        gaps++
        continue
      }
      const to = from + gaps * SIDE
      next[to] = board[from]
      if (next[to] === 'scatter') hasScatter = true
      drops[to] = gaps
    }
    for (let row = gaps - 1; row >= 0; row--) {
      const to = row * SIDE + col
      next[to] = draw(random, hasScatter)
      if (next[to] === 'scatter') hasScatter = true
      drops[to] = gaps
    }
  }
  return { board: next, drops }
}
