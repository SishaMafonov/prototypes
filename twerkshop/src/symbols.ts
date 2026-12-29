import atlasUrl from './assets/symbols/static.png'
import wildUrl from './assets/symbols/wild.svg'
import scatterUrl from './assets/symbols/scatter.svg'
import croissantUrl from './assets/symbols/croissant.svg'
import cinnamonUrl from './assets/symbols/cinnamon.svg'
import muffinUrl from './assets/symbols/muffin.svg'
import semlaUrl from './assets/symbols/semla.svg'

type Crop = readonly [left: number, top: number, width: number, height: number]
type Tile = {
  label: string
  colors: readonly [center: string, edge: string]
} & (
  | { tier: 'low' | 'medium', crop: Crop }
  | { tier: 'high' | 'special', strip: string, cycles: number }
)

// The transparent atlas uses tight crops so differently shaped items retain their proportions.
export const symbols = {
  dough:      { label: 'Dough', tier: 'low', colors: ['#fffae1', '#dbb58a'], crop: [15, 53, 412, 353] },
  sugar:      { label: 'Sugar sack', tier: 'low', colors: ['#f3ffff', '#9ebfc7'], crop: [461, 12, 385, 413] },
  sweeteners: { label: 'Sweeteners', tier: 'low', colors: ['#fff0f2', '#dda0a7'], crop: [896, 29, 410, 386] },
  recipe:     { label: 'Recipe', tier: 'low', colors: ['#f5ecff', '#b6a1cb'], crop: [1325, 28, 426, 398] },

  baguette: { label: 'Shy baguette', tier: 'medium', colors: ['#ffffc8', '#ffbc20'], crop: [75, 442, 302, 432] },
  sandwich: { label: 'Frustrated sandwich', tier: 'medium', colors: ['#f0ff9a', '#74c443'], crop: [443, 453, 401, 420] },
  cookie:   { label: 'Angry gym cookie', tier: 'medium', colors: ['#c0faff', '#34a7ed'], crop: [871, 477, 458, 394] },
  bread:    { label: 'Cheering loaf', tier: 'medium', colors: ['#ffe2a1', '#ff7840'], crop: [1347, 454, 410, 424] },

  croissant: { label: 'Croissant', tier: 'high', colors: ['#ffac72', '#d82537'], strip: croissantUrl, cycles: 3 },
  cinnamon:  { label: 'Cinnamon bun', tier: 'high', colors: ['#ff9ec0', '#b31356'], strip: cinnamonUrl, cycles: 3 },
  muffin:    { label: 'Muffin', tier: 'high', colors: ['#cfa8ff', '#6a29ad'], strip: muffinUrl, cycles: 3 },
  semla:     { label: 'Semla', tier: 'high', colors: ['#76ffe6', '#008276'], strip: semlaUrl, cycles: 3 },

  wild:    { label: 'Wild stereo', tier: 'special', colors: ['#fffc82', '#f78b00'], strip: wildUrl, cycles: 2 },
  scatter: { label: 'Twerkshop Scatter', tier: 'special', colors: ['#9dfbff', '#2130a4'], strip: scatterUrl, cycles: 1 },
} as const satisfies Record<string, Tile>

export type SymbolId = keyof typeof symbols
export const winSteps = 36

export async function loadSprites() {
  const sources = [atlasUrl, ...Object.values(symbols).flatMap(s => 'strip' in s ? [s.strip] : [])]
  const sheets = new Map<string, HTMLImageElement>()
  await Promise.all(sources.map(async src => {
    const image = new Image()
    image.src = src
    await image.decode()
    sheets.set(src, image)
  }))
  return sheets
}

export type Sprites = Awaited<ReturnType<typeof loadSprites>>

// Paint in a local 100 x 100 cell, centered at (0, 0). Resting art is frame zero.
export function drawSymbol(ctx: CanvasRenderingContext2D, sheets: Sprites, id: SymbolId, step: number, pulse: number) {
  const symbol = symbols[id]
  const animated = 'strip' in symbol
  const image = sheets.get(animated ? symbol.strip : atlasUrl)!
  const side = image.naturalHeight
  const frameCount = animated ? image.naturalWidth / side : 1
  const frame = animated ? Math.floor(step * symbol.cycles * frameCount / winSteps) % frameCount : 0
  const [x, y, w, h] = animated ? [frame * side, 0, side, side] : symbol.crop
  const extent = animated ? 93 : (symbol.tier === 'low' ? 71 : 80) + pulse * 10
  const scale = extent / Math.max(w, h)
  const offset = id === 'scatter' ? -1 : 0
  ctx.drawImage(image, x, y, w, h, -w * scale / 2, offset - h * scale / 2, w * scale, h * scale)

  if (id === 'scatter') {
    ctx.font = 'italic 900 14px "Arial Black", Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 4
    ctx.strokeStyle = '#2c1446'
    ctx.fillStyle = '#ffffb9'
    ctx.strokeText('SCATTER', 0, 40, 78)
    ctx.fillText('SCATTER', 0, 40, 78)
  }
}
