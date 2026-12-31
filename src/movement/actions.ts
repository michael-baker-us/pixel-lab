import {
  directions,
  openGround,
  outdoorActivity,
  ledge,
  tile,
  type Facing,
  type Occupant,
  type Point,
} from '../world/map.ts'
import { toTile, toWorld } from './collision.ts'
import type { Mode } from './steering.ts'

export const actionFrames = { roll: 15, jump: 23, recoil: 16, fall: 22, rescue: 30 }
export type Action = { kind: keyof typeof actionFrames; frame: number; from: Point; to: Point; travelFrames?: number }

// Sweep the boots one pixel at a time so fast actions cannot cross walls or props.
function trace(from: Point, mode: Mode, target: Point, actors: Occupant[], kind: keyof typeof actionFrames) {
  const dx = target.x - from.x,
    dy = target.y - from.y
  const steps = Math.ceil(Math.hypot(dx, dy))
  let to = from
  for (let i = 1; i <= steps; i++) {
    const p = { x: from.x + (dx * i) / steps, y: from.y + (dy * i) / steps }
    if (outdoorActivity(p)) break
    let valid = true
    for (const x of [p.x - 3.99, p.x + 3.99])
      for (const y of [p.y - 2.99, p.y + 2.99]) {
        const col = Math.round(x / tile) * tile,
          row = Math.round(y / tile) * tile
        if (!openGround(col, row) && !(kind === 'jump' && dy && ledge(col, row) && i < steps)) valid = false
      }
    if (!valid || actors.some((a) => Math.abs(a.x - p.x) < 12 && Math.abs(a.y - p.y) < 9)) break
    if (mode !== 'grid' || kind === 'recoil' || i % tile === 0) to = p
  }
  return to
}

export function recoil(from: Point, mode: Mode, push: Point, actors: Occupant[]): Action {
  let to = trace(from, mode, { x: from.x + push.x, y: from.y + push.y }, actors, 'recoil')
  if (mode === 'grid') {
    // Interrupt a partial step, but only land on a reachable tile center.
    const cell = toWorld(toTile(to))
    const end = trace(from, mode, cell, actors, 'recoil')
    to = end.x === cell.x && end.y === cell.y ? cell : toWorld(toTile(from))
  }
  // A wall cuts the slide short without reducing the speed before contact.
  const fraction = Math.hypot(to.x - from.x, to.y - from.y) / (Math.hypot(push.x, push.y) || 1)
  const travelFrames = Math.max(1, Math.min(1, fraction) * actionFrames.recoil)
  return { kind: 'recoil', frame: 0, from, to, travelFrames }
}

export function maneuver(
  from: Point, mode: Mode, kind: 'jump' | 'roll', facing: Facing, aim: Point, actors: Occupant[],
): Action | undefined {
  const jump = kind === 'jump'
  const vector = jump ? directions[facing] : aim
  const length = Math.hypot(vector.x, vector.y)
  const dx = vector.x / length,
    dy = vector.y / length
  const to = trace(from, mode, { x: from.x + dx * 32, y: from.y + dy * 32 }, actors, kind)
  if (jump && Math.hypot(to.x - from.x, to.y - from.y) < 32) return
  return { kind, frame: 0, from, to }
}
