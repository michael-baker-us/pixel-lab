import { test, assert, beforeAll, afterAll } from 'vitest'
import * as Phaser from 'phaser'
import {
  at,
  bridges,
  canStand,
  cottages,
  directions,
  homes,
  river,
  roads,
  spawn,
  tile,
} from '../src/world.ts'
import { Walker, runTime, walkTime } from '../src/movement.ts'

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
      for (let i = 0; i < hz; i++) w.advance(1 / hz, run, homes)
      assert.ok(Math.abs(w.position.x - tile * (run ? 7.5 : 3.75)) < 1e-6)
      w.clear()
      w.advance(0.4, run, homes)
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
  assert.deepEqual(w.position, at(1, 2)) // Fence one tile east.
  assert.equal(w.facing, 'east')
  w.reset()
  assert.deepEqual(w.position, spawn)
  w.advance(0.4, false, [])
  assert.deepEqual(w.position, spawn)
})

test('every painted road and all three bridges can be walked from end to end', () => {
  for (const [, points] of roads) {
    let [x, y] = points[0]
    assert.ok(canStand(x * tile, y * tile))
    for (const [a, b] of points.slice(1)) {
      assert.ok(a === x || b === y)
      while (x !== a || y !== b) {
        x += Math.sign(a - x)
        y += Math.sign(b - y)
        assert.ok(canStand(x * tile, y * tile), 'blocked road at ' + x + ',' + y)
      }
    }
  }
  for (const [x, y] of bridges) {
    for (let dx = -2; dx <= 2; dx++) assert.ok(canStand(x + dx * tile, y))
    for (const dy of [-tile, tile]) assert.ok(!canStand(river(y + dy), y + dy))
  }
})

test('four-way flood fill reaches every cottage door and a cell beside each resident', () => {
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
  for (const [x, y] of cottages) assert.ok(seen.has(x + ',' + (y + tile / 2)), 'door at ' + x + ',' + y)
  for (const a of homes) assert.ok(queue.some((p) => Math.hypot(a.x - p.x, a.y - p.y) === tile))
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

test('free walk respects signposts, residents and their next step', () => {
  const w = pixelWalker()
  w.switchMode('free', [])
  w.press('right', 'east')
  w.advance(walkTime, false, [])
  w.release('right')
  w.press('up', 'north')
  w.advance(0.5, true, [])
  assert.deepEqual(w.position, { x: tile, y: -5 })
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

test('all modes cross the bridge and cannot walk north through its railing', () => {
  for (const mode of ['grid', 'free', 'four'] as const) {
    const w = gridWalker()
    w.switchMode(mode, [])
    w.press('right', 'east')
    w.advance(runTime * 5, true, [])
    assert.deepEqual(w.position, at(5, 0))
    w.release('right')
    w.press('up', 'north')
    w.advance(0.5, true, [])
    assert.equal(w.position.x, 5 * tile)
    assert.equal(w.position.y, mode === 'grid' ? 0 : -5)
  }
})

test('free walk slides along a wall when only one axis is blocked', () => {
  const w = pixelWalker()
  w.switchMode('free', [])
  w.press('right', 'east')
  w.advance(walkTime, false, [])
  w.press('up', 'north')
  w.advance(9 / 60, false, [])
  assert.closeTo(w.position.x, tile + 9 * Math.SQRT1_2, 1e-6)
  assert.equal(w.position.y, -5)
})
