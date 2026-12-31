import { SIDE, type Brownie, type CodeBrown } from './game'
import { glint } from './featureTitle'
import { drawChocolateMuffin, type Sprites } from './symbols'
import { brownieRevealMs, sweepEntranceMs, sweepStaggerMs, sweepStepMs } from './soundTiming'

const clamp = (x: number) => Math.min(1, Math.max(0, x))
const progress = (ms: number, path: number) => (ms - path * sweepStaggerMs - sweepEntranceMs) / sweepStepMs

export function sweepDuration(feature: CodeBrown) {
  return sweepEntranceMs + SIDE * sweepStepMs + (feature.paths.length - 1) * sweepStaggerMs + 180
}

// The reel layer stays under the dividers. Each brownie pops into place
// just behind its dancer and remains there while the other reels brake.
export function drawPaths(ctx: CanvasRenderingContext2D, feature: CodeBrown, ms: number,
  tile: (id: Brownie, col: number, row: number) => void) {
  feature.paths.forEach(({ symbol, positions }, path) => {
    const distance = progress(ms, path)
    if (distance < SIDE) {
      ctx.save()
      if (feature.vertical) ctx.transform(0, 1, 1, 0, 0, 0)
      ctx.translate(0, symbol.line * 100)
      ctx.globalAlpha = clamp((ms - path * sweepStaggerMs) / 200)
      ctx.fillStyle = '#48132894'
      ctx.fillRect(0, 0, 500, 100)
      ctx.strokeStyle = '#ffd75f'
      ctx.lineWidth = 3
      ctx.strokeRect(2, 3, 496, 94)
      ctx.lineWidth = 6
      ctx.lineCap = 'round'
      for (let i = 1; i < SIDE; i++) {
        const x = i * 100 + 50 + 6 * Math.sin(ms / 100 - i)
        ctx.beginPath()
        ctx.moveTo(x - 6, 39)
        ctx.lineTo(x + 5, 50)
        ctx.lineTo(x - 6, 61)
        ctx.stroke()
      }
      ctx.restore()
    }
    positions.forEach((index, i) => {
      const t = clamp((ms - brownieRevealMs(path, i)) / (sweepStepMs * .55))
      if (!t) return
      const col = index % SIDE
      const row = Math.floor(index / SIDE)
      if (t === 1) {
        tile(symbol, col, row)
        return
      }
      ctx.save()
      ctx.translate((col + .5) * 100, (row + .5) * 100)
      const scale = 1 - (1 - t) ** 3
      ctx.scale(scale, scale)
      tile(symbol, -.5, -.5)
      ctx.restore()
    })
  })
}

// Dancers cross the grid lines in the foreground. Timing comes from the
// same clock as the tiles so a resize or skipped frame cannot detach them.
export function drawMuffins(ctx: CanvasRenderingContext2D, sheets: Sprites, feature: CodeBrown, ms: number) {
  ctx.save()
  ctx.imageSmoothingEnabled = true
  feature.paths.forEach(({ symbol }, path) => {
    const age = ms - path * sweepStaggerMs
    const distance = Math.max(0, progress(ms, path))
    if (age <= 0 || distance >= SIDE) return
    const beat = distance * Math.PI * 2
    const along = 50 + 100 * distance - 7 * Math.sin(beat)
    const across = symbol.line * 100 + 50 + 3 * Math.sin(beat)
    const x = feature.vertical ? across : along
    const y = feature.vertical ? along : across
    ctx.save()
    ctx.translate(x, y)
    const size = 1.05 * (1 - (1 - clamp(age / 270)) ** 3)
    ctx.scale(size, size)
    const glow = ctx.createRadialGradient(0, 0, 18, 0, 0, 54)
    glow.addColorStop(0, '#fffdd9')
    glow.addColorStop(.7, '#ffce47ce')
    glow.addColorStop(1, '#ffae2400')
    ctx.fillStyle = glow
    ctx.fillRect(-54, -54, 108, 108)
    ctx.rotate(.07 * Math.sin(age / 90))
    drawChocolateMuffin(ctx, sheets, age)
    glint(ctx, 37, -31, 8 + 4 * Math.cos(beat))
    glint(ctx, -39, 19, 7 - 4 * Math.cos(beat))
    ctx.restore()
  })
  ctx.restore()
}
