// Run `node tools/specials.mjs` to rebuild the two transparent 12-frame reel strips.
// Art is authored in 100x100 cells. Frame 0 is also the resting pose.
import { mkdirSync, writeFileSync } from 'node:fs'

const directory = new URL('../src/assets/symbols/', import.meta.url)
mkdirSync(directory, { recursive: true })

const ink = '#371326'
const each = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join('')
const round = value => Math.round(value * 100) / 100
const use = (id, transform = '') => `<use href="#${id}"${transform ? ` transform="${transform}"` : ''}/>`
function gradient(id, ...colors) {
  return `<linearGradient id="${id}" x2="0" y2="1">${colors.map((color, i) =>
    `<stop offset="${round(i / (colors.length - 1))}" stop-color="${color}"/>`).join('')}</linearGradient>`
}

const shared = `
${gradient('gold', '#fffed6', '#fff187', '#ffc42d', '#fb831e')}
${gradient('pink', '#ffbcac', '#ff5673', '#f32c5a', '#b11546')}
<path id="star" d="M0 -7 Q1 -1 5 0 Q1 1 0 7 Q-1 1 -5 0 Q-1 -1 0 -7" fill="#ffffcd"/>
`

function writeStrip(name, definitions, draw) {
  const frames = each(12, i => `<g transform="translate(${i * 100})">${draw(i)}</g>\n`)
  writeFileSync(new URL(name + '.svg', directory),
    `<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="200" viewBox="0 0 1200 100" stroke-linecap="round" stroke-linejoin="round" fill="${ink}">
<defs>${shared}${definitions}</defs>
${frames}</svg>\n`)
}

const radio = `
${gradient('cone', '#af839c', '#574466', '#3c254e', '#905575')}
<path id="note" d="M0 -8 L0 3 C-8 1 -9 10 -3 10 Q3 10 3 4 V-2 Q7 -1 8 2 C10 -5 4 -4 3 -8 Z" fill="url(#gold)" stroke="${ink}" stroke-width="1.7"/>
<g id="speaker">
  <circle r="14.6" fill="url(#gold)" stroke="${ink}" stroke-width="2.2"/>
  <circle r="12.2"/>
  <path d="M-11 -7 Q-7 -13 0 -13" stroke="white" fill="none" stroke-width="1.4"/>
</g>
<g id="coneArt">
  <circle r="11.5" fill="url(#cone)"/>
  <circle r="8" fill="#543352" stroke="#291328" stroke-width="1.8"/>
  <circle r="5.6" fill="#ff435e" stroke="#28122d" stroke-width="1.5"/>
  <circle r="3.7" fill="url(#gold)"/>
  <path d="M-8 -5 Q-6 -9 -2 -9 M-2 -2 L-1 -2.6" stroke="#fffbdf" stroke-width="1.6" fill="none"/>
</g>
<g id="body">
  <path d="M26 32 V20 Q26 13 33 13 H67 Q74 13 74 20 V32" fill="none" stroke="${ink}" stroke-width="9.5"/>
  <path d="M26 32 V20 Q26 13 33 13 H67 Q74 13 74 20 V32" fill="none" stroke="url(#pink)" stroke-width="5.4"/>
  <path d="M25 19 Q25 12 33 12 H64" fill="none" stroke="#fff1d2" stroke-width="1.6"/>
  <rect x="34" y="24" width="32" height="8" rx="2.2"/>
  ${each(5, i => `<rect x="${36+i*5.8}" y="25.6" width="4.4" height="4" rx=".8" fill="${i===0?'#ff3651':'#fff6bb'}"/>`)}
  <rect x="7" y="29" width="86" height="47" rx="8" fill="#b01643" stroke="${ink}" stroke-width="2.7"/>
  <rect x="8.5" y="30.6" width="81.5" height="41.4" rx="6.4" fill="url(#pink)"/>
  <path d="M11 45 V37 Q11 32 17 32 H33 M37 32 H40 M85 33 Q88 34 88 38" fill="none" stroke="#fff6d8" stroke-width="2.2"/>
  <path d="M10 60 Q21 36 42 36 L42 32 H20 Q10 32 10 40" fill="#fff3d7" opacity=".17"/>
  <rect x="32" y="34" width="36" height="7.5" rx="2.5"/>
  <rect x="39" y="45" width="22" height="17" rx="2.5" fill="#ffdb83" stroke="${ink}" stroke-width="2"/>
  <path d="M42 60 L44 56 H56 L58 60" fill="#c4734c"/>
  <rect x="41.8" y="48" width="16.4" height="6.5" rx="3.2"/>
  <circle cx="45" cy="51" r="1.55" fill="#ffe9c3"/>
  <circle cx="55" cy="51" r="1.55" fill="#ffe9c3"/>
  <use href="#speaker" x="24" y="54"/>
  <use href="#speaker" x="76" y="54"/>
</g>
<path id="wildType" fill-rule="evenodd" d="M0 0H6L7 11 10 0H15L16 11 19 0H25L19 20H12L11 11 8 20H1.5Z M26 0H32V20H26Z M35 0H41V14H48V20H35Z M50 0H58C71 0 71 20 58 20H50Z M56 5V15H57C63 15 63 5 57 5Z"/>
<g id="wildLabel" transform="translate(17.5 68) skewX(-7)">
  <use href="#wildType" y="2.6" fill="#df3154" stroke="${ink}" stroke-width="4.3" paint-order="stroke fill"/>
  <use href="#wildType" fill="url(#gold)" stroke="${ink}" stroke-width="4" paint-order="stroke fill"/>
  <path d="M1 1 H5 M11 1 H14 M20 1 H23 M27 1 H31 M36 1 H40 M51 1 H58" stroke="#ffffea" stroke-width="1.35"/>
</g>`

