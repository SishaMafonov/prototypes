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

function cinnamon() {
  return path('M13 40 Q10 18 49 15 Q77 16 80 31 L83 53 Q81 73 47 77 Q18 81 15 57Z', crust, 3)
    + path('M15 37 Q19 27 35 25 L77 27 Q83 28 82 47 Q80 42 73 45 C65 50 71 60 62 58 Q56 58 57 51 C58 38 49 47 41 45 Q30 44 20 40 Q17 51 15 47Z', '#d86420')
    + path('M12 37 Q11 23 28 15 C50 2 77 8 80 26 Q85 34 81 40 C75 29 67 41 66 49 Q64 57 58 54 C52 52 62 37 50 40 C35 45 32 32 22 34 C18 35 21 44 15 44 Q11 44 12 37Z', cream, 2.8)
    + group('rotate(-10 48 24)',
      oval(47, 23, 29, 13, '#ffbd58', 1.9)
      + line('M48 23 C43 26 38 22 45 20 C57 16 68 25 52 28 C37 32 23 24 34 18 C44 12 70 14 71 23 Q71 30 59 33', '#96311a', 3.6)
      + line('M23 23 Q24 18 32 16 M41 32 Q52 34 60 29 M62 12l5 2', glaze, 2.8))
    + line('M17 51l1 5 M60 49Q60 43 63 41', butter, 2)
    + line('M22 41l6-1 M39 43q3-2 7 0', ink, 1.8)
    + face(34, 50, 2, eye, wink, laugh)
}

function muffin() {
  const chips = [[26, 26], [42, 17], [56, 23], [73, 28], [19, 42], [64, 41], [77, 45], [39, 27]]
    .map(([x, y]) => group(`translate(${x} ${y})`,
      path('M-4 2Q-4 -1 0 -4 Q4 -2 4 2 Q1 5 -4 2Z', '#62302f', 1.5)
      + line('M-1 -1l1-1', '#b36137', 1.3))).join('')
  return path('M18 45 L77 46 L72 73 Q50 85 25 74Z', 'url(#wrap)', 2.8)
    + line('M25 53l4 18 M37 55l2 16 M49 53v15 M60 54l-1 14', '#006859', 2)
    + line('M28 52l3 17 M40 54l2 15 M52 54v11', '#bffff0', 2)
    + path('M11 42 Q8 32 18 29 Q17 17 30 16 Q32 8 44 10 Q53 4 62 13 Q75 11 78 24 Q91 29 85 41 Q89 50 79 54 Q73 59 62 54 Q51 62 42 56 Q30 63 24 55 Q8 56 11 42Z', crust, 3)
    + path('M13 43 Q18 54 26 49 Q29 58 40 51 Q50 58 62 49 Q80 56 84 41 Q86 53 77 53 Q73 57 62 52 Q54 59 42 54 Q31 61 24 53 Q13 54 13 43Z', '#c95617')
    + chips
    + line('M24 24q1-3 6-4 M49 13l4-1 M62 18q6-1 9 4 M14 37l2-3', butter, 2.7)
    + face(42, 40, -7, eye, eye, laugh)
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

function parts(body, shoeColor) {
  const hips = path('M-21 -1 C-21 -11 -9 -16 2 -10 C11 -17 22 -11 22 0 C22 10 12 14 3 10 C-8 17 -21 11 -21 -1Z', 'url(#bun)', 2.7)
    + path('M-19 1 Q-14 14 2 7 Q15 13 20 1 Q18 12 3 9 Q-13 16 -19 1Z', '#d85314')
    + line('M-1 -5 Q9 0 3 10 M3 -1l3-4', ink, 2.5)
    + line('M-15 -4q3-4 8-4 M10 -8l2 1', '#fff1aa', 2.8)
    + dot(-10, -3, 1, '#fff0b0') + dot(15, -4, 1, butter)
    + line('M-15 3h.3 M-9 5l1 .2 M13 4h.3 M16 1l.5-.3', '#e47720', 1.6)
  const shoe = path('M-5 -3 Q-15 -2 -14 5 Q-12 9 7 6 L7 -3 Q5 -8 2 -6Z', shoeColor, 2.5)
    + path('M-14 3 Q-8 5 7 3 L7 6 Q-9 10 -14 6Z', butter, 1.6)
    + path('M-13 3Q-12 -1 -7 -1L-5 3Z', glaze)
    + line('M-5 -2l2 2 M-1 -3l2 2', glaze, 1.6)
  const glove = path('M-4 5Q-10 -1 -5 -5 Q0 -10 4 -6 Q9 -4 5 0 Q10 3 4 6 Q0 8 -4 5Z', cream, 2.2)
    + line('M5 0Q1 -2 0 1 M-2 -3l1-2', ink, 1.5)
  return gradient('toast', '#ffec9f', '#ffa326', '#d74905')
    + gradient('crust', '#ffba38', '#ffdc72', '#ffad31', '#d4490b')
    + gradient('cream', '#fffefa', butter, '#ffd5a0')
    + gradient('bun', '#fff19d', '#ffbf40', '#fa8a1b', '#ef6810')
    + gradient('wrap', '#83fee1', '#2bcc9d', '#03977d')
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

for (const [name, body, shoeColor, mirror] of [
  ['croissant', croissant, pink, true],
  ['cinnamon', cinnamon, '#ff445d', false],
  ['muffin', muffin, '#34e2cb', true],
  ['semla', semla, '#ff775c', false],
]) {
  const frames = Array.from({ length: 12 }, (_, i) =>
    group(`translate(${(i + Number(mirror)) * 100} 0)${mirror ? ' scale(-1 1)' : ''}`, pose(i, name)))
  const sheet = `<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="200" viewBox="0 0 1200 100" stroke-linecap="round" stroke-linejoin="round">
<defs>${parts(body, shoeColor)}</defs>
${frames.join('\n')}
</svg>\n`
  writeFileSync(new URL(name + '.svg', output), sheet)
}
