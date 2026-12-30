// Run with node tools/pastries.mjs. Each sheet reuses inked parts across 12 poses.
import { mkdirSync, writeFileSync } from 'node:fs'

const output = new URL('../src/assets/symbols/', import.meta.url)
mkdirSync(output, { recursive: true })

const ink = '#361128'
const butter = '#fff5ce'
const glaze = '#fffce7'
const caramel = '#b54412'
const gold = '#ffcc51'
const pink = '#ff5273'
const crust = 'url(#crust)'
const cream = 'url(#cream)'
const toast = 'url(#toast)'
const n = v => Math.round(v * 100) / 100

function path(d, fill, width = 0, stroke = ink) {
  return `<path d="${d}" fill="${fill}" stroke="${width ? stroke : 'none'}" stroke-width="${width}"/>`
}
const line = (d, color = ink, width = 2) => path(d, 'none', width, color)
const oval = (cx, cy, rx, ry, fill, width = 0) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${width ? ink : 'none'}" stroke-width="${width}"/>`
const dot = (x, y, r, color) => oval(x, y, r, r, color)
const part = (id, drawing) => `<g id="${id}">${drawing}</g>`
const use = (id, transform = '') => `<use href="#${id}" transform="${transform}"/>`
const group = (transform, drawing) => `<g transform="${transform}">${drawing}</g>`
const gradient = (id, ...colors) =>
  `<linearGradient id="${id}" x2="0" y2="1">${colors.map((c, i) =>
    `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`

// Facial features are deliberately oversized for the smallest phone cells.
const eye = oval(0, 0, 3.4, 5.3, ink) + dot(1, -2.4, 1.4, glaze)
const wink = line('M-5 1 Q0 -6 5 1 Q0 -2 -4 1', ink, 2.2)
const laugh = path('M-8 3 Q0 6 8 2 C6 15 -4 16 -8 3Z', ink, 1.4)
  + path('M-4 9 Q0 6 5 8 Q1 15 -4 9Z', pink)
const grin = line('M-6 4 Q0 11 7 3 M6 2l2 2')
function face(x, y, angle, left, right, mouth) {
  return group(`translate(${x} ${y}) rotate(${angle})`,
    oval(-12, 4, 4.7, 2.7, '#ff715a') + oval(12, 4, 4.7, 2.7, '#ff715a')
    + group('translate(-8.8 0)', left) + group('translate(8.8 0)', right)
    + mouth)
}

function cry(x, y, angle) {
  const squint = line('M-3 -5L4 0 -3 2', ink, 2.8)
    + path('M-2 2Q3 3 -2 9 C-4 15 -11 10 -7 6Z', '#61e8ff', 1.4)
    + dot(-5, 7, 1.4, glaze)
  const wail = path('M-7 11 C-5 -2 5 -1 7 11 Q9 19 0 17 Q-9 19 -7 11Z', ink, 1.8)
    + path('M-5 14Q-2 9 0 12 Q4 9 5 14 Q1 18 -5 14', pink)
    + path('M-3 5Q0 1 4 5L2 7H-2Z', glaze)
  return face(x, y, angle, squint, group('scale(-1 1)', squint), wail)
}

function croissant() {
  // The tips and each laminated fold have their own silhouette.
  return path('M16 33 Q6 27 24 17 Q37 7 47 12 Q61 8 68 19 Q82 23 81 39 Q89 51 77 63 Q69 80 38 75 Q15 82 12 73 Q10 67 22 62 Q49 54 43 39 Q38 27 16 33Z', toast, 3)
    + path('M15 27 Q20 18 38 15 Q24 20 24 29 L16 29Z', gold)
    + path('M46 11 Q30 12 25 31 Q42 30 39 44 L24 61 Q20 68 31 76 Q40 66 64 68 Q83 70 80 46 Q82 31 70 23 Q60 10 46 11Z', crust, 2.1)
    + path('M32 29 Q55 19 65 34 L65 58 L24 61 Q34 55 31 49 Q26 38 32 29Z', crust)
    + line('M32 30 Q26 38 31 49 Q34 55 24 61', ink, 2.7)
    + path('M25 29 Q26 16 40 11 Q54 4 62 15 Q44 12 37 32Z', toast, 2)
    + path('M41 23 Q50 6 68 17 Q82 28 81 42 Q67 27 48 32Z', toast, 2.1)
    + path('M55 32 Q74 23 81 41 Q88 50 76 63 Q74 43 60 41Z', toast)
    + line('M55 32 Q74 23 81 41 M22 63 Q37 56 60 61 M28 74 Q33 62 53 64', caramel, 1.8)
    + line('M19 26 Q21 23 24 22 M31 23 Q35 16 44 14 M48 22 Q54 16 63 19 M67 21l3 2 M67 35 Q75 37 77 43 M18 70l3-2 M31 64l9-2', butter, 2.7)
    + line('M31 27l4-5 M54 25q7-4 13 0 M75 48l1 4 M46 68l6-1', '#ec7413', 1.3)
    + face(49, 42, -10, wink, wink, laugh)
}

// The Super Mega Win reveals a second strip over the first. Keep both
// silhouettes and their spiral aligned throughout the twelve dance poses.
const roll = 'M13 40 Q10 18 49 15 Q77 16 80 31 L83 53 Q81 73 47 77 Q18 81 15 57Z'
const crown = 'M12 37 Q11 23 28 15 C50 2 77 8 80 26 Q85 34 81 40 C75 29 67 41 66 49 Q64 57 58 54 C52 52 62 37 50 40 C35 45 32 32 22 34 C18 35 21 44 15 44 Q11 44 12 37Z'
const spiral = 'M48 23 C43 26 38 22 45 20 C57 16 68 25 52 28 C37 32 23 24 34 18 C44 12 70 14 71 23 Q71 30 59 33'

function cinnamon(bitten = false) {
  return path(roll, crust, 3)
    + path('M15 37 Q19 27 35 25 L77 27 Q83 28 82 47 Q80 42 73 45 C65 50 71 60 62 58 Q56 58 57 51 C58 38 49 47 41 45 Q30 44 20 40 Q17 51 15 47Z', '#d86420')
    + path(crown, cream, 2.8)
    + group('rotate(-10 48 24)',
      oval(47, 23, 29, 13, '#ffbd58', 1.9)
      + line(spiral, '#96311a', 3.6)
      + line('M23 23 Q24 18 32 16 M41 32 Q52 34 60 29 M62 12l5 2', glaze, 2.8))
    + line('M17 51l1 5 M60 49Q60 43 63 41', butter, 2)
    + line('M22 41l6-1 M39 43q3-2 7 0', ink, 1.8)
    + (bitten ? cry(34, 49, 2) : face(34, 50, 2, eye, wink, laugh))
}

function icedCinnamon() {
  return gradient('vanilla', '#fff', '#fffde9', '#ffe4c8', '#ddaeca')
    + gradient('whip', '#fff', '#fffdf2', '#ffedda', '#edb9cd')
    + path(roll, 'url(#vanilla)', 3)
    + path('M17 57 Q24 70 48 68 Q66 65 78 46 L79 34 L81 53 Q80 70 48 75 Q22 79 17 57Z', '#d2a6ca')
    + path('M15 35 H80 V44 Q75 37 70 47 C67 52 70 61 60 59 C52 57 58 44 51 44 Q36 47 25 39 Q20 38 20 46 Q19 50 15 49Z', '#e4a5ba')
    + path(crown, 'url(#whip)', 2.8)
    + group('rotate(-10 48 24)',
      oval(47, 23, 29, 13, '#ffeddc')
      + line(spiral, '#d89585', 3.4)
      + group('translate(0 -1.2)', line(spiral, '#ffcca0', 2.3))
      + line('M21 21 Q28 12 47 12 M44 32 Q68 31 64 22 M52 19 Q43 19 43 23', '#fff', 3.3))
    + line('M15 39 Q14 27 24 22 M63 45 Q62 47 62 51 M18 61 Q20 66 27 69 M74 41 Q71 44 71 48', '#fff', 2.6)
    + line('M23 27l4-1 M56 12l3 2 M74 32l3-1 M27 65l3 1', '#ff3766', 2.6)
    + line('M30 17l3 1 M41 36l3-2 M65 30l2 2 M76 48l-1 3', '#0fbabd', 2.5)
    + line('M36 28l2 2 M66 17l2-1 M52 48l2 1', '#9048e7', 2.4)
    + line('M45 13l-2 2 M19 31l2 2 M70 24l3 2', '#ffab15', 2.7)
    + line('M22 41l6-1 M39 43q3-2 7 0', ink, 1.8)
    + face(34, 50, 2, eye, wink, laugh)
}

function muffin(chocolate = false, bitten = false) {
  const chips = [[26, 26], [42, 17], [56, 23], [73, 28], [19, 42], [64, 41], [77, 45], [39, 27]]
    .map(([x, y]) => group(`translate(${x} ${y})`,
      path('M-4 2Q-4 -1 0 -4 Q4 -2 4 2 Q1 5 -4 2Z', '#62302f', 1.5)
      + line('M-1 -1l1-1', '#b36137', 1.3))).join('')
  return path('M18 45 L77 46 L72 73 Q50 85 25 74Z', 'url(#wrap)', 2.8)
    + line('M25 53l4 18 M37 55l2 16 M49 53v15 M60 54l-1 14', chocolate ? '#840d37' : '#006859', 2)
    + line('M28 52l3 17 M40 54l2 15 M52 54v11', chocolate ? '#ffc47a' : '#bffff0', 2)
    + path('M11 42 Q8 32 18 29 Q17 17 30 16 Q32 8 44 10 Q53 4 62 13 Q75 11 78 24 Q91 29 85 41 Q89 50 79 54 Q73 59 62 54 Q51 62 42 56 Q30 63 24 55 Q8 56 11 42Z', crust, 3)
    + path('M13 43 Q18 54 26 49 Q29 58 40 51 Q50 58 62 49 Q80 56 84 41 Q86 53 77 53 Q73 57 62 52 Q54 59 42 54 Q31 61 24 53 Q13 54 13 43Z', '#c95617')
    + (chocolate
      ? path('M14 34 Q13 31 19 29 Q18 18 31 17 Q36 9 44 12 Q54 6 62 15 Q76 12 77 25 Q85 28 84 39 Q77 30 73 37 C71 47 64 43 65 34 Q61 28 55 31 Q47 34 31 29 Q26 28 24 33 Q19 42 17 35Z', '#57202b', 1.8)
        + line('M33 21l4 -2 M57 22l6 -3 M72 27l-2 2', '#ffbc6a', 3)
      : chips)
    + line('M24 24q1-3 6-4 M49 13l4-1 M62 18q6-1 9 4 M14 37l2-3', butter, 2.7)
    + (bitten ? cry(42, 40, -7) : face(42, 40, -7, eye, eye, laugh))
}

function doughnut(chocolate, bitten) {
  // Both layers wind around a clear hole, so the tile shows through the ring.
  const hole = 'M38 31 C38 38 62 37 62 29 C62 22 38 23 38 31Z'
  const ring = path('M9 46 C3 10 69 -4 85 29 C101 63 68 80 38 76 Q9 74 9 46Z' + hole, crust, 3)
    + line('M15 54 Q16 60 19 62 M75 53 Q81 51 84 46', butter, 2.6)
  const icing = path('M9 39 C9 16 31 9 48 8 C76 6 91 23 87 42 Q85 53 79 46 C73 39 76 58 68 57 C60 56 70 41 59 44 Q44 44 34 42 Q25 40 22 45 Q16 52 15 44 Q8 48 9 39Z M34 30 C33 42 65 39 66 28 C65 16 36 18 34 30Z',
    chocolate ? 'url(#fudge)' : cream, 2.6)
    + path('M34 30 Q34 21 51 20 Q66 19 66 29 Q65 32 61 34 C67 20 34 24 39 34 Q34 34 34 30Z', caramel, 1.7)
    + line('M17 29 Q20 20 33 17 M38 15l4-1 M70 18q6 2 9 9 M68 51l1-4', chocolate ? '#de8361' : '#fff', 3)
  const sprinkles = chocolate
    ? line('M23 23l3-2 M29 19l1-.5 M46 13l6-.3 M74 22l1 1 M13 35l1-3 M81 32l1 2', '#ffe8c8', 2.2)
    : line('M19 29l4-3 M42 14l4 2 M74 32l2-4 M58 41l4-2', '#ff205a', 3.6)
      + line('M15 37l4 1 M30 19l3 3 M52 14l4-1 M70 40l4 1', '#00bfb9', 3.5)
      + line('M24 39l3-4 M61 15l4 2 M79 38l4-3', '#803ada', 3.7)
      + line('M29 27l-1 4 M69 22l4 1 M34 38l2 2', '#ffab00', 3.7)
  return gradient('fudge', '#924834', '#65202a', '#471324')
    + group('rotate(-7 47 40)', ring + icing + sprinkles)
    + (bitten ? cry(33, 54, -3) : face(33, 54, -3, chocolate ? eye : wink, eye, laugh))
}

function cupcake(bitten = false) {
  const wrapper = path('M17 46 Q40 41 78 46 L71 74 Q45 84 25 74Z', 'url(#wrap)', 3)
    + line('M25 51l5 21 M35 53l2 21 M46 54v20 M57 54l-1 20 M68 53l-4 19', '#006859', 2)
    + line('M28 52l5 20 M38 53l2 20 M49 53v19 M60 53l-1 18', '#c5fff3', 2.6)
  const icing = path('M14 39 Q11 29 25 25 Q22 17 44 14 Q57 12 61 7 Q69 9 67 19 Q82 21 80 33 Q94 44 80 53 Q75 59 63 55 Q55 62 41 57 Q27 63 18 55 Q4 51 14 39Z', cream, 3)
    + path('M12 43 C17 58 29 48 41 52 Q53 57 64 50 Q77 54 84 42 Q87 53 63 54 Q57 60 41 55 Q29 61 18 53 Q11 51 12 43', '#ffbd9e')
    + path('M14 37 C35 26 55 42 80 32 Q71 44 50 39 C34 34 23 35 14 42Z', '#ff84a0')
    + line('M14 39 C34 26 54 43 80 33 M25 25 Q57 29 67 19', '#b35044', 2)
    + line('M21 32l4-1 M54 30q12 0 18-4 M63 45q9 0 15-5', '#fff', 3)
  const cherry = line('M44 16Q40 6 32 5', ink, 2.8)
    + path('M42 13 Q52 8 56 16 C59 25 43 31 36 23 Q28 10 42 13Z', '#fa1e50', 2.3)
    + line('M37 18q0-2 3-2', '#fff6db', 3)
  return wrapper + icing + cherry
    + (bitten ? cry(38, 45, -5) : face(38, 45, -5, wink, wink, laugh))
}

function semla() {
  return path('M14 46 C10 68 28 78 51 77 Q81 77 83 46Z', crust, 3)
    + path('M17 49 Q44 52 80 56 L80 46 L18 41Z', '#e67e20')
    + path('M16 46 Q6 44 13 39 Q9 34 22 33 Q15 25 33 23 L71 23 Q82 25 79 33 Q91 35 84 42 Q94 53 79 54 C72 60 68 49 59 53 Q49 53 44 43 Q36 48 31 43 Q23 48 16 46Z', cream, 2.8)
    + line('M15 41 Q24 42 30 35 M34 42 Q45 40 47 34 M54 45q10-2 12-10 M70 46q7 1 11-5', '#e3a469', 2.1)
    + line('M15 43l3 1 M33 39l6-3 M53 41l6-4 M70 41l4-3', glaze, 2.6)
    + group('rotate(-8 48 24)',
      path('M12 27 Q18 8 48 8 Q73 8 82 24 Q85 31 55 35 Q28 37 12 27Z', toast, 3)
      + path('M17 24 Q25 10 47 10 Q66 10 77 21 Q68 19 64 22 Q60 20 54 25 L48 22 Q38 23 37 26 Q29 23 22 25Z', glaze)
      + line('M25 26h1 M34 28h2 M48 26h1 M55 29h1 M67 25h2', butter, 2.1))
    + face(33, 54, -5, eye, wink, grin)
}

function parts(body, shoeColor, chocolate, iced = false) {
  const hips = path('M-21 -1 C-21 -11 -9 -16 2 -10 C11 -17 22 -11 22 0 C22 10 12 14 3 10 C-8 17 -21 11 -21 -1Z', iced ? 'url(#whip)' : 'url(#bun)', 2.7)
    + path('M-19 1 Q-14 14 2 7 Q15 13 20 1 Q18 12 3 9 Q-13 16 -19 1Z', iced ? '#d2a6ca' : '#d85314')
    + (iced ? path('M-19 0 Q-17 -11 -9 -10 Q-4 -11 2 -8 C11 -15 20 -9 20 -1 Q17 -3 16 3 C15 9 10 8 11 2 Q11 -2 6 0 L0 0 Q-5 -2 -5 3 C-4 11 -11 11 -11 5 Q-11 -1 -15 1 Q-18 4 -19 0Z', 'url(#vanilla)', 1.1, '#c37f9b') : '')
    + line('M-1 -5 Q9 0 3 10 M3 -1l3-4', ink, 2.5)
    + (iced ? line('M-13 -6l2 2 M14 0v3', '#fff', 2.2)
      + line('M-8 -5l2 1 M14 -7l1 2', '#ff3b76', 2.5)
      + line('M-16 -3l2-1 M9 -5l2-2', '#0fbabd', 2.3)
      + line('M-8 2v2 M17 -3l1 1', '#ffae12', 2.3)
      : line('M-15 -4q3-4 8-4 M10 -8l2 1', '#fff1aa', 2.8)
        + dot(-10, -3, 1, '#fff0b0') + dot(15, -4, 1, butter)
        + line('M-15 3h.3 M-9 5l1 .2 M13 4h.3 M16 1l.5-.3', '#e47720', 1.6))
  const shoe = path('M-5 -3 Q-15 -2 -14 5 Q-12 9 7 6 L7 -3 Q5 -8 2 -6Z', shoeColor, 2.5)
    + path('M-14 3 Q-8 5 7 3 L7 6 Q-9 10 -14 6Z', butter, 1.6)
    + path('M-13 3Q-12 -1 -7 -1L-5 3Z', glaze)
    + line('M-5 -2l2 2 M-1 -3l2 2', glaze, 1.6)
    + (iced ? path('M-10 -2 Q-6 -4 -4 -3 Q-1 -9 5 -6 Q8 -3 4 -2 Q2 -2 2 1 Q-1 5 -2 0 Q-3 -3 -7 0 Q-10 2 -10 -2Z', 'url(#whip)', 1) : '')
  const glove = path('M-4 5Q-10 -1 -5 -5 Q0 -10 4 -6 Q9 -4 5 0 Q10 3 4 6 Q0 8 -4 5Z', cream, 2.2)
    + line('M5 0Q1 -2 0 1 M-2 -3l1-2', ink, 1.5)
  return gradient('toast', '#ffec9f', '#ffa326', '#d74905')
    + (chocolate ? gradient('crust', '#99452a', '#f2994e', '#e38a42', '#84252a')
      : gradient('crust', '#ffba38', '#ffdc72', '#ffad31', '#d4490b'))
    + gradient('cream', '#fffefa', butter, '#ffd5a0')
    + (chocolate ? gradient('bun', '#ffce80', '#cf6930', '#8e351c', '#68192c')
      : gradient('bun', '#fff19d', '#ffbf40', '#fa8a1b', '#ef6810'))
    + (chocolate ? gradient('wrap', '#ffab53', '#fa3760', '#b3103b')
      : gradient('wrap', '#83fee1', '#2bcc9d', '#03977d'))
    + part('body', body()) + part('buns', hips)
    + part('sneaker', shoe) + part('glove', glove)
    + part('shake', line('M0 0q5 3 3 10 M5 -3q6 4 5 11', ink, 3.8)
      + line('M0 0q5 3 3 10 M5 -3q6 4 5 11', glaze, 1.8))
}

function pose(i, style) {
  const phase = i * Math.PI / 6
  const sway = Math.sin(phase)
  const bounce = Math.sin(phase * 2)
  const x = n(sway * 5)
  const y = n(bounce * 2.8 - Math.abs(sway))
  const tilt = n(sway * 5)
  const hipX = n(61 + x + (style === 'semla' ? 4 : 0))
  const hipY = n(69 + y + (style === 'semla' ? 3 : 0))
  const armY = n(22 - sway * 5)
  const knees = line(`M${hipX - 10} ${hipY} Q${n(11 + x/2)} 73 24 82 L32 89 M${hipX + 6} ${hipY} Q${n(87 + x/2)} 77 78 82 L70 89`, ink, 5)
  const legs = knees + use('sneaker', 'translate(31 89)') + use('sneaker', 'translate(71 89) scale(-1 1)')
  const rightArm = style === 'muffin' || style === 'semla' ? ''
    : line(`M70 54 Q89 58 89 ${armY}`, ink, 4)
      + use('glove', `translate(88 ${armY}) rotate(${tilt})`)
  const leftArm = style === 'croissant' || style === 'muffin'
    ? line(`M33 53 Q5 49 12 ${armY}`, ink, 4) + use('glove', `translate(12 ${armY}) scale(-1 1)`)
    : line(`M26 56 Q-2 60 ${n(19+x/2)} 74`, ink, 4) + use('glove', `translate(${n(17+x/2)} 72) rotate(-60)`)
  const body = use('body', `translate(${n(-x / 2)} ${n(y / 2)}) rotate(${tilt} 50 54)`)
  const buns = use('buns', `translate(${hipX} ${hipY}) rotate(${n(-tilt * 1.7)}) scale(${n(1 + bounce * .05)} ${n(1 - bounce * .08)})`)
  const marks = Math.abs(sway) < .3 ? '' : use('shake', `translate(${Math.min(89, n(hipX + 23))} ${n(hipY - 4)}) scale(.72)`)
  const shadow = oval(50, 93, 34, 3.5, '#3905264a')
  const onHip = style === 'muffin' || style === 'semla'
    ? line('M76 51 Q98 48 86 63', ink, 4) + use('glove', 'translate(84 61) rotate(60)')
    : ''
  return shadow + legs + rightArm + leftArm + onHip + body + buns + marks
}

const treats = {
  'chocolate-doughnut': [bitten => doughnut(true, bitten), '#ff7332'],
  'cream-doughnut': [bitten => doughnut(false, bitten), '#fa3491'],
  'chocolate-muffin': [bitten => muffin(true, bitten), '#34e2cb', true],
  cupcake: [cupcake, '#ff445d'],
  cinnamon: [cinnamon, '#ff445d'],
}

for (const [name, [body, shoeColor, mirror = false]] of Object.entries({
  croissant: [croissant, pink, true],
  muffin: [muffin, '#34e2cb', true],
  semla: [semla, '#ff775c'],
  'iced-cinnamon': [icedCinnamon, '#ff445d'],
  ...treats,
})) {
  const chocolate = name === 'chocolate-muffin'
  const frames = Array.from({ length: 12 }, (_, i) =>
    group(`translate(${(i + Number(mirror)) * 100} 0)${mirror ? ' scale(-1 1)' : ''}`, pose(i, chocolate ? 'muffin' : name)))
  const sheet = `<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="200" viewBox="0 0 1200 100" stroke-linecap="round" stroke-linejoin="round">
