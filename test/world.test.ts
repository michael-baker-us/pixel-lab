import { test, assert, beforeAll, afterAll } from 'vitest'
import * as Phaser from 'phaser'
import { climbing, ranger } from '../src/art/adventure.ts'
import { Art } from '../src/art/pixel.ts'
import { Adventure } from '../src/adventure.ts'
import { createScene } from '../src/scene.ts'
import { travelerPose } from '../src/residents.ts'
import {
  at,
  stations,
  outdoorActivity,
  stationAt,
  nests,
  ladderX,
  rings,
  vineBerry,
  vineRoute,
  halfWidth,
  halfHeight,
  canStand,
  directions,
  spawn,
  tile,
} from '../src/world.ts'
import { Walker, startingMode, actionFrames, runTime, walkTime } from '../src/movement.ts'

let game: Phaser.Game
let walker: Walker
beforeAll(async () => {
  await new Promise<void>((resolve) => {
    game = new Phaser.Game({
      type: Phaser.CANVAS,
      width: 240,
      height: 160,
      banner: false,
      audio: { noAudio: true },
      physics: { default: 'arcade', arcade: { customUpdate: true } },
      scene: {
        create(this: Phaser.Scene) {
          walker = new Walker(this)
          resolve()
        },
      },
    })
  })
})
afterAll(() => game.destroy(true))
function gridWalker() {
  walker.reset()
  walker.switchMode('grid', [])
  return walker
}
function pixelWalker() {
  const w = gridWalker()
  w.switchMode('four', [])
  return w
}

test('holding left then up turns on the very next tick and releasing up resumes left', () => {
  for (const run of [false, true]) {
    for (let delay = 0; delay <= 2 * tile; delay++) {
      const w = pixelWalker()
      const speed = run ? 2 : 1
      w.press('ArrowLeft', 'west')
      w.advance(delay / 60, run, [])
      const x = -delay * speed || 0
      assert.deepEqual(w.position, { x, y: 0 })
      w.press('ArrowUp', 'north')
      w.press('ArrowLeft', 'west') // Auto-repeat must not steal priority.
      w.advance(1 / 60, run, [])
      assert.equal(w.facing, 'north')
      assert.deepEqual(w.position, { x, y: -speed })
      w.release('ArrowUp')
      w.advance(1 / 60, run, [])
      assert.deepEqual(w.position, { x: x - speed, y: -speed })
      w.release('ArrowLeft')
      w.advance(0.5, run, [])
      assert.deepEqual(w.position, { x: x - speed, y: -speed })
      assert.equal(w.moving, false)
    }
  }
})

test('four-way turns immediately after hitting an obstacle and ignores a released older key', () => {
  const w = pixelWalker()
  w.press('KeyA', 'west')
  w.advance(0.1, false, [])
  w.press('KeyW', 'north')
  w.advance(0.5, false, [at(0, -1)])
  assert.deepEqual(w.position, { x: -6, y: -7 })
  w.release('KeyA')
  w.press('KeyD', 'east')
  w.advance(1 / 60, false, [at(0, -1)])
  assert.deepEqual(w.position, { x: -5, y: -7 })
})

test('grid walk starts immediately and queues a corner on the next tile', () => {
  const w = gridWalker()
  w.press('ArrowLeft', 'west')
  w.advance(1 / 60, false, [])
  assert.deepEqual(w.position, { x: -1, y: 0 })
  assert.deepEqual(w.destination, at(-1, 0))
  w.press('ArrowUp', 'north')
  w.advance(walkTime, false, [])
  assert.deepEqual(w.position, { x: -tile, y: -1 })
})

test('a tap makes exactly one step and stops on its boundary', () => {
  const w = gridWalker()
  w.press('left', 'west')
  w.release('left')
  w.advance(walkTime / 2, false, [])
  assert.deepEqual(w.position, { x: -tile / 2, y: 0 })
  w.advance(0.8, false, [])
  assert.deepEqual(w.position, at(-1, 0))
  assert.equal(w.moving, false)
})

