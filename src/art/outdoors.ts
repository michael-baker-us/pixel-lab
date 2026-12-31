import { ladderX, poolRocks, vines } from '../world.ts'
import { Art, random } from './pixel.ts'
import { C } from './palette.ts'
import { flower, stone } from './grove.ts'

export function outdoors(p: Art) {
  const rand = random(179)
  // A short path from the slalom runs between the cliff and the pond.
  p.rect(-299, 227, 598, 154, C.d)
  p.rect(-297, 229, 594, 150, C.g)
  p.rect(-296, 232, 592, 144, C.v)
  for (let i = 0; i < 880; i++) {
    const x = Math.floor(rand() * 588) - 294,
      y = 232 + Math.floor(rand() * 142)
    p.stamp(x, y, i % 3 ? ['p..p', '.pp.'] : ['.l.', 'l.l'], C)
  }
  for (let x = -24; x < 24; x += 8)
    for (let y = 200; y < 368; y += 8) {
      p.rect(x, y, 8, 8, C.s)
      p.rect(x, y, 7, 7, C.f)
      p.rect(x + 1, y, 5, 1, C.w)
    }
  for (let d of [-1, 1]) {
    p.stamp(
      9 * d - 3,
      338,
      d === 1
        ? ['...h...', '...hh..', 'hhhhhh.', 'hhhhhhh', 'hhhhhh.', '...hh..', '...h...']
        : ['...h...', '..hh...', '.hhhhhh', 'hhhhhhh', '.hhhhhh', '..hh...', '...h...'],
      C,
    )
    for (let i = 0; i < 24; i++) {
      const x = d * (32 + Math.floor(rand() * 252))
      flower(p, x, 236 + Math.floor(rand() * 7), i % 4)
      flower(p, x, 368 + Math.floor(rand() * 6), i % 4)
    }
  }

  // Layered sandstone with a mossy lip and two traversable routes.
  p.rect(-296, 264, 256, 68, C.g)
  p.rect(-296, 264, 256, 64, C.h)
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 16; i++) {
      const x = i * 16 - 296,
        y = 264 + j * 16
      const tint = rand() < 0.55 ? C.b : C.t
      p.rect(x + 1, y, 15, 15, C.b)
      p.rect(x + 1, y, 14, 3, C.t)
      p.rect(x + 2, y + 1, 11, 1, C.f)
      p.rect(x + 2, y + 3, 11, 8, tint)
      p.rect(x + 1, y + 13, 13, 2, C.h)
      if (rand() < 0.34) p.stamp(x + 7, y + 6, ['...b..', '..hh..', '.hh...', '.h..bb', 'h...b.'], C)
      else p.stamp(x + 3, y + 6, ['....t..', '...bb..', 'b.b....'], C)
      if (rand() < 0.35) p.stamp(x + 2, y + 3, ['.ttt..', 'tfftt.', 'tbbt..', '.hh...'], C)
    }
  for (let x = -296; x < -40; x += 8) {
    const h = 2 + Math.floor(rand() * 5)
    p.rect(x, 260, 8, h + 6, C.g)
    p.rect(x, 259, 8, h + 4, C.l)
    p.rect(x, 258, 8, 4, C.v)
    p.rect(x, 260, 7, 1, C.p)
    if (rand() < 0.4) p.stamp(x, 264, ['lglglgl.', 'lgg.ggl.', '.g..gl..', '....g...'], C)
  }
  p.rect(-40, 232, 16, 96, C.d)
  for (let y = 232; y < 328; y += 8)
    p.stamp(
      -40,
      y,
      [
        '..gggggggggggg..',
        '.glllgllllglllg.',
        'glvvlglvvlglvvlg',
        'gllllgllllgllllg',
        '.glggggllgggglg.',
        'glllvllggllvlllg',
        'gglllgllllglllgg',
        '.gggggggggggggg.',
      ],
      C,
    )
  for (const x of [-285, -257, -246, -218, -150, -66, -58]) {
    const h = 5 + Math.floor(rand() * 14)
    p.rect(x, 262, 2, h, C.g)
    for (let y = 264; y < 260 + h; y += 5) p.stamp(x - 2, y, ['gl..lg', 'lg..gl', '.gggg.', '..dg..'], C)
  }
  for (const x of [ladderX - 7, ladderX + 7]) {
    p.rect(x - 2, 254, 5, 76, C.k)
    p.rect(x - 1, 255, 3, 73, C.b)
    p.rect(x - 1, 255, 1, 73, C.y)
  }
  for (let y = 257; y < 329; y += 8) {
    p.rect(ladderX - 8, y, 17, 5, C.k)
    p.rect(ladderX - 7, y + 1, 15, 3, C.t)
    p.rect(ladderX - 7, y + 1, 15, 1, C.w)
    for (const d of [-6, 6]) p.rect(ladderX + d, y + 2, 1, 1, C.h)
  }

  for (const { x, y } of vines) {
    for (let j = 0; j < 5; j++) {
      const u = x + (j - 2) * 3
      p.line(u, y - 8, u, y + 7, C.d, 2)
      p.line(u + 1, y - 8, u + 1, y + 7, C.g)
    }
    for (let j = -8; j <= 4; j += 5)
      for (const d of [-7, 0]) {
        p.stamp(
          x + d,
          y + j,
          ['.dggggd.', 'dglvvlgd', 'dvlglggd', '.glgggd.', '..dggd..', '...dd...'],
          C,
        )
      }
  }
  for (const x of [ladderX - 23, ladderX + 23, -128 + 18]) {
    p.rect(x - 1, 231, 3, 23, C.h)
    p.rect(x, 231, 1, 22, C.y)
    p.stamp(
      x - 1,
      229,
      [
        '.kk............',
        'kyyk...........',
        '.kkrrrrrrrrr...',
        '.kraaaaaaaarr..',
        '.krawywaaarrrr.',
        '.krawwwaaarrr..',
        '.krawywaaaarr..',
        '.kraaaaaaarr...',
        '.krrrrrrrrr....',
      ],
      C,
    )
  }
  for (const x of [ladderX, -96])
    p.stamp(x - 3, 344, ['...h...', '..hwh..', '.hwywh.', 'hwwywwh', '..hyh..', '..hyh..'], C)
  for (const x of [-280, -259, -70, -53]) flower(p, x, 335, 1)

  // Deep water is outlined by a band of sand and a shallow turquoise edge.
  for (let y = 240; y < 368; y++) {
    const cut = Math.max(0, Math.abs(y - 304) - 50)
    const inset = Math.floor(cut / 3) * 3
    for (const [n, color] of [
      [0, C.s],
      [2, C.f],
      [5, C.b],
      [7, C.d],
      [8, C.c],
      [13, C.m],
    ] as const) {
      if (y < 240 + n || y >= 368 - n) continue
      p.rect(48 + inset + n, y, 224 - 2 * (inset + n), 1, color)
    }
  }
  for (let i = 0; i < 76; i++) {
    const u = 69 + Math.round(rand() * 180),
      v = 261 + Math.round(rand() * 85)
    p.stamp(u, v, ['.nn..nn.', 'n..nn..n'], { n: rand() < 0.5 ? C.e : C.c })
  }
  for (const x of [79, 112, 164, 221, 240]) {
    const y = x % 2 ? 258 : 348
    p.oval(x, y, 6, 3, C.d)
    p.oval(x, y - 1, 5, 3, C.l)
    p.stamp(x - 2, y - 4, ['.z.z.', 'zwwwz', '.wyw.', '..z..'], C)
  }
  for (const { x, y } of poolRocks) {
    p.oval(x, y + 2, 10, 5, C.n)
    p.ctx.drawImage(stone(0).canvas, x - 8, y - 11)
    p.stamp(x - 8, y + 3, ['i.............ii', '.ccc........cc..', '....cccccccc....'], C)
  }
  for (const y of [279, 327]) {
    p.stamp(
      40,
      y - 12,
      [
        '..h..h....',
        '.hyh.hyh..',
        '.hyh.hyh..',
        '..g...g...',
        'g.g.l.g.g.',
        'glglggggg.',
        '.lglgggg..',
        '..dgggd...',
      ],
      C,
    )
  }
}

export function swimRing(collected: boolean, frame: number) {
  const art = new Art(24, 20, 12, 12)
  art.oval(0, 2, 9, 4, C.n)
  art.ctx.translate(0, -frame)
  art.oval(0, 0, 9, 6, C.k)
  art.oval(0, -1, 8, 5, collected ? C.g : C.o)
  art.oval(0, -2, 7, 4, collected ? C.l : C.y)
  for (const d of [-1, 1]) {
    art.rect(d * 6 - 1, -3, 3, 4, C.w)
    art.rect(-1, d * 4 - 2, 3, 2, C.w)
  }
  art.oval(0, -1, 4, 2, C.n)
  art.oval(0, 0, 3, 1, C.m)
  if (collected)
    art.stamp(
      -5,
      -7,
      [
        '........kkk',
        '.......kwk.',
        '......kwk..',
        'kk...kwk...',
        'kwk.kwk....',
        '.kwkwk.....',
        '..kwk......',
        '...k.......',
      ],
      C,
    )
  return art
}
