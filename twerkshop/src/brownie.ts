type Paint = string | CanvasGradient

// Draw the labels as shapes so the chain and the stereo read the same on phones.
const digits = {
  2: 'M0 6C0 -2 15 -2 15 5C15 10 8 12 6 15H15V19H0V15C2 10 10 8 10 6C10 3 5 3 5 6Z',
  3: 'M0 6C0 -2 15 -2 15 5Q15 8 12 9Q15 10 15 14C15 21 0 22 0 13H5C5 16 10 16 10 13Q10 11 5 11V8Q10 8 10 6C10 3 5 3 5 6Z',
  5: 'M2 0H15V4H6L5 7C18 3 19 20 8 20Q1 20 0 14H5C7 17 11 16 10 12Q9 9 5 11H1Z',
}
const wild = new Path2D(`
  M0 0H5L6 10L8 0H13L14 10L16 0H21L16 17H10L10 9L8 17H2Z
  M22 0H27V17H22Z M29 0H34V12H40V17H29Z
  M42 0H49C60 0 60 17 49 17H42Z M47 4V13H48C53 13 53 4 48 4Z
`)
const spark = new Path2D('M0 -7Q1 -1 5 0Q1 1 0 7Q-1 1 -5 0Q-1 -1 0 -7')

/** Full 100-unit tile, centered at (0, 0), including the multiplier pendant. */
export function drawBrownie(ctx: CanvasRenderingContext2D, multiplier: 2 | 3 | 5, pulse = 0) {
  const ink = '#361127'
  function gradient(y: number, end: number, ...colors: string[]) {
    const g = ctx.createLinearGradient(0, y, 0, end)
    colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c))
    return g
  }
  function draw(path: Path2D | string, fill: Paint | null, width = 0, stroke: Paint = ink) {
    const shape = typeof path === 'string' ? new Path2D(path) : path
    if (fill) {
      ctx.fillStyle = fill
      ctx.fill(shape, 'evenodd')
    }
    if (width) {
      ctx.strokeStyle = stroke
      ctx.lineWidth = width
      ctx.stroke(shape)
    }
  }
  function oval(x: number, y: number, rx: number, ry: number, color: Paint, width = 0) {
    const p = new Path2D()
    p.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
    draw(p, color, width)
  }
  function box(x: number, y: number, w: number, h: number, r: number, color: Paint, width: number) {
    const p = new Path2D()
    p.roundRect(x, y, w, h, r)
    draw(p, color, width)
  }
  ctx.save()
  ctx.translate(-50, -50)
  ctx.lineJoin = ctx.lineCap = 'round'
  const gold = gradient(0, 100, '#fffba3', '#ffb022', '#fffab3', '#ffac22')
  ctx.fillStyle = gradient(0, 100, '#62fff0', '#158ce4', '#4135a5')
  ctx.fillRect(0, 0, 100, 100)
  ctx.save()
  ctx.translate(50, 50)
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6)
    draw('M0 0L-8 -48H7Z', '#fffcd34d')
  }
  ctx.restore()
  const rim = new Path2D()
  rim.roundRect(5, 4, 90, 92, 9)
  draw(rim, '#ffe16e26', 5, ink)
  draw(rim, null, 3.2, pulse > .5 ? '#fff' : gold)

  // Fudgy square, cracked glaze and chunky chocolate chips.
  ctx.save()
  ctx.translate(50, 42 - 1.5 * pulse)
  ctx.rotate(-.05 + .1 * pulse)
  ctx.translate(-50, -44)
  box(16, 13, 68, 61, 11, gradient(15, 70, '#9c482a', '#db7640', '#803226', '#4b1b25'), 3)
  draw('M20 24L21 36Q24 47 36 48H63Q77 46 79 35V20Z', gradient(23, 45, '#a74528', '#ef8b4e', '#dc6635'))
  draw('M16 28Q10 19 20 13L30 10L46 12Q55 6 64 11Q82 8 85 19Q89 27 82 32Q77 35 75 26Q71 22 63 24Q56 24 54 28Q48 31 45 24Q36 20 32 25Q28 29 24 26Q21 25 21 31Q15 34 16 28Z',
    gradient(10, 28, '#ec9155', '#993e29', '#5d2220'), 2.5)
  draw('M20 20L25 16L35 14M43 18L50 20L56 15M69 14Q77 13 80 19', null, 2.5, '#ffc281')
  draw('M29 15L34 11L40 15L38 19L31 19Z M56 17L61 11L67 14L64 20Z M19 34L22 32L25 35L23 38L20 37Z M75 36L77 33L81 35L79 39L75 38Z', '#562021', 1.4)
  draw('M32 15L34 13L36 14M59 16L61 13L64 15', null, 1.3, '#ad5943')
  oval(35, 33, 4.2, 6, ink)
  oval(36, 31, 1.5, 2, '#fff')
  draw('M60 34Q66 27 70 34', null, 3.8)
  oval(28, 38, 4, 2, '#ff7374')
  oval(72, 38, 4, 2, '#ff7374')
  draw('M40 34Q50 38 60 34C58 49 42 49 40 34Z', ink, 1.5)
  draw('M44 36Q50 38 56 36L55 39H45Z', '#fff9d6')
  draw('M45 43Q50 39 55 43Q50 47 45 43', '#fc6582')
  ctx.restore()

  // Gold links drape from the shoulders behind the pendant.
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = 50 + sign * (32 - i * 4.3)
      const y = 39 + i * (6.6 - .5 * i)
      oval(x, y, 4.1, 4.7, '#ffab14', 1.7)
      oval(x, y, 2.9, 3.5, '#ffef5c')
      oval(x, y, 1.3, 1.8, '#b45319')
    }
  }

  // Both mitts grip the ends of the stereo. The speaker cones bounce on wins.
  box(8, 63, 84, 29, 6, gradient(62, 92, '#ffbd9d', '#fb496e', '#ac184a'), 2.8)
  draw('M13 68H87', null, 2, '#fff7b2')
  for (const sign of [-1, 1]) {
    const x = 50 + sign * 31
    box(x - 3, 60, 6, 3, 1, '#fff3a4', 1.6)
    oval(x, 78, 9.8, 9.8, gold, 1.8)
    oval(x, 78, 7.6, 7.6, gradient(70, 87, '#a08aa6', '#462451', '#572e4b', '#a16b78'), 1.5)
    oval(x, 78, 4 + pulse, 4 + pulse, '#ff5272', 1.6)
    oval(x, 78, 2.4, 2.4, '#ffe478')
    draw(`M${x - 6} 74q2 -3 6 -3`, null, 1.25, '#fff9db')
    ctx.save()
    ctx.translate(50, 0)
    ctx.scale(sign, 1)
    draw('M32 63Q31 56 36 56Q40 56 40 60Q48 60 46 69Q43 73 38 70L32 66Z', '#fff4d8', 2)
    draw('M37 67L39 64M41 69L43 66', null, 1.5, '#ad6154')
    ctx.restore()
  }
  ctx.save()
  ctx.translate(29, 73)
  ctx.transform(.78, 0, -.12, .94, 0, 0)
  draw(wild, null, 4.5)
  draw(wild, gradient(0, 17, '#ffffed', '#ffed7d', '#ffae12'))
  ctx.restore()

  // Keep the multiplier readable even at minimum reel size.
  ctx.translate(50, 58)
  ctx.scale(1 + .055 * pulse, 1 + .055 * pulse)
  oval(0, 1, 24, 14.5, '#e47b19', 2.6)
  oval(0, -1, 23, 13.5, gradient(-14, 12, '#ffffbd', '#ffeb4b', '#ffb31c'), 1.4)
  draw('M-19 -6Q-10 -14 5 -12', null, 2, '#fff')
  ctx.save()
  ctx.translate(.5, -10.5)
  ctx.transform(.92, 0, -.1, .95, 0, 0)
  draw('M-15 5H-9L-7 9L-4 5H1L-4 12L1 19H-5L-7 15L-10 19H-16L-10 12Z', ink)
  ctx.translate(2, 0)
  draw(digits[multiplier], ink)
  ctx.restore()
  ctx.translate(19, -10)
  ctx.scale(1 + .5 * pulse, 1 + .5 * pulse)
  draw(spark, '#ffffff')
  ctx.restore()
}
