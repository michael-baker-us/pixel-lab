import { cliffBase, gliderField, gliderCliff, landingPads, summit, updraft } from '../../world/map.ts'
import { flower } from '../scenery/grove.ts'
import { C } from '../palette.ts'
import { Art, random } from '../pixel.ts'

// Grass shelf with visible lips on every side and stone steps on the south face.
function bluff(p: Art) {
  const { east, west, north, south, height, stairs } = gliderCliff
  const top = north - 8, front = south + 8, foot = front + height
  const left = west - 8, right = east + 8, width = right - left
  const rand = random(714)
  p.rect(left - 12, top - 5, width + 24, foot - top + 13, C.l)
  p.rect(left - 10, top - 3, width + 20, foot - top + 8, C.g)
  p.rect(left, front, width, height, C.h)
  for (const d of [-1, 1]) {
    const side = d === -1 ? left : right
    for (let y = top; y < foot; y++) {
      const bevel = Math.min(9, 2 + Math.floor((y - top) / 5))
      const x = d < 0 ? side - bevel : side
      p.rect(x, y, bevel, 1, C.h)
      if (y % 13 < 9) p.rect(x, y, bevel - 1, 1, d < 0 ? C.t : C.b)
    }
  }
  for (let y = front; y < foot; y += 16) {
    for (let x = left; x < right;) {
      const remaining = right - x
      const width = remaining < 36 ? remaining : 14 + Math.floor(rand() * 13)
      const inset = Math.floor(rand() * 4)
      p.rect(x, y, width, 14, C.b)
      p.rect(x + 1, y, width - 1, 9 + inset, C.t)
      p.rect(x + 1, y, width - 1, 2, C.f)
      p.rect(x + 3, y + 12, width - 6, 3, C.b)
      p.rect(x, y + 13, 3, 3, C.h)
      p.stamp(x + 3, y + 2, ['...bt......', '..bb....ff.', '.bb........', '..bb.......', '...b.......'], C)
      x += width
    }
  }
  p.rect(left, top, width, front - top, C.d)
  p.rect(left + 1, top + 1, width - 2, front - top - 1, C.g)
  p.rect(left + 3, top + 3, width - 6, front - top - 3, C.p)
  p.rect(left + 4, top + 4, width - 8, front - top - 5, C.v)
  for (let i = 0; i < 35; i++)
    p.stamp(left + 4 + Math.floor(rand() * 67), top + 4 + Math.floor(rand() * 67), ['p..p', '.pp.'], C)
  for (let x = left; x < right; x += 8) {
    const fringe = Math.floor(rand() * 6)
    p.rect(x, front - 1, 8, 6 + fringe, C.h)
    p.rect(x, front - 2, 8, 6 + fringe, C.g)
    p.rect(x, front - 3, 8, 6, C.l)
    p.rect(x, front - 3, 8, 3, C.p)
    p.stamp(x, foot - 3, ['..g..gl.', 'gglggglg', 'glllgllg', 'ggdggdgg', 'dddddddd'], C)
    if (fringe >= 4) {
      for (let y = front + 2; y < front + 3 * fringe; y += 4)
        p.stamp(x, y, ['glggglg', '.gglg..', '..dg...', '..dg...'], C)
    }
  }
  for (let y = front - 3; y < foot; y += 6) {
    p.rect(stairs - 10, y, 21, 6, C.k)
    p.rect(stairs - 8, y, 17, 5, C.q)
    p.rect(stairs - 8, y, 17, 3, C.j)
    p.rect(stairs - 7, y, 15, 1, C.w)
    p.rect(stairs - 2, y + 2, 4, 1, C.q)
  }
  for (const x of [west, east]) {
    const y = north + 3
    p.oval(x, y, 6, 2, C.g)
    p.rect(x - 1, y - 21, 3, 22, C.k)
    p.rect(x, y - 20, 1, 20, C.y)
    p.stamp(x - 2, y - 23, [
      '.kkk...................',
      'kywykkkkkkkkkkk........',
      '.kkkaaaawwwaaawkkkkkkk.',
      '...kaaaawwwaaawwwaaark.',
      '...krrrawwwraawwwaaark.',
      '...krrriiiirrrriikkkkk.',
      '....kkkkkkkkkkkkk......',
    ], C)
    flower(p, x, south - 3, 0)
  }
  p.ctx.save()
  p.ctx.translate(summit.x, summit.y)
  for (let i = 0; i < 4; i++) {
    p.stamp(24, -5, [
      'hh....hh....', 'hwh...hwh...', '.hwh...hwh..', '..hwh...hwh.', '...hwh...hwh',
      '..hwh...hwh.', '.hwh...hwh..', 'hwh...hwh...', 'hh....hh....',
    ], C)
    p.ctx.rotate(Math.PI / 2)
  }
  p.ctx.restore()
}

