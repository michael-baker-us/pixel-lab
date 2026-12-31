// The map is laid out in tiles. Drawing and movement use source pixels, with (0,0) at the practice hub.
export const tile = 16
export const halfWidth = 368,
  halfHeight = 1024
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

export const gliderField = { halfWidth: 336, top: 400, bottom: 736 }
export const paddock = {
  west: -gliderField.halfWidth, east: gliderField.halfWidth,
  north: -448 - (gliderField.bottom - gliderField.top), south: -448, gate: -256,
}
export const mapTop = paddock.north - 3 * tile
export const mapHeight = gliderField.bottom + 2 * tile - mapTop
export const track = { left: -160, right: 160, y: -608, radius: 112 }
export const saddle = { x: -128, y: track.y + track.radius }

export const stations = [
  { name: 'Center', ...spawn, facing: 'south' },
  { name: 'Monsters', ...at(-3, 0), facing: 'west' },
  { name: 'Grass', ...at(3, 0), facing: 'east' },
  { name: 'Movement', ...at(0, 6), facing: 'south' },
  { name: 'Dummies', ...at(-13, 0), facing: 'west' },
  { name: 'Shield range', ...at(12, 0), facing: 'east' },
  { name: 'Interactions', ...at(-11, -9), facing: 'west' },
  { name: 'Objects', ...at(0, -9), facing: 'north' },
  { name: 'Terrain', ...at(6, -10), facing: 'east' },
  { name: 'Traversal', ...at(-14, 10), facing: 'north' },
  { name: 'Items', ...at(12, 9), facing: 'east' },
  { name: 'Climbing', ...at(-11, 21), facing: 'north' },
  { name: 'Swimming', ...at(3, 19), facing: 'east' },
  { name: 'Gliding', ...at(-10, 32), facing: 'east' },
  { name: 'Last Stand', ...at(10, -21), facing: 'east' },
  { name: 'Riding', x: saddle.x - 2 * tile, y: saddle.y, facing: 'east' },
] as const
export const shortcuts = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'T', 'F', 'G', 'P', 'N', 'K']
export const hay = [at(-4, -35), at(-3, -35), at(3, -41), at(4, -41)]
export const horseshoes = [
  { x: -64, y: saddle.y },
  { x: track.right + track.radius, y: track.y },
  { x: 0, y: track.y - track.radius },
  { x: track.left - track.radius, y: track.y },
  { x: track.left - 2 * tile, y: saddle.y },
]
// The south passage stays open on foot. Riders stop at the rail.
export const ridingGate = [-1, 0, 1].map(i => ({ x: paddock.gate + i * tile, y: paddock.south + tile }))
export const summit = stations[13]
// Tile centers along the rim. A ring of solid tiles separates the meadow
// from the summit, except at the foot of the stairs.
export const gliderCliff = {
  west: summit.x - 2 * tile,
  east: summit.x + 2 * tile,
  north: summit.y - 2 * tile,
  south: summit.y + 2 * tile,
  height: 4 * tile,
  stairs: summit.x - tile,
}
export const cliffBase = {
  west: gliderCliff.west - 2 * tile,
  east: gliderCliff.east + 2 * tile,
  north: gliderCliff.north - 2 * tile,
  south: gliderCliff.south + gliderCliff.height + tile,
}
export function overCliff(x: number, y: number) {
  return x > cliffBase.west && x < cliffBase.east && y > cliffBase.north && y < cliffBase.south
}
export const updraft = at(0, 39)
// Flight uses the projected center. Place each shadow on the terrain below it,
// keeping the north shadow on the grass just behind the cliff.
export const feathers = [
  { x: 128, y: 548, shadowY: 576 },
  { x: 240, y: 598, shadowY: 624 },
  { x: -272, y: 520, shadowY: 576 },
  { x: summit.x, y: 444, shadowY: 462 },
  { x: summit.x, y: 648, shadowY: 684 },
]
export const landingPads = [
  { ...at(6, 33), name: 'Near' },
  { ...at(12, 36), name: 'Center' },
  { ...at(20, 39), name: 'Far' },
  { x: 20 - gliderField.halfWidth, y: summit.y + gliderCliff.height, name: 'West' },
  { x: summit.x, y: gliderField.top + 20, name: 'North' },
  { x: summit.x, y: gliderField.bottom - 20, name: 'South' },
]
export function onSummit(p: Point) {
  const { west, east, north, south } = gliderCliff
  return p.x >= west - 4 && p.x <= east + 4 && p.y >= north - 5 && p.y < south + tile / 2
}
export function stationAt(p: Point) {
  if (p.y < paddock.south + tile / 2) return 15
  if (p.y < -264 && p.x >= 64) return 14
  if (p.y >= 392) return 13
  if (p.y >= 232 && p.x <= -24) return 11
  if (p.y >= 232 && p.x >= 24) return 12
  if (p.y < -56) return p.x < -80 ? 6 : p.x > 80 ? 8 : 7
  if (p.x < -144) return p.y > 40 ? 9 : 4
  if (p.x > 144) return p.y > 40 ? 10 : 5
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

// The same cells define the handholds, collision openings and climbing poses.
// Center lines run from the foot of the cliff to its lip, in traversal order.
export const ladder = [at(-11, 21), at(-11, 16)]
export const vineRoute = [at(-6, 21), at(-6, 19), at(-8, 19), at(-8, 16)]
export const vineBerry = { x: (vineRoute[1].x + vineRoute[2].x) / 2, y: vineRoute[1].y }
export const ladderX = ladder[0].x
export const climbRoutes = [ladder, vineRoute]
export const poolRocks = [at(9, 18), at(12, 20), at(15, 21)]
export const rings = [at(6, 19), at(10, 21), at(14, 17)]
export function staminaPickupAt(p: Point) {
  if (Math.hypot(p.x - vineBerry.x, p.y - vineBerry.y) <= 7) return vineBerry
  return rings.find((ring) => Math.hypot(p.x - ring.x, p.y - ring.y) < 12)
}
export function cliffRoute(x: number, y: number) {
  if (y < 272 || y > 320) return
  if (x === ladderX) return 'ladder'
  const [, right, left] = vineRoute
  if (y === right.y ? x >= left.x && x <= right.x : x === (y < right.y ? left.x : right.x))
    return 'vine'
}
export function climbAt(p: Point) {
  if (p.x >= 0 || p.y <= 261 || p.y >= 331) return
  const row = Math.max(272, Math.min(320, Math.round(p.y / tile) * tile))
  return cliffRoute(Math.round(p.x / tile) * tile, row)
}
export function outdoorActivity(p: Point) {
  if (p.y >= 248 && p.y < 360 && p.x >= 56 && p.x < 264) return 'swim'
  if (climbAt(p)) return 'climb'
}
export const surfaces = ['water', 'mud', 'ice', 'reeds'] as const
export function terrain(p: Point) {
  if (p.y >= -200 && p.y < -120 && p.x >= 120 && p.x < 248) return surfaces[Math.floor((p.x - 120) / 32)]
  if (Math.abs(p.x - gliderCliff.stairs) <= 4 &&
      p.y >= gliderCliff.south + tile / 2 && p.y < cliffBase.south - tile / 2) return 'stairs'
  if (p.x <= -152 && p.y >= 136 && p.y < 152) return 'stairs'
  return 'grass'
}
export function ledge(x: number, y: number) {
  return y === 144 && x <= -192 && x >= -256
}
export function openGround(x: number, y: number) {
  const ax = Math.abs(x)
  if (y > 23 * tile) {
    if (y < gliderField.top) return ax <= tile
    if (ax > gliderField.halfWidth || y > gliderField.bottom) return false
    if (!overCliff(x, y)) return true
    if (y > gliderCliff.south) return x === gliderCliff.stairs
    return onSummit({ x, y })
  }
  if (y < -208) {
    if (y <= paddock.south)
      return y >= paddock.north && x >= paddock.west && x <= paddock.east &&
        !hay.some(bale => x === bale.x && y === bale.y)
    if (Math.abs(x - paddock.gate) <= tile) return true
    return y >= -400 && Math.abs(x - 192) <= (y > -272 ? tile : 96)
  }
  if (ax > 18 * tile) return false
  if (y > 12 * tile) {
    if (y < 240) return ax <= 16
    if (x === -32) return y >= 336
    if (x < -32 && y >= 272 && y <= 320) return !!cliffRoute(x, y)
    return !poolRocks.some((p) => p.x === x && p.y === y)
  }
  if (y <= -7 * tile) {
    if (ax > 17 * tile) return false
    if (ax === 5 * tile) return y === -9 * tile || y === -10 * tile
    // Passage behind the gate in the interaction yard.
    if (y === -12 * tile && x >= -224 && x <= -128) return x === -176
    return true
  }
  if (y < -2 * tile) return ax <= tile
  if (ledge(x, y)) return false
  if (ax === 9 * tile) return Math.abs(y) <= tile || Math.abs(y - 144) <= tile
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
