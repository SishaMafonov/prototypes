import { winTier, type WinTier } from './game'
import { bigWinMix } from './audio'
import { bigWinSounds } from './sound'
import type { Sprites } from './symbols'
import { fitCanvas, money } from './bonusView'
import { glint } from './featureTitle'
import { winBun } from './winBun'

type Pen = CanvasRenderingContext2D
const dialog = document.querySelector<HTMLDialogElement>('#big-win')!
const canvas = dialog.querySelector('canvas')!
const skip = dialog.querySelector<HTMLButtonElement>('.skip')!
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
const duration = 5000
const tau = 2 * Math.PI
const ink = '#39102d'
const gold = ['#fff8ae', '#ffbc31', '#fff28b', '#fc8b17', '#bb4c21']
const colors = {
  'Big Win': ['#ffec83', '#12d4c8', '#095e91'],
  'Mega Win': ['#fff677', '#ff7448', '#bc095b'],
  'Super Mega Win': ['#fff5b4', '#b95afd', '#43189b'],
}
const clamp = (x: number) => Math.min(1, Math.max(0, x))

function gradient(ctx: Pen, y: number, height: number, colors: string[]) {
  const fill = ctx.createLinearGradient(0, y, 0, y + height)
  colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color))
  return fill
}

function shape(ctx: Pen, path: Path2D, color: string | CanvasGradient, width = 0, stroke = ink) {
  if (width) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = width
    ctx.stroke(path)
  }
  ctx.fillStyle = color
  ctx.fill(path)
}

const rim = new Path2D()
for (let i = 0; i < 32; i++) {
  const a = i * tau / 32
  const b = a + tau / 64
  const c = a + tau / 32
  if (!i) rim.moveTo(280, 0)
  rim.quadraticCurveTo(312 * Math.cos(b), 312 * Math.sin(b), 280 * Math.cos(c), 280 * Math.sin(c))
}
rim.closePath()
const plate = new Path2D()
plate.arc(0, 0, 267, 0, tau)
const ray = new Path2D('M0 0 L-33 280 H24Z')

// A scalloped bakery plate doubles as a rotating spotlight behind the dancer.
function spotlight(ctx: Pen, tier: WinTier, ms: number) {
  ctx.save()
  ctx.translate(0, 333)
  const [light, middle, edge] = colors[tier]
  const wash = ctx.createRadialGradient(0, 0, 12, 0, 0, 270)
  wash.addColorStop(0, light)
  wash.addColorStop(.68, middle)
  wash.addColorStop(1, edge)
  shape(ctx, rim, gradient(ctx, -290, 580, gold), 18)
  shape(ctx, plate, wash, 13)
  ctx.strokeStyle = '#fffba4'
  ctx.lineWidth = 4
  ctx.stroke(plate)
  ctx.save()
  ctx.clip(plate)
  ctx.rotate(ms / 2600)
  for (let i = 0; i < 17; i++) {
    ctx.rotate(tau / 17)
    shape(ctx, ray, '#fffdd738')
  }
  ctx.restore()
  for (let i = 0; i < 32; i++) {
    ctx.rotate(tau / 32)
    glint(ctx, 281, 0, 6 + 4 * Math.sin(ms / 142 + i * 1.77))
  }
  ctx.restore()
}

function confetti(ctx: Pen, ms: number) {
  const colors = ['#ff547d', '#fff065', '#5bfff2', '#ffac35', '#f4a1ff']
  for (let i = 0; i < 52; i++) {
    const t = (ms / (2200 + (i % 5) * 233) + i * .618) % 1
    const x = (i % 2 ? 1 : -1) * (237 + (i * 43 % 130)) + Math.sin(i + ms / 356) * 17
    const y = 18 + t * 745
    ctx.save()
    ctx.translate(x, y)
    ctx.globalAlpha = Math.sin(t * Math.PI)
    if (i % 4 === 0) {
      glint(ctx, 0, 0, 15 + Math.sin(ms / 110 + i) * 9)
    } else {
      ctx.rotate(i + ms / 340)
      ctx.strokeStyle = colors[i % colors.length]
      ctx.lineWidth = 6 + 3 * Math.sin(i + ms / 145)
      ctx.beginPath()
      ctx.moveTo(-6, 0)
      ctx.lineTo(6, 0)
      ctx.stroke()
    }
    ctx.restore()
  }
}

const streamer = new Path2D('M184 627 L352 605 L318 657 L350 714 L185 724 Z')
const plaque = new Path2D('M-263 686 Q-263 640 -218 628 Q0 595 218 628 Q263 640 263 686 Q263 738 214 747 Q0 779 -214 747 Q-263 738 -263 686Z')

