import { expect, test } from 'vitest'
import { bun, heart, person } from '../../src/art/actors.ts'
import { flinch, ranger } from '../../src/art/traveler/body.ts'
import { swimming } from '../../src/art/traveler/traversal.ts'
import { foliage } from '../../src/art/scenery/grove.ts'
import { prop } from '../../src/art/areas/practice.ts'
import { deck, farm, fence, house, sentinel, sign } from '../../src/art/scenery/village.ts'
import { Art } from '../../src/art/pixel.ts'
import { C, setPalette } from '../../src/art/palette.ts'
import { Adventure } from '../../src/combat/adventure.ts'
import { idlePose, type Pose } from '../../src/world/residents.ts'
import { directions } from '../../src/world/map.ts'

function draw(fn: (art: Art) => void) {
  const art = new Art(80, 80, 40, 40)
  fn(art)
  return art
}

function swatches(art: Art) {
  const { width, height } = art.canvas
  const rgba = art.ctx.getImageData(0, 0, width, height).data
  const colors = new Set<number>()
  for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i + 3]) colors.add((rgba[i] << 16) | (rgba[i + 1] << 8) | rgba[i + 2])
  }
  return colors
}

test('scenery and reusable village art honor both palettes and keep their outlines', () => {
  const scenery = () => [
    house(0), house(1), house(2), sign(), sign(true), fence(3), fence(4, true), sentinel(),
    foliage(1), foliage(2, true, true), draw((p) => deck(p, 0, 0)), draw((p) => farm(p, -24, 0)),
  ]
  try {
    const color = scenery()
    expect(color[1].canvas.toDataURL()).not.toBe(color[2].canvas.toDataURL())
    expect(color[3].canvas.toDataURL()).not.toBe(color[4].canvas.toDataURL())
    setPalette(true)
    const inks = new Set(Object.values(C).map((c) => parseInt(c.slice(1), 16)))
    expect(inks.size).toBe(4)
    for (const [i, image] of scenery().entries()) {
      const used = swatches(image)
      expect(used.size).toBeGreaterThan(1)
      for (const ink of used) expect(inks.has(ink)).toBe(true)
      expect(image.canvas.width).toBe(color[i].canvas.width)
    }
  } finally {
    setPalette(false)
  }
})

test('directional sprites, emotes and swimming strokes remain distinct', () => {
  const poses: Pose[] = [
    { ...idlePose('south', 0, 0), activity: 'tend', frame: 4, glance: 1 },
    { ...idlePose('north', 0, 0), activity: 'walk', frame: 5 },
    { ...idlePose('east', 0, 0), activity: 'wave', eyes: 'happy', frame: 3 },
    { ...idlePose('west', 0, 0), activity: 'run', eyes: 'blink', frame: 1 },
    { ...idlePose('south', 0, 0), activity: 'wave', eyes: 'happy', frame: 2 },
    { ...idlePose('east', 0, 0), activity: 'walk', frame: 1 },
    { ...idlePose('east', 0, 0), activity: 'sniff', frame: 1 },
  ]
  for (let style = 0; style < 6; style++) {
    const images = poses.map((pose) => draw((p) => person(p, style, pose)).canvas.toDataURL())
    expect(new Set(images).size).toBe(poses.length)
  }
  for (const pose of poses) {
    const pet = (frame: number) => draw((p) => bun(p, { ...pose, activity: 'hop', frame }, 1))
    expect(pet(0).canvas.toDataURL()).not.toBe(pet(3).canvas.toDataURL())
    expect(swatches(draw((p) => bun(p, pose, 2))).size).toBeGreaterThan(2)
    const facing = pose.facing
    const guard = draw((p) => ranger(p, pose, undefined, true))
    expect(guard.canvas.toDataURL()).not.toBe(draw((p) => flinch(p, facing, 2)).canvas.toDataURL())
    expect(swatches(draw((p) => swimming(p, pose, 1))).size).toBeGreaterThan(3)
  }
  expect(draw((p) => heart(p, 1)).canvas.toDataURL()).not.toBe(draw((p) => heart(p, 5)).canvas.toDataURL())
})

test('north, south and side swings extend and retract, including during spin recovery', () => {
  for (const facing of ['north', 'south', 'east', 'west'] as const) {
    const { x, y } = directions[facing]
    const pose = idlePose(facing, 0, 0)
    for (const kind of ['slash', 'charge', 'spin'] as const) {
      const images = new Set<string>()
      for (const frame of [0, 2, 5, 9, 10, 12, 18, 21, 24, 26]) {
        const swing = { kind, time: frame / 60, facing, heading: Math.atan2(y, x) }
        images.add(draw((p) => ranger(p, pose, swing)).canvas.toDataURL())
      }
      expect(images.size).toBeGreaterThan(1)
    }
  }
})

test('gate, chest and switch sprites reflect changes, and shattered pots disappear', () => {
  const field = new Adventure().practice
  for (const kind of ['gate', 'chest', 'switch', 'pot']) {
    const o = field.props.find((item) => item.kind === kind)!
    const closed = draw((p) => prop(p, o, 0))
    o.active = true
    const open = draw((p) => prop(p, o, 0))
    expect(open.canvas.toDataURL()).not.toBe(closed.canvas.toDataURL())
    if (kind === 'pot') {
      expect(swatches(open).size).toBe(0)
      o.flash = 0.1
      expect(swatches(draw((p) => prop(p, o, 0))).size).toBeGreaterThan(1)
    }
  }
})
