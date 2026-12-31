import { Art } from './pixel.ts'
import { C } from './palette.ts'
import type { Adventure } from '../adventure.ts'
import { eighth, swordPose, type Swing } from '../sword.ts'
import { vineRoute, type Facing } from '../world.ts'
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
function slash(p: Art, action: Action, s: Swing, range: number) {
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
      const r = extension + range - 9 - 3 * i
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
  p.ctx.scale((range - 8) / 17, (range - 8) / 17)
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

function boot(p: Art, x: number, y: number) {
  p.stamp(x - 2, y - 5, ['kkkk', 'khhk', 'ktbk', 'kbbk', 'kkk.'], C)
}

export function cloakAndHead(p: Art, side: boolean, back: boolean, blink: boolean, raised: boolean) {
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
    -12 + (raised ? 1 : 0),
    ['.....kkkkkkk', '..kkkaaaarrr', 'kkaaaarrrkkk', 'kraarkkk....', 'kkk.........'],
    C,
  )
  head(p, side, back, blink)
  p.stamp(-5, -11, ['kaaaaaaaak', '.kraayaark', '..krryrkk.', '...kkk....'], C)
}

export function ranger(p: Art, pose: Pose, s?: Swing, block = false, range = 25, shadow = true) {
  const action = s && swordPose(s)
  const facing = action?.facing ?? pose.facing
  const side = facing === 'east' || facing === 'west',
    back = facing === 'north'
  const planted = action && s?.kind !== 'charge'
  const walking = !planted && (pose.activity === 'walk' || pose.activity === 'run')
  const step = walking && pose.frame % 4 < 2 ? (pose.frame < 4 ? 1 : -1) : 0
  const lean = action?.lean ?? (block ? -1 : 0)
  if (shadow) p.oval(0, -1, 7, 2, C.d)
  const behind = action && Math.sin(action.angle) < -0.35
  if (s && action && behind) slash(p, action, s, range)
  p.ctx.save()
  if (facing === 'west') p.ctx.scale(-1, 1)
  if (back) shield(p, side, back, !!action?.extension, block)
  for (const d of [-1, 1]) {
    const x = planted ? d * 3 : side ? (step ? step * d * 3 : d) : 2 * d
    const y = planted ? (side ? 0 : Math.sign(lean) * d * (back ? 1 : -1)) : step * d < 0 ? -1 : 0
    boot(p, x, y)
  }
  p.ctx.translate(side ? lean : 0, step ? -1 : side ? 0 : back ? -lean : lean)
  cloakAndHead(p, side, back, !s && pose.eyes !== 'open', !!step)
  if (!s && pose.activity !== 'wave') {
    p.stamp(side ? -3 : back ? 3 : -7, -8 + step, ['.kkk.', 'keedk', 'kffsk', 'kssk.', '.kkk.'], C)
  }
  if (!back) shield(p, side, back, !!action?.extension, block)
  if (pose.activity === 'wave' && !s && !back)
    p.stamp(-9, -15, ['.kk.', 'kffk', 'kffk', '.kek', '.kek', '..kk'], C)
  p.ctx.restore()
  if (s && action && !behind) slash(p, action, s, range)
}

// Boots skid, the guard drops, and the cloak flashes while control is locked.
export function flinch(p: Art, facing: Facing, frame: number, falling = false) {
  const side = facing === 'east' || facing === 'west'
  const back = facing === 'north'
  const flash = !falling && frame % 6 < 3
  const inks = flash ? { ...C, e: C.a, d: C.r, c: C.w } : C
  if (!falling) p.oval(0, -1, 7, 2, C.d)
  if (facing === 'west') p.ctx.scale(-1, 1)
  for (const x of [-6, 2]) p.stamp(x, -5, ['.kkk.', 'khtbk', 'khbbk', 'kbbbk', '.kkk.'], C)
  p.ctx.translate(side ? -1 : 0, frame < 6 ? 0 : 1)
  if (back) shield(p, side, back, true, false)
  p.stamp(-7, -12, [
    '.kk..kkkk..kk.',
    'kffkkeeeekkffk',
    'ksskeceeeekssk',
    '.kkkeeeeeddkk.',
    '...khhyyhhk...',
    '..kdeeyyeedk..',
    '..kdeeeeeedk..',
    '..kkkkkkkkkk..',
  ], inks)
  head(p, side, back, true)
  p.stamp(-5, -11, ['kaaaaaaaak', '.kraayaark', '..krryrkk.'], C)
  if (!back && !falling) shield(p, side, back, true, false)
}