function caption(ctx: Pen, tier: WinTier, amount: number, ms: number) {
  const big = tier === 'Super Mega Win'
  const title = tier.toUpperCase()
  const label = money(Math.round(amount * (1 - (1 - clamp((ms - 330) / 3260)) ** 2)))
  ctx.save()
  ctx.translate(0, 677)
  const pop = 1 + .055 * Math.sin(Math.PI * clamp((ms - 3590) / 440))
  ctx.scale(pop, pop)
  ctx.translate(0, -677)
  const berry = gradient(ctx, 608, 110, ['#ff9179', '#fb3056', '#a20c47'])
  for (const dir of [-1, 1]) {
    ctx.save()
    ctx.scale(dir, 1)
    shape(ctx, streamer, berry, 14)
    glint(ctx, 289, 655, 15)
    ctx.restore()
  }
  shape(ctx, plaque, gradient(ctx, 614, 147, gold), 18)
  ctx.save()
  ctx.translate(0, 687)
  ctx.scale(.955, .86)
  ctx.translate(0, -687)
  shape(ctx, plaque, gradient(ctx, 614, 138, ['#a33351', '#56112e', '#301028']), 7)
  ctx.restore()
  ctx.textAlign = 'center'
  ctx.font = 'italic 900 103px "Arial Black", Arial, sans-serif'
  ctx.lineWidth = 10
  ctx.strokeStyle = '#280b20'
  ctx.strokeText(label, -4, 728, 415)
  ctx.fillStyle = gradient(ctx, 643, 90, ['#ffffff', '#fff9bb', '#ffde6e'])
  ctx.fillText(label, -4, 728, 415)
  glint(ctx, -229, 681, 14)
  glint(ctx, 229, 681, 14)
  ctx.restore()

  ctx.save()
  ctx.translate(-7, 575 + 4 * Math.sin(ms / 241))
  ctx.rotate(-.045)
  ctx.textAlign = 'center'
  ctx.font = `italic 900 ${big ? 100 : 126}px "Arial Black", Arial, sans-serif`
  const baseline = big ? 34 : 40
  const width = big ? 706 : 646
  const outline = (color: string, size: number, dy: number) => {
    ctx.strokeStyle = color
    ctx.lineWidth = size
    ctx.strokeText(title, 0, baseline + dy, width)
  }
  outline(ink, 36, 10)
  outline('#ec1550', 27, 8)
  outline(ink, 22, 0)
  outline('#fff6a4', 7, 0)
  ctx.fillStyle = gradient(ctx, -48, 96, ['#fffef2', '#fff38e', '#ffc323', '#fc811d'])
  ctx.fillText(title, 0, baseline, width)
  glint(ctx, 34 - Math.min(width, ctx.measureText(title).width) / 2, -42, 23)
  ctx.restore()
}

function paint(sheets: Sprites, tier: WinTier, amount: number, ms: number) {
  const height = 800 * canvas.clientHeight / canvas.clientWidth
  const ctx = fitCanvas(canvas, 800, height)
  const enter = clamp(ms / 420)
  const leave = clamp((ms - 4510) / 490)
  const scale = 1 - (1 - enter) ** 3 + .08 * Math.sin(enter * Math.PI) - .2 * leave ** 2
  dialog.style.opacity = String(Math.min(1, ms / 260, 1 - leave))
  if (scale === 0) return
  ctx.save()
  ctx.translate(400, height / 2)
  ctx.scale(scale, scale)
  ctx.translate(0, -400)
  spotlight(ctx, tier, ms)
  confetti(ctx, ms)
  winBun(ctx, sheets, tier, ms, 390 - height / 2)
  caption(ctx, tier, amount, ms)
  ctx.restore()
}

// No payout is credited here. Play once after the last cascade or free roll.
export async function showBigWin(amount: number, sheets: Sprites) {
  const tier = winTier(amount)
  if (!tier) return
  dialog.querySelector('#win-title')!.textContent = `${tier}! ${money(amount)}`
  dialog.showModal()
  const cues = bigWinSounds(tier, reduced.matches)
  await new Promise<void>(resolve => {
    const start = performance.now()
    let animation = 0
    function finish() {
      bigWinMix(false)
      cancelAnimationFrame(animation)
      skip.onclick = dialog.oncancel = null
      dialog.close()
      resolve()
    }
    skip.onclick = finish
    dialog.oncancel = event => {
      event.preventDefault()
      finish()
    }
    let stillWidth = 0
    let stillHeight = 0
    const frame = (now: number) => {
      const ms = Math.max(0, now - start)
      const still = reduced.matches
      if (ms >= (still ? 1100 : duration)) return finish()
      cues(ms)
      // Repaint a reduced-motion still only if the viewport changes.
      if (!still || stillWidth !== canvas.clientWidth || stillHeight !== canvas.clientHeight) {
        paint(sheets, tier, amount, still ? 4250 : ms)
        stillWidth = still ? canvas.clientWidth : 0
        stillHeight = still ? canvas.clientHeight : 0
      }
      animation = requestAnimationFrame(frame)
    }
    frame(start)
  })
}
