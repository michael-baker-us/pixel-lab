import { directions, outdoorActivity, terrain, type Facing, type Point } from '../world/map.ts'
import { climbStep } from './climbing.ts'

export type Mode = 'four' | 'free' | 'grid'
export function startingMode(search: string): Mode {
  const mode = new URLSearchParams(search).get('mode')
  return mode === 'four' || mode === 'grid' ? mode : 'free'
}

export class Steering {
  private slide = 0
  private held = new Map<string, Facing>()
  private pending?: Facing

  press(key: string, dir: Facing) {
    if (this.held.get(key) === dir) return
    this.held.delete(key)
    this.held.set(key, dir)
    // Keep a short tap for the next crossing, with only one turn queued.
    this.pending = dir
  }
  release(key: string) {
    this.held.delete(key)
  }
  clear() {
    this.held.clear()
    this.pending = undefined
  }

  cancelTurn() {
    this.pending = undefined
  }

  stopSlide() {
    this.slide = 0
  }

  directions() {
    return this.held.values()
  }

  // Grid walk consumes one turn at a tile boundary. Pixel modes read every tick.
  next(position: Point, facing: Facing, grid: boolean) {
    const held = Array.from(this.held.values())
    let face = held.at(-1) ?? this.pending
    this.pending = undefined
    if (grid && face && outdoorActivity(position) === 'climb')
      face = climbStep(position, held.length ? held.reverse() : [face])?.face
    if (terrain(position) !== 'ice') this.slide = 0
    else if (face) this.slide = grid ? 1 : 14
    else if (this.slide > 0) {
      this.slide = grid ? 0 : this.slide - 1
      face = facing
    }
    return { face, held }
  }
}

export function aimFor(face: Facing, held: Facing[], mode: Mode) {
  let { x, y } = directions[face]
  if (mode === 'free')
    for (const dir of held) {
      x = directions[dir].x || x
      y = directions[dir].y || y
    }
  return { x, y }
}
