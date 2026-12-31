import './style.css'
import './demo.css'
import { music, prepareBonusMusic, setupAudio } from './audio'
import { burstSound, openingSounds, winSounds } from './sound'
import { sprayMs } from './soundTiming'
import { avalanche, BET, evaluate, freeRolls, HIGH_SYMBOLS, scatterPositions, SIDE, startDemoRound, startRound, WEIGHTS, type BoardSymbol, type Brownie, type Creamy, type DemoFeature } from './game'
import { drawAnticipation, dropLandings, scatterGlow, spinLandings } from './scatter'
import { enterBonus } from './bonus'
import { showBigWin } from './bigWin'
import { drawFrame } from './frame'
import { drawCream, drawSpray } from './cream'
import { drawFeatureTitle, titleMs } from './featureTitle'
import { drawBrownie } from './brownie'
import { drawMuffins, drawPaths, sweepDuration } from './codeBrown'
import { drawSymbol, loadSprites, symbols, winSteps, type Sprites, type SymbolId } from './symbols'

const canvas = document.querySelector<HTMLCanvasElement>('.board canvas')!
const ctx = canvas.getContext('2d')!

// Draw in logical units so the frame and every cell scale together.
const cell = 100
const rim = 28
const opening = SIDE * cell
const size = opening + rim * 2
const winMs = 2500
const selectionMs = 3000
const selectionStart = titleMs + sprayMs
const creamLock = selectionStart + selectionMs

// The opening display has no stake. Each paid spin replaces it with a fresh board.
let board: BoardSymbol[] = [
  'baguette',   'sugar',    'croissant', 'recipe',   'cookie',
  'dough',      'muffin',   'sandwich',  'scatter',  'sweeteners',
  'semla',      'bread',    'wild',      'cinnamon', 'baguette',
  'sweeteners', 'cookie',   'recipe',    'sugar',    'muffin',
  'sandwich',   'cinnamon', 'dough',     'bread',    'semla',
]