test('held walking and running cover the intended number of tiles at different refresh rates', () => {
  for (const hz of [30, 60, 90, 120, 144]) {
    for (const run of [false, true]) {
      const w = gridWalker()
      w.press('right', 'east')
      for (let i = 0; i < hz; i++) w.advance(1 / hz, run, [])
      assert.ok(Math.abs(w.position.x - tile * (run ? 7.5 : 3.75)) < 1e-6)
      w.clear()
      w.advance(0.4, run, [])
      assert.deepEqual(w.position, at(run ? 8 : 4, 0))
    }
  }
})

test('last direction wins without diagonal motion, even on a frame boundary', () => {
  const w = gridWalker()
  w.press('down', 'south')
  w.advance(walkTime / 2, false, [])
  w.press('left', 'west')
  w.advance(walkTime / 2, false, [])
  assert.deepEqual(w.position, at(0, 1))
  w.advance(walkTime / 2, false, [])
  assert.deepEqual(w.position, { x: -tile / 2, y: tile })
  w.release('left')
  w.advance(walkTime / 2 + runTime, true, [])
  assert.deepEqual(w.position, at(-1, 2))
})

test('a quick corner input is buffered once, and a wall blocks the whole step', () => {
  const w = gridWalker()
  w.press('down', 'south')
  w.advance(walkTime * 0.8, false, [])
  w.release('down')
  w.press('right', 'east')
  w.release('right')
  w.advance(1, false, [])
  assert.deepEqual(w.position, at(1, 1))
  w.press('down', 'south')
  w.advance(runTime, true, [])
  w.release('down')
  w.press('right', 'east')
  w.advance(0.4, true, [])
  assert.deepEqual(w.position, at(1, 2)) // Flag one tile east.
  assert.equal(w.facing, 'east')
  w.reset()
  assert.deepEqual(w.position, spawn)
  w.advance(0.4, false, [])
  assert.deepEqual(w.position, spawn)
})

test('a station jump cancels motion, turns toward the drill and preserves movement mode', () => {
  for (const mode of ['grid', 'free', 'four'] as const) {
    const w = gridWalker()
    w.switchMode(mode, [])
    for (const [i, station] of stations.entries()) {
      w.press('down', 'south')
      w.advance(3 / 60, false, [])
      w.reset(station, station.facing)
      w.advance(1, false, [])
      assert.deepEqual(w.position, { x: station.x, y: station.y })
      assert.isUndefined(w.destination)
      assert.equal(w.facing, station.facing)
      assert.deepEqual(w.aim, directions[station.facing])
      assert.equal(stationAt(w.position), i)
      assert.equal(w.mode, mode)
    }
  }
})

test('all stations, monster nests and open tiles are reachable from the center on foot', () => {
  const queue = [spawn]
  const seen = new Set(['0,0'])
  for (const p of queue) {
    for (const v of Object.values(directions)) {
      const x = p.x + v.x * tile,
        y = p.y + v.y * tile
      const key = x + ',' + y
      if (seen.has(key) || !canStand(x, y)) continue
      queue.push({ x, y })
      seen.add(key)
    }
  }
  for (const { x, y } of stations) assert.ok(seen.has(x + ',' + y))
  for (const [x, y] of nests)
    assert.ok(seen.has(Math.round(x / tile) * tile + ',' + Math.round(y / tile) * tile))
  for (let x = -halfWidth; x <= halfWidth; x += tile)
    for (let y = -halfHeight; y <= halfHeight; y += tile)
      if (canStand(x, y)) assert.ok(seen.has(x + ',' + y), 'unreachable cell at ' + x + ',' + y)
})

test('each tick moves the camera by one pixel while walking and two while running', () => {
  const w = gridWalker()
  w.press('down', 'south')
  for (let i = 1; i <= 16; i++) {
    w.advance(1 / 60, i > 8, [])
    assert.equal(w.position.y, i)
  }
  for (let i = 1; i <= 8; i++) {
    w.advance(1 / 60, true, [])
    assert.equal(w.position.y, tile + 2 * i)
  }
})

