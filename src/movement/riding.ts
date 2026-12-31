import { Recovery } from './stamina.ts'
import { track, type Point } from '../world/map.ts'

// A burst lasts ten grid steps. The last few strides accept the next tap
// early, so the rider can keep pace without wasting a spur by double-tapping.
const burst = 80
const chainWindow = 28
export const maxSpurs = 3

export class Gallop {
  private readonly recovery = new Recovery({ pause: 0.4, exhaustedPause: 1.2, secondsPerUnit: 1 })
  spurs = maxSpurs
  private remaining = 0
  private requested = false
  private pace = 1

  get active() {
    return this.remaining > 0 || this.requested
  }

  get progress() {
    return Math.min(1, this.remaining / burst)
  }

  get speed() {
    // Accelerate into the first stride and ease out over the last two tiles.
    const target = this.requested ? 2 : 1 + Math.min(1, this.remaining / 16)
    return Math.min(target, this.pace + 0.125)
  }

  get ready() {
    return this.spurs >= 1 && this.remaining <= chainWindow
  }

  spur() {
    if (this.ready) this.requested = true
  }

  brake() {
    this.remaining = 0
    this.pace = 1
    this.requested = false
  }

  tick(moved: boolean, seconds: number) {
    if (!moved) this.brake()
    this.pace = this.speed
    if (this.requested) {
      this.spurs--
      this.recovery.pauseAfter(this.spurs < 1)
      this.remaining += burst
      this.requested = false
    }
    if (this.remaining) this.remaining--
    else this.recover(seconds)
  }

  refill() {
    this.spurs = Math.min(maxSpurs, this.spurs + 1)
    if (this.active) this.recovery.pauseAfter(false)
  }

  recover(seconds: number) {
    if (this.spurs < maxSpurs) this.spurs = Math.min(maxSpurs, this.spurs + this.recovery.advance(seconds))
  }
}

// While coasting, follow the tangent of the oval in either direction. A small
// inward correction keeps the horse on the dirt without pulling it across grass.
export function followTrack(pos: Point, aim: Point): Point {
  const x = pos.x - Math.max(track.left, Math.min(track.right, pos.x))
  const y = pos.y - track.y
  const radius = Math.hypot(x, y)
  const offset = track.radius - radius
  const cross = x * aim.y - y * aim.x
  if (Math.abs(offset) > 16 || Math.abs(cross) < radius * 0.5) return aim
  const sign = Math.sign(cross)
  return {
    x: (x * offset / 24 - sign * y) / radius,
    y: (y * offset / 24 + sign * x) / radius,
  }
}
