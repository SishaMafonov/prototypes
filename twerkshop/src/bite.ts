import { drawPastry, type Sprites } from './symbols'
import type { Pastry } from './bonusRules'
import { biteImpactMs, cryMs } from './soundTiming'

type Paint = string | CanvasGradient
const ink = '#391329'
const cream = '#fff8d4'
const tau = Math.PI * 2
const clamp = (x: number) => Math.min(1, Math.max(0, x))
function ease(t: number) {
  const u = clamp(t)
  return u * u * (3 - 2 * u)
}

// Each angular ray is a little different, like a hand-inked comic panel.
const burst = new Path2D()
for (let i = 0; i < 44; i++) {
  const angle = tau * i / 44
  const radius = (i % 2 ? .77 : .97) + .05 * Math.sin(i * 7.3)
  burst.lineTo(370 * radius * Math.cos(angle), 256 * radius * Math.sin(angle))
}
burst.closePath()
const spark = new Path2D('M0 -28 Q4 -3 19 0 Q4 3 0 28 Q-4 3 -19 0 Q-4 -3 0 -28')
const jam = new Path2D('M-28 1 C-21 -12 -15 -3 -12 -11 C-13 -32 2 -30 4 -14 C6 -4 20 -28 26 -18 C33 -9 14 -6 22 1 C39 13 19 18 12 11 C4 7 11 31 0 30 C-8 29 -6 18 -13 14 C-23 13 -39 12 -28 1Z')