test('a released early turn is buffered for exactly one tile', () => {
  const w = gridWalker()
  w.press('down', 'south')
  w.advance(walkTime / 2, false, [])
  w.release('down')
  w.press('left', 'west')
  w.release('left')
  w.advance(1, false, [])
  assert.deepEqual(w.position, at(-1, 1))
})

test('free walk changes direction and stops between tiles at the same speed on diagonals', () => {
  for (const hz of [30, 60, 144]) {
    const w = pixelWalker()
    w.switchMode('free', [])
    w.press('left', 'west')
    w.press('down', 'south')
    for (let i = 0; i < hz / 6; i++) w.advance(1 / hz, false, [])
    const { x, y } = w.position
    assert.ok(Math.abs(Math.hypot(x, y) - 10) < 1e-6)
    assert.closeTo(x, -y, 1e-8)
    w.release('down')
    w.advance(1 / 60, false, [])
    w.release('left')
    w.advance(0.5, false, [])
    assert.closeTo(w.position.x, x - 1, 1e-8)
    assert.closeTo(w.position.y, y, 1e-8)
    assert.equal(w.moving, false)
    w.switchMode('grid', [])
    assert.deepEqual(w.position, at(-1, 0))
  }
})

test('free walk respects flag posts, residents and their next step', () => {
  const w = pixelWalker()
  w.switchMode('free', [])
  w.press('right', 'east')
  w.advance(2 * walkTime, false, [])
  w.release('right')
  w.press('up', 'north')
  w.advance(0.5, true, [])
  assert.deepEqual(w.position, { x: 2 * tile, y: -21 })
  for (const a of [{ ...at(1, 0) }, { ...at(2, 0), destination: at(1, 0) }]) {
    w.reset()
    w.press('right', 'east')
    w.advance(0.5, true, [a])
    assert.deepEqual(w.position, { x: 4, y: 0 })
    w.switchMode('grid', [a])
    assert.deepEqual(w.position, spawn)
    w.switchMode('free', [a])
  }
})

test('switching mid-step cancels the grid destination and preserves the exact pixel', () => {
  const w = gridWalker()
  w.press('left', 'west')
  w.advance(6 / 60, false, [])
  w.release('left')
  w.switchMode('free', [])
  assert.isUndefined(w.destination)
  w.press('up', 'north')
  w.advance(1 / 60, false, [])
  assert.deepEqual(w.position, { x: -6, y: -1 })
  w.switchMode('grid', [])
  w.clear()
  w.advance(walkTime, false, [])
  assert.deepEqual(w.position, spawn)
})

test('grid movement stays pixel-even through tile boundaries and clears released turns', () => {
  const w = gridWalker()
  w.press('left', 'west')
  for (let i = 1; i <= tile * 5; i++) {
    if (i === 5) w.press('up', 'north')
    if (i === 10) w.release('up')
    w.advance(1 / 60, false, [])
    assert.deepEqual(w.position, { x: -i, y: 0 })
  }
})

test('the grid blocks a moving resident’s reserved tile until it becomes free', () => {
  const w = gridWalker()
  w.press('up', 'north')
  w.advance(walkTime, false, [{ ...at(1, -1), destination: at(0, -1) }])
  assert.deepEqual(w.position, spawn)
  assert.equal(w.facing, 'north')
  w.advance(walkTime, false, [])
  assert.deepEqual(w.position, at(0, -1))
})

test('all modes cross the bridge and stop at the side rail', () => {
  for (const mode of ['grid', 'free', 'four'] as const) {
    const w = gridWalker()
    w.switchMode(mode, [])
    w.press('down', 'south')
    w.advance(runTime * 6, true, [])
    assert.deepEqual(w.position, at(0, 6))
    w.release('down')
    w.press('up', 'north')
    w.advance(runTime * 2, true, [])
    w.release('up')
    w.press('right', 'east')
    w.advance(0.5, true, [])
    assert.equal(w.position.x, mode === 'grid' ? tile : 20)
    assert.equal(w.position.y, 4 * tile)
  }
})

