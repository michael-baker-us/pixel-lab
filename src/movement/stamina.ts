import { feathers, staminaPickupAt, type Point } from '../world/map.ts'

export const checkDuration = 0.6

export function refillStamina(current: number) {
  return Math.min(1, current + 1 / 3)
}

export class StaminaPickups {
  // A zero timer hides the pickup until the player reaches solid ground.
  readonly collected = new Map<Point, number>()
  private pickup: () => void

  constructor(pickup: () => void = () => {}) {
    this.pickup = pickup
  }

  collect(position: Point, glideHeight?: number) {
    // Match the feather to the traveler's chest at the current flight height.
    const item = glideHeight === undefined
      ? staminaPickupAt(position)
      : feathers.find((f) => Math.hypot(position.x - f.x, position.y - glideHeight - 12 - f.y) <= 14)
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
