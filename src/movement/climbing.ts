import {
  climbRoutes,
  vineRoute,
  directions,
  outdoorActivity,
  tile,
  type Facing,
  type Occupant,
  type Point,
} from '../world/map.ts'

// A held direction takes over at a bend. Turning up to half a tile early
// guides the climber to the corner before switching axes.
export function climbStep(p: Point, inputs: Facing[]) {
  for (const face of inputs) {
    const { x, y } = directions[face]
    for (const route of climbRoutes) {
      for (let i = 1; i < route.length; i++) {
        const a = route[i - 1]
        const b = route[i]
        if (x && a.y === b.y && p.x >= b.x && p.x <= a.x) {
          const distance = Math.abs((x > 0 ? a.x : b.x) - p.x)
          if (!distance) continue
          if (p.y === a.y) return { face, distance }
          if (Math.abs(p.y - a.y) <= tile / 2)
            return { face: p.y > a.y ? 'north' : 'south', distance: Math.abs(p.y - a.y) } as const
        }
        if (y && a.x === b.x && p.y >= b.y && p.y <= a.y) {
          const distance = Math.abs((y > 0 ? a.y : b.y) - p.y)
          if (!distance) continue
          if (p.x === a.x) return { face, distance }
          if (Math.abs(p.x - a.x) <= tile / 2)
            return { face: p.x > a.x ? 'west' : 'east', distance: Math.abs(p.x - a.x) } as const
        }
      }
    }
  }
}

function approach(n: number, goal: number, by: number) {
  return n + Math.sign(goal - n) * Math.min(by, Math.abs(goal - n))
}

// An undefined result leaves the step to ground physics.
export function climb(position: Point, inputs: Facing[], speed: number, winded: boolean, actors: Occupant[]) {
  let { x, y } = position
  let facing: Facing | undefined
  if (outdoorActivity(position) === 'climb') {
    const step = climbStep(position, inputs)
    if (!step) return { position, facing }
    facing = step.face
    const aim = directions[facing]
    speed = Math.min(speed, step.distance)
    x += aim.x * speed
    y += aim.y * speed
  } else {
    const bottom = y >= 331 && inputs.includes('north')
    const top = y <= 261 && inputs.includes('south')
    if (!bottom && !top) return
    const entry = climbRoutes
      .map((path) => bottom ? path[0] : path.at(-1)!)
      .find((p) => Math.abs(p.x - x) <= 11)
    if (!entry) return
    if (winded && vineRoute.includes(entry)) return { position, facing }
    x = approach(x, entry.x, speed * 1.5)
    y = approach(y, x === entry.x ? (bottom ? 320 : 272) : (bottom ? 331 : 261), speed)
  }
  const blocked = actors.some((p) => Math.abs(p.x - x) < 12 && Math.abs(p.y - y) < 9)
  return { position: blocked ? position : { x, y }, facing }
}
