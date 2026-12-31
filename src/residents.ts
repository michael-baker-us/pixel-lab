import { at, tile, type Facing, type Point } from './world.ts'

export const people = [
  { ...at(-2, 2), style: 1 },
  { ...at(3, -1), style: 2 },
  { ...at(13, 4), style: 3 },
  { ...at(-8, -4), style: 4 },
  { ...at(-4, 9), style: 5 },
]
export const pets = [
  [-32, -16],
  [160, -16],
  [-192, 48],
  [32, -144],
]
export const homes = [...people, ...pets.map(([x, y]) => ({ x, y, style: 6 }))]

export type Activity = 'idle' | 'walk' | 'run' | 'wave' | 'tend' | 'hop' | 'sniff'
export type Expression = 'open' | 'blink' | 'happy'
export type Pose = {
  facing: Facing
  activity: Activity
  frame: number
  eyes: Expression
  glance: number
}
type Stop = [dx: number, dy: number, seconds: number, look: Facing]
// Consecutive stops are one tile apart. A zero wait means keep walking.
const routines: { seconds: number; stops: Stop[] }[] = [
  {
    seconds: 0.66,
    stops: [
      [0, 0, 3, 'west'],
      [0, 1, 0, 'south'],
      [-1, 1, 3, 'west'],
      [-2, 1, 2, 'south'],
      [-1, 1, 0, 'east'],
      [0, 1, 0, 'east'],
    ],
  },
  {
    seconds: 0.62,
    stops: [
      [0, 0, 3, 'south'],
      [-1, 0, 2.6, 'south'],
    ],
  },
  {
    seconds: 0.88,
    stops: [
      [0, 0, 3, 'south'],
      [0, 1, 0, 'south'],
      [-1, 1, 3, 'west'],
      [0, 1, 0, 'east'],
    ],
  },
  {
    seconds: 0.56,
    stops: [
      [0, 0, 2, 'east'],
      [0, -1, 2, 'south'],
      [1, -1, 2, 'west'],
      [1, 0, 0, 'south'],
    ],
  },
  {
    seconds: 0.43,
    stops: [
      [0, 0, 1.4, 'south'],
      [-1, 0, 0, 'west'],
      [-2, 0, 1, 'west'],
      [-1, 0, 0, 'east'],
    ],
  },
  {
    seconds: 0.56,
    stops: [
      [0, 0, 1.7, 'south'],
      [1, 0, 2.2, 'south'],
    ],
  },
  {
    seconds: 0.6,
    stops: [
      [0, 0, 2, 'south'],
      [-1, 0, 2, 'west'],
    ],
  },
  {
    seconds: 0.52,
    stops: [
      [0, 0, 1.6, 'east'],
      [1, 0, 2, 'south'],
    ],
  },
  {
    seconds: 0.64,
    stops: [
      [0, 0, 2.4, 'south'],
      [-1, 0, 2, 'east'],
    ],
  },
]

export function direction(dx: number, dy: number): Facing {
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'east' : 'west') : dy > 0 ? 'south' : 'north'
}
export function createResidents() {
  return homes.map((home, i) => ({
    ...home,
    stop: 0,
    elapsed: 0,
    near: false,
    greeting: 0,
    destination: undefined as Point | undefined,
    pose: idlePose(routines[i].stops[0][3], 0, i),
  }))
}
export type Resident = ReturnType<typeof createResidents>[number]

export function idlePose(facing: Facing, t: number, id: number): Pose {
  const beat = t * (1 + id * 0.037) + id * 1.63
  const blink = beat % 3.73 > 3.59 || (beat % 11.19 > 10.8 && beat % 11.19 < 10.91)
  const gaze = beat % 8.6
  return {
    facing,
    activity: 'idle',
    frame: Math.floor(beat * 2.6) % 8,
    eyes: blink ? 'blink' : 'open',
    glance: gaze > 6.7 ? -1 : gaze > 3.4 && gaze < 4.6 ? 1 : 0,
  }
}