test('free walk slides along a wall when only one axis is blocked', () => {
  const w = pixelWalker()
  w.switchMode('free', [])
  w.press('right', 'east')
  w.advance(2 * walkTime, false, [])
  w.release('right')
  w.press('up', 'north')
  w.advance(16 / 60, false, [])
  w.press('right', 'east')
  w.advance(9 / 60, false, [])
  assert.closeTo(w.position.x, 2 * tile + 9 * Math.SQRT1_2, 1e-6)
  assert.equal(w.position.y, -21)
})

test('all controllers can vault the ledge, while rolling respects ledges and props', () => {
  for (const mode of ['free', 'grid', 'four'] as const) {
    const w = gridWalker()
    w.switchMode(mode, [])
    w.reset(stations[9], 'north')
    assert.ok(w.maneuver('jump', []))
    for (let i = 0; i < 24; i++) w.advance(1 / 60, false, [])
    assert.deepEqual(w.position, at(-14, 8))
    w.reset(stations[9], 'north')
    assert.ok(w.maneuver('roll', []))
    w.advance(0.4, false, [])
    assert.ok(w.position.y >= 155)
    w.reset(spawn, 'east')
    assert.ok(w.maneuver('roll', [at(1, 0)]))
    w.advance(0.4, false, [at(1, 0)])
    assert.ok(w.position.x <= 4)
  }
})
test('mud slows travel, ice slides after release, and speed tuning affects all modes', () => {
  for (const mode of ['free', 'grid', 'four'] as const) {
    const w = gridWalker()
    w.switchMode(mode, [])
    w.reset(at(10, -10), 'east')
    w.press('right', 'east')
    w.advance(10 / 60, false, [])
    assert.equal(w.position.x, 164)
    w.reset(at(12, -10), 'east')
    w.press('right', 'east')
    w.advance(5 / 60, false, [])
    const x = w.position.x
    w.release('right')
    w.advance(5 / 60, false, [])
    assert.ok(w.position.x > x)
    w.reset()
    w.speed = 2
    w.press('right', 'east')
    w.advance(8 / 60, false, [])
    assert.deepEqual(w.position, at(1, 0))
    w.speed = 1
  }
})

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

test('all modes enter the pool, swim faster on run, and walk out again', () => {
  for (const mode of ['free', 'grid', 'four'] as const) {
    const w = gridWalker()
    w.switchMode(mode, [])
    let normal = 0
    for (const fast of [false, true]) {
      w.reset(stations[12])
      w.press('east', 'east')
      for (let i = 0; i < 50; i++) w.advance(1 / 60, fast, [])
      assert.equal(outdoorActivity(w.position), 'swim')
      assert.isFalse(w.maneuver('roll', []))
      if (!fast) normal = w.position.x
      else assert.isAbove(w.position.x, normal)
      for (let i = 0; i < 320; i++) w.advance(1 / 60, fast, [])
      assert.isAbove(w.position.x, 264)
      assert.isUndefined(outdoorActivity(w.position))
    }
  }
})

test('recoil interrupts a step, holds a fixed speed for 16 ticks and resumes held movement in every mode', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    walker.reset()
    walker.switchMode(mode, [])
    walker.press('left', 'west')
    walker.advance(5 / 60, false, [])
    walker.knockback({ x: 20, y: 0 }, [])
    assert.isUndefined(walker.destination)
    const end = mode === 'grid' ? tile : 15
    for (let tick = 1; tick <= 16; tick++) {
      assert.equal(walker.action?.kind, 'recoil')
      walker.advance(1 / 60, true, [])
      assert.closeTo(walker.position.x, -5 + (tick * (end + 5)) / 16, 1e-6)
      assert.equal(walker.facing, 'west')
    }
    assert.isUndefined(walker.action)
    assert.deepEqual(walker.position, { x: end, y: 0 })
    walker.advance(1 / 60, false, [])
    assert.equal(walker.position.x, end - 1)
  }
})

