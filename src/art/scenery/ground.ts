import { waterfront } from '../areas/lake.ts'
import { ridingGround } from '../areas/riding.ts'
import { court } from '../areas/laststand.ts'
import { airfield } from '../areas/glider.ts'
import { outdoors } from '../areas/outdoors.ts'
import { annex } from './annex.ts'
import { Art, random } from '../pixel.ts'
import { C } from '../palette.ts'
import { flower, foliage, stone } from './grove.ts'
import { lantern } from './night.ts'
import { fence } from './village.ts'
import { halfWidth as W, halfHeight as H, lake, obstacles } from '../../world/map.ts'

// Low stone edging. All floor marks, including arrows, are painted at native resolution.
function edging(p: Art, x: number, y: number, length: number) {
  for (let i = 0; i < length; i += 8) {
    p.stamp(
      x + i,
      y,
      ['kkkkkkkk', 'kiiiiiij', 'kjjjjjjq', 'kjjqqjjq', 'kqqqqqqq', 'kkkkkkkk', 'dddddddd'],
      C,
    )
  }
}
function pennant(p: Art, x: number, y: number, tone: 'red' | 'green' | 'blue') {
  const c = {
    ...C,
    a: tone === 'red' ? C.a : tone === 'blue' ? C.m : C.e,
    r: tone === 'red' ? C.r : tone === 'blue' ? C.n : C.d,
  }
  p.oval(x, y, 7, 2, C.d)
  p.rect(x - 2, y - 23, 5, 24, C.k)
  p.rect(x - 1, y - 23, 2, 22, C.t)
  p.stamp(
    x - 7,
    y - 27,
    [
      '......kkk......',
      '.....kkykk.....',
      'kkkkkkkkkkkkkkk',
      'ktyyyyyyyyyyytk',
      'kkkkkkkkkkkkkkk',
      '..kyraaaaaryk..',
      '..kyraawaaryk..',
      '..kyrawywaryk..',
      '..kyawyyywayk..',
      '..kyrawywaryk..',
      '..kyraawaaryk..',
      '..kyraaaaaryk..',
      '..ktyraaarytk..',
      '...ktyrrrytk...',
      '....ktyrytk....',
      '.....ktytk.....',
      '......kkk......',
    ],
    c,
  )
  p.stamp(
    x - 6,
    y - 5,
    ['.kkkkkkkkkkk.', 'kijjjjjjjjjqk', 'kjjjjjjjjjqqk', 'kqqqqqqqqqqqk', 'kkkkkkkkkkkkk'],
    C,
  )
}
function compass(p: Art) {
  for (const [radius, color] of [
    [23, C.d],
    [22, C.q],
    [20, C.k],
    [19, C.i],
    [18, C.j],
    [15, C.q],
    [14, C.s],
    [13, C.f],
  ] as const) {
    p.oval(0, -4, radius, Math.round(radius * 0.83), color)
  }
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI) / 6
    p.line(
      Math.cos(angle) * 15,
      Math.sin(angle) * 12 - 4,
      Math.cos(angle) * 19,
      Math.sin(angle) * 16 - 4,
      C.q,
    )
  }
  for (let i = 0; i < 4; i++) {
    p.ctx.save()
    p.ctx.translate(0, -4)
    p.ctx.rotate((i * Math.PI) / 2)
    p.stamp(
      -3,
      -12,
      ['...t...', '...t...', '..twt..', '..twt..', '.twwtt.', '.twwtt.', 'twwwttt', 'twwwttt'],
      C,
    )
    p.ctx.restore()
  }
}

