import { BONUS_SIDE, PASTRIES, type BonusRoll, type MenuPrize, type Pastry } from './bonusRules'
import { drawFrame } from './frame'
import { drawPastry, type Sprites } from './symbols'

const flavors = {
  chocoDonut:      { name: 'Chocolate Doughnut', colors: ['#ffda82', '#f34e35', '#ac1840'] },
  creamDonut:      { name: 'Glazed Doughnut', colors: ['#d7fff8', '#42dfef', '#0850a4'] },
  chocolateMuffin: { name: 'Chocolate Muffin', colors: ['#f5cbff', '#be75fa', '#54259c'] },
  cupcake:         { name: 'Cream Cupcake', colors: ['#fff0b0', '#ffbc23', '#c95404'] },
  cinnamon:        { name: 'Iced Cinnamon Roll', colors: ['#e2ffac', '#58e699', '#007a65'] },
}
export const menu = PASTRIES.map(id => ({ id, ...flavors[id] }))
export const money = (cents: number) => (cents / 100).toFixed(2)
export const prizeLabel = (prize: MenuPrize) => prize.kind === 'cash' ? money(prize.value) : '×' + prize.value

// Timing is independent of the number of matches. The last pastry takes the
// same amount of time to reach the drum on a full board as on a small win.
const spinAt = 1350
export const stopMs = spinAt + 1930
const collectAt = stopMs + 580
const flight = 550
const stagger = 700
const countedAt = collectAt + stagger + flight
export const rollMs = countedAt + 670

type Pen = CanvasRenderingContext2D
type Paint = string | CanvasGradient
const ink = '#3e1530'
const brass = ['#fff5b4', '#ffb522', '#ffef82', '#e37313', '#963322']
const berry = ['#ff8195', '#ff2b60', '#a40842']
const clamp = (x: number) => Math.max(0, Math.min(1, x))

export function fitCanvas(canvas: HTMLCanvasElement, w: number, h: number) {
  const width = Math.round(canvas.clientWidth * devicePixelRatio)
  const height = Math.round(canvas.clientHeight * devicePixelRatio)
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width
    canvas.height = height
  }
  const ctx = canvas.getContext('2d')!
  ctx.setTransform(width / w, 0, 0, height / h, 0, 0)
  ctx.clearRect(0, 0, w, h)
  ctx.lineJoin = ctx.lineCap = 'round'
  ctx.imageSmoothingQuality = 'medium'
  return ctx
}

function gradient(ctx: Pen, y: number, h: number, colors: string[]) {
  const fill = ctx.createLinearGradient(0, y, 0, y + h)
  colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color))
  return fill
}

function shape(ctx: Pen, path: Path2D, color: Paint, width = 0, stroke = ink) {
  ctx.fillStyle = color
  ctx.fill(path)
  if (width) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = width
    ctx.stroke(path)
  }
}

function box(ctx: Pen, x: number, y: number, w: number, h: number, r: number, color: Paint, border = 0, stroke = ink) {
  const path = new Path2D()
  path.roundRect(x, y, w, h, r)
  shape(ctx, path, color, border, stroke)
}

function dot(ctx: Pen, x: number, y: number, r: number, color: Paint, border = 0) {
  const path = new Path2D()
  path.arc(x, y, r, 0, Math.PI * 2)
  shape(ctx, path, color, border)
}

