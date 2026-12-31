import { expect, test } from 'vitest'
import { Adventure } from '../../src/combat/adventure.ts'
import {
  at,
  fieldEdge,
  obstacles,
  directions,
  stations,
  vineRoute,
  vineBerry,
  ladderX,
  cliffRoute,
} from '../../src/world/map.ts'
import { swordPose } from '../../src/combat/sword.ts'

test('signs, switches, gate and guide give context-sensitive help', () => {
  const field = new Adventure().practice
  const use = (x: number, y: number) => {
    field.use(at(x, y), 'north', directions.north)
    return field.message
  }
  expect(use(-16, -19)).toContain('northeast')
  expect(use(-11, -22)).toContain('Locked')
  expect(use(-7, -21)).toContain('opened')
  expect(use(-11, -22)).toContain('clear')
  expect(use(-7, -21)).toContain('closed')
  expect(use(-12, -20)).toContain('switch')
  expect(use(-12, -20)).toContain('chest')
  expect(use(-7, -18)).toContain('object')
  expect(use(-11, -7)).toContain('crate')
})

test('a blocked push keeps the crate in place and both pressure plates can be solved', () => {
  const field = new Adventure().practice
  const block = field.props.find((o) => o.kind === 'block')!
  field.use(at(-11, -9), 'north', directions.north)
  field.use(at(-11, -10), 'north', directions.north)
  for (let y = -8; y >= -9; y--) field.use(at(-16, y), 'north', directions.north)
  expect(field.message).toBe('Both plates pressed!')
  field.use(at(-11, -11), 'north', directions.north)
  field.use(at(-11, -12), 'north', directions.north)
  expect(field.message).toContain('Blocked')
  expect(block.y).toBe(-208)
  field.reset()
  field.use(at(-12, -10), 'east', directions.east)
  expect(field.props.find((o) => o.kind === 'block')!.x).toBe(stations[7].x + 16)
})

test('pots shatter once, scenery stays intact, repeated item inputs respect cooldowns', () => {
  const a = new Adventure()
  const field = a.practice
  const pot = field.props.find((p) => p.kind === 'pot')!
  const chest = field.props.find((p) => p.kind === 'chest')!
  field.hit(pot, stations[7])
  field.hit(pot, stations[7])
  field.hit(chest, stations[7])
  expect(field.shards).toHaveLength(1)
  expect(field.solid).not.toContain(pot)
  expect(chest.active).toBe(false)
  field.item = 1
  const p = { x: fieldEdge, y: stations[10].y }
  for (let i = 0; i < 2; i++) field.use(p, 'east', directions.east)
  expect(field.shots).toHaveLength(1)
  for (let i = 0; i < 10; i++) a.advance(1 / 60, p, 'east')
  expect(field.shots[0].dx).toBe(0)
  expect(field.shots[0].x).toBeLessThan(fieldEdge + 8)
})

test('route hints describe both vine turns, the ladder and summit', () => {
  const field = new Adventure().practice
  expect(field.status({ x: ladderX, y: 280 })).toContain('Ladder')
  expect(field.status(vineRoute[1])).toContain('Left or down')
  expect(field.status(vineRoute[2])).toContain('Up or right')
  expect(field.status(vineBerry)).toContain('Left or right')
  expect(field.status(at(-8, 18))).toContain('Up or down')
  expect(field.status(vineRoute[3])).toContain('Summit')
  expect(cliffRoute(ladderX, 260)).toBeUndefined()
})

test('residents block an approaching wisp and a sheathed blade has no trail', () => {
  const a = new Adventure()
  const wisp = a.enemies[0]
  const player = { x: wisp.x + 17, y: wisp.y }
  for (let i = 0; i < 10; i++) a.advance(1 / 60, player, 'east', directions.east, [wisp.home])
  expect(wisp.x).toBe(wisp.home.x)
  const pose = swordPose({ facing: 'north', heading: -Math.PI / 2, time: 14 / 60, kind: 'slash' })
  expect(pose.extension).toBe(0)
  expect(pose.trail).toBe(0)
})

test('a returning boomerang reverses at the boundary and bolts stop outside the range', () => {
  const a = new Adventure()
  const field = a.practice
  field.item = 2
  const p = { x: fieldEdge, y: stations[10].y }
  field.use(p, 'east', directions.east)
  for (let i = 0; i < 5; i++) a.advance(1 / 60, p, 'east')
  expect(field.shots[0].dx).toBeLessThan(0)
  a.reset()
  for (let i = 0; i < 50; i++) a.advance(1 / 60, stations[5], 'east')
  expect(field.shots[0].kind).toBe('Bolt')
  a.advance(1 / 60, stations[0], 'east')
  expect(field.shots).toHaveLength(0)
})

test('a thrown pot breaks on a target, and a gate never closes on the traveler', () => {
  const a = new Adventure()
  const field = a.practice
  field.held = true
  field.use(stations[10], 'east', directions.east)
  for (let i = 0; i < 30; i++) a.advance(1 / 60, stations[10], 'east')
  expect(field.shards).toHaveLength(1)
  expect(field.hits).toBe(1)
  expect(field.shots).toHaveLength(0)
  field.reset()
  const gate = field.props.find((p) => p.kind === 'gate')!
  const lever = field.props.find((p) => p.kind === 'switch')!
  Object.assign(lever, { x: gate.x + 16, y: gate.y, active: true })
  gate.active = true
  field.use(gate, 'east', directions.east)
  expect(gate.active).toBe(true)
  expect(lever.active).toBe(true)
})

test('overlapping combatants have finite recoil and simultaneous attack keys queue one swing', () => {
  const cues: string[] = []
  const a = new Adventure((cue) => cues.push(cue))
  const p = a.enemies[0].home
  const push = a.advance(0, p, 'east', { x: 0, y: 0 })
  expect(Math.hypot(push!.x, push!.y)).toBe(0)
  a.reset()
  a.enemies[0].phase = 4
  a.press('Space')
  a.press('KeyJ')
  a.release('Space')
  a.release('KeyJ')
  a.invulnerable = 1
  for (let i = 0; i < 34; i++) a.advance(1 / 60, p, 'west')
  expect(cues.filter((cue) => cue === 'swing')).toHaveLength(1)
  expect(a.enemies[0].hp).toBe(0)
  expect(a.enemies[0].x).toBeLessThan(p.x)
})

test('a blocked tile in a grass bed cannot spawn a cuttable patch', () => {
  const rock = at(4, 0)
  const patches = new Adventure().patches.length
  obstacles.push(rock)
  try {
    const a = new Adventure()
    expect(a.patches.length).toBeLessThan(patches)
    expect(a.patches.some((p) => p.x === 64 && p.y === 1)).toBe(false)
  } finally {
    obstacles.pop()
  }
})
