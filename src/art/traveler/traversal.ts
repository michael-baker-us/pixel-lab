import type { Art } from '../pixel.ts'
import { C } from '../palette.ts'
import { vineRoute } from '../../world/map.ts'
import type { Pose } from '../../world/residents.ts'
import { boot, head, cloakAndHead } from './body.ts'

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