function playMusic(frame) {
  const phase = frame * Math.PI / 3
  const beat = Math.cos(phase)
  const cones = [24, 76].map(x => use('coneArt', `translate(${x} 54) scale(${round(.92 + .12 * beat)})`)).join('')
  const meters = each(8, i => {
    const h = round(3.2 + 1.8 * Math.sin(phase + i * 1.7))
    return `<rect x="${34.4 + i * 4}" y="${round(40 - h)}" width="3" height="${h}" rx=".6" fill="${['#80fff2', '#ffed81', '#ff446d'][i % 3]}"/>`
  })
  // Each musical note leaves a speaker and curls away as the next note appears.
  const notes = [-1, 1].map(side => each(2, n => {
    const progress = ((frame + n*6 + (side < 0 ? 2 : 4)) % 12) / 11
    const scale = round(.18 + .96 * Math.sin(progress * Math.PI))
    if (scale < .3) return ''
    const x = round(50 + side * (28 + 9 * Math.sin(progress * Math.PI / 2)))
    const y = round(39 - 31 * progress)
    return use('note', `translate(${x} ${y}) rotate(${round(side * (progress * 52 - 6))}) scale(${scale})`)
  })).join('')
  return `<g transform="translate(0 ${round(-1.6 * beat)}) rotate(${round(2.4 * Math.sin(phase / 2))} 50 54)">
    ${use('body')}${cones}${meters}</g>${notes}
    ${use('wildLabel')}${use('star', `translate(11 71) scale(${round(.7 + .28 * beat)})`)}
    ${use('star', `translate(89 76) scale(${round(.72 - .27 * beat)})`)}`
}

writeStrip('wild', radio, playMusic)

