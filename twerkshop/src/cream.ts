// All effects share the reels' logical 100-unit cells. They never draw random
// numbers, so resizing or skipping an animation cannot change a round.
import { SIDE } from './game'
import { glint } from './featureTitle'
import { creamFlight } from './soundTiming'

type Pen = CanvasRenderingContext2D
const tau = 2 * Math.PI
const clamp = (x: number) => Math.min(1, Math.max(0, x))

function dot(ctx: Pen, x: number, y: number, radius: number, color: string) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, tau)
  ctx.fill()
}

// Two contours leave a transparent window for the pastry. The longer drips
// stay at the top even as different cells get mirrored swirls.
const frosting = new Path2D(`
  M-46 -35 Q-47 -48 -33 -46 Q-22 -50 -11 -46 Q0 -49 10 -46
  Q24 -49 33 -46 Q49 -48 46 -31 Q49 -22 46 -11 Q50 1 46 12
  Q49 23 46 33 Q48 48 32 46 Q22 49 12 46 Q0 49 -11 46
  Q-23 49 -33 46 Q-48 48 -46 33 Q-50 20 -46 10 Q-49 0 -46 -10
  Q-49 -22 -46 -35 Z
  M-36 -30 Q-35 -39 -29 -35 Q-25 -34 -25 -28 C-25 -21 -19 -22 -19 -28
  Q-19 -37 -11 -36 Q-5 -32 4 -37 Q12 -39 14 -33 C16 -26 22 -28 21 -34
  Q24 -38 30 -36 Q39 -36 36 -26 Q33 -21 38 -14 Q40 -9 36 -3
  Q34 3 39 12 Q41 17 37 25 Q39 39 28 36 Q20 31 12 38
  Q6 40 0 37 Q-8 33 -15 37 Q-20 39 -26 35 Q-39 39 -37 26
  Q-33 20 -38 14 Q-41 7 -37 0 Q-34 -8 -38 -14 Q-40 -21 -36 -30 Z
`)
const folds = new Path2D(`
  M-45 -34 Q-40 -43 -32 -43 M-30 -38 Q-25 -44 -18 -44
  M-10 -38 Q-3 -45 4 -44 M11 -39 Q18 -45 26 -44 M32 -38 Q39 -43 43 -38
`)

function icing(ctx: Pen, index: number, scale = 1) {
  ctx.save()
  ctx.translate((index % SIDE + .5) * 100, (Math.floor(index / SIDE) + .5) * 100)
  ctx.scale(index % 2 ? -scale : scale, scale)
  ctx.lineCap = 'round'
  ctx.lineWidth = 3
  ctx.strokeStyle = '#632039b0'
  ctx.stroke(frosting)
  ctx.fillStyle = '#ecc2af'
  ctx.fill(frosting, 'evenodd')
  ctx.translate(0, -1.6)
  ctx.fillStyle = '#fffdf1'
  ctx.fill(frosting, 'evenodd')
  for (let edge = 0; edge < 4; edge++) {
    ctx.strokeStyle = '#f9dfd0'
    ctx.lineWidth = 1.8
    ctx.stroke(folds)
    const x = ((index * 17 + edge * 31) % 62) - 31
    ctx.strokeStyle = ['#ff4a79', '#36cced', '#ffb420', '#e277f8'][(edge + index) % 4]
    ctx.lineWidth = 2.7
    ctx.beginPath()
    ctx.moveTo(x, -43)
    ctx.lineTo(x + 4, -40)
    ctx.stroke()
    ctx.rotate(Math.PI / 2)
  }
  ctx.restore()
}

export function drawCream(ctx: Pen, positions: readonly number[], opacity = 1) {
  ctx.save()
  ctx.globalAlpha = opacity
  for (const index of positions) icing(ctx, index)
  ctx.restore()
}

export function drawSpray(ctx: Pen, positions: readonly number[], progress: number) {
  const count = progress * positions.length
  const active = Math.floor(count)
  for (let i = 0; i < active; i++) icing(ctx, positions[i])
  if (active >= positions.length) return
  const index = positions[active]
  const x = (index % SIDE + .5) * 100
  const y = (Math.floor(index / SIDE) + .5) * 100
  const t = count - active

  // A jet from the upper left breaks up into droplets as it lands.
  for (let i = 8; i >= 0; i--) {
    const flight = (t - i * .023) / creamFlight
    if (flight < 0 || flight > 1) continue
    const px = -12 + (x + 12) * flight
    const py = y * flight - Math.min(105, y * .72) * flight * (1 - flight)
    const r = 14 - i * 1.4
    dot(ctx, px, py + 2, r + 1, '#c58787')
    dot(ctx, px, py, r, '#fffbee')
  }
  if (t < creamFlight) return
  const impact = (t - creamFlight) / (1 - creamFlight)
  const spread = 1 - (1 - clamp(impact * 1.65)) ** 3
  icing(ctx, index, .29 + .71 * spread)
  dot(ctx, x, y, 23 * (1 - spread), '#fffdf6')
  for (let i = 0; i < 12; i++) {
    const angle = i * tau / 12 + index
    const r = 13 + (39 + i % 3 * 10) * (1 - (1 - impact) ** 2)
    dot(ctx, x + Math.cos(angle) * r, y + Math.sin(angle) * r + 19 * impact ** 2,
      (1 - impact) * (4 + i % 5), '#fffdf2')
  }
  glint(ctx, x + 34, y - 36, Math.sin(Math.PI * impact) * 17)
}
