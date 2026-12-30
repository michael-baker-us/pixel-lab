import { Art } from './pixel.ts'
import { C } from './palette.ts'
import { sweep, swingStart, type Adventure, type Swing } from '../adventure.ts'
import type { Pose } from '../residents.ts'

export function grass(cut: boolean) {
  const p = new Art(10, 12)
  p.stamp(
    0,
    cut ? 7 : 1,
    cut
      ? ['..l..g.l..', 'lg.g.lggl.', '.lgllgll..', '..lllll...']
      : [
          '.....d....',
          '.d..dl..d.',
          '.ld.dl.dg.',
          'dglglplglg',
          'lgplglplgd',
          'glglplglgd',
          'dglglggdgd',
          '.dgdggdgd.',
          '..dddddd..',
          '..llllll..',
        ],
    C,
  )
  return p
}

function blade(p: Art, a: number, r: number) {
  const x = Math.cos(a),
    y = Math.sin(a)
  function line(from: number, to: number, side: number, width: number, color: string) {
    const o = Math.floor(width / 2)
    p.line(
      x * from - y * side - o,
      y * from + x * side - o - 7,
      x * to - y * side - o,
      y * to + x * side - o - 7,
      color,
      width,
    )
  }
  line(3, 10, 0, 4, C.k)
  line(4, 9, 0, 2, C.h)
  line(10, r - 2, 0, 5, C.k)
  line(r - 2, r, 0, 3, C.k)
  line(10, r - 2, 0.65, 2, C.c)
  line(10, r - 1, -0.45, 2, C.w)
  line(r - 1, r, 0, 1, C.w)
  for (const d of [-1, 1]) {
    line(9, 10, d * 3, 3, C.k)
    line(9, 10, d * 3, 1, C.y)
  }
  line(9, 9, 0, 4, C.k)
  line(9, 9, 0, 2, C.y)
  line(5, 6, 0, 3, C.f)
}

function slash(p: Art, s: Swing) {
  const a = s.heading + sweep(s.time)
  const fade = s.time > 0.2
  if (s.time > 0.035 && s.time < 0.26) {
    const span = Math.min(sweep(s.time) - swingStart, fade ? (0.26 - s.time) * 23 : 1.45)
    for (let i = 0; i < span; i += 0.025) {
      const angle = a - i,
        cos = Math.cos(angle),
        sin = Math.sin(angle)
      const r = 25 - Math.floor(i * 2)
      const width = 1 + Math.floor(3 * (1 - i / span))
      p.line(cos * r, sin * r - 7, cos * (r - width), sin * (r - width) - 7, i < span * 0.6 ? C.w : C.i)
      if (i < span * 0.72) p.rect(cos * (r - width - 1), sin * (r - width - 1) - 7, 1, 1, C.c)
      if (i > 0.3 && i < span * 0.9) p.rect(cos * (r - 6), sin * (r - 6) - 7, 1, 1, C.w)
    }
  }
  if (s.time < 0.27) blade(p, a, fade ? 20 : 25)
}

