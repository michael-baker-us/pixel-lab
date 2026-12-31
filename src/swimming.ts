import { swimRingAt, type Point } from './world.ts'

export const checkDuration = 0.6

export class SwimRings {
  // A zero timer hides the ring but keeps it spent until the swimmer reaches shore.
  readonly collected = new Map<Point, number>()
  private pickup: () => void

  constructor(pickup: () => void = () => {}) {
    this.pickup = pickup
  }

  collect(position: Point) {
    const ring = swimRingAt(position)
    if (!ring || this.collected.has(ring)) return false
    this.collected.set(ring, checkDuration)
    this.pickup()
    return true
  }

  advance(dt: number) {
    for (const [ring, remaining] of this.collected)
      if (remaining > 0) this.collected.set(ring, Math.max(0, remaining - dt))
  }
}