test('recoil stops at posts and solid props and resets cleanly in every mode', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    for (const y of [0, 2]) {
      walker.reset(at(0, y))
      walker.switchMode(mode, [])
      const props = y ? [] : [at(2, 0)]
      walker.knockback(at(2, 0), props)
      walker.advance(4 / 60, false, props)
      assert.equal(walker.position.x, 8)
      walker.advance(12 / 60, false, props)
      assert.deepEqual(walker.position, { x: mode === 'grid' ? tile : 20, y: y * tile })
      walker.knockback(at(-1, 0), props)
      walker.reset()
      walker.advance(0.25, false, [])
      assert.deepEqual(walker.position, spawn)
    }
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
    assert.isAbove(walker.stamina, 0)
    walker.release('up')
    for (let i = 0; i < 60; i++) tick()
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

test('swimming costs stamina by distance, holding still and pushing into an island are free', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    walker.reset()
    walker.switchMode(mode, [])
    const remaining = []
    for (const fast of [false, true]) {
      walker.reset(at(6, 18))
      walker.press('right', 'east')
      walker.advance((fast ? 8 : 16) / (60 * 0.72), fast, [])
      walker.release('right')
      assert.deepEqual(walker.position, at(7, 18))
      const paused = walker.stamina
      assert.isBelow(paused, 1)
      walker.advance(2, false, [])
      assert.equal(walker.stamina, paused)
      remaining.push(paused)
      walker.press('right', 'east')
      walker.advance(1, fast, [])
      const blocked = walker.stamina
      walker.advance(1, fast, [])
      assert.equal(walker.stamina, blocked)
    }
    assert.isBelow(remaining[1], remaining[0])
  }
})

test('exhausted swimmers return to their entry shore and can swim again once rested', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    walker.reset()
    walker.switchMode(mode, [])
    for (const [x, y, dir] of [[3, 19, 'east'], [17, 19, 'west'], [8, 15, 'south'], [8, 23, 'north']] as const) {
      const shore = at(x, y)
      walker.reset(shore)
      walker.press('swim', dir)
      const advance = (frames: number) => {
        for (let i = 0; i < frames; i++) walker.advance(1 / 60, false, [])
      }
      advance(26)
      assert.equal(outdoorActivity(walker.position), 'swim')
      walker.stamina = 0.01
      advance(8)
      assert.equal(walker.action?.kind, 'rescue')
      assert.equal(walker.stamina, 0)
      walker.release('swim')
      advance(30)
      assert.deepEqual(walker.position, shore)
      assert.isTrue(walker.winded)
      walker.press('swim', dir)
      advance(40)
      assert.isUndefined(outdoorActivity(walker.position))
      walker.release('swim')
      advance(40)
      assert.equal(walker.stamina, 1)
      assert.isFalse(walker.winded)
      walker.press('swim', dir)
      advance(26)
      assert.equal(outdoorActivity(walker.position), 'swim')
    }
  }
})

