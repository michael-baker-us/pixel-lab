import { Art, random } from '../pixel.ts'
import { C } from '../palette.ts'
import { flower } from './grove.ts'
import { courtEdge, enclosure, northYards, terrainStrip } from '../../world/map.ts'
import { plates } from '../../world/props.ts'
import { grass } from '../effects.ts'

export function annex(p: Art) {
  const rand = random(97)
  function court(x: number, y: number, w: number, h: number, base: string, trim: string) {
    p.rect(x - 3, y - 6, w + 6, h + 10, C.d)
    p.rect(x - 2, y - 5, w + 4, h + 8, trim)
    p.rect(x, y, w, h, base)
    for (let i = x; i < x + w; i += 8) {
      p.rect(i, y - 4, 7, 1, C.w)
      if (y + h !== 40) p.rect(i, y + h, 7, 1, C.j)
    }
    for (let i = 0; i < (w * h) / 90; i++) {
      const u = x + Math.floor(rand() * (w - 4)),
        v = y + Math.floor(rand() * (h - 4))
      p.stamp(u, v, rand() < 0.5 ? ['.b.b', 'b.b.'] : ['aa..', '...a'], {
        a: trim,
        b: base === C.v ? C.p : C.w,
      })
    }
  }
  function path(x: number, y: number, w: number, h: number) {
    p.rect(x, y, w, h, C.s)
    for (let i = x; i < x + w; i += 8)
      for (let j = y; j < y + h; j += 8) {
        p.rect(i, j, 7, 7, C.f)
        p.rect(i + 1, j, 5, 1, C.w)
      }
  }
  // Two pairs of yards share a central crossing and a northbound path on each side.
  const { north, south, width, westPath, crossing, lowerCrossing } = northYards
  court(-courtEdge, north, width, south - north, C.v, C.l)
  court(-courtEdge, -216, width, 128, C.f, C.t)
  court(24, -216, width, 128, C.v, C.l)
  path(westPath - 24, south - 4, 48, 40)
  path(-24, crossing - 24, 48, -64 - (crossing - 24))
  for (const y of [crossing, lowerCrossing]) {
    path(-32, y - 24, 64, 48)
    p.stamp(-18, y - 4, ['...hh..', '..hh...', '.hhhhhh', 'hhhhhhh', '.hhhhhh', '..hh...', '...hh..'], C)
    p.stamp(11, y - 4, ['..hh...', '...hh..', 'hhhhhh.', 'hhhhhhh', 'hhhhhh.', '...hh..', '..hh...'], C)
  }
  for (const x of [-28, 28])
    for (const y of [-360, -303, -185, -128]) {
      p.rect(x - 3, y - 12, 7, 15, C.h)
      p.rect(x - 2, y - 11, 5, 10, C.t)
      p.stamp(x - 4, y - 13, ['.kkkkkkk.', 'kwwwwwwyk', 'kyyyyyyyk', '.kkkkkkk.'], C)
    }
  // Worn stepping stones connect the paddock entrance, guide and brass switch.
  for (let x = -288; x <= -48; x += 12) {
    const y = -304 + Math.round(5 * Math.cos(x / 35))
    p.oval(x, y, 5, 3, C.l)
    p.oval(x, y - 1, 5, 2, C.s)
    p.rect(x - 2, y - 2, 4, 1, C.f)
  }
  for (const x of [-286, -176, -112]) {
    for (let y = -328; y <= -316; y += 12) {
      p.oval(x, y, 5, 3, C.l)
      p.oval(x, y - 1, 5, 2, C.s)
    }
  }
  // A walled garden frames the working gate and the chest.
  const { left, right, gate, front } = enclosure
  for (let y = front; y > north; y -= 16) {
    for (let x = left; x <= right; x += 16) {
      if (x === gate || (y !== front && x !== left && x !== right)) continue
      p.rect(x - 8, y - 14, 16, 20, C.k)
      for (let j = 0; j < 4; j++) {
        p.rect(x - 7, y - 13 + j * 5, 15, 4, C.q)
        p.rect(x - 7, y - 13 + j * 5, 14, 2, C.j)
      }
      p.rect(x - 7, y - 15, 15, 3, C.i)
    }
  }
  for (let i = 0; i < 22; i++) {
    const x = -332 + i * 14
    if (Math.abs(x - westPath) > 28) flower(p, x, south - 10 + Math.floor(rand() * 6), i % 4)
    if (x > right + 8 || x < -285) flower(p, x, north + 10 + Math.floor(rand() * 6), i % 4)
  }
  for (const x of plates.map(plate => plate.x)) {
    for (let y = -131; y < -104; y += 12)
      p.stamp(x - 4, y, ['....b....', '...bwb...', '..bwwwb..', '.bwbbbwb.', 'bb.....bb'], C)
  }
  for (const { x, y } of plates) {
    p.rect(x - 8, y - 8, 16, 16, C.h)
    p.rect(x - 7, y - 7, 14, 14, C.y)
    p.rect(x - 6, y - 6, 12, 12, C.b)
    p.stamp(
      x - 4,
      y - 4,
      ['...yy...', '..ywwy..', '.yw..wy.', 'yw....wy', 'yw....wy', '.yw..wy.', '..ywwy..', '...yy...'],
      C,
    )
  }
  const tuft = grass(false).canvas
  for (const [i, color] of [C.m, C.b, C.i, C.l].entries()) {
    const { left, width, top, bottom } = terrainStrip
    const x = left + i * width
    p.rect(x, top - 2, width, bottom - top + 4, C.g)
    p.rect(x, top, width, bottom - top, color)
    for (let y = top + 2; y < bottom; y += 8)
      for (let j = 0; j < width / 8; j++) {
        const u = x + 8 * j
        if (i === 3) {
          p.ctx.drawImage(tuft, u - 1, y - 3)
          continue
        }
        if (rand() < 0.5) continue
        if (i === 0) p.stamp(u, y, ['..ccc..', 'cc...cc'], C)
        if (i === 1) p.stamp(u, y, ['..hh...', '.httth.', '......h'], C)
        if (i === 2) p.stamp(u, y, ['....ww', '...ww.', '..ww.c', '.ww.c.', 'ww.c..'], C)
      }
  }
  // Outer training courts have different surfaces and lane markers.
  for (const d of [-1, 1]) {
    const x = d < 0 ? -courtEdge : 152
    court(x, -72, 192, 112, d < 0 ? C.f : C.j, d < 0 ? C.t : C.q)
    court(x, 88, 192, 128, C.v, C.l)
    for (const y of [-24, 120]) path(d < 0 ? -158 : 134, y, 24, 48)
    for (const y of [-62, 32, 98, 207])
      for (const offset of [0, 9, 18]) {
        flower(p, d * (161 + offset), y + Math.round(rand() * 4), offset % 4)
      }
  }
  for (const y of [-47, 16]) {
    for (let x = -338; x < -178; x += 8) p.rect(x, y, 5, 1, C.s)
    for (let x = 184; x < 322; x += 8) p.rect(x, y, 5, 1, C.i)
  }
  for (const x of [192, 224, 256, 288, 320]) {
    for (let y = -64; y <= 40; y += 8) p.rect(x, y, 1, 4, C.q)
    for (let y = 104; y <= 200; y += 8) p.rect(x, y, 1, 4, C.l)
  }
  for (const y of [112, 144, 192]) {
    p.rect(178, y - 6, 151, 13, C.s)
    p.rect(178, y - 5, 151, 11, C.f)
    p.stamp(210, y - 3, ['.h....h..', '..h....h.', '...h....h', '..h....h.', '.h....h..'], C)
  }
  // North terrace, with a stone stair at each end and a jumpable lip.
  p.rect(-courtEdge, 88, 192, 48, C.p)
  for (let x = -courtEdge + 4; x < -156; x += 9) {
    const y = 96 + Math.floor(rand() * 30)
    p.stamp(x, y, ['..v.', 'vv.w', '..v.'], C)
    if (x < -262 || x > -190) flower(p, x, y, 1)
  }
  for (let y = 95; y < 136; y += 8) {
    p.rect(-241, y, 34, 8, C.v)
    for (let x = -240; x < -208; x += 8) p.rect(x, y, 7, 7, C.p)
  }
  for (let x = -courtEdge; x < -152; x += 8) {
    p.rect(x, 136, 8, 17, C.h)
    p.rect(x, 137, 7, 13, C.b)
    p.rect(x, 137, 6, 8, C.t)
    p.rect(x, 135, 8, 4, C.g)
    p.rect(x, 134, 8, 3, C.l)
    p.rect(x, 134, 7, 1, C.v)
  }
  for (const x of [-courtEdge, -184]) {
    p.rect(x, 132, 32, 24, C.k)
    for (let j = 0; j < 6; j++) {
      p.rect(x + 1, 132 + j * 4, 30, 3, C.q)
      p.rect(x + 1, 132 + j * 4, 30, 2, C.i)
    }
  }
  for (const y of [123, 166])
    p.stamp(-228, y, ['...yy...', '..ywwy..', '.ywyywy.', 'ywyyyywy', '...yy...', '...yy...'], C)
}
