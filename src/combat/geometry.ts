import { openGround, tile, type Point } from '../world/map.ts'

// Keep the full shove on the dominant axis, including glancing and diagonal hits.
export function impulse(direction: Point, pixels: number) {
  const scale = pixels / (Math.max(Math.abs(direction.x), Math.abs(direction.y)) || 1)
  return { x: direction.x * scale, y: direction.y * scale }
}

export const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y)
export function clear(p: Point) {
  return openGround(Math.round(p.x / tile) * tile, Math.round(p.y / tile) * tile)
}
export function inArc(origin: Point, target: Point, heading: number, halfAngle: number, reach: number) {
  const r = distance(origin, target)
  if (r > reach + 3) return false
  const a = Math.atan2(target.y - origin.y, target.x - origin.x) - heading
  const angle = Math.atan2(Math.sin(a), Math.cos(a))
  if (r > 6 && Math.abs(angle) > halfAngle + 0.28) return false
  for (let i = 4; i < r; i += 4) {
    if (
      !clear({
        x: origin.x + ((target.x - origin.x) * i) / r,
        y: origin.y + ((target.y - origin.y) * i) / r,
      })
    )
      return false
  }
  return true
}
