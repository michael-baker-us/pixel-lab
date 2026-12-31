import { staminaPickupAt, type Point } from './world.ts'

export const checkDuration = 0.6

export class StaminaPickups {
  // A zero timer hides the pickup until the player reaches solid ground.
  readonly collected = new Map<Point, number>()
  private pickup: () => void

  constructor(pickup: () => void = () => {}) {
    this.pickup = pickup
  }

  collect(position: Point) {
    const item = staminaPickupAt(position)
    if (!item || this.collected.has(item)) return false
    this.collected.set(item, checkDuration)
    this.pickup()
    return true
  }

  advance(dt: number) {
    for (const [item, remaining] of this.collected)
      if (remaining > 0) this.collected.set(item, Math.max(0, remaining - dt))
  }
}
