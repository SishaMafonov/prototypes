import './style.css'
import { drawSymbol, loadSprites, symbols, winSteps, type Sprites, type SymbolId } from './symbols'

const canvas = document.querySelector('canvas')!
const ctx = canvas.getContext('2d')!

// Draw in logical units so the frame and every cell scale together.
const reels = 5
const rows = 5
const cell = 100
const rim = 28
const width = reels * cell
const height = rows * cell
const size = width + rim * 2
const ink = '#391525'

function frameLayer(inset: number, radius: number, fill: string | CanvasGradient) {
  const side = size - 2 * inset
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.roundRect(inset, inset, side, side, radius)
  ctx.fill()
}

function drawFrame() {
  const enamel = ctx.createLinearGradient(0, 0, 0, size)
  enamel.addColorStop(0, '#ff98a0')
  enamel.addColorStop(0.06, '#ff516d')
  enamel.addColorStop(0.48, '#e6375b')
  enamel.addColorStop(0.97, '#bc2449')
  enamel.addColorStop(1, '#7f1b3a')

  const brass = ctx.createLinearGradient(0, 0, 0, size)
  brass.addColorStop(0, '#ffe48b')
  brass.addColorStop(0.5, '#d9781d')
  brass.addColorStop(1, '#ffcc51')

  frameLayer(0, 34, ink)
  frameLayer(4, 30, '#8e1c3e')
  frameLayer(6, 28, '#ffddba')
  frameLayer(9, 25, enamel)
  frameLayer(18, 17, ink)
  frameLayer(21, 14, brass)
  frameLayer(25, 10, ink)

  // Four brass fasteners like the fittings on the bakery's cash register.
  for (const x of [20, size - 20]) {
    for (const y of [20, size - 20]) {
      const stud = ctx.createRadialGradient(x - 2, y - 3, 1, x, y, 7)
      stud.addColorStop(0, '#fffbd0')
      stud.addColorStop(0.4, '#ffd142')
      stud.addColorStop(1, '#bc4e10')
      ctx.fillStyle = stud
      ctx.strokeStyle = ink
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(x, y, 7, 0, 2 * Math.PI)
      ctx.fill()
      ctx.stroke()
    }
  }
}

// Showcase layout until reel strips and win rules are defined. Positions are row-major.
const board: SymbolId[] = [
  'baguette',   'sugar',    'croissant', 'recipe',   'cookie',
  'dough',      'muffin',   'sandwich',  'scatter',  'sweeteners',
  'semla',      'bread',    'wild',      'cinnamon', 'baguette',
  'sweeteners', 'cookie',   'recipe',    'sugar',    'muffin',
  'sandwich',   'cinnamon', 'dough',     'bread',    'semla',
]

function drawTile(id: SymbolId, highlight: number) {
  const { colors, tier } = symbols[id]
  const special = tier === 'special'
  const color = ctx.createRadialGradient(0, -6, 8, 0, 0, 59)
  color.addColorStop(0, colors[0])
  color.addColorStop(1, colors[1])
  ctx.fillStyle = color
  ctx.fillRect(-50, -50, 100, 100)

  if (tier === 'high' || special) {
    ctx.save()
    ctx.fillStyle = '#fff5a72b'
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6)
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(-7, -48)
      ctx.lineTo(3, -48)
      ctx.fill()
    }
    ctx.restore()
    ctx.lineWidth = special ? 4 : 1.7
    ctx.strokeStyle = id === 'scatter' ? '#78fbff' : '#ffe999'
    ctx.beginPath()
    ctx.roundRect(-45, -46, 90, 92, 8)
    ctx.stroke()
  }
  if (highlight) {
    ctx.fillStyle = `rgba(255,255,190,${highlight * .32})`
    ctx.fillRect(-50, -50, 100, 100)
    ctx.strokeStyle = '#fffed1'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.roundRect(-44, -45, 88, 90, 8)
    ctx.stroke()
  }
}

