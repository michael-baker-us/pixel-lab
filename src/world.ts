// The map is laid out in tiles. Drawing and movement use source pixels, with (0,0) at the practice hub.
export const tile = 16
export const halfWidth = 192,
  halfHeight = 400
export const mapTop = -80,
  mapHeight = 320
export type Point = { x: number; y: number }
export type Facing = 'north' | 'east' | 'south' | 'west'
export const directions: Record<Facing, Point> = {
  north: { x: 0, y: -1 },
  south: { x: 0, y: 1 },
  east: { x: 1, y: 0 },
  west: { x: -1, y: 0 },
}
export function at(column: number, row: number) {
  return { x: column * tile, y: row * tile }
}
export const spawn = at(0, 0)

export const stations = [
  { name: 'Center', ...spawn, facing: 'south' },
  { name: 'Monsters', ...at(-3, 0), facing: 'west' },
  { name: 'Grass', ...at(3, 0), facing: 'east' },
  { name: 'Movement', ...at(0, 6), facing: 'south' },
] as const
export function stationAt(p: Point) {
  if (p.y > 40) return 3
  if (p.x < -24) return 1
  if (p.x > 24) return 2
  return 0
}

// Leave a straight, unobstructed line from each arrival point to its first target.
export const nests = [
  [-71, 0],
  [-112, -21],
  [-112, 24],
  [-57, -27],
  [-60, 28],
]
export const beds = [
  { x: 64, y: -7, cols: 4, rows: 3 },
  { x: 48, y: -33, cols: 6, rows: 2 },
  { x: 48, y: 22, cols: 6, rows: 2 },
  { x: 101, y: -31, cols: 3, rows: 9 },
]
export const obstacles = [
  [-6, 7],
  [-5, 7],
  [-4, 7],
  [-2, 7],
  [2, 7],
  [4, 7],
  [5, 7],
  [6, 7],
  [-6, 8],
  [-2, 8],
  [0, 8],
  [2, 8],
  [6, 8],
  [-4, 9],
  [0, 9],
  [4, 9],
  [-6, 10],
  [-4, 10],
  [-2, 10],
  [2, 10],
  [4, 10],
  [6, 10],
  [-6, 11],
  [-2, 11],
  [0, 11],
  [2, 11],
  [6, 11],
].map(([x, y]) => at(x, y))

export function openGround(x: number, y: number) {
  if (Math.abs(x) > 8 * tile || y < -2 * tile || y > 12 * tile) return false
  // Three-cell-wide footbridge is the only crossing.
  if (y >= 3 * tile && y <= 5 * tile) return Math.abs(x) <= tile
  if ([2 * tile, 8 * tile].includes(Math.abs(x)) && Math.abs(y) === 2 * tile) return false
  if (Math.abs(x) === 2 * tile && y === 6 * tile) return false
  return !obstacles.some((p) => p.x === x && p.y === y)
}

export type Occupant = Point & { destination?: Point }
export function canStand(x: number, y: number, occupants: Occupant[] = []) {
  // A moving obstacle reserves both cells until the footfall.
  return (
    openGround(x, y) &&
    !occupants.some(
      (a) =>
        (Math.abs(a.x - x) < tile && Math.abs(a.y - y) < tile) ||
        (a.destination?.x === x && a.destination.y === y),
    )
  )
}
