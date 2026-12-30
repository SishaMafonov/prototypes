type Pen = CanvasRenderingContext2D
const tau = 2 * Math.PI
const clamp = (x: number) => Math.min(1, Math.max(0, x))
const smooth = (x: number) => x * x * (3 - 2 * x)
export const titleMs = 4000

const star = new Path2D('M0 -1 Q.1 -.13 .8 0 Q.1 .13 0 1 Q-.1 .13 -.8 0 Q-.1 -.13 0 -1')
export function glint(ctx: Pen, x: number, y: number, radius: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(radius, radius)
  ctx.fillStyle = '#fffcc0'
  ctx.fill(star)
  ctx.restore()
}

// Hand-lettered like a ribbon of piped icing. The same curves form the
// chocolate shadow, gold trim, raspberry outline and vanilla lettering.
const lettering = new Path2D(`
  M79 -20 C96 -72 34 -70 13 -15 C-11 51 39 61 71 19
  M103 -13 L91 34 Q104 -10 133 -15
  M148 14 C205 8 178 -38 149 -4 C119 38 166 53 198 16
  M243 -6 C219 -32 186 7 203 30 Q222 49 247 -14 L240 19 Q236 45 259 25
  M277 -13 L266 32 C277 -9 310 -37 298 9 L292 33 C306 -12 343 -39 329 10 Q322 48 350 22
  M366 -14 C342 50 384 43 408 -13 C399 17 390 88 353 73 C333 57 385 50 411 25
`)
const flourish = new Path2D('M43 69 Q158 46 317 65 Q232 58 133 80 Q55 94 43 69')

// Two stacked ribbons of chocolate with a caramel edge.
const codeBrown = new Path2D(`
  M-71 -88 C-58 -144 -122 -140 -137 -80 C-152 -18 -99 -25 -74 -55
  M-23 -81 C-62 -100 -82 -28 -44 -33 Q-19 -37 -23 -81 Q-14 -64 1 -76
  M51 -72 C23 -103 -14 -45 11 -33 Q31 -24 51 -76 L66 -129 L44 -42 Q43 -27 73 -48
  M86 -51 C144 -57 112 -105 85 -73 C60 -35 105 -17 138 -55
  M-158 22 L-179 97 C-158 32 -111 39 -128 77 Q-141 101 -168 96
  M-93 47 L-106 97 Q-85 40 -62 49
  M-8 54 C-33 26 -75 93 -41 98 Q-12 103 -8 54 Q2 69 14 53
  M30 47 C-8 124 46 103 58 51 Q36 123 89 87 Q106 72 97 48
  M136 48 L122 98 C141 47 188 28 168 75 Q156 111 195 88
`)
const drizzle = new Path2D('M-181 130 Q-42 106 155 131 Q63 124 -79 145 Q-153 158 -181 130')

export function drawFeatureTitle(ctx: Pen, ms: number, brown: boolean) {
  const reveal = smooth(clamp(Math.min(ms, titleMs - ms) / 1000))
  const pulse = Math.sin(Math.PI * 2 * clamp((ms - 1000) / 2000)) ** 2
  const size = reveal * (.94 + .075 * pulse)
  ctx.save()
  ctx.globalAlpha = reveal
  ctx.fillStyle = '#380d2ace'
  ctx.fillRect(0, 0, 500, 500)
  ctx.translate(250, 250)
  const light = ctx.createRadialGradient(0, 0, 20, 0, 0, 256)
  light.addColorStop(0, '#ffb22f')
  light.addColorStop(.55, brown ? '#f8943899' : '#ff736a99')
  light.addColorStop(1, '#ff488100')
  ctx.fillStyle = light
  ctx.fillRect(-250, -250, 500, 500)
  ctx.save()
  ctx.rotate(ms / 4500)
  for (let i = 0; i < 16; i++) {
    ctx.rotate(tau / 16)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(-23, -260)
    ctx.lineTo(23, -260)
    ctx.fill()
  }
  ctx.restore()
  ctx.scale(size, size)
  ctx.rotate(-.095)
  for (let i = 0; i < 18; i++) {
    const angle = tau * i / 18
    glint(ctx, 224 * Math.cos(angle), (brown ? 183 : 122) * Math.sin(angle), 11 + 7 * Math.sin(ms / 165 + i * 7))
  }
  if (!brown) ctx.translate(-207, -12)
  const underline = brown ? drizzle : flourish
  ctx.lineJoin = ctx.lineCap = 'round'
  ctx.fillStyle = '#fff9df'
  ctx.strokeStyle = '#511332'
  ctx.lineWidth = 9
  ctx.stroke(underline)
  ctx.fill(underline)
  const stroke = (width: number, y: number, paint: string | CanvasGradient) => {
    ctx.save()
    ctx.translate(0, y)
    ctx.strokeStyle = paint
    ctx.lineWidth = width
    ctx.stroke(brown ? codeBrown : lettering)
    ctx.restore()
  }
  stroke(43, 7, '#45102b')
  stroke(42, 0, '#531333')
  stroke(36, 0, '#ffb72b')
  if (brown) {
    stroke(30, 0, '#fff0b0')
    stroke(23, 2, '#45112b')
    stroke(19, -1, '#7b2c21')
    stroke(10, -5, '#ab4929')
    stroke(4, -7, '#ec9960')
    glint(ctx, -113, -122, 16)
    glint(ctx, 142, 49, 13)
    ctx.restore()
    return
  }
  stroke(30, 0, '#af1045')
  stroke(25, 1, '#fc4071')
  stroke(19, 1, '#ffc381')
  const vanilla = ctx.createLinearGradient(0, -21, 0, 36)
  vanilla.addColorStop(0, '#fff')
  vanilla.addColorStop(.68, '#fffbe4')
  vanilla.addColorStop(1, '#ffeba6')
  stroke(17, -2, vanilla)
  glint(ctx, 67, -57, 14)
  glint(ctx, 401, -17, 12)
  ctx.restore()
}
