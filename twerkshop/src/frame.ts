// Both reel sizes use the same enamel, brass trim and corner fittings.
export function drawFrame(ctx: CanvasRenderingContext2D, size: number) {
  const ink = '#391525'
  function frameLayer(inset: number, radius: number, fill: string | CanvasGradient) {
    const side = size - 2 * inset
    ctx.fillStyle = fill
    ctx.beginPath()
    ctx.roundRect(inset, inset, side, side, radius)
    ctx.fill()
  }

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