/** One five-second comic cutaway in 800 × 600 logical units. */
export function drawBite(ctx: CanvasRenderingContext2D, sheets: Sprites, id: Pastry, ms: number, female: boolean) {
  if (ms <= 0 || ms >= 5000) return
  const since = ms - biteImpactMs
  const bitten = since >= 0
  const enter = ease(ms / 430)
  const exit = ease((ms - 4340) / 660)
  const lunge = ease((ms - 1410) / 390) - ease((ms - 1910) / 500)
  const crunch = Math.exp(-Math.abs(since) / 85)
  const chew = Math.sin(since / 55) ** 2 * ease((since - 300) / 210)
  const open = bitten ? .13 * chew : (.53 + .47 * ease((ms - 970) / 470)) * (1 - ease((ms - 1620) / 180))
  const bob = Math.sin(ms / 135)

  function gradient(top: number, bottom: number, ...colors: string[]) {
    const fill = ctx.createLinearGradient(0, top, 0, bottom)
    colors.forEach((c, i) => fill.addColorStop(i / (colors.length - 1), c))
    return fill
  }
  function path(d: string | Path2D, fill: Paint | null, width = 0, stroke: Paint = ink) {
    const shape = typeof d === 'string' ? new Path2D(d) : d
    if (fill) {
      ctx.fillStyle = fill
      ctx.fill(shape)
    }
    if (width) {
      ctx.lineWidth = width
      ctx.strokeStyle = stroke
      ctx.stroke(shape)
    }
  }
  function oval(x: number, y: number, rx: number, ry: number, fill: Paint, width = 0) {
    const p = new Path2D()
    p.ellipse(x, y, rx, ry, 0, 0, tau)
    path(p, fill, width)
  }

  function flash() {
    ctx.save()
    ctx.translate(400, 309)
    const scale = .94 + .06 * enter + .04 * crunch - .20 * exit
    ctx.scale(scale, scale)
    ctx.rotate(.045 * Math.sin(ms / 600))
    const yellow = ctx.createRadialGradient(0, 0, 45, 0, 0, 285)
    yellow.addColorStop(0, '#fffde4')
    yellow.addColorStop(.52, '#fff775')
    yellow.addColorStop(1, '#ff9626')
    path(burst, null, 27, ink)
    path(burst, null, 18, cream)
    path(burst, crunch > .65 ? '#fff' : yellow, 9, '#e63749')
    ctx.clip(burst)
    ctx.rotate(ms / 3000)
    for (let i = 0; i < 22; i++) {
      ctx.rotate(tau / 22)
      path('M0 0 L-29 410 H31 Z', '#fffceb70')
    }
    ctx.restore()
  }

  // The head is anchored at the front teeth. The jaw pivots at the far
  // corner of the mouth, so the teeth always meet at the same bite point.
  function diner() {
    ctx.save()
    ctx.translate(545 - 95 * lunge + 230 * (1 - enter + exit), 295 + 43 * lunge + 6 * bob + 10 * chew)
    ctx.rotate((.065 * bob + .18 * (1 - enter) + .2 * exit) * (1 - lunge))
    ctx.scale(1 + .09 * crunch, 1 - .09 * crunch)
    const skin = gradient(-155, 110, '#fff2bf', '#ffbc80', '#ff8b59')
    const hair = female ? gradient(-211, 110, '#ffb333', '#ec4b11', '#892032')
      : gradient(-196, 0, '#77432e', '#301421', '#572133')
    if (female) {
      path('M-68 -116 C-122 -153 -61 -230 14 -191 C45 -252 149 -206 128 -163 C212 -179 211 -86 171 -69 C247 -40 210 76 169 68 C180 144 45 159 32 73Z', hair, 8)
      path('M88 -144 C128 -212 37 -207 46 -176 M141 -91 Q193 -109 166 -135 M152 50 C220 68 204 -53 174 -12', null, 9, '#ff9446')
      path('M59 -192 Q75 -202 95 -190 M168 -109 L170 -117 M184 32 Q198 21 191 6', null, 6, '#ffd975')
    }
    path('M-78 -33 C-114 -169 41 -218 124 -126 Q159 -90 146 -36 Q161 33 105 45 L60 28 L-57 -6Z', skin, 7)
    path('M94 -9 Q140 -60 160 -38 C202 8 130 51 115 24', skin, 6)
    path('M135 -14 Q160 -36 155 -7 Q136 -3 137 11', null, 5, '#be4e37')
    oval(80, -24, 43, 26, '#ff7764')
    path('M91 -39 L86 -28 M103 -36 L97 -23 M112 -28 L107 -18', null, 4, '#d44943')

    // The wedge between the two rows of teeth follows the jaw hinge.
    const mouth = new Path2D()
    mouth.moveTo(83, -24)
    mouth.arc(83, -24, 162, Math.PI - .61 * open - .18, Math.PI - .04)
    path(mouth, ink)
    ctx.save()
    ctx.translate(83, -24)
    ctx.rotate(-.61 * open)
    ctx.translate(-83, 24)
    path('M-87 6 C-125 71 -16 114 54 74 Q117 45 116 6 Q105 -37 73 -28Z', skin, 7)
    path('M-82 30 Q-52 91 41 68 Q-47 107 -82 30', '#d96345')
    path('M-57 43 Q-42 61 -14 57', null, 7, '#ffe4a3')
    path('M-87 1 Q-68 44 -8 34 Q66 23 89 -24 L54 -24Z', female ? '#ed2354' : '#f5765a', 5)
    path('M-84 -4 Q-46 60 83 -25 L82 -30 L-82 -12Z', ink)
    path('M-73 3 Q-67 22 -47 16 Q-41 24 -19 17 Q-13 22 3 14 Q25 16 31 1 L29 -9Z', cream, 4)
    path('M-47 16 L-48 12 M-19 17 L-20 11 M3 14 L2 8', null, 2)
    if (open > .13) {
      ctx.save()
      ctx.translate(26, -20)
      ctx.scale(Math.min(1, (open - .13) * 2.5), 1)
      ctx.rotate(.35 * open + .07 * bob)
      path('M12 9 C-76 -13 -88 -62 -149 -38 C-208 -17 -190 37 -147 20 Q-130 -10 -86 15 Q-37 33 12 9Z', gradient(-47, 21, '#ff8f9b', '#fc4164', '#b7114d'), 5)
      path('M-77 -5 Q-124 -32 -146 -17', null, 4, '#b2184a')
      path('M-166 -11 Q-158 -30 -131 -30', null, 7, '#ffd1bd')
      ctx.translate(-168, 22)
      ctx.rotate(.26 * open - .07 * bob)
      ctx.scale(1, .84 + .31 * bob)
      path('M-10 -2 Q-15 -11 -5 -8 Q0 -3 8 -7 Q14 -8 12 -2 C2 10 5 17 9 23 C17 39 -9 43 -5 26 Q0 8 -10 -2Z', '#90e8ff', 3)
      path('M4 23 Q10 26 5 30', null, 4, '#fff')
      ctx.restore()
    }
    ctx.restore()
    // Teeth and upper lip stay in front of the tongue.
    path('M-91 -20 Q-94 9 -67 1 Q-58 11 -35 2 Q-15 9 -6 -3 Q12 4 24 -12 Q53 -10 67 -29 L-6 -23Z', gradient(-20, 2, '#fff', cream, '#ffdc85'), 5)
    path('M-67 1 L-68 -15 M-35 2 L-36 -14 M-6 -3 L-8 -15 M24 -12 L23 -22', null, 3)
    path('M-91 -17 Q-126 -47 -68 -39 Q-4 -21 77 -42 C76 -28 -55 -8 -91 -17Z', female ? '#dc184c' : '#ed6745', 5)
    path('M67 -51 Q92 -46 96 -20', null, 5)

    // Hair, brows and darting eyes. The diner closes both eyes to savour it.
    if (female) {
      path('M-87 -116 C-128 -144 -91 -204 -27 -183 C4 -164 43 -228 111 -167 Q162 -143 123 -59 Q111 -118 55 -124 Q-12 -144 -30 -111 Q-88 -77 -85 -147', hair, 7)
      path('M-57 -146 C-92 -116 -18 -101 -29 -165 M13 -149 Q67 -185 112 -122', null, 8, '#ff9843')
      path('M-79 -153 Q-70 -176 -46 -164 M45 -164 Q65 -168 81 -156', null, 6, '#ffda72')
      oval(142, 41, 22, 23, gradient(18, 63, '#fff9ab', '#ffc226', '#ff8b08'), 6)
      oval(137, 34, 8, 6, cream)
    } else {
      path('M-69 -136 Q-99 -172 -55 -187 L-66 -208 L-18 -188 Q39 -225 72 -177 C158 -186 172 -105 133 -56 L116 -15 L105 -78 Q97 -129 43 -128 Q-20 -172 -69 -136Z', hair, 8)
      path('M-49 -164 Q-19 -184 17 -161 M-3 -186 Q38 -206 59 -165 M92 -148 Q136 -139 127 -88', null, 7, '#995739')
      path('M112 25 L105 35 M124 29 L120 39 M108 48 L105 55 M96 39 L90 48', null, 4, '#9f433e')
    }
    for (const x of [-47, 23]) {
      ctx.save()
      ctx.translate(x, x < 0 ? -100 : -92)
      if (bitten) {
        path('M-27 4 Q0 -29 27 4 M-16 9 Q-5 0 12 6', null, 7)
      } else {
        if (female) path('M17 -24 Q45 -18 53 -36 Q50 -11 20 -7 M24 -8 Q46 1 54 -11 Q49 9 23 11', ink, 4)
        const stretch = female ? 0 : 26 * open
        oval(-stretch, 1, 39 + stretch, 42, gradient(-42, 42, '#fffdf8', '#fff', '#ffcaaa'), 6)
        oval(-14 - 2 * stretch, 10 + bob * 3, 11, 14, ink)
        oval(-11 - 2 * stretch, 5 + bob * 3, 4, 4, '#fff')
      }
      ctx.translate(0, (bitten ? 14 : 0) + 4 * bob)
      path('M-31 -40 Q6 -81 35 -43 Q3 -58 -31 -40Z', female ? '#922033' : ink, 4)
      ctx.restore()
    }
    path('M-35 -60 C-87 -112 -147 -42 -84 -33 Q-66 -29 -46 -42 Q-25 -37 -24 -52', gradient(-82, -34, '#ffbe82', '#ff7853'), 6)
    path('M-93 -59 Q-85 -69 -72 -68', null, 7, cream)
    oval(-57, -43, 8, 4, '#97213b')
    if (bitten) {
      ctx.save()
      ctx.translate(-70, -18)
      ctx.scale(1, .6 + .6 * ease(since / 1300))
      path('M-16 -14 Q-11 -7 -1 -13 Q8 -18 13 -7 C16 0 7 0 9 10 C11 18 -1 18 0 8 C1 -1 -11 0 -12 12 C-13 46 -30 31 -23 16 Q-19 5 -24 -2 Q-29 -14 -16 -14', '#ed1541', 3, '#990b31')
      path('M-16 -8 L-12 -7 M-18 17 L-18 23', null, 3, '#ffab92')
      ctx.restore()
    }
    ctx.restore()
  }

  function actor() {
    const jump = clamp((since - 100) / 680)
    const shake = bitten ? Math.sin(ms / 19) * (1 - exit) : 0
    ctx.save()
    ctx.translate(212 + 79 * lunge + 5 * shake - 220 * (1 - enter + exit),
      282 + 20 * bob * (1 - lunge) - 93 * Math.sin(jump * Math.PI) + 105 * exit)
    ctx.rotate((-.11 + .07 * bob + .06 * shake - .3 * Math.sin(jump * Math.PI)) * (1 - lunge))
    const size = 3.55 - .38 * crunch
    ctx.scale(size, size + .22 * crunch)
    drawPastry(ctx, sheets, id, ms, bitten ? 'reaction' : 'dance')
    ctx.restore()
  }

  // Deterministic ballistic spray. Particles stick to the edge of the
  // panel as jam splats, with the smaller golden crumbs falling past.
  function splash() {
    for (let i = 0; i < 46; i++) {
      const flight = 280 + i % 8 * 55
      const t = clamp(since / flight)
      const angle = i * 2.4
      const crumb = i % 3 === 1
      // Send splashes over the bakery crowd but leave the crying face clear.
      const radius = Math.cos(angle) < -.78 ? .98 : .68 + .32 * Math.sin(i * 7.7) ** 2
      const x = 373 + t * (27 + 342 * radius * Math.cos(angle))
      const y = 340 + t * (-40 + 251 * radius * Math.sin(angle)) - 103 * t * (1 - t)
      const drip = ease((since - flight) / 2300) * (12 + i % 4 * 13)
      ctx.save()
      ctx.translate(x, y + (crumb ? since * since / 5600 : drip))
      if (crumb) {
        ctx.rotate(angle + since / 110)
        path('M-7 0 L-3 -8 L8 -5 L6 5 L-1 7Z', '#ffca3c', 3)
      } else if (t < 1) {
        ctx.rotate(angle)
        path('M-33 0 Q-14 -1 -4 -7 C19 -16 17 17 -4 7 Q-16 0 -33 0Z', '#f11242', 3, '#901034')
        oval(6, -2, 6, 2, '#fff9a6')
      } else {
        const size = (.38 + i % 5 * .18) * (1 - ease((since - 1200 - i * 35) / 460))
        ctx.scale(size, size)
        ctx.rotate(angle + i * 7.5)
        path(jam, '#f20b40', 3, '#901034')
        path('M-16 6 Q-9 12 5 4', null, 5, '#ff92a7')
        oval(9, -6, 3, 2, '#ffde8a')
      }
      ctx.restore()
    }
  }

  function lettering() {
    const yelp = ms > cryMs
    const word = yelp ? 'YOW!' : 'CHOMP!'
    const age = yelp ? ms - cryMs : since
    const scale = Math.min(1, age / 110) * (1 + .18 * Math.sin(age / 64) * Math.exp(-age / 400))
    ctx.save()
    ctx.translate(yelp ? 236 : 363, yelp ? 510 : 117)
    ctx.rotate(-.09 + .035 * bob)
    ctx.scale(scale, scale)
    ctx.font = 'italic 900 89px "Arial Black", Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.strokeStyle = cream
    ctx.lineWidth = 28
    ctx.strokeText(word, 0, 6)
    ctx.strokeStyle = ink
    ctx.lineWidth = 19
    ctx.strokeText(word, 0, 8)
    ctx.strokeText(word, 0, 0)
    ctx.fillStyle = '#bf1c4d'
    ctx.fillText(word, 0, 8)
    ctx.fillStyle = gradient(-70, 0, '#fffdeb', '#fff080', '#ff9d12')
    ctx.fillText(word, 0, 0)
    ctx.restore()
  }

  ctx.save()
  ctx.lineJoin = ctx.lineCap = 'round'
  // Fade the completed overlay in bonus.ts to keep these layers opaque.
  flash()
  actor()
  diner()
  for (const [x, y] of [[109, 108], [294, 80], [689, 488], [469, 478]]) {
    ctx.save()
    ctx.translate(x, y + 9 * bob)
    ctx.rotate(.18 * Math.sin(ms / 175 + x))
    const size = .82 + .28 * Math.sin(ms / 107 + y)
    ctx.scale(size, size)
    path(spark, '#fff9ab', 5)
    ctx.restore()
  }
  if (bitten) {
    splash()
    lettering()
  }
  ctx.restore()
}