export function wisp(p: Art, e: Adventure['enemies'][number]) {
  p.oval(0, -1, 7, 2, C.d)
  const rise = Math.round(e.hop * 5)
  p.ctx.translate(0, -rise)
  const c =
    e.hurt > 0 && !e.recoil.blocked && Math.round(e.hurt * 60) % 5 < 3
      ? { ...C, u: C.w, z: C.w, r: C.y }
      : { ...C, u: e.swift ? C.e : e.hp === 2 ? C.r : C.x, z: e.swift ? C.c : e.hp === 2 ? C.o : C.X }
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

function head(p: Art, side: boolean, back: boolean, blink: boolean) {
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
  if (!back && blink)
    for (const x of side ? [3] : [-3, 2]) {
      p.rect(x, -14, 1, 2, C.f)
      p.rect(x, -13, 2, 1, C.k)
    }
}

// Each hand holds a rung for eight pixels of travel. Derive the pose from
// position so a pause or a reversal keeps the traveler on the same holds.
export function climbing(p: Art, x: number, y: number) {
  const [, right, left] = vineRoute
  const across = y === right.y && x < right.x && x > left.x
  const phase = (321 - y + (across ? right.x - x : 0)) & 15
  const reach = Math.abs(phase - 8) - 4
  const lift = Math.abs(reach) < 2
  const shift = lift ? 0 : Math.sign(reach)

  for (const d of [-1, 1]) {
    const stretch = reach * d
    const knee = stretch < -1
    const foot = across ? 3 * d - Math.round(reach / 2) : d * (knee ? 4 : 2)
    boot(p, foot, knee ? -1 : 0)

    // Only the cuff and fingers peek out from behind the cloak and hair.
    const handX = (d < 0 ? -9 : 4) + shift
    const handY = across ? -11 - Math.round(stretch / 2) : Math.max(-11 - stretch, 254 - y)
    p.stamp(handX - d, -12, ['.kk.', 'kcek', 'keek', 'keek', 'kddk', '.kk.'], C)
    p.stamp(handX, handY - 1, ['.kk.', 'kffk', 'kfsk', 'kekk', '.kk.'], C)
  }
  p.ctx.translate(0, lift ? -1 : 0)
  cloakAndHead(p, false, true, false, lift)
}

export function swimming(p: Art, pose: Pose, t: number, submerge = 0) {
  const moving = pose.activity !== 'idle'
  const bob = Math.round(Math.sin(t * 5))
  const side = pose.facing === 'west' || pose.facing === 'east'
  const back = pose.facing === 'north'
  const stroke = moving ? (pose.frame * Math.PI) / 4 : 0
  if (pose.facing === 'west') p.ctx.scale(-1, 1)
  const ripple = Math.floor(t * 5) % 2
  p.oval(0, 0, 10, 4, C.n)
  p.oval(0, 0, 9, 3, C.m)
  if (moving) {
    for (const d of [-1, 1]) {
      const y = back ? 5 : -6
      if (side) p.stamp(-15, 2 * d + ripple, ['.ii....cc', '...cccc..'], C)
      else p.stamp(7 * d - 2, y + ripple, ['.cii.', 'c...c'], C)
    }
  }
  p.ctx.save()
  if (submerge) {
    p.ctx.beginPath()
    p.ctx.rect(-16, -24, 32, 27)
    p.ctx.clip()
    p.ctx.translate(0, Math.round(24 * submerge))
  }
  p.ctx.save()
  p.ctx.translate(0, 8 + bob)
  p.stamp(-6, -12, ['.krrrrrrrrk.', 'kaaaaaaaaark', 'kceeeeeeeedk', 'keeeeeeeeedd'], C)
  head(p, side, back, pose.eyes !== 'open')
  p.ctx.restore()
  for (const d of [-1, 1]) {
    const x = side ? Math.round(4 + Math.cos(stroke) * 6) : d * Math.round(9 + Math.sin(stroke) * 2)
    const y = side ? 1 : -2 + Math.round(3 * d * Math.cos(stroke))
    p.stamp(x - 2, y - 2, ['.kkk.', 'kffsk', 'ksssk', 'ciicc'], C)
    if (side) break
  }
  p.ctx.restore()
  if (submerge) {
    const rise = Math.round(8 * Math.sin(Math.PI * submerge))
    for (const d of [-1, 1]) {
      const x = d * Math.round(4 + 8 * submerge)
      p.stamp(x - 1, -rise, ['.i.', 'iwc', '.c.'], C)
    }
  }
  p.stamp(
    -10,
    2,
    ripple
      ? ['ii..cc........cc..ii', '..cc..iiiiiiii..cc..']
      : ['.ccc............ccc.', '....iiicccccciii....'],
    C,
  )
}

// A bowed spar, stitched cloth panels and two trailing pennants. Shift the
// ends of the wing on integer rows so banking keeps the pixel outlines sharp.
export function gliding(p: Art, pose: Pose, bank: number, frame: number, spread: number) {
  const span = Math.round(10 + 12 * spread)
  const side = pose.facing === 'east' || pose.facing === 'west'
  const beat = Math.floor(frame / 6) % 4
  if (pose.facing === 'west') p.ctx.scale(-1, 1)
  boot(p, -4, beat === 0 ? -1 : 0)
  boot(p, 3, beat === 2 ? -1 : 0)
  cloakAndHead(p, side, pose.facing === 'north', pose.eyes !== 'open', true)
  const top = -38 + Number(beat === 1)
  for (const d of [-1, 1]) {
    const end = top + 11 + d * bank
    const tip = (span - 1) * d
    p.line(8 * d, -16, tip, end, C.k)
    p.line(8 * d, -16, 9 * d, top + 4, C.h)
    p.line(5 * d, -9, 8 * d, -15, C.k, 3)
    p.line(5 * d + 1, -9, 8 * d + 1, -15, C.e, 1)
    p.stamp(8 * d - 1, -18, ['.kkk.', 'kffsk', 'ksssk', '.kkk.'], C)
    const tail = end + 6 + ((beat + d + 2) % 3)
    p.line(tip, end, tip + d * 3, tail, C.r, 2)
    p.line(tip, end, tip + d * 3, tail - 2, C.a)
  }
  for (let x = -span; x <= span; x++) {
    const a = Math.round((Math.abs(x) * 22) / span)
    const y = top + Math.round((a * a) / 60 + (x / span) * bank)
    const h = 12 - Math.floor(a / 3)
    p.rect(x, y, 1, h + 1, C.k)
    if (a === 22) continue
    p.rect(x, y + 1, 1, h - 1, a < 8 ? C.e : a < 16 ? C.a : C.o)
    p.rect(x, y + 1, 1, 1, C.w)
    p.rect(x, y + h - 2, 1, 2, C.r)
    p.rect(x, y + h - 2, 1, 1, C.y)
    if (a === 8 || a === 16) p.rect(x, y + 2, 1, h - 3, C.w)
  }
  p.stamp(-5, top + 2, [
    '.....y.....', '....ywy....', '...ywwwy...', '..ywwywwy..', '.ywwyyywwy.',
    '..ywwywwy..', '...ywwwy...', '....ywy....', '.....y.....',
  ], C)
}
