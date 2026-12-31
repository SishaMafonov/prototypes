import type { WinTier } from './game'
import { drawCinnamon, type Sprites } from './symbols'
import { pourEndMs, pourFadeMs, pourImpactMs, pourStartMs, winSplashes } from './soundTiming'

type Pen = CanvasRenderingContext2D
const tau = Math.PI * 2
const clamp = (x: number) => Math.max(0, Math.min(1, x))
const vanilla = '#fffcf1'
const shadow = '#cb8675'
const candy = ['#ff4673', '#0ed8d2', '#ffbc17', '#ac60ec']

// Coordinates in the cinnamon strip's 100 × 100 drawing space.
const hits = [
  [27, 24, 8], [72, 67, 8], [64, 42, 8], [50, 70, 7], [58, 18, 9],
  [24, 66, 6], [75, 35, 7], [46, 27, 7], [54, 61, 6], [17, 35, 5], [70, 71, 8],
]
const splash = new Path2D(`
  M-9 0 C-9 -4 -5 -1 -6 -6 C-6 -10 -3 -9 -2 -6
  Q0 -3 2 -7 C4 -11 8 -8 6 -5 Q4 -2 9 -3 C13 -3 12 1 8 1
  C4 1 10 5 6 6 C3 7 3 2 0 5 C-3 10 -4 5 -4 4 C-5 1 -11 6 -9 0Z
`)

function drop(ctx: Pen, x: number, y: number, r: number, stretch = 1) {
  ctx.beginPath()
  ctx.ellipse(x, y, r * stretch, r, 0, 0, tau)
  ctx.strokeStyle = shadow
  ctx.lineWidth = r * .38
  ctx.stroke()
  ctx.fillStyle = vanilla
  ctx.fill()
}

function splat(ctx: Pen, age: number, index: number, radius: number) {
  const opening = clamp(age / 210)
  const size = 1 - (1 - opening) ** 3 + .24 * Math.sin(opening * Math.PI)
  ctx.save()
  ctx.scale(size * radius / 10, size * radius / 10 * (.95 + Math.cos(index * 4) * .15))
  ctx.rotate(Math.sin(index * 2.4) * .58)
  ctx.lineWidth = 1
  ctx.strokeStyle = '#904133'
  ctx.stroke(splash)
  ctx.fillStyle = '#ffdebd'
  ctx.fill(splash)
  ctx.translate(0, -.8)
  ctx.fillStyle = vanilla
  ctx.fill(splash)
  // A rounded drip stretches slowly under the pool left on the pastry.
  const length = 4 + 5 * clamp(age / 1900)
  ctx.fill(new Path2D(`M-2 2 Q1 3 0 ${length} C0 ${length+3} 4 ${length+3} 3 ${length} Q2 3 5 2Z`))
  ctx.strokeStyle = '#ffe5cc'
  ctx.lineWidth = .85
  ctx.stroke(new Path2D('M-5 0 Q-3 -5 1 -3 Q6 0 2 2'))
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = candy[(index + i) % candy.length]
    ctx.lineWidth = 1.15
    ctx.rotate(2.1)
    ctx.stroke(new Path2D('M-1 -4 l1.6 1'))
  }
  ctx.restore()
}

// The splashes follow the two independent pivots from tools/pastries.mjs.
function spray(ctx: Pen, ms: number, frame: number, tier: WinTier) {
  const phase = frame * tau / 12
  const sway = Math.sin(phase)
  const bob = Math.sin(phase * 2) * 2.8 - Math.abs(sway)
  const intense = tier === 'Mega Win'
  const splashes = winSplashes[tier]
  for (let i = 0; i < splashes.length; i++) {
    const age = ms - splashes[i]
    const flight = intense ? 255 : 375
    if (age <= -flight) continue
    const [x, y, r] = hits[i]
    const hip = y >= 60 && x >= 40
    const tilt = sway * (hip ? -8.5 : 5) * Math.PI / 180
    const dx = x - (hip ? 61 : 50)
    const dy = y - (hip ? 69 : 54)
    const px = x + sway * (hip ? 5 : -2.5) - dy * Math.sin(tilt)
    const py = y + bob * (hip ? 1 : .5) + dx * Math.sin(tilt)
    const radius = r * (intense ? 1.13 : 1)
    ctx.save()
    ctx.translate(px, py)
    if (age < 0) {
      // Throw short arcs from alternating sides, with smaller trailing beads.
      const side = i % 2 ? 1 : -1
      for (let j = 5; j >= 0; j--) {
        const t = clamp(1 + age / flight - j * .055)
        const height = (i % 3 - 1) * 26
        const rise = (height - 56 * t) * (1 - t)
        drop(ctx, (50 + side * 92 - px) * (1 - t), rise, radius * (.66 - j * .114), 1.35)
      }
    } else {
      splat(ctx, age, i, radius)
      if (age < 510) {
        const t = age / 510
        for (let j = 0; j < (intense ? 15 : 10); j++) {
          const a = i + j * 2.4
          const d = radius * (.55 + (1 - (1 - t) ** 2) * (1.3 + j % 4 * .42))
          drop(ctx, Math.cos(a) * d, Math.sin(a) * d + 19 * t * t, (1 - t) * (1.1 + j % 3 * .8))
        }
      }
    }
    ctx.restore()
  }
}

// Composite the flowing edge on the pastry alone, even across the gaps by its arms.
const coating = document.createElement('canvas')
coating.width = coating.height = 600
const layer = coating.getContext('2d')!
layer.scale(6, 6)
layer.lineJoin = layer.lineCap = 'round'