export function ranger(p: Art, pose: Pose, s?: Swing) {
  const facing = s?.facing ?? pose.facing
  const side = facing === 'east' || facing === 'west',
    back = facing === 'north'
  const walking = pose.activity === 'walk' || pose.activity === 'run'
  const step = walking && pose.frame % 4 < 2 ? (pose.frame < 4 ? 1 : -1) : 0
  p.oval(0, -1, 7, 2, C.d)
  if (s && back) slash(p, s)
  p.ctx.save()
  if (facing === 'west') p.ctx.scale(-1, 1)
  if (!s && !back) {
    p.ctx.save()
    p.ctx.translate(side ? 2 : -3, 1)
    blade(p, side ? -0.68 : -2.35, 19)
    p.ctx.restore()
  }
  for (const d of [-1, 1]) {
    const x = side ? (step ? step * d * 3 : d) : 2 * d
    p.stamp(x - 2, -5 - (step * d < 0 ? 1 : 0), ['kkkk', 'khhk', 'ktbk', 'kbbk', 'kkk.'], C)
  }
  if (step || (s && s.time < 0.13)) p.ctx.translate(0, -1)
  // Teal travel cloak, a brass belt and a long wind-blown scarf.
  p.stamp(
    -6,
    -12,
    [
      '..kkkkkkkk..',
      '.kceeeeeedk.',
      'kceeeeaeeddk',
      'kecceeeeeedk',
      'kddeeeeedddk',
      '.khhyyhhhhk.',
      '.keeyyeeedk.',
      'kedeeeededdk',
      'kkkkkkkkkkkk',
    ],
    C,
  )
  p.stamp(
    side ? -11 : -8,
    -12 + (step ? 1 : 0),
    ['.....kkkkkkk', '..kkkaaaarrr', 'kkaaaarrrkkk', 'kraarkkk....', 'kkk.........'],
    C,
  )
  p.stamp(
    -7,
    -20,
    side
      ? [
          '..kkkkkkkkk...',
          '.khbbbbbbbhk..',
          'khbbtbbbbbbhk.',
          'khbbbbbhhbbbk.',
          'khhhhhhhfffhk.',
          'khbbhbbffffkk.',
          'khhhhfffffkfk.',
          '.khbhfsfffkfsk',
          '..khhhfffffffk',
          '...kkkksffffk.',
          '......kkkkkk..',
        ]
      : back
        ? [
            '..kkkkkkkkkk..',
            '.khbbbbbbbbhk.',
            'khbbbbtbbbbbhk',
            'khbbtbbbbtbbhk',
            'khbbbbbbbbbbhk',
            'khhbbbhbbhbbhk',
            'khbhbhhbhhbhhk',
            '.khhhhhhhhhhk.',
            '..khhkhhkhhk..',
            '...kkkkkkkk...',
          ]
        : [
            '..kkkkkkkkkk..',
            '.khbbbbbbbbhk.',
            'khbbtbbbbtbbhk',
            'khbbbhhbbhbbhk',
            'khbhffffhhfbhk',
            'khffffffffffhk',
            'khffkffffkffhk',
            'ksffkffffkffsk',
            '.kffffssffffk.',
            '..kffffffffk..',
            '...kkkkkkkk...',
          ],
    { ...C, b: C.o, t: C.y, h: C.h },
  )
  p.stamp(
    -7,
    -23,
    [
      '....kk...kk...',
      '...kookkkok...',
      '.kkoyoooookkk.',
      'kooyooyooooook',
      'kkooooooohhohk',
      '.khoohhohh.hh.',
      '..khh..hh.....',
    ],
    C,
  )
  if (!back && !s && pose.eyes !== 'open')
    for (const x of side ? [3] : [-3, 2]) {
      p.rect(x, -14, 1, 2, C.f)
      p.rect(x, -13, 2, 1, C.k)
    }
  p.stamp(-5, -11, ['kaaaaaaaak', '.kraayaark', '..krryrkk.', '...kkk....'], C)
  const shieldX = back ? -4 : side ? -6 : 1
  p.stamp(
    shieldX,
    back ? -13 : -10,
    [
      '..kkkkk..',
      '.kyyyytk.',
      'kytmmmmtk',
      'kymnynmtk',
      'kymyyymtk',
      'ktmnynmtk',
      'ktmnnnmtk',
      '.ktmmmtk.',
      '..ktttk..',
      '...kkk...',
    ],
    C,
  )
  if (pose.activity === 'wave' && !s && !back)
    p.stamp(-9, -15, ['.kk.', 'kffk', 'kffk', '.kek', '.kek', '..kk'], C)
  p.ctx.restore()
  if (s && !back) slash(p, s)
}

export function wisp(p: Art, e: Adventure['enemies'][number]) {
  p.oval(0, -1, 7, 2, C.d)
  const rise = Math.round(e.hop * 5)
  p.ctx.translate(0, -rise)
  const c =
    e.hurt > 0 && Math.floor(e.hurt * 30) % 2
      ? { ...C, u: C.w, z: C.w, r: C.y }
      : { ...C, u: e.hp === 2 ? C.r : C.x, z: e.hp === 2 ? C.o : C.X }
  p.stamp(
    -8,
    -13,
    [
      '..kk........kk..',
      '..kykk....kkyk..',
      '..ktyykkkkyytk..',
      '..kkzzzzzzzzkk..',
      '..kzzwwzzzzzuk..',
      '.kzzzzzzzzzzuuk.',
      '.kzukkuuuukkuuk.',
      'kzuukkkkkkkkuuuk',
      'kzuukwykkywkuuuk',
      'kuuukkkkkkkkuuuk',
      'kuuurruuuurruuuk',
      '.kkuuuuuuuuuukk.',
      '..kkkkkkkkkkkk..',
    ],
    c,
  )
}

export function effects(p: Art, game: Adventure) {
  for (const gem of game.drops) {
    const y = gem.y - 11 - Math.abs(Math.sin(gem.age * 5)) * 3
    p.oval(gem.x, gem.y - 1, 4, 1, C.g)
    p.stamp(
      Math.round(gem.x) - 4,
      Math.round(y),
      ['..kkkk..', '.kywwyk.', 'kywwyyok', 'kyyoytok', 'kyooytok', 'kyooytok', '.kyootk.', '..kkkk..'],
      C,
    )
  }
  for (const part of game.particles) {
    if (part.kind === 'leaf') p.stamp(Math.round(part.x), Math.round(part.y), ['.dl', 'lgd', 'gd.'], C)
    else {
      const n = part.age < 0.12 ? 2 : 1
      p.rect(part.x - n, part.y, 2 * n + 1, 1, C.y)
      p.rect(part.x, part.y - n, 1, 2 * n + 1, C.w)
    }
  }
}
