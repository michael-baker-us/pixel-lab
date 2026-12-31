import { assert, test } from 'vitest'
import { Adventure } from '../../../src/combat/adventure.ts'
import { directions, fieldEdge, northYards, openGround, stationAt, stations, tile } from '../../../src/world/map.ts'
import { walker } from '../../support/walker.ts'

test('each practice row reaches the same outer edge with a solid border beyond it', () => {
  for (const y of [-608, -336, -144, 0, 112, 336, 512, 800]) {
    for (const side of [-1, 1]) {
      assert.isTrue(openGround(side * fieldEdge, y))
      assert.isFalse(openGround(side * (fieldEdge + tile), y))
    }
  }
})

test('the central path leads to both crossings and the switch opens a walkable route to the chest', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    const field = new Adventure().practice
    const walk = (dir: keyof typeof directions, pixels: number) => {
      walker.press('walk', dir)
      walker.advance(pixels / 60, false, field.solid)
      walker.release('walk')
    }
    walker.reset()
    walker.switchMode(mode, field.solid)
    walk('north', -northYards.lowerCrossing)
    assert.equal(stationAt(walker.position), 0)
    for (const [dir, back, zone] of [['west', 'east', 7], ['east', 'west', 8]] as const) {
      walk(dir, 48)
      assert.equal(stationAt(walker.position), zone)
      walk(back, 48)
    }
    walk('north', northYards.lowerCrossing - northYards.crossing)
    walk('east', 48)
    assert.equal(stationAt(walker.position), 14)
    walk('west', 48 - stations[6].x)
    assert.equal(stationAt(walker.position), 6)
    assert.equal(field.label(walker.position, walker.facing), 'Talk')
    walk('north', 64)
    assert.equal(field.label(walker.position, walker.facing), 'Check')
    assert.isAbove(walker.position.y, field.props.find(p => p.kind === 'gate')!.y)
    walker.reset(stations[6])
    walk('east', 64)
    field.use(walker.position, 'north', directions.north)
    assert.match(field.message, /gate opened/)
    walk('west', 64)
    walk('north', 64)
    assert.equal(field.label(walker.position, 'west'), 'Open')
    assert.equal(field.use(walker.position, 'west', directions.west), 3)
  }
})
