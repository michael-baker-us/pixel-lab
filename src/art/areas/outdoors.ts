import { courtEdge, pond, ladderX, poolRocks, vineRoute } from '../../world/map.ts'
import { Art, random } from '../pixel.ts'
import { C } from '../palette.ts'
import { flower, stone } from '../scenery/grove.ts'

export function outdoors(p: Art) {
  const rand = random(179)
  // A short path from the slalom runs between the cliff and the pond.
  p.rect(-courtEdge - 3, 227, 2 * courtEdge + 6, 154, C.d)
  p.rect(-courtEdge - 1, 229, 2 * courtEdge + 2, 150, C.g)
  p.rect(-courtEdge, 232, 2 * courtEdge, 144, C.v)
  for (let i = 0; i < 880; i++) {
    const x = Math.floor(rand() * (courtEdge * 2 - 4)) - courtEdge + 2,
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
      const x = d * (32 + Math.floor(rand() * 300))
      flower(p, x, 236 + Math.floor(rand() * 7), i % 4)
      flower(p, x, 368 + Math.floor(rand() * 6), i % 4)
    }
  }

  // Broken strata, overhangs and shaded seams give the cliff some depth.
  p.rect(-courtEdge, 264, courtEdge - 40, 69, C.g)
  p.rect(-courtEdge, 264, courtEdge - 40, 65, C.h)
  const rock = random(218)
  for (let j = 0; j < 4; j++) {
    for (let i = 0; i < (courtEdge - 40) / 16; i++) {
      const x = i * 16 - courtEdge
      const y = 264 + j * 16
      const light = rand() > 0.55
      const crack = rand() < 0.34
      const ledge = rand() < 0.35
      const edge = Math.floor(rock() * 5)
      p.rect(x, y, 16, 15, C.b)
      p.rect(x, y + 11, 16, 4, C.h)
      p.rect(x + edge, y + 9, 9, 4, C.b)
      p.rect(x, y + 3, 16, 2, C.t)
      if (light) p.rect(x + edge, y + 4, 9, 5, C.t)
      if (crack) p.stamp(x + 4, y + 4, ['......h.', '.....hh.', '...hhh..', '..hht...', '..hb....', '.hh.....', '.h......', 'h.......'], C)
      else p.stamp(x + edge, y + 6, ['..tt...t...', '.......bbt.', '.bb........'], C)
      if (ledge) p.stamp(x + 1, y + 9, ['..tttttt....', '.tffffttttt.', 'tttttttttttb', 'bbbbbbbbb...', '..hhhhhhh...'], C)
    }
    // Stagger the larger slabs across the tile seams.
    for (let x = -courtEdge; x <= -46;) {
      const width = Math.min(-40 - x, 13 + Math.floor(rock() * 24))
      const y = 262 + j * 16 + Math.floor(rock() * 5)
      p.rect(x, y, width, 4, C.h)
      p.rect(x + 1, y + 2, width - 2, 4, C.t)
      p.rect(x + 3, y + 1, width - 6, 2, C.t)
      p.rect(x + 3, y + 2, Math.floor(width / 2), 1, C.f)
      p.stamp(x, y + 4, ['hb..', 'hhb.', '.hb.', '.hh.', '..h.'], C)
      x += width
    }
  }
  for (let x = -courtEdge + 2; x < -45; x += 5 + Math.floor(rock() * 9)) {
    const y = 325 + Math.floor(rock() * 5)
    p.stamp(x, y, ['.gg..g.', 'glg.glg', 'gllglgg', '.ggggg.', '..ddd..'], C)
  }
  for (let x = -courtEdge; x < -40; x += 8) {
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
  for (const x of [-331, -308, -285, -257, -246, -218, -150, -66, -58]) {
    const h = 5 + Math.floor(rand() * 14)
    p.rect(x, 262, 2, h, C.g)
    for (let y = 264; y < 260 + h; y += 5) p.stamp(x - 2, y, ['gl..lg', 'lg..gl', '.gggg.', '..dg..'], C)
  }
  // Rails bracket the climber's hands. The center of each rung is 258 + 8n.
  p.rect(ladderX - 10, 267, 21, 62, C.h)
  for (let y = 258; y <= 330; y += 8) {
    p.rect(ladderX - 8, y - 2, 17, 5, C.k)
    p.rect(ladderX - 7, y - 1, 15, 3, C.t)
    p.rect(ladderX - 7, y - 1, 15, 1, C.f)
    p.rect(ladderX - 6, y + 1, 13, 1, C.b)
    p.rect(ladderX + (y % 16 === 2 ? -4 : 2), y, 3, 1, C.b)
  }
  for (const x of [ladderX - 8, ladderX + 8]) {
    p.rect(x - 2, 253, 5, 80, C.k)
    p.rect(x - 1, 254, 3, 78, C.b)
    p.rect(x - 1, 254, 1, 78, C.y)
    for (let y = 258; y <= 330; y += 8) {
      p.rect(x - 1, y, 3, 1, C.h)
      if (y % 24 === 18) p.stamp(x - 2, y - 2, ['kkkkk', 'tyfft', 'tffyt', 'tfyyt', 'khhhk'], C)
    }
  }

  // A pair of woody stems winds through the leaves and bridges the two corners.
  const [, right, left] = vineRoute
  function ivy(x: number, y: number, d: number) {
    p.stamp(x - 4, y - 3, [
      '..ddddd..',
      '.dglvpld.',
      'dglvvllgd',
      'dglvllggd',
      '.dgllggd.',
      '..dgggd..',
      '...ddd...',
    ], d === 1 ? C : { ...C, p: C.v, v: C.l, l: C.g })
  }
  for (const d of [-1, 1]) {
    const y = right.y - 6 + d * 7
    for (const size of [6, 4, 2]) {
      const c = size === 6 ? C.d : size === 4 ? C.g : C.l
      const n = size / 2
      p.rect(left.x + d * 6 - n, 257, size, y - 257 + n, c)
      p.rect(left.x - 6 - n, y - n, right.x - left.x + 12 + size, size, c)
      p.rect(right.x + d * 6 - n, y - n, size, 330 - y + n, c)
    }
  }
  for (const [x, start, end] of [[left.x, 255, 306], [right.x, 289, 330]]) {
    for (let y = start; y < end; y += 8) {
      p.rect(x - 6, y + 2, 12, 3, C.d)
      p.rect(x - 5, y + 2, 10, 1, C.l)
      for (const d of [-1, 1]) {
        ivy(x + d * 8, y + d, -1)
        ivy(x + d * 5, y + 3 + d, 1)
      }
    }
  }
  for (let x = left.x + 9; x < right.x - 5; x += 7) {
    ivy(x, right.y - 12, 1)
    ivy(x - 1, right.y + 2, -1)
    ivy(x, right.y, 1)
  }
  for (const [x, y] of [[-137, 261], [-120, 279], [-136, 303], [-105, 295], [-88, 314], [-101, 327]]) {
    p.stamp(x - 2, y - 2, ['..r..', '.raw.', 'rwyar', '.aar.', '..r..'], C)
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
  const width = pond.right - pond.left + 16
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
      p.rect(pond.left - 8 + inset + n, y, width - 2 * (inset + n), 1, color)
    }
  }
  for (let i = 0; i < 76; i++) {
    const u = 69 + Math.round(rand() * (width - 44)),
      v = 261 + Math.round(rand() * 85)
    p.stamp(u, v, ['.nn..nn.', 'n..nn..n'], { n: rand() < 0.5 ? C.e : C.c })
  }
  for (const x of [79, 112, 164, 221, 240, 287]) {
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
  return art
}