// Room for the camera below the lake on tall touch screens.
export const forestBottom = lake.bottom + 272
export function ground() {
  const p = new Art(W * 2, H + forestBottom, W, H)
  const rand = random(41)
  p.rect(-W, -H, W * 2, H + forestBottom, C.l)
  const trees = [0, 1, 2].map((i) => foliage(i, false, i === 2).canvas)
  // Seed both extensions separately to preserve the original forest and paths.
  const north = random(144)
  const extra = random(87)
  for (let y = -H; y < forestBottom + 48; y += 24) {
    const tree = y < -640 ? north : y < 688 ? rand : extra
    for (let x = -W; x < W + 28; x += 26) {
      if (y < -55 || y > 225 || Math.abs(x) >= 156) {
        p.ctx.drawImage(trees[Math.floor(tree() * 3)], x - 18, y - 37)
      }
    }
  }
  p.rect(-143, -72, 286, 288, C.v)
  // Sand ring, grassy practice plot and a slalom below the bridge.
  for (let y = -72; y <= 215; y++) {
    const r = Math.max(0, Math.abs(y + 16) - 48)
    const taper = Math.ceil(r / 3) * 2
    if (y < 40) {
      for (const [pad, color] of [
        [0, C.g],
        [1, C.l],
        [3, C.t],
        [5, C.s],
        [7, C.f],
      ] as const) {
        p.rect(-143 + taper + pad, y, 125 - 2 * taper - 2 * pad, 1, color)
      }
    } else if (y >= 94) {
      const inset = Math.max(0, Math.abs(y - 147) - 44)
      p.rect(-138 + inset, y, 276 - 2 * inset, 1, C.l)
      p.rect(-136 + inset, y, 272 - 2 * inset, 1, C.v)
    }
  }
  for (let y = -71; y < 215; y += 6)
    for (let x = -140; x < 140; x += 7) {
      const a = x + Math.floor(rand() * 4),
        b = y + Math.floor(rand() * 4)
      if (a < -22 && b < 40) {
        if (rand() < 0.33) p.stamp(a, b, ['.s..', 's..s'], C)
      } else if (rand() < 0.3) p.stamp(a, b, ['l..l', '.ll.'], C)
      else if (rand() < 0.5) p.stamp(a, b, ['..p', 'p..'], C)
    }
  for (const x of [-124, -91, -55]) {
    for (const y of [-48, -22, 3, 27]) p.stamp(x, y, ['..ss..', 'ss..ss'], C)
  }
  // Straight approach and stone landing at the center.
  for (let y = -72; y <= 108; y += 8)
    for (let x = -16; x < 16; x += 8) {
      p.rect(x, y, 8, 8, C.s)
      p.rect(x, y, 7, 7, C.f)
      p.rect(x + 1, y, 5, 1, C.w)
      if (rand() < 0.4) p.rect(x + 1, y + 5, 2, 1, C.s)
    }
  p.rect(-39, -13, 78, 20, C.f)
  for (const d of [-1, 1]) {
    p.ctx.save()
    p.ctx.scale(d, 1)
    p.stamp(
      26,
      -7,
      ['...h....', '...hh...', 'hhhhhh..', 'hhhhhhh.', 'hhhhhh..', '...hh...', '...h....'],
      C,
    )
    p.ctx.restore()
  }
  compass(p)
  p.stamp(-4, 21, ['..hhh..', '..hhh..', '..hhh..', 'hhhhhhh', '.hhhhh.', '..hhh..', '...h...'], C)
  // Brook and timber bridge. Water begins beyond the two practice paddocks.
  for (let x = -W; x < W; x += 8) {
    const top = 46 + Math.floor(rand() * 4),
      bottom = 90 + Math.floor(rand() * 4)
    p.rect(x, top, 8, bottom - top, C.d)
    p.rect(x, top + 1, 8, bottom - top - 2, C.b)
    p.rect(x, top + 4, 8, bottom - top - 5, C.n)
    p.rect(x, top + 5, 8, bottom - top - 7, C.c)
    p.rect(x, top + 7, 8, bottom - top - 11, C.m)
  }
  for (const x of [-100, -78, 55, 109, 121]) {
    const y = 60 + Math.floor(rand() * 21)
    p.stamp(x, y, ['..gggg..', '.glllg..', 'glllglll', 'gllllllg', '.ggllgg.', '..dddd..'], C)
    if (x === 55 || x === -100) p.stamp(x + 2, y - 2, ['.z.', 'zwz', '.z.'], C)
  }
  p.rect(-24, 40, 48, 54, C.k)
  for (let y = 40; y < 94; y += 6) {
    p.rect(-24, y, 48, 5, C.t)
    p.rect(-24, y, 48, 1, C.s)
    p.rect(-12 + Math.round(rand() * 17), y + 3, 8, 1, C.b)
    for (const d of [-1, 1]) p.rect(d * 19, y + 2, 2, 2, C.h)
  }
  for (const d of [-1, 1]) {
    const x = d * 25
    p.rect(x - 2, 36, 5, 58, C.k)
    p.rect(x - 1, 36, 3, 58, C.b)
    p.rect(x - 1, 36, 1, 58, C.s)
    for (const y of [34, 59, 84])
      p.stamp(
        x - 3,
        y,
        [
          '.kkkkk.',
          'ksssssk',
          'kstttsk',
          'ksstssk',
          'ksssssk',
          'khbbbhk',
          'khbbbhk',
          'khbbbhk',
          'kkkkkkk',
        ],
        C,
      )
  }
  for (const d of [-1, 1]) {
    edging(p, d < 0 ? -144 : 24, -74, 120)
    const rail = fence(7).canvas
    p.ctx.drawImage(rail, d < 0 ? -141 : 29, 34)
    for (let i = 0; i < 15; i++) {
      flower(p, d * (33 + Math.floor(rand() * 96)), 94 + Math.floor(rand() * 7), i % 4)
      flower(p, d * (20 + Math.floor(rand() * 110)), 211 + Math.floor(rand() * 5), i % 4)
    }
    for (const x of [21, 25, 136])
      for (const y of [-58, 25]) {
        flower(p, x * d, y + Math.floor(rand() * 6), d < 0 ? 2 : 1)
      }
    pennant(p, 32 * d, 105, 'blue')
    for (let y = -32; y <= 200; y += 16) {
      if (y >= 40 && y < 110) continue
      p.ctx.drawImage(foliage(1, true, y % 32 === 0).canvas, 152 * d - 18, y - 36)
    }
  }
  annex(p)
  for (const d of [-1, 1])
    for (const x of [32, 128])
      for (const y of [-61, 37]) pennant(p, x * d, y, d < 0 ? 'red' : 'green')
  court(p)
  ridingGround(p)
  p.stamp(-4, -35, ['...h...', '..hhh..', '.hhhhh.', 'hhhhhhh', '..hhh..', '..hhh..'], C)
  edging(p, -144, 214, 288)
  outdoors(p)
  airfield(p)
  waterfront(p)
  for (const { x, y } of obstacles) {
    p.oval(x, y + 2, 8, 4, C.g)
    p.ctx.drawImage(stone(0).canvas, x - 8, y - 12)
  }
  for (const x of [-124, 124]) {
    for (let y = 117; y < 184; y += 17)
      p.stamp(x - 3, y, ['..ww..', '.wyyw.', 'wyyyyw', '.wyyw.', '..ww..'], C)
  }
  for (const x of [-25, 25]) {
    lantern(p, x, 30)
    lantern(p, x, 80)
  }
  return p
}

export function ripple(frame: number) {
  const p = new Art(12, 6)
  p.stamp(0, 1, frame ? ['..cc....cc..', '....cccc....'] : ['....cccc....', '..cc....cc..'], C)
  return p
}
