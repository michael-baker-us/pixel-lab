import { buoys, island, lake, marina, mooring, type Point } from '../world/map.ts'

function clearWater(x: number, y: number) {
  if (Math.abs(x - marina.x) < 46 && y < mooring.y) return false
  return Math.hypot(x - island.x, y - island.y) >= 52
}

export class Sailing {
  position = { ...mooring }
  velocity = { x: 0, y: 0 }
  elapsed = 0
  passed = 0

  get target() {
    return buoys[this.passed]
  }

  get status() {
    const time = this.elapsed.toFixed(1) + 's'
    return this.target ? 'Buoys ' + this.passed + ' / ' + buoys.length + ' · ' + time : 'Finished! · ' + time
  }

  // The sail fills gradually and carries the hull a short way after steering stops.
  step(aim: Point) {
    const v = this.velocity
    const speed = 2 / Math.max(1, Math.hypot(aim.x, aim.y))
    v.x += (aim.x * speed - v.x) * 0.1
    v.y += (aim.y * speed - v.y) * 0.1
    const p = this.position
    const x = Math.max(lake.divider + 24, Math.min(lake.edge - 20, p.x + v.x))
    const y = Math.max(lake.shore + 32, Math.min(lake.bottom - 20, p.y + v.y))
    // Slide along the island or pier and lose momentum against blocked edges.
    if (x !== p.x && clearWater(x, p.y)) p.x = x
    else v.x = 0
    if (y !== p.y && clearWater(p.x, y)) p.y = y
    else v.y = 0

    if (!this.target) return
    if (this.elapsed || aim.x || aim.y) this.elapsed += 1 / 60
    if (Math.hypot(this.target.x - p.x, this.target.y - p.y) <= 22) {
      this.passed++
      return 'pickup'
    }
  }
}
