import type { WinTier } from './game'

// Animation and audio share the same scene clocks. Both opening features
// measure time from the end of the title, with zero-based cells and paths.
export const sprayMs = 5000
export const creamFlight = .34
export function creamLandingMs(index: number, count: number) {
  return (index + creamFlight) * sprayMs / count
}

export const sweepEntranceMs = 440
export const sweepStepMs = 650
export const sweepStaggerMs = 170
export function brownieRevealMs(path: number, index: number) {
  const start = path * sweepStaggerMs + sweepEntranceMs
  return start + index * sweepStepMs + .23 * sweepStepMs
}

// Win bun splashes land on the pastry after the airborne droplets appear.
export const winSplashes: Record<WinTier, readonly number[]> = {
  'Big Win': Array.from({ length: 5 }, (_, i) => 860 + i * 740),
  'Mega Win': Array.from({ length: 11 }, (_, i) => 860 + i * 310),
  'Super Mega Win': [],
}
export const pourStartMs = 400
export const pourImpactMs = pourStartMs + 440
export const pourFadeMs = 3650
export const pourEndMs = pourFadeMs + 540

// Bonus drum. Spread multiple launches over the same interval regardless of
// the number of matches. A single pastry leaves as soon as collection starts.
export const spinAt = 1350
export const stopMs = spinAt + 1930
const collectAt = stopMs + 580
const launchSpan = 700
export const pastryFlightMs = 550
export const countedAt = collectAt + launchSpan + pastryFlightMs
export const rollMs = countedAt + 670

export function launchMs(index: number, count: number) {
  return collectAt + launchSpan * index / Math.max(1, count - 1)
}

export function collectionMs(index: number, count: number) {
  return launchMs(index, count) + pastryFlightMs
}

// The bite cutaway starts its own clock after a successful free roll.
export const biteImpactMs = 1800
export const cryMs = biteImpactMs + 650

// Advance only from the animation clock. A resize can redraw a scene without
// replaying sounds, and a background tab never catches up with a burst of cues.
export type Cue = [at: number, fire: () => void]
export function cueTrack(cues: Cue[]) {
  cues.sort(([a], [b]) => a - b)
  let next = 0
  return (elapsed: number) => {
    while (next < cues.length && cues[next][0] <= elapsed) {
      const [at, fire] = cues[next++]
      if (elapsed - at < 160) fire()
    }
  }
}