function glaze(ctx: Pen, sheets: Sprites, frame: number, progress: number) {
  if (progress === 0 || progress === 1) {
    drawCinnamon(ctx, sheets, frame, progress === 1)
    return
  }
  const front = new Path2D()
  front.moveTo(-6, -6)
  // Soft lobes follow the first streak down from the crown. Each has its own speed.
  const level = 115 * progress
  for (let i = 0; i < 8; i++) {
    const x = i * 14 - 6
    const start = level - Math.abs(x - 50) * .32
    const end = level - Math.abs(x + 14 - 50) * .32
    const tip = (start + end) / 2 + 9 + 6 * Math.sin(progress * 7 + 4 * i)
    if (!i) front.lineTo(x, start)
    front.bezierCurveTo(x + 4, start, x + 1, tip, x + 7, tip)
    front.bezierCurveTo(x + 13, tip, x + 10, end, x + 14, end)
  }
  front.lineTo(106, -6)
  front.closePath()

  layer.clearRect(0, 0, 100, 100)
  drawCinnamon(layer, sheets, frame, false)
  layer.save()
  layer.clip(front)
  drawCinnamon(layer, sheets, frame, true)
  layer.restore()
  layer.save()
  layer.globalCompositeOperation = 'source-atop'
  layer.strokeStyle = '#c87f8c'
  layer.lineWidth = 3.8
  layer.stroke(front)
  layer.translate(0, -.5)
  layer.strokeStyle = vanilla
  layer.lineWidth = 3.3
  layer.stroke(front)
  layer.restore()
  ctx.drawImage(coating, 0, 0, 100, 100)
}

const crown = new Path2D(`
  M-7 -4 C-11 -1 -13 -10 -17 -7 C-20 -4 -13 -3 -14 0
  C-16 3 -23 -1 -21 4 C-20 8 -14 4 -11 5 C-9 6 -12 10 -8 10
  C-4 10 -7 5 -4 5 Q-1 4 0 7 C1 12 7 11 6 6
  Q6 3 12 5 C20 8 21 2 17 1 C13 0 14 -2 17 -4
  C21 -8 15 -10 12 -6 Q9 -2 6 -5Z
`)
const foam = new Path2D('M-16 3 Q-12 0 -7 2 M-4 1 C2 -3 4 4 12 1')

function pour(ctx: Pen, sheets: Sprites, frame: number, ms: number, top: number) {
  const sinceImpact = ms - pourImpactMs
  glaze(ctx, sheets, frame, clamp(sinceImpact / 2700))
  const width = 6.5 * (1 - clamp((ms - pourFadeMs) / (pourEndMs - pourFadeMs)))
  if (!width || ms <= pourStartMs) return
  const t = clamp((ms - pourStartMs) / (pourImpactMs - pourStartMs))
  const end = top + (12 - top) * t * t
  const x = 49 + 14 * Math.sin(sinceImpact / 370)
  const ribbon = new Path2D()
  ribbon.moveTo(50, top)
  ribbon.bezierCurveTo(50, top * .6 + end * .4, x - 3, end - 14 * t, x, end)
  ctx.strokeStyle = shadow
  ctx.lineWidth = width * 2.2
  ctx.stroke(ribbon)
  const spread = clamp(sinceImpact / 170) * width / 6.5
  const pool = new Path2D()
  const transform = new DOMMatrix().translate(x, 14).scale(
    spread * (1 + .11 * Math.sin(ms / 90)), spread * (.9 + .1 * Math.cos(ms / 90)))
  pool.addPath(crown, transform)
  ctx.lineWidth = 1.5 * spread
  ctx.stroke(pool)
  for (const [offset, scale, color] of [[0, 2, '#ffe1bf'], [-.15, 1.6, vanilla]] as const) {
    ctx.save()
    ctx.translate(offset * width, 0)
    ctx.lineWidth = width * scale
    ctx.strokeStyle = color
    ctx.stroke(ribbon)
    ctx.restore()
  }
  ctx.save()
  ctx.translate(.56 * width, 0)
  ctx.setLineDash([6, 4, 2, 13])
  ctx.lineDashOffset = -ms / 13
  ctx.strokeStyle = '#ffdfb6'
  ctx.lineWidth = width * .26
  ctx.stroke(ribbon)
  ctx.restore()
  if (t < 1) return
  ctx.fillStyle = vanilla
  ctx.fill(pool)
  const shine = new Path2D()
  shine.addPath(foam, transform)
  ctx.strokeStyle = '#ffe4c7'
  ctx.lineWidth = 1.2 * spread
  ctx.stroke(shine)
  for (let i = 0; i < 12; i++) {
    const p = (sinceImpact / 590 + i * .38) % 1
    const side = i % 2 ? 1 : -1
    drop(ctx, x + side * p * (18 + i % 4 * 3), 12 - (13 + i % 3 * 6) * p * (1 - p) * 3,
      width * (.19 + i % 3 * .09) * (1 - p))
  }
}

export function winBun(ctx: Pen, sheets: Sprites, tier: WinTier, ms: number, top: number) {
  const frame = Math.floor(ms / 80) % 12
  ctx.save()
  ctx.translate(-250, 45)
  ctx.scale(5, 5)
  if (tier === 'Super Mega Win') {
    pour(ctx, sheets, frame, ms, (top - 45) / 5)
  } else {
    drawCinnamon(ctx, sheets, frame, false)
    spray(ctx, ms, frame, tier)
  }
  ctx.restore()
}
