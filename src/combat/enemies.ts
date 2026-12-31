import { nests, type Occupant } from '../world/map.ts'
import { clear, distance } from './geometry.ts'

export type SpawnType = 'mixed' | 'heavy' | 'swift' | 'wisp'
export const spawnPoints = [...nests, [-88, 26], [-89, -27], [-125, 0]]
export function creatures(type: SpawnType = 'mixed', count = nests.length) {
  return spawnPoints.slice(0, count).map(([x, y], i) => {
    const hp = type === 'heavy' || (type === 'mixed' && i % 3 === 1) ? 2 : 1
    return {
      x,
      y,
      home: { x, y },
      hp,
      maxHp: hp,
      swift: type === 'swift',
      timer: 0,
      hurt: 0,
      phase: i * 1.4,
      hop: 0,
      recoil: { x: 0, y: 0, slide: 0, blocked: false },
    }
  })
}
export type Enemy = ReturnType<typeof creatures>[number]

export function moveEnemy(e: Enemy, dx: number, dy: number, residents: Occupant[]) {
  // Check the whole path even at low frame rates and maximum knockback.
  const steps = Math.ceil(Math.hypot(dx, dy))
  for (let i = 0; i < steps; i++) {
    const dest = { x: e.x + dx / steps, y: e.y + dy / steps }
    if (
      dest.x > -41 ||
      dest.x < -133 ||
      dest.y <= -62 || dest.y >= 38 ||
      !clear(dest) ||
      residents.some((other) => distance(other, dest) < 12)
    )
      return false
    e.x = dest.x
    e.y = dest.y
  }
  return true
}
