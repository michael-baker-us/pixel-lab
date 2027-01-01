import type { Art } from '../pixel.ts'
import { C } from '../palette.ts'
import { swordPose, type Swing } from '../../combat/sword.ts'
import type { Facing } from '../../world/map.ts'
import type { Pose } from '../../world/residents.ts'
import { slash, shield } from './equipment.ts'

export function boot(p: Art, x: number, y: number) {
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
    p.stamp(side ? -3 : back ? 3 : -7, -8 + step, ['.kkk.', 'keedk', 'kFFSk', 'kSSk.', '.kkk.'], C)
  }
  if (!back) shield(p, side, back, !!action?.extension, block)
  if (pose.activity === 'wave' && !s && !back)
    p.stamp(-9, -15, ['.kk.', 'kFFk', 'kFFk', '.kek', '.kek', '..kk'], C)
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
    'kFFkkeeeekkFFk',
    'kSSkeceeeekSSk',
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

export function head(p: Art, side: boolean, back: boolean, blink: boolean) {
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
    { ...C, b: C.o, t: C.y, f: C.F, s: C.S },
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
      p.rect(x, -14, 1, 2, C.F)
      p.rect(x, -13, 2, 1, C.k)
    }
}
