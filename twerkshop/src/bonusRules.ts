export const BONUS_SIDE = 6
export const PASTRIES = ['chocoDonut', 'creamDonut', 'chocolateMuffin', 'cupcake', 'cinnamon'] as const
export type Pastry = typeof PASTRIES[number]

// Each menu item draws independently from 1,000 tickets. Cash is in cents.
export const MENU_PRIZES = [
  { kind: 'cash', value: 100, weight: 175 },
  { kind: 'cash', value: 200, weight: 175 },
  { kind: 'cash', value: 500, weight: 175 },
  { kind: 'cash', value: 1000, weight: 175 },
  { kind: 'multiplier', value: 2, weight: 100 },
  { kind: 'multiplier', value: 3, weight: 100 },
  { kind: 'multiplier', value: 5, weight: 70 },
  { kind: 'multiplier', value: 8, weight: 30 },
] as const
export type MenuPrize = typeof MENU_PRIZES[number]
export type BonusTotals = { cash: number, multiplier: number }
export type BonusRoll = {
  prizes: Record<Pastry, MenuPrize>
  board: Pastry[]
  picked: Pastry
  matches: number[]
}

const tickets = MENU_PRIZES.flatMap(prize => Array<MenuPrize>(prize.weight).fill(prize))

// One pastry sits out the grid each roll. The drum still has all five
// options, so every pastry can be the one that misses.
const assortments = PASTRIES.map(absent => PASTRIES.filter(id => id !== absent))

export function rollBonus(random = Math.random): BonusRoll {
  const pick = <T>(choices: readonly T[]) => choices[Math.floor(random() * choices.length)]
  const prizes = {} as Record<Pastry, MenuPrize>
  for (const id of PASTRIES) prizes[id] = pick(tickets)

  const available = pick(assortments)
  const board = Array.from({ length: BONUS_SIDE * BONUS_SIDE }, () => pick(available))
  // The drum draws from the full menu, even if a pastry is absent from the grid.
  const picked = pick(PASTRIES)
  const matches = board.flatMap((id, i) => id === picked ? [i] : [])
  return { prizes, board, picked, matches }
}

export function collect(before: BonusTotals, prize: MenuPrize, count: number): BonusTotals {
  return { ...before, [prize.kind]: before[prize.kind] + count * prize.value }
}

// Only the extra prize in cents. The triggering round's win is already credited.
export function bonusWin(baseWin: number, totals: BonusTotals, bet: number) {
  return totals.cash + (baseWin || bet) * totals.multiplier
}
