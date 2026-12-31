import { test, assert } from 'vitest'
import { climbing } from '../../../src/art/traveler/traversal.ts'
import { ranger } from '../../../src/art/traveler/body.ts'
import { Art } from '../../../src/art/pixel.ts'
import { travelerPose } from '../../../src/world/residents.ts'
import { at, stations, outdoorActivity, ladderX, vineBerry, vineRoute } from '../../../src/world/map.ts'
import { walker, gridWalker } from '../../support/walker.ts'

test('all movement modes can scale the ladder and vines, but not bare cliff', () => {
  for (const mode of ['free', 'grid', 'four'] as const) {
    const w = gridWalker()
    w.switchMode(mode, [])
    const travel = (dir: 'north' | 'west' | 'south', frames: number) => {
      w.press(dir, dir)
      for (let i = 0; i < frames; i++) w.advance(1 / 60, false, [])
      w.release(dir)
      for (let i = 0; i < 28; i++) w.advance(1 / 60, false, [])
    }
    w.reset(stations[11])
    travel('north', 45)
    assert.equal(outdoorActivity(w.position), 'climb')
    assert.isFalse(w.maneuver('roll', []))
    travel('north', 110)
    assert.isBelow(w.position.y, 264)
    travel('south', 155)
    assert.isAbove(w.position.y, 328)
    w.reset(at(-13, 21))
    travel('north', 90)
    assert.isAbove(w.position.y, 328)
    w.reset(at(-6, 21))
    travel('north', 90)
    assert.closeTo(w.position.y, 304, 5)
    travel('west', 90)
    assert.closeTo(w.position.x, -128, 4)
    assert.isTrue(w.pickups.collected.has(vineBerry))
    travel('north', 110)
    assert.isBelow(w.position.y, 264)
    assert.isFalse(w.pickups.collected.has(vineBerry))
  }
})

test('walking just off center still catches a ladder', () => {
  for (const mode of ['free', 'four'] as const) {
    const w = gridWalker()
    w.switchMode(mode, [])
    w.reset({ x: -169, y: 336 })
    w.press('up', 'north')
    for (let i = 0; i < 30; i++) w.advance(1 / 60, false, [])
    assert.equal(outdoorActivity(w.position), 'climb')
    assert.closeTo(w.position.x, -176, 1)
  }
})

test('climbing stays centered through overlapping inputs and reverses on the same holds', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    for (const run of [false, true]) {
      walker.reset(at(-6, 21))
      walker.switchMode(mode, [])
      const tick = () => walker.advance(1 / 60, run, [])
      const until = (reached: () => boolean) => {
        for (let i = 0; i < 160 && !reached(); i++) tick()
        assert.ok(reached(), mode + ' stalled at ' + JSON.stringify(walker.position))
      }
      walker.press('up', 'north')
      until(() => walker.position.y <= 315)
      walker.press('left', 'west')
      until(() => walker.position.x <= -110)
      assert.equal(walker.position.y, 304)
      assert.isTrue(walker.pickups.collected.has(vineBerry))
      until(() => walker.position.y <= 285)
      assert.equal(walker.position.x, -128)
      walker.release('left')
      walker.release('up')
      walker.press('down', 'south')
      until(() => walker.position.y >= 293)
      walker.press('right', 'east')
      until(() => walker.position.x >= -110)
      assert.equal(walker.position.y, 304)
      assert.isBelow(walker.stamina, 0.8)
      until(() => walker.position.y >= 318)
      assert.equal(walker.position.x, -96)
      until(() => walker.position.y >= 331)
      assert.isUndefined(outdoorActivity(walker.position))
      assert.isFalse(walker.pickups.collected.has(vineBerry))
    }
  }
})

test('ladder grips hold still, ignore sideways drift and support a faster climb', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    const progress = []
    for (const fast of [false, true]) {
      walker.reset(at(-11, 20))
      walker.switchMode(mode, [])
      walker.press('up', 'north')
      walker.press('left', 'west')
      for (let i = 0; i < 20; i++) walker.advance(1 / 60, fast, [])
      assert.equal(walker.position.x, -176)
      progress.push(320 - walker.position.y)
      walker.release('up')
      walker.release('left')
      walker.advance(0.5, false, [])
      const grip = { ...walker.position }
      walker.press('right', 'east')
      walker.advance(0.5, false, [])
      assert.deepEqual(walker.position, grip)
    }
    assert.equal(progress[1], progress[0] * 2)
  }
})

test('a single early turn finishes the last few pixels to the vine corner', () => {
  for (const mode of ['free', 'four'] as const) {
    walker.reset({ x: -96, y: 309 })
    walker.switchMode(mode, [])
    walker.press('left', 'west')
    walker.advance(10 / 60, false, [])
    assert.deepEqual(walker.position, { x: -99, y: 304 })
    walker.reset({ x: -166, y: 256 })
    walker.press('down', 'south')
    walker.advance(25 / 60, false, [])
    assert.equal(walker.position.x, -176)
    assert.equal(outdoorActivity(walker.position), 'climb')
  }
})

