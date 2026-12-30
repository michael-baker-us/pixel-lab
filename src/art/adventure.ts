import { Art } from './pixel.ts'
import { C } from './palette.ts'
import type { Adventure } from '../adventure.ts'
import { eighth, swordPose, type Swing } from '../sword.ts'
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

const shieldFace = [
  '.kkkkkkkkk.',
  'kyyyyyyyytk',
  'kycmmmmmmtk',
  'kymnnynnmtk',
  'kymnyyynmtk',
  'ktmyywyymtk',
  'ktmnyyynmtk',
  '.ktmnynmtk.',
  '.ktmmnmmtk.',
  '..ktttttk..',
  '....ktk....',
  '.....k.....',
]
const shieldEdge = [
  '.kkk.',
  'kyymk',
  'ktymk',
  'ktymk',
  'ktynk',
  'ktymk',
  'ktymk',
  'kttnk',
  '.ktk.',
  '..k..',
]
function shield(p: Art, side: boolean, back: boolean, lowered: boolean, block: boolean) {
  const rim = block ? { ...C, y: C.w, t: C.y, m: C.c } : C
  if (back) {
    p.stamp(-9, lowered ? -8 : -12, shieldEdge, rim)
  } else if (side) {
    if (lowered) p.stamp(-8, -9, shieldEdge, rim)
    else p.stamp(block ? 6 : 4, -11, shieldEdge, rim)
  } else if (lowered) {
    p.stamp(5, -8, shieldEdge, rim)
  } else p.stamp(-3, block ? -12 : -11, shieldFace, rim)
}

// Hand-drawn straight and diagonal blades. Only quarter-turns are used to
// keep the pixel edges intact. The local origin is the traveler's fist.
function blade(p: Art, angle: number, lit: boolean) {
  const dir = Math.round(angle / eighth)
  p.ctx.save()
  p.ctx.rotate((Math.floor(dir / 2) * Math.PI) / 2)
  const steel = lit ? { ...C, c: C.y, i: C.w } : C
  if (dir % 2 === 0) {
    p.stamp(
      -3,
      -4,
      [
        '.....kk..............',
        '.....kyk.............',
        '.....kykkkkkkkkkkk...',
        'kkk..ktkwwwwwwwwwwkk.',
        'kykhhkymiiiiiiiiiiiwk',
        'kkk..ktkcccccccccckk.',
        '.....kykkkkkkkkkkk...',
        '.....kyk.............',
        '.....kk..............',
      ],
      steel,
    )
  } else {
    p.stamp(
      -3,
      -3,
      [
        '.kk....kk.......',
        'kykk..kyk.......',
        '.khkkkyk........',
        '..khkykk........',
        '...kykwwk.......',
        '..kykkciwk......',
        '.kyk.kcciwk.....',
        'kkk...kcciwk....',
        '.......kcciwk...',
        '........kcciwk..',
        '.........kcciwk.',
        '..........kcciwk',
        '...........kccik',
        '............kkwk',
        '..............kk',
      ],
      steel,
    )
  }
  p.ctx.restore()
  p.stamp(-2, -2, ['.kkk.', 'kffsk', 'kffsk', '.khk.'], C)
}

type Action = ReturnType<typeof swordPose>
function slash(p: Art, action: Action, s: Swing) {
  const { angle, extension, trail, charged } = action
  if (!extension) return
  const cos = Math.cos(angle),
    sin = Math.sin(angle)
  // Lift the weapon beside the head for upward cuts. Project the wrist farther
  // across the body on the forward stroke so the blade stays in the hand.
  const shoulder = action.facing === 'west' ? -1 : 1
  const lift = action.facing === 'north' ? 5 : 0
  const offset = (a: number) => {
    const rise = Math.max(0, -Math.sin(a))
    // Let the return stroke cross the left shoulder instead of disappearing under the hair.
    if (action.facing === 'north') return Math.round(rise * (6 + Math.min(0, Math.cos(a)) * 12))
    return Math.round(rise * shoulder * 8)
  }
  const x = Math.round(cos * extension) + offset(angle)
  const y = -7 + Math.round(sin * (extension + lift))
  const lit = charged && Math.floor(s.time * 12) % 2 === 0
  if (trail) {
    for (let i = 0; i < 1; i += 0.022) {
      const a = angle + trail * eighth * i
      const r = extension + 16 - 3 * i
      const h = -7 + Math.round(Math.sin(a) * lift)
      const arcX = Math.round(Math.cos(a) * r) + offset(a)
      const arcY = h + Math.round(Math.sin(a) * r)
      p.rect(arcX, arcY, i < 0.45 ? 2 : 1, i < 0.65 ? 2 : 1, i < 0.6 ? C.w : C.i)
      if (i > 0.17 && i < 0.76) p.rect(arcX - 3 * Math.cos(a), arcY - 3 * Math.sin(a), 1, 1, C.c)
    }
  }
  const armX = Math.abs(x) > 3 ? Math.sign(x) * 4 : action.facing === 'south' ? -3 : 3
  const armY = action.facing === 'south' ? -6 : -8
  p.line(armX - 2, armY - 2, x - 2, y - 2, C.k, 5)
  p.line(armX - 1, armY - 1, x - 1, y - 1, C.e, 3)
  p.ctx.save()
  p.ctx.translate(x, y)
  blade(p, angle, lit)
  if (charged) {
    const r = lit ? 3 : 1
    const u = Math.round(cos * 17),
      v = Math.round(sin * 17)
    p.rect(u - r, v, r * 2 + 1, 1, C.y)
    p.rect(u, v - r, 1, r * 2 + 1, C.w)
  }
  p.ctx.restore()
}

export function ranger(p: Art, pose: Pose, s?: Swing, block = false) {
  const action = s && swordPose(s)
  const facing = action?.facing ?? pose.facing
  const side = facing === 'east' || facing === 'west',
    back = facing === 'north'
  const planted = action && s?.kind !== 'charge'
  const walking = !planted && (pose.activity === 'walk' || pose.activity === 'run')
  const step = walking && pose.frame % 4 < 2 ? (pose.frame < 4 ? 1 : -1) : 0
  const lean = action?.lean ?? (block ? -1 : 0)
  p.oval(0, -1, 7, 2, C.d)
  const behind = action && Math.sin(action.angle) < -0.35
  if (s && action && behind) slash(p, action, s)
  p.ctx.save()
  if (facing === 'west') p.ctx.scale(-1, 1)
  if (back) shield(p, side, back, !!action?.extension, block)
  for (const d of [-1, 1]) {
    const x = planted ? d * 3 : side ? (step ? step * d * 3 : d) : 2 * d
    const y = planted ? (side ? 0 : Math.sign(lean) * d * (back ? 1 : -1)) : step * d < 0 ? -1 : 0
    p.stamp(x - 2, y - 5, ['kkkk', 'khhk', 'ktbk', 'kbbk', 'kkk.'], C)
  }
  p.ctx.translate(side ? lean : 0, step ? -1 : side ? 0 : back ? -lean : lean)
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
  if (!s && pose.activity !== 'wave') {
    p.stamp(side ? -3 : back ? 3 : -7, -8 + step, ['.kkk.', 'keedk', 'kffsk', 'kssk.', '.kkk.'], C)
  }
  if (!back) shield(p, side, back, !!action?.extension, block)
  if (pose.activity === 'wave' && !s && !back)
    p.stamp(-9, -15, ['.kk.', 'kffk', 'kffk', '.kek', '.kek', '..kk'], C)
  p.ctx.restore()
  if (s && action && !behind) slash(p, action, s)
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
