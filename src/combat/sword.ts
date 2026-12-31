import type { Facing } from '../world/map.ts'

export type Swing = {
  kind: 'slash' | 'charge' | 'spin'
  time: number
  heading: number
  facing: Facing
}

export const slashDuration = 15 / 60
export const chargeDuration = 24 / 60
export const spinDuration = 21 / 60
export const eighth = Math.PI / 4
export const reach = 25

// Poses are authored in 60 Hz ticks. A full extension lasts longer than the
// passing diagonals. The hit sweep follows the very same angles as the blade.
export function swordPose(s: Swing) {
  const t = Math.floor(s.time * 60 + 1e-7)
  let turn = 0,
    extension = 0,
    lean = 0,
    trail = 0
  const side = s.facing === 'east' ? -1 : 1
  if (s.kind === 'spin') {
    turn = Math.min(8, Math.floor(t / 2))
    extension = t < 17 ? 8 : t < 19 ? 5 : 0
    lean = 1
    trail = t > 0 && t < 18 ? -2 : 0
  } else if (s.kind === 'charge') {
    extension = 6
  } else if (t < 2) {
    turn = 2 * side
    extension = 4
    lean = -1
  } else if (t < 4) {
    turn = side
    extension = 7
    lean = 1
    trail = side
  } else if (t < 7) {
    extension = 8
    lean = 2
    trail = t < 6 ? side * 1.5 : side * 0.65
  } else if (t < 10) {
    turn = -side
    extension = 7
    lean = 1
    trail = t < 9 ? side : 0
  } else if (t < 12) {
    turn = -side
    extension = 4
  }
  const angle = s.heading + turn * eighth
  const facing: Facing =
    s.kind === 'spin'
      ? (['east', 'south', 'west', 'north'] as const)[(Math.round(angle / (2 * eighth)) + 4) % 4]
      : s.facing
  return {
    angle,
    extension,
    lean,
    trail,
    facing,
    charged: s.kind === 'charge' && s.time >= chargeDuration - 1e-8,
  }
}