function drawTile(ctx: CanvasRenderingContext2D, id: SymbolId, highlight: number) {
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

// Cache tiles at the current display resolution. Moving the reels then
// costs one bitmap draw per visible cell, including on high-density phones.
const tiles = new Map<SymbolId | Brownie['multiplier'], HTMLCanvasElement>()
const rollingTiles = new Map<SymbolId, HTMLCanvasElement>()
function cacheTiles(sheets: Sprites, pixels: number) {
  const regular = Object.keys(symbols) as SymbolId[]
  for (const id of [...regular, 2, 3, 5] as const) {
    const tile = document.createElement('canvas')
    tile.width = tile.height = Math.ceil(pixels * cell / size)
    const pen = tile.getContext('2d')!
    pen.translate(tile.width / 2, tile.height / 2)
    pen.scale(tile.width / cell, tile.height / cell)
    pen.imageSmoothingQuality = 'high'
    tiles.set(id, tile)
    if (typeof id === 'number') {
      drawBrownie(pen, id)
      continue
    }
    drawTile(pen, id, 0)
    drawSymbol(pen, sheets, id, 0, 0)
    if (id === 'scatter') scatterGlow(pen)

    // Soften the passing symbols vertically. Locked and landing tiles stay sharp.
    const rolling = document.createElement('canvas')
    rolling.width = rolling.height = tile.width
    const blur = rolling.getContext('2d')!
    blur.drawImage(tile, 0, 0)
    for (let i = 1; i <= 8; i++) {
      blur.globalAlpha = 1 / (i + 1)
      const shift = Math.ceil(i / 2) * tile.height * .016
      blur.drawImage(tile, 0, i % 2 ? shift : -shift)
    }
    rollingTiles.set(id, rolling)
  }
}

function tileAt(id: BoardSymbol, col: number, row: number) {
  const key = typeof id === 'string' ? id : id.multiplier
  ctx.drawImage(tiles.get(key)!, col * cell, row * cell, cell, cell)
}

function drawBoard() {
  board.forEach((id, i) => tileAt(id, i % SIDE, Math.floor(i / SIDE)))
}

let cream: number[] = []
const paintCream = () => drawCream(ctx, cream)

function drawOpening(paint: () => void, overlay = paintCream) {
  ctx.save()
  ctx.translate(rim, rim)
  ctx.beginPath()
  ctx.roundRect(0, 0, opening, opening, 7)
  ctx.clip()
  ctx.fillStyle = '#542036'
  ctx.fillRect(0, 0, opening, opening)
  // Cached tiles are already rasterized at the display resolution.
  ctx.imageSmoothingEnabled = false
  paint()

  for (let i = 1; i < SIDE; i++) {
    const edge = i * cell
    ctx.fillStyle = '#5c2935b0'
    ctx.fillRect(0, edge - 1.25, opening, 2.5)
    ctx.fillStyle = '#ffffff88'
    ctx.fillRect(0, edge + 1.25, opening, 1)
  }
  for (let i = 1; i < SIDE; i++) {
    const edge = i * cell
    ctx.fillStyle = '#6e312944'
    ctx.fillRect(edge - 4, 0, 8, opening)
    ctx.fillStyle = '#652538'
    ctx.fillRect(edge - 2.5, 0, 5, opening)
    ctx.fillStyle = '#f2af42'
    ctx.fillRect(edge - 1, 0, 2, opening)
  }
  // Frosting and title lettering sit above the reel dividers.
  overlay()
  ctx.restore()
}

const clamp = (t: number) => Math.min(1, Math.max(0, t))

function drawSelection(feature: Creamy, t: number) {
  ctx.fillStyle = `rgba(56,13,42,${.5 * clamp(Math.min(t, 1 - t) * 10)})`
  ctx.fillRect(0, 0, opening, opening)
  // One shared scrolling strip decelerates to the chosen pastry. The last
  // symbol takes a little over 700 ms to travel the final cell.
  const travel = 18
  const remaining = travel * (1 - t) ** 2
  const row = Math.ceil(remaining)
  const offset = row - remaining
  const count = HIGH_SYMBOLS.length
  const stop = HIGH_SYMBOLS.indexOf(feature.symbol)
  for (const i of feature.positions) {
    const col = i % SIDE
    const y = Math.floor(i / SIDE)
    ctx.save()
    ctx.beginPath()
    ctx.rect(col * cell, y * cell, cell, cell)
    ctx.clip()
    for (let j = 0; j < 2; j++) {
      const n = row - j
      // Let the first high slide over the still-moving reel underneath.
      if (n === travel) continue
      const id = HIGH_SYMBOLS[(stop + count - n % count) % count]
      tileAt(id, col, y + offset - j)
    }
    ctx.restore()
  }
}

// A visual strip keeps long spins moving even if the previous column held
// five identical pastries. Its contents never affect the dealt board.
const strip = (Object.keys(symbols) as SymbolId[]).flatMap(id =>
  Array<SymbolId>(Math.round(WEIGHTS[id] / 250)).fill(id))
// Each stride visits the full 42-symbol strip in a different order.
const strides = [11, 13, 17, 19, 23]

function drawReels(next: BoardSymbol[], elapsed: number, stops: number[]) {
  for (let col = 0; col < SIDE; col++) {
    const duration = 620 + col * 75
    const start = stops[col] - duration
    const extended = start > col * 30
    const t = clamp((elapsed - start) / duration)
    let distance = SIDE * 2 + col
    let top = -distance * (1 - t * t * (3 - 2 * t))
    if (extended) {
      // Run at constant speed throughout the feature, then brake from that
      // same speed to zero. The brake covers at least five cells, keeping the
      // actual result off screen until the selected pastries have locked.
      const fullSpeedMs = start + duration * .75
      distance = Math.ceil(fullSpeedMs * (.012 + col * .0004))
      const speed = distance / fullSpeedMs
      const travelMs = Math.min(elapsed, start) + duration * (t - t ** 4 / 4)
      top = t === 1 ? 0 : speed * travelMs - distance
    }
    for (let i = Math.floor(-top); i + top < SIDE; i++) {
      const row = i - distance
      const position = i * SIDE + col
      const old = board[((row % SIDE + SIDE) % SIDE) * SIDE + col]
      // The locked tiles are painted separately. Never let a duplicate
      // brownie slide through an unselected cell as the reels brake.
      if (i < SIDE && typeof next[position] === 'string' && !cream.includes(position)) {
        tileAt(next[position], col, i + top)
      } else if (row < 0 && (extended || typeof old !== 'string' || old === 'scatter')) {
        const id = strip[(col * 5 - row * strides[col]) % strip.length]
        // Never show a second cake from the filler strip.
        ctx.drawImage(rollingTiles.get(id === 'scatter' ? 'recipe' : id)!, col * cell, (i + top) * cell, cell, cell)
      } else {
        tileAt(old, col, i + top)
      }
    }
  }
}

function drawDrop(next: BoardSymbol[], drops: number[], elapsed: number, stops: number[]) {
  next.forEach((id, i) => {
    const col = i % SIDE
    const t = clamp(1 - (stops[col] - elapsed) / 460)
    // Gravity down to the resting row, followed by a small, soft rebound.
    const gap = t < .8 ? drops[i] * (1 - (t / .8) ** 2)
      : drops[i] ? .065 * Math.sin((t - .8) * 5 * Math.PI) : 0
    tileAt(id, col, Math.floor(i / SIDE) - gap)
  })
}

function drawWin(sheets: Sprites, positions: number[], step: number) {
  drawBoard()
  ctx.imageSmoothingEnabled = true
  ctx.fillStyle = '#280b2880'
  ctx.fillRect(0, 0, opening, opening)
  const pulse = Math.sin(step * Math.PI * 3 / winSteps) ** 2
  for (const i of positions) {
    ctx.save()
    ctx.translate((i % SIDE + .5) * cell, (Math.floor(i / SIDE) + .5) * cell)
    const id = board[i]
    if (typeof id === 'string') {
      drawTile(ctx, id, .6 + .4 * pulse)
      drawSymbol(ctx, sheets, id, step, pulse)
      if (id === 'scatter') scatterGlow(ctx, pulse)
    } else {
      drawBrownie(ctx, id.multiplier, pulse)
    }
    ctx.restore()
  }
}

const sprinkleColors = ['#fff8c8', '#ffbc21', '#ff527f', '#6cfff0', '#f4aaff']
function drawBurst(positions: number[], t: number, coated: readonly number[]) {
  board.forEach((id, i) => {
    if (!positions.includes(i)) tileAt(id, i % SIDE, Math.floor(i / SIDE))
  })
  for (const i of positions) {
    const creamy = coated.includes(i)
    ctx.save()
    ctx.translate((i % SIDE + .5) * cell, (Math.floor(i / SIDE) + .5) * cell)
    // A flash of icing, a ring of flour and a shower of tumbling sprinkles.
    ctx.globalAlpha = (1 - t) ** 2
    ctx.fillStyle = '#fff4bd'
    ctx.beginPath()
    ctx.arc(0, 0, 32 + 35 * t, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#fff8dd'
    ctx.lineWidth = 8 * (1 - t)
    ctx.beginPath()
    ctx.arc(0, 0, 22 + 60 * t, 0, Math.PI * 2)
    ctx.stroke()

    ctx.globalAlpha = 1 - t * t
    ctx.lineCap = 'round'
    for (let j = 0; j < 20; j++) {
      const angle = j * 2.4 + i
      const droplet = creamy && j % 2 === 0
      const distance = (droplet ? 39 : 0) + (30 + (j * 17 + i * 7) % 70) * (1 - (1 - t) ** 3)
      const x = Math.cos(angle) * distance
      const y = Math.sin(angle) * distance + t * (62 * t - 35)
      const spin = angle + t * 9
      ctx.strokeStyle = droplet ? '#fffdf1' : sprinkleColors[j % sprinkleColors.length]
      ctx.lineWidth = droplet ? 10 * (1 - t) : 3 + j % 4
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + 8 * Math.cos(spin), y + 8 * Math.sin(spin))
      ctx.stroke()
    }
    ctx.restore()
  }
}

const spinButton = document.querySelector<HTMLButtonElement>('.spin')!
const reelButton = document.querySelector<HTMLButtonElement>('.board')!
const demoButton = document.querySelector<HTMLButtonElement>('#demo-button')!
const picker = document.querySelector<HTMLDialogElement>('#demo-picker')!
const status = document.querySelector<HTMLElement>('[role=status]')!
const footer = document.querySelector('footer')!
const money = (cents: number) => (cents / 100).toFixed(2)
let rounds = 0
let roundWin = 0
let totalWin = 0

function setStat(id: string, value: string) {
  const field = document.getElementById(id)!
  field.textContent = value
  field.style.setProperty('--digits', String(value.length))
}

function updateStats() {
  setStat('bet', money(BET))
  setStat('rounds', String(rounds))
  setStat('win', money(roundWin))
  setStat('total', money(totalWin))
  const rtp = rounds ? totalWin / (rounds * BET) * 100 : 0
  setStat('rtp', rtp.toFixed(2) + '%')
  footer.classList.toggle('paying', roundWin > 0)
}

function start(sheets: Sprites) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const logo = document.querySelector<SVGSVGElement>('.game-logo')!
  const sparkles = logo.querySelectorAll('.sparkles use')

  function syncSparkle(star: Element) {
    const [active] = star.getAnimations()
    if (spinButton.disabled || picker.open || document.hidden || reducedMotion.matches) {
      active?.cancel()
      return
    }
    if (active) return
    // Cosmetic timing must never consume the next draw from the reels.
    const [wait, speed] = crypto.getRandomValues(new Uint8Array(2))
    const flash = star.animate([
      { transform: 'none', opacity: 1 },
      { transform: 'scale(.32) rotate(-30deg)', opacity: .35, offset: .28 },
      { transform: 'scale(1.4) rotate(12deg)', opacity: 1, offset: .56 },
      { transform: 'none', opacity: 1 },
    ], { delay: 400 + wait * 9, duration: 610 + speed, easing: 'ease-in-out' })
    flash.onfinish = () => syncSparkle(star)
  }
  const syncSparkles = () => sparkles.forEach(syncSparkle)
  reducedMotion.addEventListener('change', syncSparkles)
  document.addEventListener('visibilitychange', syncSparkles)
  picker.addEventListener('close', syncSparkles)

  // Keep the current frame available for redraw on resize and orientation changes.
  const settled = () => drawOpening(drawBoard)
  let current = settled
  function resize() {
    const pixels = Math.round(canvas.getBoundingClientRect().width * window.devicePixelRatio)
    if (!pixels || (canvas.width === pixels && canvas.height === pixels)) return
    canvas.width = canvas.height = pixels
    ctx.scale(pixels / size, pixels / size)
    ctx.imageSmoothingQuality = 'high'
    cacheTiles(sheets, pixels)
    drawFrame(ctx, size)
    current()
  }

  type Paint = (elapsed: number, progress: number) => void
  type AnimationOptions = { steps?: number, overlay?: Paint, cues?: (elapsed: number) => void }
  function animate(ms: number, draw: Paint, { steps = 0, overlay = paintCream, cues }: AnimationOptions = {}) {
    return new Promise<void>(resolve => {
      const startTime = performance.now()
      let lastStep = -1
      function frame(now: number) {
        const elapsed = Math.max(0, now - startTime)
        cues?.(elapsed)
        if (elapsed >= ms) {
          resolve()
          return
        }
        const progress = elapsed / ms
        const step = Math.floor(progress * steps)
        if (!steps || step !== lastStep) {
          lastStep = step
          current = () => drawOpening(() => draw(elapsed, progress), () => overlay(elapsed, progress))
          current()
        }
        requestAnimationFrame(frame)
      }
      frame(startTime)
    })
  }

  function setBusy(busy: boolean) {
    spinButton.disabled = reelButton.disabled = demoButton.disabled = busy
    syncSparkles()
  }

  async function celebrate(positions: number[], duration: number, steps: number, cues?: AnimationOptions['cues']) {
    logo.classList.add('dancing')
    await animate(duration, (_, t) => {
      drawWin(sheets, positions, Math.floor(t * steps) % winSteps)
    }, { steps, cues })
    logo.classList.remove('dancing')
  }

  async function playSpin({ board: next, creamy, codeBrown }: ReturnType<typeof startRound>) {
    const previousCream = cream
    cream = []
    const brakeAt = creamy ? creamLock : codeBrown ? titleMs + sweepDuration(codeBrown) : 0
    const held = creamy?.positions ?? codeBrown?.paths.flatMap(path => path.positions) ?? []
    const cues = openingSounds(creamy?.positions.length ?? 0, codeBrown, reducedMotion.matches)
    const title = (ms: number) => drawFeatureTitle(ctx, ms, !!codeBrown)
    if (creamy) status.textContent = `Creamy! Covering ${held.length} cells.`
    if (codeBrown) {
      const lines = codeBrown.paths.map(({ symbol }) =>
        `${codeBrown.vertical ? 'Column' : 'Row'} ${symbol.line + 1} times ${symbol.multiplier}`)
      status.textContent = `Code brown! ${lines.join(', ')}.`
    }

    let locked = false
    function lockSelection() {
      if (!brakeAt || locked) return
      locked = true
      if (creamy) {
        cream = held
        status.textContent = `Creamy picked ${symbols[creamy.symbol].label}. Stopping the remaining reels.`
      } else {
        status.textContent = `${held.length} brownie Wilds locked. Stopping the remaining reels.`
      }
    }
    function drawHeld() {
      if (locked) for (const i of held) tileAt(next[i], i % SIDE, Math.floor(i / SIDE))
    }

    if (reducedMotion.matches) {
      // Hide the old outcome immediately, revealing only the locked cells.
      if (brakeAt) {
        await animate(1000, drawHeld, { steps: 1, overlay: () => title(1000) })
        lockSelection()
        await animate(600, drawHeld, { steps: 1, cues: ms => cues(1000 + ms) })
      }
      await animate(200, drawHeld, { steps: 1 })
      return
    }

    // One clock keeps the spinning strips, locked positions and dancers in sync.
    const plan = spinLandings(next, brakeAt, held)
    await animate(plan.duration, ms => {
      if (ms >= brakeAt) lockSelection()
      drawReels(next, ms, plan.stops)
      if (locked) drawHeld()
      else if (creamy && ms >= selectionStart) drawSelection(creamy, (ms - selectionStart) / selectionMs)
      else if (codeBrown && ms >= titleMs) drawPaths(ctx, codeBrown, ms - titleMs, tileAt)
    }, {
      cues,
      overlay: ms => {
        if (ms < 420 && previousCream.length) drawCream(ctx, previousCream, 1 - ms / 420)
        if (brakeAt && ms < titleMs) title(ms)
        else if (codeBrown && !locked) drawMuffins(ctx, sheets, codeBrown, ms - titleMs)
        else if (creamy && ms < selectionStart) drawSpray(ctx, held, (ms - titleMs) / sprayMs)
        else if (creamy) drawCream(ctx, held)
        drawAnticipation(ctx, plan, ms)
      },
    })
    lockSelection()
  }

  async function spin(feature?: DemoFeature) {
    if (spinButton.disabled || picker.open) return
    const focused = document.querySelector<HTMLButtonElement>('button:focus-visible')
    setBusy(true)
    rounds++
    roundWin = 0
    updateStats()
    status.textContent = `Round ${rounds}. Spinning.`

    const opening = feature ? startDemoRound(feature) : startRound()
    await playSpin(opening)
    if (opening.creamy || opening.codeBrown) music('bakery')
    board = opening.board

    // Only the initial spin is charged. Each avalanche contributes to that round.
    for (;;) {
      const { positions, win } = evaluate(board)
      if (!positions.length) break
      roundWin += win
      totalWin += win
      updateStats()
      status.textContent = `Won ${money(win)}. Round win ${money(roundWin)}.`

      // Play half as many frames to keep the original dance and pulse speed.
      const still = reducedMotion.matches
      await celebrate(positions, winMs, still ? 1 : winSteps * 1.5, winSounds(positions.length, still))
      // Pop winning borders with their symbols. No refill inherits a used border.
      const coated = cream
      cream = cream.filter(i => !positions.includes(i))
      burstSound(coated.length > cream.length)
      if (!reducedMotion.matches) await animate(420, (_, t) => drawBurst(positions, t, coated))

      const refill = avalanche(board, positions)
      if (!reducedMotion.matches) {
        const plan = dropLandings(board, refill.board, refill.drops)
        await animate(plan.duration, ms => drawDrop(refill.board, refill.drops, ms, plan.stops), {
          overlay: ms => {
            paintCream()
            drawAnticipation(ctx, plan, ms)
          },
        })
      }
      board = refill.board
    }

    // Scatters survive wins, so a refill can upgrade the one award for this bet.
    const cakes = scatterPositions(board)
    const rolls = freeRolls(cakes.length)
    if (rolls) {
      void prepareBonusMusic()
      status.textContent = `${cakes.length} Scatters. You won ${rolls} free rolls!`
      if (!reducedMotion.matches) await celebrate(cakes, 1500, winSteps)
    }
    current = settled
    current()
    if (rolls) {
      // The settled board and cream stay put throughout the free rolls.
      const baseWin = roundWin
      const beforeBonus = totalWin
      await enterBonus(rolls, baseWin, sheets, bonus => {
        roundWin = baseWin + bonus
        totalWin = beforeBonus + bonus
        updateStats()
      })
    } else {
      await showBigWin(roundWin, sheets)
    }
    status.textContent = `Round ${rounds} complete. Won ${money(roundWin)}.`
    setBusy(false)
    if (document.activeElement === document.body) focused?.focus({ preventScroll: true })
  }

  updateStats()
  resize()
  new ResizeObserver(resize).observe(canvas)
  window.addEventListener('resize', resize)
  for (const button of [spinButton, reelButton]) {
    button.onclick = () => spin()
    button.onkeydown = event => {
      if (event.repeat && event.key === 'Enter') event.preventDefault()
    }
  }
  function syncDemo() {
    const url = new URL(location.href)
    demoButton.hidden = url.hash !== '#demo' && !url.searchParams.getAll('demo').includes('true')
    if (demoButton.hidden && picker.open) picker.close()
  }
  window.addEventListener('hashchange', syncDemo)
  window.addEventListener('popstate', syncDemo)
  syncDemo()
  demoButton.onclick = () => {
    if (!demoButton.hidden) picker.showModal()
    syncSparkles()
  }
  picker.querySelector<HTMLButtonElement>('.dismiss')!.onclick = () => picker.close()
  for (const feature of ['creamy', 'codeBrown', 'bonus'] as const) {
    picker.querySelector<HTMLButtonElement>(`[value="${feature}"]`)!.onclick = () => {
      if (!picker.open || demoButton.hidden) return
      picker.close()
      void spin(feature)
    }
  }
  setBusy(false)
}

setupAudio()
loadSprites().then(start).catch(error => {
  console.error(error)
  document.querySelector('main')!.textContent = 'Could not load the bakery symbols. Please reload.'
})
