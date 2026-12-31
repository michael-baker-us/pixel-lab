import type { Art } from '../pixel.ts'
import { C } from '../palette.ts'
import { eighth, type swordPose, type Swing } from '../../combat/sword.ts'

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
export function shield(p: Art, side: boolean, back: boolean, lowered: boolean, block: boolean) {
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
export function slash(p: Art, action: Action, s: Swing, range: number) {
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
