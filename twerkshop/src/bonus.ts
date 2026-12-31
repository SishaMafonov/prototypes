import './bonus.css'
import { music } from './audio'
import { biteSounds, drumSounds } from './sound'
import { BET } from './game'
import { bonusWin, collect, rollBonus, type BonusTotals } from './bonusRules'
import { drawBite } from './bite'
import { showBigWin } from './bigWin'
import { drawRoll, fitCanvas, menu, money, prizeLabel } from './bonusView'
import { rollMs, stopMs } from './soundTiming'
import type { Sprites } from './symbols'

const base = document.querySelector('main')!
const stats = document.querySelector('footer dl')!
const dialog = document.querySelector<HTMLDialogElement>('#bonus-intro')!
const proceed = document.querySelector<HTMLButtonElement>('#continue')!
const stage = document.querySelector<HTMLElement>('#bonus-game')!
const reels = stage.querySelector<HTMLCanvasElement>('#bonus-reels')!
const overlay = stage.querySelector<HTMLElement>('.bite')!
const bite = overlay.querySelector('canvas')!
const status = stage.querySelector<HTMLElement>('[role=status]')!
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
const biteMs = 5000

// Reuse the cake and ribbon at both ends of a visit to the dining room.
function award(amount: string, equation?: string) {
  const outro = equation !== undefined
  dialog.querySelector('#award-message')!.textContent = outro
    ? `You won ${amount} in the bonus!` : `You won ${amount} free rolls!`
  dialog.querySelector('#award-title')!.textContent = outro ? 'BONUS WIN' : 'YOU WON'
  const ribbon = dialog.querySelector('#award-ribbon')!
  ribbon.textContent = equation ?? 'FREE ROLLS'
  ribbon.setAttribute('font-size', String(Math.min(56, 575 / ribbon.textContent.length)))
  for (const label of dialog.querySelectorAll<SVGTextElement>('.roll-count')) {
    label.textContent = amount
    const scale = outro ? Math.min(.82, 2.45 / (amount.length - .5)) : 1
    label.setAttribute('transform', `translate(320 304) scale(${scale}) translate(-320 -304)`)
  }
  dialog.oncancel = event => event.preventDefault()
  return new Promise<void>(resolve => {
    proceed.onclick = () => {
      proceed.onclick = null
      dialog.close()
      resolve()
    }
    dialog.showModal()
  })
}

function animate(duration: number, draw: (elapsed: number) => void) {
  return new Promise<void>(resolve => {
    const start = performance.now()
    function frame(now: number) {
      const elapsed = Math.max(0, now - start)
      draw(Math.min(elapsed, duration))
      if (elapsed < duration) requestAnimationFrame(frame)
      else resolve()
    }
    frame(start)
  })
}

export async function enterBonus(rolls: number, baseWin: number, sheets: Sprites, credit: (bonus: number) => void) {
  await award(String(rolls))
  music('bonus')
  base.inert = true
  // The stats sit between Demo and Spin. Keep their place while the bonus uses them.
  const footer = stats.parentNode!
  const next = stats.nextSibling
  stage.querySelector('.bonus-stats')!.append(stats)
  stage.hidden = false
  stage.querySelector('h1')!.focus({ preventScroll: true })
  const remaining = stage.querySelector('#remaining')!
  const collection = stage.querySelector<HTMLElement>('#collection')!
  const cash = stage.querySelector('#cash')!
  const collected = stage.querySelector('#collected')!
  const win = stage.querySelector<HTMLElement>('#bonus-win')!
  let totals: BonusTotals = { cash: 0, multiplier: 0 }
  let prize = 0
  // Keep the result behind the cutaway aligned when a phone rotates.
  let repaint = () => {}
  const observer = new ResizeObserver(() => repaint())
  observer.observe(reels)

  function tally() {
    prize = bonusWin(baseWin, totals, BET)
    cash.textContent = money(totals.cash)
    collected.textContent = '×' + totals.multiplier
    collection.style.setProperty('--digits', String(collection.textContent.length))
    win.textContent = money(prize)
    win.style.setProperty('--digits', String(win.textContent.length))
    credit(prize)
  }
  tally()

  for (let left = rolls; left > 0; left--) {
    const roll = rollBonus()
    const before = totals
    const picked = roll.prizes[roll.picked]
    const still = reduced.matches
    remaining.textContent = String(left)
    reels.setAttribute('aria-label', 'Six by six bakery reels. ' +
      menu.map(({ id, name }) => `${name} ${prizeLabel(roll.prizes[id])}`).join(', '))
    status.textContent = `${left} free rolls remaining. Spinning.`

    let announced = false
    let lastTime = -1
    let landed = 0
    const drum = drumSounds(roll.matches.length, still)
    await animate(still ? 1300 : rollMs, elapsed => {
      drum(elapsed)
      const time = still ? (elapsed < 450 ? 1300 : elapsed < 900 ? stopMs : rollMs) : elapsed
      if (time === lastTime) return
      lastTime = time
      const paint = () => drawRoll(reels, sheets, roll, time, still)
      repaint = paint
      const count = paint()
      if (!announced && time >= stopMs) {
        announced = true
        const name = menu.find(item => item.id === roll.picked)!.name
        const gain = roll.matches.length * picked.value
        const added = picked.kind === 'cash' ? money(gain) + ' cash' : gain + ' to the multiplier'
        status.textContent = gain
          ? `${name}. ${roll.matches.length} at ${prizeLabel(picked)} each. Added ${added}.`
          : `${name}. No matches.`
      }
      // Derive the running amount from the roll's starting total. Slow frames
      // can land several pastries at once without skipping or double-paying.
      if (count !== landed) {
        landed = count
        totals = collect(before, picked, count)
        tally()
      }
    })

    // Nothing reached the customer. Leave the no-match result visible
    // instead of showing a bite of a pastry that was never collected.
    if (!roll.matches.length) {
      remaining.textContent = String(left - 1)
      continue
    }
    overlay.hidden = false
    const woman = (rolls - left) % 2 === 1
    const reaction = biteSounds(roll.picked, woman, still)
    await animate(still ? 1100 : biteMs, elapsed => {
      reaction(elapsed)
      const time = still ? 2800 : elapsed
      overlay.style.opacity = String(Math.min(1, time / 320, (biteMs - time) / 490))
      const ctx = fitCanvas(bite, 800, 600)
      ctx.save()
      drawBite(ctx, sheets, roll.picked, time, woman)
      ctx.restore()
    })
    overlay.hidden = true
    remaining.textContent = String(left - 1)
  }

  observer.disconnect()
  await showBigWin(baseWin + prize, sheets)
  const scaled = `${money(baseWin || BET)} × ${totals.multiplier}`
  const equation = totals.multiplier
    ? (totals.cash ? `${money(totals.cash)} + ${scaled}` : scaled)
    : `${money(totals.cash)} CASH`
  await award(money(prize), equation)
  music('bakery')
  footer.insertBefore(stats, next)
  stage.hidden = true
  base.inert = false
}