function wave(pose: Pose, seconds: number) {
  pose.activity = 'wave'
  pose.frame = Math.min(7, Math.floor(seconds * 6))
  pose.eyes = seconds > 0.2 && seconds < 0.98 ? 'happy' : 'open'
  pose.glance = 0
}

// Routines pause on approach. A wider exit radius prevents repeated greetings at the boundary.
export function updateResidents(
  residents: Resident[],
  player: Point,
  dt: number,
  t: number,
  reserved?: Point,
) {
  residents.forEach((actor, i) => {
    const pet = actor.style === 6
    const dx = player.x - actor.x,
      dy = player.y - actor.y
    const dist = Math.hypot(dx, dy)
    const range = pet ? 18 : 26
    const pose = idlePose(actor.pose.facing, t, i + 1)
    if (!actor.near && dist < range && !actor.destination) {
      actor.near = true
      actor.greeting = 0
    }
    if (dist > range + 7) actor.near = false
    if (actor.near) {
      actor.greeting += dt
      pose.facing = direction(dx, dy)
      pose.glance = 0
      if (pet) {
        if (actor.greeting < 0.72) {
          pose.activity = 'hop'
          pose.frame = Math.floor((actor.greeting / 0.36) * 8) % 8
        } else pose.activity = 'sniff'
        if (actor.greeting < 1.5) pose.eyes = 'happy'
      } else if (actor.greeting < 1.35) wave(pose, actor.greeting)
      actor.pose = pose
      return
    }

    const { stops, seconds } = routines[i]
    const [, , wait, look] = stops[actor.stop]
    actor.elapsed += dt
    if (actor.elapsed <= wait) {
      pose.facing = look
      if (pet) {
        if (actor.elapsed < wait * 0.55) pose.activity = 'sniff'
      } else if (actor.elapsed > 0.22 && actor.elapsed < wait - 0.18) {
        pose.activity = 'tend'
        pose.frame = Math.floor((actor.elapsed - 0.22) * 5) % 8
        if (actor.style === 2 && pose.frame > 2 && pose.frame < 7) pose.eyes = 'happy'
      }
    } else {
      const next = (actor.stop + 1) % stops.length
      const [ox, oy] = stops[next]
      const x = homes[i].x + ox * tile,
        y = homes[i].y + oy * tile
      if (
        !actor.destination &&
        ((reserved?.x === x && reserved.y === y) || Math.hypot(player.x - x, player.y - y) < tile)
      ) {
        actor.elapsed = wait
        return
      }
      actor.destination = { x, y }
      const [sx, sy] = stops[actor.stop]
      const u = Math.min(1, (actor.elapsed - wait) / seconds)
      pose.facing = direction(ox - sx, oy - sy)
      pose.activity = pet ? 'hop' : 'walk'
      pose.glance = 0
      pose.frame = Math.min(7, Math.floor(u * 8))
      actor.x = homes[i].x + (sx + (ox - sx) * u) * tile
      actor.y = homes[i].y + (sy + (oy - sy) * u) * tile
      if (u === 1) {
        actor.stop = next
        actor.elapsed = 0
        actor.destination = undefined
      }
    }
    actor.pose = pose
  })
}

export function travelerPose(
  facing: Facing,
  t: number,
  stride: number,
  walking: boolean,
  running: boolean,
  residents: Resident[] = [],
) {
  const pose = idlePose(facing, t, 0)
  if (walking) {
    pose.activity = running ? 'run' : 'walk'
    pose.frame = Math.floor(stride) % 8
    pose.glance = 0
  } else {
    const friend = residents.find(
      (a) => a.near && a.style !== 6 && a.greeting > 0.38 && a.greeting < 1.68,
    )
    if (friend) {
      const opposite = { west: 'east', east: 'west', north: 'south', south: 'north' } as const
      if (facing === opposite[friend.pose.facing]) wave(pose, friend.greeting - 0.38)
    }
  }
  return pose
}
