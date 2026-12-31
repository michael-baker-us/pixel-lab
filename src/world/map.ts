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

// Tile centers are walkable up to the same edge in every row of the grounds.
export const fieldEdge = 21 * tile
export const courtEdge = fieldEdge + tile / 2
export const northYards = {
  center: 184, width: 320, north: -424, south: -248,
  crossing: -336, lowerCrossing: -160,
  westPath: -288, eastPath: 192,
}
export const enclosure = { left: -224, right: -128, gate: -176, front: -368 }
export const terrainStrip = { left: 88, width: 48, top: -208, bottom: -112 }
export const pond = { left: 56, right: 312, top: 248, bottom: 360 }
export const gliderField = { halfWidth: fieldEdge, top: 400, bottom: 736 }
export const paddock = {
  west: -gliderField.halfWidth, east: gliderField.halfWidth,
  north: -448 - (gliderField.bottom - gliderField.top), south: -448, gate: -256,
}
export const mapTop = paddock.north - 3 * tile
export const lake = { top: 784, shore: 832, bottom: 1168, divider: -64, edge: fieldEdge }
export const mapHeight = lake.bottom + 2 * tile - mapTop
export const fishingPier = at(-12, 55)
export const marina = at(3, 55)
export const mooring = at(3, 57)
export const island = at(9, 64)
export const buoys = [at(3, 69), at(15, 69), at(15, 59), at(3, 59)]
export const track = { left: -160, right: 160, y: -608, radius: 112 }
export const saddle = { x: -128, y: track.y + track.radius }

export const stations = [
  { name: 'Center', ...spawn, facing: 'south' },
  { name: 'Monsters', ...at(-3, 0), facing: 'west' },
  { name: 'Grass', ...at(3, 0), facing: 'east' },
  { name: 'Movement', ...at(0, 6), facing: 'south' },
  { name: 'Dummies', ...at(-13, 0), facing: 'west' },
  { name: 'Shield range', ...at(12, 0), facing: 'east' },
  { name: 'Interactions', ...at(-11, -21), facing: 'west' },
  { name: 'Objects', ...at(-11, -9), facing: 'north' },
  { name: 'Terrain', ...at(4, -10), facing: 'east' },
  { name: 'Traversal', ...at(-14, 10), facing: 'north' },
  { name: 'Items', ...at(12, 9), facing: 'east' },
  { name: 'Climbing', ...at(-11, 21), facing: 'north' },
  { name: 'Swimming', ...at(3, 19), facing: 'east' },
  { name: 'Gliding', ...at(-10, 32), facing: 'east' },
  { name: 'Last Stand', ...at(10, -21), facing: 'east' },
  { name: 'Riding', x: saddle.x - 2 * tile, y: saddle.y, facing: 'east' },
  { name: 'Fishing', ...fishingPier, facing: 'south' },
  { name: 'Sailing', ...marina, facing: 'south' },
] as const
export const shortcuts = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'T', 'F', 'G', 'P', 'N', 'K', 'I', 'O']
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
  if (p.y >= lake.top - tile / 2) return p.x < lake.divider ? 16 : 17
  if (p.y < paddock.south + tile / 2) return 15
  if (p.y < -88 && Math.abs(p.x) < 24) return 0
  if (p.y < -232) return p.x < 0 ? 6 : 14
  if (p.y >= 392) return 13
  if (p.y >= 232 && p.x <= -24) return 11
  if (p.y >= 232 && p.x >= 24) return 12
  if (p.y < -88) return p.x < 0 ? 7 : 8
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
  [-112, -42],
  [-112, 24],
  [-64, -45],
  [-60, 28],
]
export const beds = [
  { x: 64, y: -7, cols: 4, rows: 3 },
  { x: 48, y: -53, cols: 6, rows: 4 },
  { x: 48, y: 22, cols: 6, rows: 2 },
  { x: 101, y: -53, cols: 3, rows: 12 },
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
  if (p.y >= pond.top && p.y < pond.bottom && p.x >= pond.left && p.x < pond.right) return 'swim'
  if (climbAt(p)) return 'climb'
}
export const surfaces = ['water', 'mud', 'ice', 'reeds'] as const
export function terrain(p: Point) {
  const { top, bottom, left, width } = terrainStrip
  if (p.y >= top && p.y < bottom && p.x >= left && p.x < left + width * surfaces.length)
    return surfaces[Math.floor((p.x - left) / width)]
  if (Math.abs(p.x - gliderCliff.stairs) <= 4 &&
      p.y >= gliderCliff.south + tile / 2 && p.y < cliffBase.south - tile / 2) return 'stairs'
  if (p.x <= -152 && p.y >= 136 && p.y < 152) return 'stairs'
  return 'grass'
}
export function ledge(x: number, y: number) {
  return y === 144 && x <= -192 && x >= -304
}
export function openGround(x: number, y: number) {
  const ax = Math.abs(x)
  if (y > gliderField.bottom) {
    if (y < lake.top) return ax <= tile
    if (y <= lake.shore) return ax <= lake.edge
    return y <= marina.y && (Math.abs(x - marina.x) <= tile || Math.abs(x - fishingPier.x) <= tile)
  }
  if (y > 23 * tile) {
    if (y < gliderField.top) return ax <= tile
    if (ax > gliderField.halfWidth) return false
    if (!overCliff(x, y)) return true
    if (y > gliderCliff.south) return x === gliderCliff.stairs
    return onSummit({ x, y })
  }
  if (ax > fieldEdge) return false
  if (y <= paddock.south) return y >= paddock.north && !hay.some(bale => x === bale.x && y === bale.y)
  if (y < northYards.north) return Math.abs(x - paddock.gate) <= tile
  if (ax <= tile && y < -72) return y >= northYards.crossing - tile
  if (y < northYards.south) {
    const { left, right, front, gate } = enclosure
    if (y <= front && (x === left || x === right)) return false
    return y !== front || x < left || x > right || x === gate
  }
  if (y < -216) return Math.abs(x - northYards.westPath) <= tile || Math.abs(x - northYards.eastPath) <= tile
  if (y < -88) return true
  if (y < -72) return false
  if (y > 13 * tile) {
    if (y < 240) return ax <= 16
    if (x === -32) return y >= 336
    if (x < -32 && y >= 272 && y <= 320) return !!cliffRoute(x, y)
    return !poolRocks.some((p) => p.x === x && p.y === y)
  }
  if (ledge(x, y)) return false
  if (ax === 9 * tile) return Math.abs(y) <= tile || Math.abs(y - 144) <= tile
  // Three-cell-wide footbridge is the only crossing.
  if (y >= 3 * tile && y <= 5 * tile) return Math.abs(x) <= tile
  if ([2 * tile, 8 * tile].includes(Math.abs(x)) && (y === 2 * tile || y === -4 * tile)) return false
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