// The logo is hand-lettered to avoid font loads and text metrics differences on canvas.
const cake = `
${gradient('sponge', '#ffed90', '#f7a930', '#cf4d15')}
${gradient('cream', '#fffce1', '#fff1aa', '#ffa954')}
<g id="baked">
  <path d="M16 37 H84 V69 C84 82 16 82 16 69 Z" fill="url(#sponge)" stroke="${ink}" stroke-width="2.7"/>
  <path d="M18 45 C23 51 77 51 82 45 V66 C77 76 23 76 18 66 Z" fill="#853027"/>
  <path d="M17 56 C24 65 76 65 83 56 V65 C76 74 24 74 17 65 Z" fill="#ffe895" stroke="#8d3525" stroke-width="1.4"/>
  <path d="M17 60 C24 69 76 69 83 60" fill="none" stroke="#fe4066" stroke-width="2.5"/>
  <path d="M73 40 Q88 70 69 74 C78 73 83 71 83 68 V35" fill="#6a171f" opacity=".29"/>
  <ellipse cx="50" cy="37" rx="34" ry="10" fill="url(#sponge)" stroke="${ink}" stroke-width="2.7"/>
  <path d="M23 36 Q28 31 39 31 M43 31 L45 31" fill="none" stroke="#fff1ba" stroke-width="2.4"/>
  <path d="M25 42 L23 42 M22 48 L21 48 M27 46 H26 M77 44 H75 M79 47 H78" fill="none" stroke="#b85120" stroke-width="1.5"/>
</g>
<g id="buttercream">
  <path d="M14 37 C12 25 33 23 50 23 S87 25 86 37 Q87 50 81 48 C77 47 80 40 77 41 C73 42 79 53 71 53 C63 53 69 43 63 44 C57 45 60 51 54 51 C47 51 54 44 47 44 C41 44 46 54 39 54 C33 54 35 45 31 44 C27 43 29 49 25 48 C21 47 26 40 22 40 C19 40 23 49 18 49 Q13 49 14 37 Z" stroke="${ink}" stroke-width="2.5" fill="url(#pink)"/>
  <ellipse cx="50" cy="32" rx="33" ry="8" fill="#ffabb0"/>
  <path d="M18 35 Q21 28 36 27 M42 26 H46 M66 28 Q80 29 82 34 M16.5 40 V43 M38 46 V49 M70 45 V48" fill="none" stroke="#fff9cd" stroke-width="2.1"/>
  <path d="M30 30 Q31 26 35 24 Q34 21 39 19 Q42 13 54 16 Q54 19 59 20 Q64 21 62 25 Q70 28 67 31 Q54 38 30 30" fill="url(#cream)" stroke="${ink}" stroke-width="1.6"/>
  <path d="M36 25 Q45 28 61 24 M40 20 Q44 22 52 20" fill="none" stroke="#ec9a57" stroke-width="1.6"/>
</g>
<g id="cherry">
  <path d="M57 15 Q59 7 67 5" fill="none" stroke="${ink}" stroke-width="2.6"/>
  <path d="M58 14 Q53 13 50 8 Q57 7 58 14" stroke="${ink}" stroke-width="1.3" fill="#9cdc44"/>
  <path d="M57 14 C50 10 45 16 48 22 C52 31 65 28 66 20 Q66 10 57 14" fill="#e4093d" stroke="${ink}" stroke-width="2"/>
  <path d="M49 19 Q50 14 55 15 Q61 15 61 20 Q57 27 50 22" fill="#ff4853"/>
  <ellipse cx="52.5" cy="17.5" rx="2.4" ry="1.5" transform="rotate(-25 52 17)" fill="#fffadc"/>
</g>
<path id="script" d="
  M0 6 C0 1 7 3 16 1 M9 3 L8 12 Q7 19 1 17
  M13 6 L13 13 Q13 18 18 12 L18 6 M18 12 Q19 19 23 12 L23 6
  M26 11 C34 11 34 5 30 6 C25 6 24 16 30 15 Q32 15 34 13
  M36 6 V15 M36 11 Q39 5 42 6
  M45 1 V15 M51 6 L45 12 M48 10 L52 15
  M60 6 C55 4 52 8 57 10 C63 13 58 17 54 14
  M64 1 V15 M64 10 Q66 5 69 6 Q71 7 70 15
  M77 6 C72 6 71 15 76 15 C81 15 82 6 77 6 Z
  M84 6 V20 M84 10 C86 3 92 5 91 10 Q90 16 84 14
  M20 20 Q40 17 62 20 Q73 22 77 20"/>
<g id="logo" transform="translate(9 47) rotate(-5 45 10) scale(.93 1) skewX(-10)">
  <use href="#script" stroke="#e71753" stroke-width="8.7" fill="none" y="1.3"/>
  <use href="#script" stroke="${ink}" stroke-width="6.8" fill="none"/>
  <use href="#script" stroke="#ffb519" stroke-width="3.15" fill="none" y=".7"/>
  <use href="#script" stroke="#fff7c0" stroke-width="2.9" fill="none" y="-.35"/>
</g>`

function sprinkleRain(frame) {
  const sprinkles = [[23,34,-27],[29,38,25],[34,33,18],[42,37,-30],[50,35,12],[56,38,-40],[63,35,20],[71,31,20],[76,37,-24],[67,40,5]]
  return sprinkles.map(([x, y, angle], i) => {
    const lift = frame ? Math.max(0, 9 + (i % 3) - frame) : 0
    if (lift > 3) return ''
    const candy = ['#37ffe0', '#ffdf3f', '#b91d46', '#805aff'][i % 4]
    return `<rect transform="translate(${x} ${y - 8 * lift}) rotate(${angle + 48 * lift})" x="-2.6" y="-1.1" width="5.2" height="2.2" rx="1.1" fill="${candy}" stroke="${ink}" stroke-width=".55"/>`
  }).join('')
}

function bake(frame) {
  // Sponge rises from its pan, icing spreads from the center, then the toppings land.
  const rise = [1,.19,.38,.68,.94,1.04,1,1,1,1,1,1][frame]
  const glaze = [1,0,0,0,0,.32,.7,1,1,1,1,1][frame]
  const fruit = [1,0,0,0,0,0,0,0,.5,1.03,1,1][frame]
  const label = [1,0,0,0,0,0,0,.32,.76,1,1,1][frame]
  const star = [1,0,0,0,0,0,0,0,0,.44,1,.75][frame]
  return `<ellipse cx="50" cy="74" rx="41" ry="7" stroke="${ink}" stroke-width="2.5" fill="url(#gold)"/>
    ${use('baked', `translate(0 ${round(78*(1-rise))}) scale(1 ${rise})`)}
    ${glaze ? use('buttercream', `translate(50 37) scale(${glaze}) translate(-50 -37)`) : ''}
    ${fruit ? use('cherry', `translate(57 ${round(4 + 15*fruit)}) scale(${fruit}) translate(-57 -19)`) : ''}
    ${sprinkleRain(frame)}
    ${label ? use('logo', `translate(50 57) scale(${label}) translate(-50 -57)`) : ''}
    ${use('star', `translate(11 22) scale(${star})`)}
    ${use('star', `translate(86 15) scale(${round(star*.8)})`)}`
}

writeStrip('scatter', cake, bake)
