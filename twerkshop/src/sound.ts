import { bigWinMix, music, play } from './audio'
import { titleMs } from './featureTitle'
import type { CodeBrown, WinTier } from './game'
import type { Pastry } from './bonusRules'
import {
  biteImpactMs, brownieRevealMs, collectionMs, creamLandingMs, cryMs, cueTrack,
  pourEndMs, pourImpactMs, pourStartMs, spinAt, stopMs, winSplashes, type Cue,
} from './soundTiming'

// Vary the performance without consuming any draws from the game.
const splash = (i: number, level: number) => play('splat', level, [.94, 1.08, .87, 1.14, 1][i % 5])
const notes = [.5, .5612, .62996, .74915, .8409, 1]

export function openingSounds(coated: number, brown: CodeBrown | null, still: boolean) {
  const cues: Cue[] = []
  if (coated) {
    music('creamy')
    for (let i = 0; i < (still ? 1 : coated); i++) {
      const at = still ? 1000 : titleMs + creamLandingMs(i, coated)
      cues.push([at, () => splash(i, .49)])
    }
  } else if (brown) {
    music('codeBrown')
    brown.paths.forEach(({ positions, symbol }, path) => {
      positions.forEach((_, i) => {
        if (still && i > 0) return
        const at = still ? 1000 + path * 85 : titleMs + brownieRevealMs(path, i)
        const pitch = symbol.multiplier === 2 ? .5 : symbol.multiplier === 3 ? .63 : .75
        cues.push([at, () => play('bell', .34, pitch * (1 + i * .06))])
      })
    })
  }
  return cueTrack(cues)
}

export function winSounds(count: number, still: boolean) {
  const cues: Cue[] = [[0, () => play('pop', .39, .87 + count % 5 * .06)]]
  if (!still) {
    cues.push([840, () => play('pop', .19, 1.28)], [1670, () => play('pop', .23, 1.06)])
    if (count > 5) cues.push([1830, () => play('pop', .23, .86)])
  }
  return cueTrack(cues)
}

export function burstSound(coated: boolean) {
  play('pop', .45, .86)
  if (coated) splash(1, .32)
}

export function bigWinSounds(tier: WinTier, still: boolean) {
  bigWinMix(true)
  // The shortened presentation uses just the final trumpet cadence.
  play('fanfare', .67, 1, still ? 3.95 : 0)
  const cues: Cue[] = []
  if (still) {
    cues.push([200, () => splash(0, .3)])
  } else if (tier === 'Super Mega Win') {
    cues.push([pourStartMs, () => play('pour', .75, 3540 / (pourEndMs - pourStartMs))])
    cues.push([pourImpactMs, () => splash(0, .38)])
  } else {
    winSplashes[tier].forEach((at, i) => cues.push([at, () => splash(i, .34)]))
  }
  return cueTrack(cues)
}

export function drumSounds(matches: number, still: boolean) {
  const cues: Cue[] = []
  // The recording's final ratchet lands at the drum stop.
  if (still) cues.push([0, () => play('drum', .48, 1, (stopMs - spinAt - 450) / 1000)])
  else cues.push([spinAt, () => play('drum', .66)])
  const hits = still ? Math.min(matches, 1) : matches
  for (let i = 0; i < hits; i++) {
    const at = still ? 900 : collectionMs(i, hits)
    const pitch = notes[Math.round(i * (notes.length - 1) / Math.max(1, hits - 1))]
    cues.push([at, () => play('bell', .38 * Math.min(1, Math.sqrt(7 / hits)), pitch)])
  }
  return cueTrack(cues)
}

const voices: Record<Pastry, number> = {
  chocoDonut: .88, creamDonut: 1.14, chocolateMuffin: .94, cupcake: 1.23, cinnamon: 1,
}

export function biteSounds(item: Pastry, woman: boolean, still: boolean) {
  return cueTrack([
    [still ? 0 : biteImpactMs, () => play('chomp', .68, woman ? 1.08 : .93)],
    [still ? 350 : cryMs, () => {
      if (still) play('whimper', .3, 1.25, .79)
      else play(woman ? 'whimper' : 'cry', woman ? .46 : .34, voices[item])
    }],
  ])
}