export function goldBerry(frame: number) {
  const art = new Art(20, 20, 10, 10)
  art.stamp(-6, -8, [
    '.......kkkk.',
    '..kkk.kpvlk.',
    '..klvkgllk..',
    '...kgvgkk...',
    '....kkkk....',
    '..kkyyyokk..',
    '.kywwwyyoak.',
    '.kywwyyyoak.',
    '.kyyyyyooak.',
    '.koyyyyoork.',
    '..kooooark..',
    '...karrrk...',
    '....kkkk....',
  ], C)
  const side = frame ? 1 : -1
  art.stamp(side * 7 - 2, -6, ['..y..', '..w..', 'ywwwy', '..w..', '..y..'], C)
  art.rect(-side * 7, 3, 1, 1, C.w)
  return art
}

export function pickupCheck(green = false) {
  const art = new Art(12, 8)
  art.stamp(
    0,
    0,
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
    green ? { k: C.d, w: C.p } : C,
  )
  return art
}

// Build the ring with whole pixels so the moving edge stays crisp at every zoom.
export function staminaWheel(p: Art, percent: number, recovering: boolean, pulse: boolean) {
  const low = !recovering && percent <= 25
  const core = low ? (pulse ? C.o : C.a) : C.v
  const highlight = low ? C.y : C.p
  const track = recovering ? C.g : low ? (pulse ? C.a : C.r) : C.n
  for (let y = -5; y <= 5; y++) {
    for (let x = -5; x <= 5; x++) {
      const r = x * x + y * y
      if (r < 5 || r > 30) continue
      if (r < 9 || r > 20) {
        p.rect(x, y, 1, 1, C.k)
        continue
      }
      const angle = (Math.atan2(x, -y) / (2 * Math.PI) + 1) % 1
      const color = r > 16 ? highlight : core
      p.rect(x, y, 1, 1, angle * 100 < percent ? color : track)
    }
  }
}
