import { Art, random } from '../pixel.ts'
import { C } from '../palette.ts'
import { flower } from './grove.ts'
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
      if (y !== -40) p.rect(i, y + h, 7, 1, C.j)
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
  // Walkways connect the compass to three northern yards.
  court(-280, -216, 192, 112, C.v, C.l)
  court(-72, -216, 144, 112, C.f, C.t)
  court(88, -216, 192, 112, C.v, C.l)
  path(-24, -110, 48, 64)
  for (const x of [-92, 68]) path(x, -168, 24, 32)
  for (const x of [-88, 88])
    for (const y of [-178, -124]) {
      p.rect(x - 3, y - 12, 7, 15, C.h)
      p.rect(x - 2, y - 11, 5, 10, C.t)
      p.stamp(x - 4, y - 13, ['.kkkkkkk.', 'kwwwwwwyk', 'kyyyyyyyk', '.kkkkkkk.'], C)
    }
  for (let x = -232; x < -120; x += 16) {
    if (x === -184) continue
    p.rect(x, -206, 16, 20, C.k)
    for (let j = 0; j < 4; j++) {
      p.rect(x + 1, -205 + j * 5, 15, 4, C.q)
      p.rect(x + 1, -205 + j * 5, 14, 2, C.j)
    }
    p.rect(x + 1, -207, 15, 3, C.i)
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
    const x = 120 + i * 32
    p.rect(x, -202, 32, 84, C.g)
    p.rect(x, -200, 32, 80, color)
    for (let y = -198; y < -120; y += 8)
      for (let j = 0; j < 4; j++) {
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
    const x = d < 0 ? -296 : 152
    court(x, -40, 144, 80, d < 0 ? C.f : C.j, d < 0 ? C.t : C.q)
    court(x, 88, 144, 112, C.v, C.l)
    for (const y of [-24, 120]) path(d < 0 ? -158 : 134, y, 24, 48)
    for (const y of [-32, 32, 98, 194])
      for (const offset of [0, 9, 18]) {
        flower(p, d * (161 + offset), y + Math.round(rand() * 4), offset % 4)
      }
  }
  for (const y of [-22, 20]) {
    for (let x = -290; x < -178; x += 8) p.rect(x, y, 5, 1, C.s)
    for (let x = 184; x < 272; x += 8) p.rect(x, y, 5, 1, C.i)
  }
  for (const x of [192, 224, 256]) {
    for (let y = -32; y <= 40; y += 8) p.rect(x, y, 1, 4, C.q)
    for (let y = 104; y <= 184; y += 8) p.rect(x, y, 1, 4, C.l)
  }
  for (let y = 112; y <= 176; y += 32) {
    p.rect(178, y - 6, 104, 13, C.s)
    p.rect(178, y - 5, 104, 11, C.f)
    p.stamp(210, y - 3, ['.h....h..', '..h....h.', '...h....h', '..h....h.', '.h....h..'], C)
  }
  // North terrace, with a stone stair at each end and a jumpable lip.
  p.rect(-296, 88, 144, 48, C.p)
  for (let x = -292; x < -156; x += 9) {
    const y = 96 + Math.floor(rand() * 30)
    p.stamp(x, y, ['..v.', 'vv.w', '..v.'], C)
    if (x < -262 || x > -190) flower(p, x, y, 1)
  }
  for (let y = 95; y < 136; y += 8) {
    p.rect(-241, y, 34, 8, C.v)
    for (let x = -240; x < -208; x += 8) p.rect(x, y, 7, 7, C.p)
  }
  for (let x = -296; x < -152; x += 8) {
    p.rect(x, 136, 8, 17, C.h)
    p.rect(x, 137, 7, 13, C.b)
    p.rect(x, 137, 6, 8, C.t)
    p.rect(x, 135, 8, 4, C.g)
    p.rect(x, 134, 8, 3, C.l)
    p.rect(x, 134, 7, 1, C.v)
  }
  for (const x of [-296, -184]) {
    p.rect(x, 132, 32, 24, C.k)
    for (let j = 0; j < 6; j++) {
      p.rect(x + 1, 132 + j * 4, 30, 3, C.q)
      p.rect(x + 1, 132 + j * 4, 30, 2, C.i)
    }
  }
  for (const y of [123, 166])
    p.stamp(-228, y, ['...yy...', '..ywwy..', '.ywyywy.', 'ywyyyywy', '...yy...', '...yy...'], C)
}