test('a ring saves the last stroke only once and returns on the first step ashore', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    walker.reset(at(5, 19))
    walker.switchMode(mode, [])
    const swim = (pixels: number) => walker.advance(pixels / (60 * 0.72), false, [])
    walker.press('right', 'east')
    swim(4)
    walker.stamina = 0.001
    swim(1)
    assert.closeTo(walker.stamina, 0.001 + 1 / 3, 1e-8)
    assert.isFalse(walker.winded)
    assert.isUndefined(walker.action)
    swim(11)
    walker.release('right')
    const afterPickup = walker.stamina
    assert.isBelow(afterPickup, 1)
    walker.advance(1, false, [])
    assert.equal(walker.stamina, afterPickup)
    walker.press('right', 'east')
    swim(16)
    walker.release('right')
    const beforeReturn = walker.stamina
    walker.press('left', 'west')
    swim(16)
    assert.isBelow(walker.stamina, beforeReturn)
    swim(40)
    assert.equal(outdoorActivity(walker.position), 'swim')
    assert.equal(walker.pickups.collected.size, 1)
    swim(1)
    assert.isUndefined(outdoorActivity(walker.position))
    assert.equal(walker.pickups.collected.size, 0)
    walker.advance(7 / 60, false, [])
    walker.release('left')
    walker.press('right', 'east')
    walker.advance(16 / 60, false, [])
    assert.equal(outdoorActivity(walker.position), 'swim')
    assert.equal(walker.pickups.collected.size, 0)
    swim(20)
    walker.stamina = 1 / 3
    swim(1)
    assert.closeTo(walker.stamina, 2 / 3, 1e-8)
    assert.equal(walker.pickups.collected.size, 1)
  }
})

test('a rescue restores spent rings on landing, after the splash', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    walker.reset(stations[12])
    walker.switchMode(mode, [])
    walker.press('right', 'east')
    walker.advance(16 / 60, false, [])
    walker.advance(32 / (60 * 0.72), false, [])
    assert.equal(walker.pickups.collected.size, 1)
    walker.stamina = 0.001
    walker.advance(1 / (60 * 0.72), false, [])
    walker.advance((actionFrames.rescue - 1) / 60, false, [])
    assert.equal(walker.action?.kind, 'rescue')
    assert.equal(walker.pickups.collected.size, 1)
    assert.equal(walker.advance(1 / 60, false, []), 'rescue')
    assert.isUndefined(outdoorActivity(walker.position))
    assert.equal(walker.pickups.collected.size, 0)
  }
})

test('each ring adds up to one-third of the wheel on the route to the north shore at full speed', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    walker.reset(stations[12])
    walker.switchMode(mode, [])
    const [first, second, last] = rings
    const targets = [
      first,
      { x: first.x, y: second.y },
      second,
      { x: second.x, y: last.y },
      last,
      { x: last.x, y: 240 },
    ]
    for (const target of targets) {
      const dx = target.x - walker.position.x
      const dy = target.y - walker.position.y
      walker.press('swim', dx ? (dx > 0 ? 'east' : 'west') : dy > 0 ? 'south' : 'north')
      for (let i = 0; i < 90; i++) {
        const before = walker.stamina
        const collected = walker.pickups.collected.size
        walker.advance(1 / 60, true, [])
        if (walker.pickups.collected.size > collected)
          assert.closeTo(walker.stamina, Math.min(1, before + 1 / 3), 1e-8)
        if (walker.position.x === target.x && walker.position.y === target.y) break
      }
      walker.release('swim')
      assert.deepEqual(walker.position, target)
      if (rings.includes(target)) assert.isTrue(walker.pickups.collected.has(target))
      assert.isAbove(walker.stamina, 0)
    }
    assert.isUndefined(outdoorActivity(walker.position))
    assert.equal(walker.pickups.collected.size, 0)
    walker.advance(1.5, false, [])
    assert.equal(walker.stamina, 1)
  }
})

test('rounded 60 Hz timestamps do not produce alternating stopped and double steps', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    walker.reset()
    walker.switchMode(mode, [])
    walker.press('right', 'east')
    for (let frame = 1; frame <= 60; frame++) {
      walker.advance(frame % 3 === 1 ? 0.0166 : 0.0167, false, [])
      assert.equal(walker.position.x, frame)
    }
  }
})

test('grid maneuvers wait for the next tile and ice carries one extra step', () => {
  const w = gridWalker()
  w.press('east', 'east')
  w.advance(1 / 60, false, [])
  w.release('east')
  assert.isTrue(w.maneuver('roll', []))
  w.advance(16 / 60, false, [])
  assert.equal(w.action?.kind, 'roll')
  assert.deepEqual(w.action?.from, at(1, 0))
  w.reset(at(12, -9))
  w.press('north', 'north')
  w.release('north')
  w.advance(1, false, [])
  assert.deepEqual(w.position, at(12, -11))
})

