import {
  cliffBase,
  directions,
  gliderCliff,
  gliderField,
  landingPads,
  overCliff,
  onSummit,
  updraft,
  type Facing,
  type Point,
} from '../world/map.ts'

export function takeoffEdge(position: Point, aim: Point): Facing | undefined {
  if (!onSummit(position)) return
  const { x, y } = position
  const { north, east, south, west, stairs } = gliderCliff
  if (aim.x > 0 && x >= east) return 'east'
  if (aim.x < 0 && x <= west) return 'west'
  if (aim.y < 0 && y <= north) return 'north'
  if (aim.y > 0 && y >= south && Math.abs(x - stairs) > 4) return 'south'
}

// Altitude is separate from the ground position. The shadow is the landing point.
export class Flight {
  height = gliderCliff.height
  frame = 0
  open = false
  spread = 0
  rising = false
  private speed: Point
  private descent = 0
  private readonly edge: Facing

  constructor(edge: Facing, aim: Point) {
    this.edge = edge
    const scale = 1.3 / Math.hypot(aim.x, aim.y)
    this.speed = { x: aim.x * scale, y: aim.y * scale }
  }

  get hardLanding() {
    return this.descent > 1.3
  }

  // Stepping off the cliff carries the traveler forward into free fall.
  // Opening the sail arrests the fall, without restoring any lost height.
  step(p: Point, held: Iterable<Facing>) {
    this.frame++
    this.rising = false
    this.spread = this.open ? Math.min(1, this.spread + 1 / 6) : 0
    if (this.open) {
      let dx = 0,
        dy = 0
      for (const face of held) {
        dx = directions[face].x || dx
        dy = directions[face].y || dy
      }
      if (dx || dy) {
        const scale = 1.3 / Math.hypot(dx, dy)
        this.speed.x += (dx * scale - this.speed.x) * 0.18
        this.speed.y += (dy * scale - this.speed.y) * 0.18
      }
      this.rising = Math.hypot(p.x - updraft.x, p.y - updraft.y) <= 24
      this.descent = this.rising ? -0.49 : 0.245
    } else {
      this.descent += 0.035
    }
    const next = {
      x: Math.max(-gliderField.halfWidth, Math.min(gliderField.halfWidth, p.x + this.speed.x)),
      y: Math.max(gliderField.top, Math.min(gliderField.bottom, p.y + this.speed.y)),
    }
    // Let the open wing settle at the field boundary. Steering away
    // resumes normal gliding as soon as the traveler moves again.
    if (this.open && next.x === p.x && next.y === p.y)
      this.descent = Math.min(1.1, 0.25 + this.height * 0.12)
    if (overCliff(p.x, p.y)) {
      // Clear the rock before a sharp reversal. Northbound travel also
      // crosses the projected height of the cliff in this overhead view.
      const normal = directions[this.edge]
      const axis = normal.x ? 'x' : 'y'
      const sign = normal[axis]
      const rate = this.edge === 'north' ? 1.8 : 1.3
      const limit = Math.min(sign * cliffBase[this.edge], sign * p[axis] + rate)
      next[axis] = sign * Math.max(limit, sign * next[axis])
    } else if (overCliff(next.x, next.y)) {
      // Slide along the face when steering back from the meadow.
      if (p.x <= cliffBase.west || p.x >= cliffBase.east) next.x = p.x
      else next.y = p.y
    }
    p.x = next.x
    p.y = next.y
    this.height = Math.min(80, Math.max(0, this.height - this.descent))
  }
}

export function landingResult(p: Point) {
  for (const pad of landingPads) {
    const distance = Math.hypot(p.x - pad.x, p.y - pad.y)
    if (distance <= 22) return pad.name + (distance <= 8 ? ' · Bullseye!' : ' · On target!')
  }
  return 'Landed outside the rings'
}