function lettering(ctx: Pen, text: string, x: number, y: number, size: number, width: number, color: Paint, line = 0) {
  ctx.font = `italic 900 ${size}px "Arial Black", Arial, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  if (line) {
    ctx.lineWidth = line
    ctx.strokeStyle = ink
    ctx.strokeText(text, x, y, width)
  }
  ctx.fillStyle = color
  ctx.fillText(text, x, y, width)
}

function pastry(ctx: Pen, sheets: Sprites, id: Pastry, x: number, y: number, size: number, ms: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / 100, size / 100)
  drawPastry(ctx, sheets, id, ms)
  ctx.restore()
}

// A brass raffle drum with a perforated rotating shell and a glazed central
// belt. Both the holes and the visible pastries travel with the cylinder.
function drum(ctx: Pen, sheets: Sprites, picked: Pastry, ms: number, dance: number) {
  const spin = clamp((ms - spinAt) / (stopMs - spinAt))
  const distance = 14 * (1 - spin) ** 2
  const stop = PASTRIES.indexOf(picked)
  const gold = gradient(ctx, -82, 171, brass)
  const jam = gradient(ctx, -18, 30, berry)
  for (const sign of [-1, 1]) {
    ctx.save()
    ctx.scale(sign, 1)
    shape(ctx, new Path2D('M119 -3 L160 102 H143 L119 40 L99 102 H77Z'), gold, 6)
    ctx.restore()
  }

  box(ctx, -132, -81, 264, 162, 34, gold, 7)
  box(ctx, -123, -74, 246, 147, 24, gradient(ctx, -74, 147,
    ['#8c361a', '#f69a16', '#ffe994', '#ffb11d', '#a03811']), 3, '#833414')
  for (let i = 0; i < 13; i++) {
    const angle = ((i + (distance * 6 % 1)) / 13 - .5) * Math.PI
    const y = Math.sin(angle) * 67
    for (const sign of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const x = sign * (91 + 11 * j)
        if (j === 2 && Math.abs(y) > 61) continue
        dot(ctx, x, y + 1.6, 3.9 * Math.cos(angle), '#fff9b2')
        dot(ctx, x, y, 3.8 * Math.cos(angle), '#932f14')
      }
    }
  }

  box(ctx, -83, -83, 166, 166, 12, gold, 5)
  const window = new Path2D()
  window.roundRect(-72, -76, 144, 151, 6)
  ctx.save()
  ctx.clip(window)
  ctx.fillStyle = '#fff7da'
  ctx.fillRect(-72, -76, 144, 151)
  if (!spin) {
    lettering(ctx, '?', -4, 8, 118, 100, '#fa3464', 9)
  } else {
    for (let i = Math.floor(distance) - 1; i <= Math.ceil(distance) + 1; i++) {
      const offset = i - distance
      const id = PASTRIES[(stop + i + PASTRIES.length) % PASTRIES.length]
      ctx.save()
      ctx.translate(0, offset * 146)
      ctx.scale(1, 1 - .34 * Math.min(1, Math.abs(offset)))
      box(ctx, -72, -74, 144, 148, 0, gradient(ctx, -72, 152, flavors[id].colors))
      pastry(ctx, sheets, id, 0, 0, 137, dance)
      ctx.restore()
    }
  }
  box(ctx, -72, -76, 144, 151, 0, gradient(ctx, -76, 151,
    ['#411525ad', '#fff8c83a', '#ffffff00', '#ffffff00', '#3c122c9c']))
  ctx.restore()
  ctx.lineWidth = 5
  ctx.strokeStyle = spin === 1 ? '#fff892' : ink
  ctx.stroke(window)

  for (const sign of [-1, 1]) {
    ctx.save()
    ctx.scale(sign, 1)
    box(ctx, 128, -10, 23, 20, 6, gold, 4)
    dot(ctx, 146, 0, 17, gold, 4)
    dot(ctx, 146, 0, 8, jam, 3)
    shape(ctx, new Path2D('M-97 -18 L-59 0 L-97 18Z'), jam, 5)
    shape(ctx, new Path2D('M-93 -11 L-75 -1 L-93 -4Z'), '#fff0bd')
    ctx.restore()
  }
}

function drawMenu(ctx: Pen, sheets: Sprites, roll: BonusRoll, ms: number, dance: number, compact: boolean) {
  const w = compact ? 648 : 350
  const h = compact ? 150 : 476
  ctx.save()
  ctx.translate(compact ? 4 : 678, compact ? 805 : 175)
  box(ctx, 0, 0, w, h, 27, gradient(ctx, 0, h, brass), 8)
  box(ctx, 9, 9, w - 18, h - 18, 20, gradient(ctx, 10, h, ['#ffe2ac', '#fffadd', '#ffebbe']), 4, '#923d22')
  if (!compact) {
    box(ctx, 15, 15, w - 30, 65, 16, gradient(ctx, 15, 65, berry), 4)
    lettering(ctx, 'MENU', w / 2, 55, 45, 205, '#fff3bb', 5)
    for (const x of [51, w - 51]) {
      ctx.save()
      ctx.translate(x, 49)
      shape(ctx, new Path2D('M0 -16 L4 -4 L13 0 L4 4 L0 16 L-4 4 L-13 0 L-4 -4Z'), '#ffdf55', 3)
      ctx.restore()
    }
  }

  menu.forEach(({ id, name, colors }, i) => {
    const selected = ms >= stopMs && roll.picked === id
    ctx.save()
    ctx.translate(compact ? 76 + 124 * i : 175, compact ? 75 : 122 + 76 * i)
    if (selected) {
      const glow = Math.sin(dance / 113) ** 2
      box(ctx, compact ? -60 : -162, compact ? -63 : -38, compact ? 120 : 324, compact ? 126 : 76, 16,
        gradient(ctx, -38, 76, ['#fff8a4', '#ffcc21', '#ffa61d']), 4 + glow * 2, '#c53928')
    } else if (i) {
      ctx.save()
      ctx.setLineDash([4, 7])
      ctx.strokeStyle = '#be754799'
      ctx.lineWidth = 2
      ctx.stroke(new Path2D(compact ? 'M-62 -54 V54' : 'M-146 -38 H146'))
      ctx.restore()
    }

    const x = compact ? 0 : -116
    const y = compact ? -20 : 0
    dot(ctx, x, y, compact ? 40 : 32, gradient(ctx, y - 34, 69, colors), 3)
    pastry(ctx, sheets, id, x, y - 2, compact ? 85 : 72, selected ? dance : 0)
    if (!compact) {
      const split = name.lastIndexOf(' ')
      lettering(ctx, name.slice(0, split), -12, -12, 21, 120, '#a02b40')
      lettering(ctx, name.slice(split + 1), -12, 13, 26, 120, ink)
    }
    const prize = roll.prizes[id]
    const cash = prize.kind === 'cash'
    const pop = clamp((ms - i * 70) / 280)
    const scale = 1 + .14 * Math.sin(pop * Math.PI)
    ctx.translate(compact ? 0 : 109, compact ? 36 : 0)
    ctx.scale(scale, scale)
    const badge = cash ? ['#31d6c8', '#007f82', '#00485b'] : selected ? berry : ['#a14b4c', '#5b1733', '#3b162d']
    box(ctx, -48, -23, 96, 46, 22, gradient(ctx, -23, 46, badge), 4)
    if (pop) lettering(ctx, prizeLabel(prize), -2, 3, cash ? 31 : 35, 82, cash ? '#eefffb' : '#fff199', 3)
    ctx.restore()
  })
  ctx.restore()
}

function tile(ctx: Pen, sheets: Sprites, id: Pastry, x: number, y: number, ms: number, picked: boolean) {
  const pulse = picked ? Math.sin(ms / 110) ** 2 : 0
  const colors = flavors[id].colors
  box(ctx, x - 49, y - 49, 98, 98, 11, gradient(ctx, y - 49, 98, colors))
  box(ctx, x - 46, y - 46, 92, 92, 9, '#fff7b51a',
    picked ? 5 + pulse * 3 : 2, picked ? '#fffcac' : '#fff7cd9e')
  pastry(ctx, sheets, id, x, y - 1, 91 + pulse * 8, ms)
}

function drawGrid(ctx: Pen, sheets: Sprites, roll: BonusRoll, ms: number, dance: number) {
  drawFrame(ctx, 656)
  ctx.save()
  ctx.translate(28, 28)
  ctx.beginPath()
  ctx.roundRect(0, 0, 600, 600, 8)
  ctx.clip()
  for (let col = 0; col < BONUS_SIDE; col++) {
    // Drop each column from outside the board and let it bounce into place.
    const t = clamp((ms - 300 - col * 68) / 700)
    const drop = t < .85 ? -BONUS_SIDE * (1 - t / .85) ** 2 : .08 * Math.sin((t - .85) * Math.PI / .15)
    for (let row = Math.max(0, Math.floor(-drop)); row < BONUS_SIDE; row++) {
      const index = row * BONUS_SIDE + col
      const id = roll.board[index]
      const x = col * 100 + 50
      const y = (row + drop) * 100 + 50
      const picked = id === roll.picked && ms >= stopMs
      if (picked && ms > launchTime(roll, roll.matches.indexOf(index))) continue
      const wiggle = dance >= spinAt && dance < spinAt + 1200
      tile(ctx, sheets, id, x, y, picked || wiggle ? dance : 0, picked)
      if (!picked && ms >= stopMs) box(ctx, x - 50, y - 50, 100, 100, 0, '#33032988')
    }
  }
  ctx.restore()
}

function launchTime(roll: BonusRoll, index: number) {
  return collectAt + stagger * index / Math.max(1, roll.matches.length - 1)
}

function collect(ctx: Pen, sheets: Sprites, roll: BonusRoll, ms: number, dance: number, dx: number, dy: number) {
  const prize = roll.prizes[roll.picked]
  const cash = prize.kind === 'cash'
  const label = prizeLabel(prize)
  let count = 0
  roll.matches.forEach((index, i) => {
    const t = clamp((ms - launchTime(roll, i)) / flight)
    if (!t) return
    if (t === 1) {
      count++
      return
    }
    const startX = 78 + index % BONUS_SIDE * 100
    const startY = 78 + Math.floor(index / BONUS_SIDE) * 100
    const arc = Math.sin(t * Math.PI)
    const x = startX + (dx - startX) * t
    const y = startY + (dy - startY) * t - arc * Math.min(115, startY * .57)
    for (let n = 1; n <= 6; n++) {
      const p = Math.max(0, t - n * .023)
      dot(ctx, startX + (dx - startX) * p,
        startY + (dy - startY) * p - Math.sin(p * Math.PI) * Math.min(115, startY * .57),
        14 - 2 * n, n % 2 ? '#ffcf51' : '#fffac0')
    }
    const size = 94 + arc * 24 - 50 * t ** 5
    pastry(ctx, sheets, roll.picked, x, y, size, dance)
    lettering(ctx, cash ? '+' + label : label, x + 24, y + 22, 38, 112, cash ? '#a4fff2' : '#fff272', 8)
  })
  const revealAt = roll.matches.length ? countedAt : stopMs + 350
  if (ms >= revealAt) {
    ctx.save()
    ctx.translate(328, 328)
    ctx.rotate(-.07)
    const scale = 1 + .14 * Math.sin(Math.PI * clamp((ms - revealAt) / 230))
    ctx.scale(scale, scale)
    box(ctx, -202, -83, 404, 166, 42, ink, 7, '#ffd251')
    const tally = count ? `${count} ${cash ? '×' : 'at'} ${label}` : 'NO MATCH'
    const gain = count * prize.value
    lettering(ctx, tally, -3, -41, 47, 340, '#fff4d5')
    lettering(ctx, '+' + (cash ? money(gain) : gain + '×'), -5, 28, 91, 355, gradient(ctx, -12, 72, brass))
    ctx.restore()
  }
  return count
}

export function drawRoll(canvas: HTMLCanvasElement, sheets: Sprites, roll: BonusRoll, ms: number, still: boolean) {
  const compact = canvas.clientHeight > canvas.clientWidth
  const ctx = fitCanvas(canvas, compact ? 656 : 1032, compact ? 960 : 656)
  const dance = still ? 0 : ms
  const x = compact ? 328 : 853
  const y = compact ? 732 : 87
  drawGrid(ctx, sheets, roll, ms, dance)
  ctx.save()
  ctx.translate(x, y)
  if (compact) ctx.scale(.84, .84)
  drum(ctx, sheets, roll.picked, ms, dance)
  ctx.restore()
  drawMenu(ctx, sheets, roll, ms, dance, compact)
  return collect(ctx, sheets, roll, ms, dance, x, y)
}