test('early vertical turns finish a horizontal grip and occupants block the next hold', () => {
  for (const [x, face, end] of [[-124, 'north', -128], [-100, 'south', -96]] as const) {
    const w = pixelWalker()
    w.reset({ x, y: 304 })
    w.press(face, face)
    w.advance(5 / 60, false, [])
    assert.deepEqual(w.position, { x: end, y: 304 })
    w.advance(10 / 60, false, [{ x: end, y: face === 'north' ? 295 : 313 }])
    assert.equal(w.position.y, 304)
  }
})

test('rolls stop before deep water and a short approach cannot jump through a wall', () => {
  const w = pixelWalker()
  w.reset(stations[12], 'east')
  assert.isFalse(w.maneuver('jump', []))
  assert.isTrue(w.maneuver('roll', []))
  w.advance(0.5, false, [])
  assert.equal(w.position.x, 55)
  assert.isUndefined(outdoorActivity(w.position))
})

test('switching to grid mode requires an open tile, and a shove cannot end inside a prop', () => {
  const w = pixelWalker()
  const blocked = [-1, 0, 1].flatMap((x) => [-1, 0, 1].map((y) => at(x, y)))
  w.switchMode('grid', blocked)
  assert.equal(w.mode, 'four')
  w.switchMode('grid', [])
  w.knockback({ x: 10, y: 0 }, [{ x: 23, y: 0 }])
  w.advance(0.5, false, [])
  assert.deepEqual(w.position, spawn)
})

test('tapped vine turns work without a held key and ice eventually comes to rest', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    walker.reset(vineRoute[1])
    walker.switchMode(mode, [])
    walker.press('west', 'west')
    walker.release('west')
    walker.advance(0.1, false, [])
    assert.isBelow(walker.position.x, vineRoute[1].x)
    walker.reset(at(12, -9))
    walker.press('east', 'east')
    walker.release('east')
    walker.advance(1, false, [])
    const stopped = walker.position.x
    walker.advance(1, false, [])
    assert.equal(walker.position.x, stopped)
  }
})

test('movement links accept the documented modes and fall back to free walk', () => {
  for (const mode of ['free', 'four', 'grid'])
    assert.equal(startingMode('?mode=' + mode), mode)
  assert.equal(startingMode('?mode=other'), 'free')
  assert.equal(startingMode(''), 'free')
})

test('a second walker can use the same collision tiles without sharing movement', () => {
  const other = new Walker(game.scene.getScenes(true)[0])
  walker.reset()
  other.press('up', 'north')
  other.advance(1 / 60, false, [])
  assert.equal(other.position.y, -1)
  assert.deepEqual(walker.position, spawn)
})

test('a rebuilt scene paints into the active traveler texture and refreshes cut grass', () => {
  const key = 'practice-traveler'
  const stale = game.textures.createCanvas(key, 96, 96)!
  const adventure = new Adventure()
  const scene = createScene(game.scene.getScenes(true)[0], game.canvas, adventure)
  scene.resize(1)
  walker.reset(stations[2])
  const render = () => scene.render(walker, travelerPose('east', 1, 0, false, false), 1)
  render()
  const texture = game.textures.get(key) as Phaser.Textures.CanvasTexture
  assert.notStrictEqual(texture, stale)
  assert.isTrue(texture.context.getImageData(0, 0, 96, 96).data.some((v) => v > 0))
  const patch = adventure.patches[0]
  const row = game.textures.get('practice-grass-' + patch.y) as Phaser.Textures.CanvasTexture
  const initial = row.canvas.toDataURL()
  patch.timer = 1
  render()
  assert.notEqual(row.canvas.toDataURL(), initial)
  patch.timer = 0
  render()
  assert.equal(row.canvas.toDataURL(), initial)
})
