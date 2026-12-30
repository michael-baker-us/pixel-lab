import { Art, random } from './pixel.ts'
import { C } from './palette.ts'
import { flower } from './grove.ts'
import { deck, farm } from './village.ts'
import {
  halfWidth as W,
  halfHeight as H,
  roads,
  bridges,
  breadth,
  river,
  gardens,
  tile,
} from '../world.ts'

export function ground() {
  const p = new Art(W * 2, H * 2, W, H)
  const rand = random(87)
  const path = new Uint8Array(4 * W * H)
  const index = (x: number, y: number) => (y + H) * W * 2 + x + W
  for (const [radius, points] of roads)
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1],
        [c, d] = points[i]
      const top = Math.min(b, d) * tile - 3,
        bottom = Math.max(b, d) * tile - 3
      for (let y = top - radius; y <= bottom + radius; y++) {
        const inset = Math.max(0, top - y - radius + 4, y - bottom - radius + 4)
        path.fill(
          1,
          index(Math.min(a, c) * tile - radius + inset, y),
          index(Math.max(a, c) * tile + radius - inset + 1, y),
        )
      }
    }
  p.rect(-W, -H, 2 * W, 2 * H, C.v)
  for (let y = -H; y < H; y += 8)
    for (let x = -W; x < W; x += 8) {
      if ((x + y) % 16 === 0) p.stamp(x + 1, y + 2, ['l...l', '.l.l.', '..l..'], C)
      else if (rand() < 0.5) p.stamp(x + 1, y + 2, ['..p.', 'p...'], C)
    }
  const wet = (x: number, y: number) => Math.abs(x - river(y)) <= breadth(y)
  for (let y = -H; y < H; y++)
    for (let x = -W; x < W; x++) {
      if (wet(x, y)) {
        const edge = (r: number) =>
          !wet(x - r, y - r) || !wet(x + r, y - r) || !wet(x - r, y + r) || !wet(x + r, y + r)
        p.rect(x, y, 1, 1, edge(1) ? C.d : edge(3) ? C.b : edge(4) ? C.n : edge(6) ? C.c : C.m)
      } else if (path[index(x, y)]) {
        const edge = (r: number) =>
          !path[index(x - r, y)] ||
          !path[index(x + r, y)] ||
          !path[index(x, y - r)] ||
          !path[index(x, y + r)]
        p.rect(x, y, 1, 1, edge(1) ? C.l : edge(2) ? C.s : C.f)
      }
    }
  // Broken stone paving and small tufts soften the old paths.
  for (let y = -H + 2; y < H - 2; y += 3)
    for (let x = -W + 2; x < W - 2; x += 3) {
      if (wet(x, y)) continue
      if (path[index(x, y)]) {
        if (
          !path[index(x - 2, y)] ||
          !path[index(x + 2, y)] ||
          !path[index(x, y - 2)] ||
          !path[index(x, y + 2)]
        ) {
          if (rand() < 0.65) p.stamp(x - 1, y - 1, ['.l.', 'llv', '.v.'], C)
        } else if (rand() < 0.048)
          p.stamp(x - 2, y - 2, ['.ppp.', 'pssss', '.ttt.'], { ...C, p: C.w, t: C.t })
      } else if (rand() < 0.025) p.stamp(x - 1, y - 1, ['.p..', 'lp.l', '.ll.'], C)
    }
  for (let y = -H; y < H; y += 8)
    for (let x = -W; x < W; x += 8) {
      if (wet(x - 6, y) && wet(x + 6, y)) continue
      if (path[index(x, y)] && rand() < 0.28) {
        p.rect(x, y, 2, 1, C.s)
        p.rect(x + 3, y - 1, 1, 1, C.s)
      } else if (!path[index(x, y)] && !wet(x, y) && rand() < 0.035) flower(p, x, y, 1)
    }
  for (const [x, y, t] of [
    [-91, -20, 0],
    [-28, -24, 1],
    [-29, 14, 2],
    [27, -30, 0],
    [21, 53, 0],
    [-41, 84, 1],
    [-136, 19, 2],
    [148, 17, 3],
    [16, -66, 1],
    [151, -93, 0],
    [97, 105, 3],
  ]) {
    for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) flower(p, x + 6 * i + j, y + 5 * j, t)
  }
  for (const [x, y] of bridges) deck(p, x, y)
  for (const [x, y] of gardens) farm(p, x, y)
  return p
}

export function ripple(frame: number) {
  const p = new Art(12, 6)
  p.stamp(0, 1, frame ? ['..cc....cc..', '....cccc....'] : ['....cccc....', '..cc....cc..'], C)
  return p
}
