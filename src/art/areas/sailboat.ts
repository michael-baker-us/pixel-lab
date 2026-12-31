import { buoys, mooring, type Facing } from '../../world/map.ts'
import type { Sailing } from '../../movement/sailing.ts'
import type { Art } from '../pixel.ts'
import { C } from '../palette.ts'
import { cloakAndHead } from '../traveler/body.ts'

export function course(p: Art, boat: Sailing | undefined, t: number) {
  const next = boat?.passed ?? 0
  buoys.forEach(({ x, y }, i) => {
    const bob = Math.round(Math.sin(t * 4 + i))
    const color = i === next ? C.y : i < next ? C.l : C.a
    p.oval(x, y, 10, 3, C.c)
    p.oval(x, y, 8, 2, C.n)
    p.stamp(x - 7, y - 19 + bob, [
      '......kk.......', '......kkyykk...', '......kkyyyykk.', '......kkyyyyyyk',
      '......kkyyyykk.', '......kkyykk...', '......kk.......', '.....kkkk......',
      '....kyyyyk.....', '....kyyyyk.....', '...kwwwwwwk....', '...kwwwwwwk....',
      '..kyyyyyyyyk...', '..kyyyyyyyyk...', '.kkkkkkkkkkkk..', 'kyyyyyyyyyyyyk.',
      'kwwwwwwwwwwwwk.', 'kyyyyyyyyyyyyk.', '.kkkkkkkkkkkk..',
    ], { ...C, y: color })
    if (i === next) p.stamp(x - 5, y - 30 + 2 * bob, [
      'kkkkkkkkkkk', 'kwwwwwwwwwk', '.kyyyyyyyk.', '..kyyyyyk..', '...kyyyk...', '....kyk....', '.....k.....',
    ], C)
  })
  if (boat?.target) {
    // A small bearing arrow stays next to the boat when the flag is off screen.
    const dx = boat.target.x - boat.position.x, dy = boat.target.y - boat.position.y
    const length = Math.hypot(dx, dy)
    const ux = dx / length, uy = dy / length
    const offset = 31 + Math.max(0, -uy * 15)
    for (const border of [true, false]) {
      for (let i = 0; i < 10; i++) {
        const x = boat.position.x + (offset + i) * ux
        const y = boat.position.y - 10 + (offset + i) * uy
        const r = (10 - i) * 0.58
        const pad = border ? 1 : 0
        p.line(x + r * uy - pad, y - r * ux - pad, x - r * uy - pad, y + r * ux - pad,
          border ? C.k : C.y, 2 + pad * 2)
      }
    }
  }
}

export function sailboat(p: Art, boat: Sailing | undefined, facing: Facing, t: number) {
  const { x, y } = boat?.position ?? mooring
  const v = boat?.velocity
  if (v) {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 10; i++) {
        const n = (i + t * 8) % 10
        const spread = side * (4 + n * 0.6)
        p.stamp(x - n * v.x * 2 + v.y * spread, y - n * v.y * 2 - v.x * spread, ['.cc..', 'ciiwc', '..c..'], C)
      }
    }
  }
  p.ctx.save()
  p.ctx.translate(Math.round(x), Math.round(y + Math.sin(t * 3)))
  if (boat && facing === 'west') p.ctx.scale(-1, 1)
  const vertical = boat && (facing === 'north' || facing === 'south')
  if (vertical) {
    const front = facing === 'south'
    p.oval(0, 0, 16, 13, C.n)
    p.oval(0, -1, 16, 12, C.i)
    for (let i = -14; i <= 14; i++) {
      const bow = front ? i : -i
      const r = 13 - Math.floor(bow * bow / (bow > 0 ? 17 : 44))
      p.rect(-r, i - 3, 2 * r + 1, 1, C.k)
      p.rect(-r + 1, i - 3, 2 * r - 1, 1, C.t)
      p.rect(-r + 2, i - 3, 2 * r - 3, 1, C.h)
    }
    p.oval(0, -6, 10, 9, C.b)
    p.stamp(-5, 1, ['kyyyyyyyyyk', '.ktttttttk.', '..khhhhhk..', '...ktttk...', '....kyk....'], C)
  } else {
    p.oval(0, 0, 22, 5, C.n)
    p.stamp(-23, -2, ['...ii.................ii................ii..', 'iii..iiii....iiiiiiii...iiii........iiii..ii'], C)
    // Lapstrake hull with a brass stripe and a raised bow.
    const boards = [C.k, C.f, C.t, C.b, C.h, C.y, C.t, C.b, C.h, C.b, C.h, C.k]
    for (let i = 0; i < boards.length; i++) {
      const inset = Math.floor(i * i / 15)
      p.rect(-19 + inset, -10 + i, 41 - inset * 2, 1, C.k)
      p.rect(-18 + inset, -10 + i, 39 - inset * 2, 1, boards[i])
    }
    p.rect(-16, -11, 34, 2, C.h)
    p.rect(-14, -12, 29, 2, C.b)
  }
  if (boat) {
    p.ctx.save()
    p.ctx.translate(vertical ? -5 : -9, vertical ? -2 : -5)
    cloakAndHead(p, !vertical, facing === 'north', false, false)
    p.ctx.restore()
    if (!vertical) p.rect(-17, -10, 16, 2, C.f)
  }
  const mast = boat ? 2 : 0
  p.rect(mast - 1, -42, 3, 33, C.k)
  p.rect(mast, -41, 1, 32, C.t)
  p.stamp(mast - 1, -44, ['.kkkk........', '.kyyk.......k', '.kkkkkkkkkkak', '...kaaaaaaark', '...krrrkkkkkk', '...kkkk......'], C)
  if (boat) {
    const wind = Math.sin(t * 5)
    for (let i = 0; i <= 23; i++) {
      const width = Math.round((i / 23) * 15 + (4 + wind) * Math.sin(i / 8))
      p.rect(mast + 1, -37 + i, width + 3, 1, C.k)
      p.rect(mast + 2, -37 + i, width + 1, 1, C.i)
      p.rect(mast + 2, -37 + i, Math.max(0, width - 1), 1, i < 6 || (i >= 18 && i < 21) ? C.a : C.w)
    }
    p.rect(mast, -13, 19, 2, C.k)
    p.stamp(7, -28, ['...e...', '..eee..', '.eewee.', 'eewwwee', '.eewee.', '..eee..', '...e...'], C)
  } else {
    p.line(-15, -11, 0, -37, C.w)
    p.line(1, -37, 18, -11, C.w)
    p.rect(-2, -16, 20, 5, C.k)
    p.rect(-1, -15, 18, 3, C.w)
    for (const x of [2, 12]) p.rect(x, -15, 2, 3, C.a)
  }
  p.ctx.restore()
}