<defs>${parts(body, shoeColor, chocolate, name === 'iced-cinnamon')}</defs>
${frames.join('\n')}
</svg>\n`
  writeFileSync(new URL(name + '.svg', output), sheet)
}

// Each column has a crying version of the same pastry. The scallop cuts
// through both the golden cheek and any of the pastry behind it.
function reactionFrame(i) {
  const kick = Math.sin(i * Math.PI / 3)
  const left = n(82 + 5 * kick)
  const right = n(78 - 6 * kick)
  const tilt = n(kick * 9)
  const legs = line(`M50 72 Q24 77 19 ${left} M58 71 Q72 86 81 ${right}`, ink, 5)
    + use('sneaker', `translate(19 ${left}) rotate(${20 + tilt})`)
    + use('sneaker', `translate(81 ${right}) rotate(${tilt - 25}) scale(-1 1)`)
  const arms = line('M24 49Q8 47 10 24 M62 48 Q97 50 89 19', ink, 4)
    + use('glove', `translate(10 24) rotate(${tilt}) scale(-1 1)`)
    + use('glove', `translate(89 19) rotate(${-tilt})`)
  const tears = [1, -1].map(side => {
    const t = (i + (side < 0 ? 3 : 0)) % 6
    return use('tear', `translate(${50 + side * (25 + t * 3)} ${44 - t * 3 + t * t}) scale(${side} 1)`)
  }).join('')
  const body = use('body', `rotate(${n(tilt * .35)} 45 60)`)
  const drip = use('drip', `translate(67 65) scale(1 ${n(1 + .26 * kick)})`)
  return legs + arms + `<g clip-path="url(#bite)">${body}${use('buns', 'translate(61 69)')}</g>`
    + use('jam') + drip + tears
}

const edge = 'M83 56 Q73 52 73 61 Q64 59 66 67 Q60 72 67 75 Q64 79 70 82'
const filling = `<clipPath id="bite"><path d="${edge} V100 H0 V0 H100 V52Z"/></clipPath>`
  + part('jam', path(edge + ' Q56 78 60 66 Q61 55 72 56 Q77 52 83 56Z', '#d50842', 1.6)
    + line('M62 69l1-3 M73 58l2-1', '#fff4af', 1.5))
  + part('drip', path('M-3 -3 Q6 -4 3 4 C9 15 -3 14 0 6Z', '#fa1541', 1.1)
    + line('M2 7l.5 2 M-1 0l1-1', glaze, 1.4))
  + part('tear', path('M-6 2 Q-2 -5 3 -5 C10 -5 10 4 2 3Z', '#49dfff', 1.6) + dot(4, -2, 1.6, glaze))
const reactions = Object.entries(treats).map(([name, [body, shoe]], col) => {
  const art = parts(() => body(true), shoe, name === 'chocolate-muffin')
  const frames = Array.from({ length: 6 }, (_, i) =>
    group(`translate(${col * 100} ${i * 100})`, reactionFrame(i)))
  // Keep each character's gradients, limbs and clips local to its column.
  return (`<defs>${art}${filling}</defs>` + frames.join('\n'))
    .replace(/(id="|href="#|url\(#)/g, '$1' + name + '-')
})
writeFileSync(new URL('bitten.svg', output),
  `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1200" viewBox="0 0 500 600" stroke-linecap="round" stroke-linejoin="round">
${reactions.join('\n')}
</svg>\n`)