test('every climbing pose stays within the northbound walking sprite dimensions', () => {
  function size(draw: (p: Art) => void) {
    const p = new Art(40, 40, 20, 28)
    draw(p)
    const { data } = p.ctx.getImageData(0, 0, 40, 40)
    const xs: number[] = []
    const ys: number[] = []
    for (let i = 0; i < data.length / 4; i++) {
      if (!data[i * 4 + 3]) continue
      xs.push(i % 40)
      ys.push(Math.floor(i / 40))
    }
    return [Math.max(...xs) - Math.min(...xs) + 1, Math.max(...ys) - Math.min(...ys) + 1]
  }
  const walking = Array.from({ length: 8 }, (_, i) =>
    size((p) => ranger(p, travelerPose('north', 0, i, true, false), undefined, false, 25, false)),
  )
  const [, right] = vineRoute
  for (let i = 0; i < 16; i++) {
    for (const pose of [
      size((p) => climbing(p, ladderX, 320 - i)),
      size((p) => climbing(p, right.x - i - 1, right.y)),
    ]) {
      assert.deepInclude(walking, pose)
    }
  }
})

test('ladder use is free and sprinting up vines costs more over the same distance', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    walker.reset()
    walker.switchMode(mode, [])
    walker.reset(stations[11])
    walker.press('move', 'north')
    for (let i = 0; i < 24; i++) walker.advance(1 / 60, true, [])
    assert.equal(walker.stamina, 1)
    const remaining = []
    for (const fast of [false, true]) {
      walker.reset(at(-6, 20))
      walker.press('up', 'north')
      walker.advance((fast ? 10 : 20) / 60, fast, [])
      walker.release('up')
      assert.deepEqual(walker.position, at(-6, 19))
      const paused = walker.stamina
      assert.isBelow(paused, 1)
      walker.advance(2, false, [])
      assert.equal(walker.stamina, paused)
      remaining.push(paused)
    }
    assert.isBelow(remaining[1], remaining[0])
  }
})

test('the berry adds one-third of the wheel without exceeding full stamina', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    for (const [before, after] of [[1 / 3, 2 / 3], [0.9, 1]]) {
      walker.reset(vineRoute[1])
      walker.switchMode(mode, [])
      walker.press('left', 'west')
      walker.advance(8 / (60 * 0.8), false, [])
      walker.stamina = before
      walker.advance(1 / (60 * 0.8), false, [])
      assert.closeTo(walker.stamina, after, 1e-8)
    }
  }
})

test('the berry saves a last grip, stays used during a fall and returns on landing', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    walker.reset(vineRoute[1])
    walker.switchMode(mode, [])
    walker.press('left', 'west')
    const climb = (pixels: number) => walker.advance(pixels / (60 * 0.8), false, [])
    climb(8)
    walker.stamina = 0.001
    climb(1)
    assert.closeTo(walker.stamina, 0.001 + 1 / 3, 1e-8)
    assert.isFalse(walker.winded)
    walker.stamina = 0.001
    climb(1)
    assert.equal(walker.action?.kind, 'fall')
    assert.isTrue(walker.pickups.collected.has(vineBerry))
    assert.equal(walker.advance(0.5, false, []), 'fall')
    assert.isFalse(walker.pickups.collected.has(vineBerry))
  }
})

test('exhaustion drops the climber to the grass and blocks another grip until recovery', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    walker.reset(at(-6, 20))
    walker.switchMode(mode, [])
    walker.stamina = 0.03
    walker.press('up', 'north')
    const tick = () => walker.advance(1 / 60, false, [])
    for (let i = 0; i < 10; i++) tick()
    assert.equal(walker.action?.kind, 'fall')
    assert.equal(walker.stamina, 0)
    assert.isFalse(walker.maneuver('roll', []))
    const landed = []
    for (let i = 0; i < 45; i++) {
      const finished = tick()
      if (finished) landed.push({ kind: finished, position: walker.position })
    }
    assert.deepEqual(landed, [{ kind: 'fall', position: vineRoute[0] }])
    assert.deepEqual(walker.position, vineRoute[0])
    assert.isTrue(walker.winded)
    assert.equal(walker.stamina, 0)
    walker.release('up')
    for (let i = 0; i < 60; i++) tick()
    assert.isAbove(walker.stamina, 0)
    assert.isTrue(walker.winded)
    for (let i = 0; i < 65; i++) tick()
    assert.equal(walker.stamina, 1)
    assert.isFalse(walker.winded)
    walker.press('up', 'north')
    for (let i = 0; i < 14; i++) tick()
    assert.equal(outdoorActivity(walker.position), 'climb')
    assert.isBelow(walker.stamina, 1)
    walker.reset(stations[11])
    assert.equal(walker.stamina, 1)
  }
})
