import { feathers, horseshoes, staminaPickupAt, type Point } from '../world/map.ts'

export const checkDuration = 0.6

export function refillStamina(current: number) {
  return Math.min(1, current + 1 / 3)
}

type Timing = { pause: number, exhaustedPause: number, secondsPerUnit: number }

export class Recovery {
  private delay = 0
  private readonly timing: Timing

  constructor(timing: Timing) {
    this.timing = timing
  }

  pauseAfter(exhausted: boolean) {
    this.delay = exhausted ? this.timing.exhaustedPause : this.timing.pause
  }

  // Only the part of a frame after the rest period contributes to recovery.
  advance(seconds: number) {
    const resting = Math.min(this.delay, seconds)
    this.delay -= resting
    return (seconds - resting) / this.timing.secondsPerUnit
  }
}

export class StaminaPickups {
  // A zero timer hides the pickup until landing, leaving the route or dismounting.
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
    return this.take(item)
  }

  collectShoe(position: Point) {
    return this.take(horseshoes.find((shoe) => Math.hypot(position.x - shoe.x, position.y - shoe.y) <= 14))
  }

  private take(item?: Point) {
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
