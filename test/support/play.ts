import type { Adventure } from '../../src/combat/adventure.ts'
import { spawn, type Facing } from '../../src/world/map.ts'

export function play(a: Adventure, frames: number, face: Facing = 'south', p = spawn) {
  for (let i = 0; i < frames; i++) a.advance(1 / 60, p, face)
}
