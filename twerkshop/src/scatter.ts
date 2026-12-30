import { scatterPositions, SIDE, type BoardSymbol } from './game'
import { glint } from './featureTitle'

type Spotlight = { col: number, start: number, end: number }
export type Landings = {
  positions: number[]
  stops: number[]
  duration: number
  spotlights: Spotlight[]
}

// Only actual landings count. A Scatter carried down by gravity is already
// known, and a column filled with locked feature symbols has nothing to reveal.
function schedule(board: readonly BoardSymbol[], stops: number[], eligible: boolean[], interval: number): Landings {
  const positions = scatterPositions(board)
  const times = positions.map(i => eligible[i % SIDE] ? stops[i % SIDE] : 0).sort((a, b) => a - b)
  const second = times[1] ?? Infinity
  const spotlights: Spotlight[] = []
  let start = second
  for (let col = 0; col < SIDE; col++) {
    if (!eligible[col] || stops[col] <= second) continue
    const end = start + interval
    spotlights.push({ col, start, end })
    stops[col] = end
    start = end
  }
  return { positions, stops, duration: Math.max(...stops), spotlights }
}

export function spinLandings(board: readonly BoardSymbol[], brakeAt: number, held: number[]) {
  const stops = Array.from({ length: SIDE }, (_, col) => brakeAt + 620 + col * 105)
  const available = stops.map((_, col) => held.filter(i => i % SIDE === col).length < SIDE)
  return schedule(board, stops, available, 1100)
}

export function dropLandings(previous: readonly BoardSymbol[], board: readonly BoardSymbol[], drops: number[]) {
  const stops = Array.from({ length: SIDE }, (_, col) => 460 + col * 32)
  const existing = scatterPositions(previous).map(i => i % SIDE)
  const available = stops.map((_, col) => drops[col] > 0 && !existing.includes(col))
  return schedule(board, stops, available, 620)
}

// Local coordinates are centered in a single 100-unit tile. The core stays
// bright in the cached resting art, even when the reels are idle.
export function scatterGlow(ctx: CanvasRenderingContext2D, pulse = 0) {
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(-45, -45, 90, 90, 9)
  ctx.strokeStyle = '#00fff7'
  ctx.lineWidth = 7 + 4 * pulse
  ctx.shadowColor = '#00ffed'
  ctx.shadowBlur = 10 * ctx.getTransform().a
  ctx.stroke()
  ctx.strokeStyle = '#ffffef'
  ctx.lineWidth = 2.5 + pulse
  ctx.stroke()
  glint(ctx, -42, -41, 7 + 4 * pulse)
  glint(ctx, 42, 41, 7 + 4 * pulse)
  ctx.restore()
}

export function drawAnticipation(ctx: CanvasRenderingContext2D, plan: Landings, ms: number) {
  const active = plan.spotlights.find(s => ms >= s.start && ms < s.end)
  if (!active) return
  const t = (ms - active.start) / (active.end - active.start)
  const pulse = Math.sin(t * Math.PI * 3) ** 2
  for (const i of plan.positions) {
    // A surviving cake may still be falling toward its new row. Its cached
    // glow follows the tile until the reel has actually come to rest.
    if (ms < plan.stops[i % SIDE]) continue
    ctx.save()
    ctx.translate((i % SIDE + .5) * 100, (Math.floor(i / SIDE) + .5) * 100)
    scatterGlow(ctx, pulse)
    ctx.restore()
  }

  ctx.save()
  ctx.translate(active.col * 100, 0)
  const shine = ctx.createLinearGradient(0, 0, 100, 0)
  shine.addColorStop(0, '#fff984cc')
  shine.addColorStop(.25, '#ffc70e15')
  shine.addColorStop(.75, '#ffc70e15')
  shine.addColorStop(1, '#fff984cc')
  ctx.fillStyle = shine
  ctx.fillRect(0, 0, 100, 500)
  ctx.strokeStyle = '#ffae16'
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.roundRect(4, 4, 92, 492, 11)
  ctx.stroke()
  ctx.strokeStyle = '#fffddd'
  ctx.lineWidth = 2.5
  ctx.stroke()
  for (let j = 0; j < 5; j++) {
    const y = 10 + (96 * j + t * 480) % 480
    glint(ctx, 5, y, 10 + pulse * 5)
    glint(ctx, 95, 500 - y, 10 + pulse * 5)
  }
  ctx.restore()
}