export function airfield(p: Art) {
  const rand = random(413)
  const w = gliderField.halfWidth + 8, top = gliderField.top - 8, bottom = gliderField.bottom + 8
  p.rect(-w - 4, top - 5, 2 * w + 8, bottom - top + 10, C.d)
  p.rect(-w - 2, top - 3, 2 * w + 4, bottom - top + 5, C.g)
  p.rect(-w, top, 2 * w, bottom - top, C.v)
  for (let i = 0; i < 2050; i++) {
    const x = Math.floor(rand() * (2 * w - 12)) - w + 4
    const y = Math.floor(rand() * (bottom - top - 10)) + top + 4
    p.stamp(x, y, i % 3 ? ['p...p', '.ppp.'] : ['..l.l', '.l.l.', '.ll..'], C)
  }
  for (let x = -24; x < 24; x += 8)
    for (let y = 368; y < 404; y += 8) {
      p.rect(x, y, 8, 8, C.s)
      p.rect(x, y, 7, 7, C.f)
      p.rect(x + 1, y, 5, 1, C.w)
    }
  for (let x = -w + 12; x <= w - 12; x += 5 + Math.floor(rand() * 10)) {
    if (Math.abs(x) > 28) flower(p, x, top + 4 + Math.floor(rand() * 8), Math.abs(x) % 3)
    flower(p, x, bottom - 4 - Math.floor(rand() * 8), Math.abs(x) % 4)
  }

  bluff(p)
  const y = summit.y + gliderCliff.height
  for (let i = cliffBase.east + 10; i < landingPads[1].x - 24; i += 40) {
    p.stamp(i, y - 5, [
      'ww...ww...', '.ww...ww..', '..ww...ww.', '...ww...ww', '..ww...ww.',
      '.ww...ww..', 'ww...ww...', 'g....g....',
    ], C)
  }
  for (const { x, y } of landingPads) {
    p.oval(x, y + 2, 24, 24, C.g)
    p.oval(x, y, 23, 23, C.d)
    p.oval(x, y, 22, 22, C.w)
    p.oval(x, y, 19, 19, C.a)
    p.oval(x, y, 15, 15, C.r)
    p.oval(x, y, 14, 14, C.w)
    p.oval(x, y, 9, 9, C.r)
    p.oval(x, y, 8, 8, C.y)
    p.stamp(x - 4, y - 4, ['....w....','...www...','..wwwww..','.wwwwwww.','wwwwwwwww','.wwwwwww.','..wwwww..','...www...','....w....'], C)
  }
  p.oval(updraft.x, updraft.y, 24, 24, C.l)
  p.oval(updraft.x, updraft.y, 22, 22, C.e)
  p.oval(updraft.x, updraft.y, 20, 20, C.c)
  p.oval(updraft.x, updraft.y, 16, 16, C.e)
}

// Stagger rising curls and vanes around the thermal.
export function wind(p: Art, t: number) {
  for (let i = 0; i < 4; i++) {
    const phase = (t * 0.8 + i / 4) % 1
    const y = updraft.y + 9 - Math.round(phase * 40)
    const r = Math.round(9 + phase * 10)
    const x = updraft.x + Math.round(3 * Math.sin(phase * 6))
    for (let j = 0; j < 22; j++) {
      const a = t * 4 + i * 3 + j / 6
      p.rect(x + r * Math.cos(a), y + 5 * Math.sin(a), 2, 2, j < 6 ? C.c : C.i)
    }
  }
  for (const y of [updraft.y - 6, updraft.y + 1])
    p.stamp(updraft.x - 5, y, ['.....w.....','....www....','...wwwww...','..www.www..','.www...www.','www.....www'], C)
}

export function featherShadow() {
  const art = new Art(16, 6, 8, 3)
  art.oval(0, 0, 6, 2, C.g)
  art.oval(0, 0, 4, 1, C.d)
  return art
}

// Only the glint changes frames. The scene moves the quill independently.
export function goldFeather(frame: number) {
  const art = new Art(24, 24, 12, 12)
  art.stamp(-8, -8, [
    '..........kkkkk',
    '........kkyywwk',
    '......kkywwywyk',
    '.....kywwyywyok',
    '....kywyyywyyok',
    '....kyyywwyook.',
    '...kyoywyokk...',
    '...kyywyyoook..',
    '...kywyyookk...',
    '..kywyookk.....',
    '..kwyokk.......',
    '..kwkk.........',
    '.kwk...........',
    'kyk............',
    '.k.............',
  ], C)
  art.stamp(frame ? 5 : -10, frame ? 3 : -9, ['..w..', '.ywy.', 'wwwww', '.ywy.', '..w..'], C)
  return art
}