function drawPosition(sheets: Sprites, index: number, step?: number) {
  const id = board[index]
  ctx.save()
  ctx.translate(rim + (index % reels + .5) * cell, rim + (Math.floor(index / reels) + .5) * cell)
  // During a preview only repaint the interior, leaving the reel dividers untouched.
  if (step !== undefined) {
    ctx.beginPath()
    ctx.rect(-46, -47, 92, 94)
    ctx.clip()
  }
  const pulse = Math.sin((step ?? 0) * Math.PI * 3 / winSteps) ** 2
  drawTile(id, step === undefined ? 0 : .55 + .45 * pulse)
  drawSymbol(ctx, sheets, id, step ?? 0, pulse)
  ctx.restore()
}

function drawReels(sheets: Sprites) {
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(rim, rim, width, height, 7)
  ctx.clip()

  board.forEach((_, index) => drawPosition(sheets, index))
  ctx.translate(rim, rim)
  for (let row = 1; row < rows; row++) {
    const y = row * cell
    ctx.fillStyle = '#5c2935b0'
    ctx.fillRect(0, y - 1.25, width, 2.5)
    ctx.fillStyle = '#ffffff88'
    ctx.fillRect(0, y + 1.25, width, 1)
  }

  for (let reel = 1; reel < reels; reel++) {
    const x = reel * cell
    ctx.fillStyle = '#6e312944'
    ctx.fillRect(x - 4, 0, 8, height)
    ctx.fillStyle = '#652538'
    ctx.fillRect(x - 2.5, 0, 5, height)
    ctx.fillStyle = '#f2af42'
    ctx.fillRect(x - 1, 0, 2, height)
  }
  ctx.restore()
}

function start(sheets: Sprites) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let request = 0
  let timeout = 0

  function playWin(positions: number[]) {
    cancelAnimationFrame(request)
    clearTimeout(timeout)
    drawReels(sheets)
    if (reducedMotion.matches) {
      positions.forEach(i => drawPosition(sheets, i, 0))
      timeout = window.setTimeout(() => drawReels(sheets), 600)
      return
    }

    const startTime = performance.now()
    let lastStep = -1
    function tick(now: number) {
      // The fastest strip plays 3 x 12 frames in 1.5 seconds.
      const step = Math.floor((now - startTime) * 24 / 1000)
      if (step >= winSteps) {
        drawReels(sheets)
        return
      }
      if (step > lastStep) {
        positions.forEach(i => drawPosition(sheets, i, step))
        lastStep = step
      }
      request = requestAnimationFrame(tick)
    }
    tick(startTime)
  }

  function resize() {
    const pixels = Math.round(canvas.getBoundingClientRect().width * window.devicePixelRatio)
    if (canvas.width === pixels && canvas.height === pixels) return
    canvas.width = canvas.height = pixels
    ctx.scale(pixels / size, pixels / size)
    ctx.imageSmoothingQuality = 'high'
    drawFrame()
    drawReels(sheets)
  }

  // Native controls track the exact reel opening and support touch, keyboard and screen readers.
  const controls = document.querySelector<HTMLElement>('.positions')!
  controls.style.inset = `${100 * rim / size}%`
  controls.style.gridTemplateColumns = `repeat(${reels}, 1fr)`
  controls.style.gridTemplateRows = `repeat(${rows}, 1fr)`
  board.forEach((id, index) => {
    const button = document.createElement('button')
    const { label, tier } = symbols[id]
    button.title = `${label} · ${tier === 'special' ? 'Special' : tier + ' pay'} · Preview win`
    button.setAttribute('aria-label', `Reel ${index % reels + 1}, row ${Math.floor(index / reels) + 1}. ${button.title}`)
    button.onclick = () => playWin(board.flatMap((other, i) => other === id ? [i] : []))
    controls.append(button)
  })

  resize()
  new ResizeObserver(resize).observe(canvas)
  window.addEventListener('resize', resize)
  if (!reducedMotion.matches) {
    playWin(board.flatMap((id, i) => 'strip' in symbols[id] ? [i] : []))
  }
}

loadSprites().then(start).catch(error => {
  console.error(error)
  document.querySelector('main')!.textContent = 'Could not load the bakery symbols. Please reload.'
})
