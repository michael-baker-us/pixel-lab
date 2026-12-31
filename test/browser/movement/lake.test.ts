import { assert, test } from 'vitest'
import { walker } from '../../support/walker.ts'
import { island, lake, marina, mooring, fishingPier, canStand, tile, type Facing } from '../../../src/world/map.ts'

test('both docks stop walkers and fishing holds the angler on the pier until the line is in', () => {
  for (const mode of ['free', 'grid', 'four'] as const) {
    walker.reset(fishingPier)
    walker.switchMode(mode, [])
    for (const dock of [marina, fishingPier]) {
      walker.reset(dock)
      walker.press('down', 'south')
      walker.advance(0.6, false, [])
      assert.isBelow(walker.position.y, dock.y + 8)
      assert.isFalse(canStand(dock.x, dock.y + tile))
    }
    walker.useDock(true)
    walker.press('up', 'north')
    walker.advance(1, false, [])
    assert.deepEqual(walker.position, fishingPier)
    assert.isAbove(walker.fishing.approach, 0)
    walker.useDock(true)
    walker.advance(0.4, false, [])
    assert.isBelow(walker.position.y, fishingPier.y)
  }
})

test('the boat coasts, stays in the sailing basin, avoids the island and docks in each walking mode', () => {
  for (const mode of ['free', 'grid', 'four'] as const) {
    walker.reset(marina)
    walker.switchMode(mode, [])
    walker.useDock(false)
    const sail = (dir: Facing, ticks: number) => {
      walker.press('sail', dir)
      walker.advance(ticks / 60, false, [])
      walker.release('sail')
    }
    const boat = walker.boat!
    sail('north', 15)
    assert.equal(walker.position.y, mooring.y)
    sail('east', 48)
    const x = walker.position.x
    walker.advance(1, false, [])
    assert.isAbove(walker.position.x, x)
    assert.closeTo(walker.position.x, island.x, 1)
    sail('south', 120)
    assert.isBelow(walker.position.y, island.y - 50)
    assert.equal(boat.passed, 0)
    sail('west', 180)
    assert.isAbove(walker.position.x, lake.divider)
    sail('south', 180)
    assert.isBelow(walker.position.y, lake.bottom)
    sail('east', 240)
    assert.isBelow(walker.position.x, lake.edge)
    sail('north', 180)
    assert.equal(walker.position.y, lake.shore + 32)
    sail('west', 180)
    assert.isAbove(walker.position.x, marina.x + 44)
    sail('south', 80)
    sail('east', 100)
    assert.isAtLeast(Math.hypot(walker.position.x - island.x, walker.position.y - island.y), 52)
    walker.useDock(false)
    assert.deepEqual(walker.position, marina)
    assert.isUndefined(walker.boat)
    walker.press('up', 'north')
    walker.advance(0.3, false, [])
    assert.isBelow(walker.position.y, marina.y)
  }
})
