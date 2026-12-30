// Each art unit is one source pixel. Only integer spans reach the rasterizer.
export function random(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

export class Art {
  canvas = document.createElement('canvas')
  ctx = this.canvas.getContext('2d')!
  constructor(w: number, h: number, x = 0, y = 0) {
    this.canvas.width = w
    this.canvas.height = h
    this.ctx.translate(x, y)
    this.ctx.imageSmoothingEnabled = false
  }

  rect(x: number, y: number, w: number, h: number, color: string) {
    this.ctx.fillStyle = color
    this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }

  oval(x: number, y: number, rx: number, ry: number, color: string) {
    for (let i = -ry; i <= ry; i++) {
      const r = Math.floor((rx + 0.4) * Math.sqrt(1 - (i / (ry + 0.4)) ** 2))
      this.rect(x - r, y + i, r * 2 + 1, 1, color)
    }
  }

  line(x: number, y: number, endX: number, endY: number, c: string, size = 1) {
    const n = Math.ceil(Math.max(Math.abs(endX - x), Math.abs(endY - y), 1))
    for (let i = 0; i <= n; i++) {
      this.rect(x + ((endX - x) * i) / n, y + ((endY - y) * i) / n, size, size, c)
    }
  }

  stamp(x: number, y: number, rows: string[], colors: Record<string, string>) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        if (colors[row[i]]) this.rect(x + i, y + j, 1, 1, colors[row[i]])
      }
    })
  }
}
