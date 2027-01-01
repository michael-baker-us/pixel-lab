import { C, isMono, isNight } from '../palette.ts'
import type { Art } from '../pixel.ts'

// Paint the light pools once with the terrain, keeping four-tone art opaque.
export function lantern(p: Art, x: number, y: number) {
  if (!isNight) return
  if (!isMono) {
    for (const r of [21, 16, 11, 7]) p.oval(x, y + 2, r, Math.round(r * 0.8), C.o + '24')
  }
  p.stamp(x - 4, y - 6, [
    '...kkk...', '..kkykk..', '.ktttttk.', 'kkkkkkkkk',
    '.koyyyok.', '.kywwwyk.', '.kywwwyk.', '.kywwwyk.',
    '.koyyyok.', '.ktttttk.', 'kkkkkkkkk',
  ], C)
}

// Anchor a few drifting lights to world cells so they stay put as the camera scrolls.
export function fireflies(p: Art, left: number, top: number, t: number) {
  const size = 56
  for (let y = Math.floor(top / size) * size; y < top + p.canvas.height; y += size) {
    for (let x = Math.floor(left / size) * size; x < left + p.canvas.width; x += size) {
      const phase = x * 0.17 + y * 0.29
      const pulse = Math.sin(t * 1.9 + phase)
      if (pulse < 0) continue
      const u = x + 28 + 15 * Math.sin(phase * 3) + 9 * Math.cos(t + phase)
      const v = y + 28 + 17 * Math.cos(phase * 7) + 6 * Math.sin(t * 1.4 + phase)
      if (!isMono && pulse > 0.6) p.oval(u, v, 1, 1, C.y + '55')
      p.rect(u, v, 1, 1, pulse > 0.5 ? C.y : C.p)
    }
  }
}
