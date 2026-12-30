// The map is laid out in tiles. Drawing and movement use source pixels, with (0,0) at the crossroads.
export const tile = 16
export const halfWidth = 288,
  halfHeight = 224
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
export const roads: [number, number[][]][] = [
  [
    11,
    [
      [-13, 0],
      [13, 0],
    ],
  ],
  [
    11,
    [
      [0, -9],
      [0, 9],
    ],
  ],
  [
    8,
    [
      [-4, 0],
      [-4, -1],
    ],
  ],
  [
    8,
    [
      [11, -1],
      [11, 0],
    ],
  ],
  [
    9,
    [
      [-12, 0],
      [-12, -2],
      [-9, -2],
      [-9, -5],
      [-8, -5],
      [-8, -7],
      [-6, -7],
      [-6, -8],
      [-6, -7],
      [0, -7],
      [0, -8],
      [9, -8],
      [9, -7],
      [13, -7],
    ],
  ],
  [
    9,
    [
      [-11, 0],
      [-11, 1],
      [-13, 1],
      [-13, 3],
      [-14, 3],
      [-14, 8],
      [13, 8],
      [13, 9],
    ],
  ],
  [
    8,
    [
      [-11, 8],
      [-11, 7],
    ],
  ],
  [
    9,
    [
      [8, 0],
      [8, 5],
      [7, 5],
      [7, 8],
    ],
  ],
]
export const bridges = [
  [80, 0],
  [112, -128],
  [64, 128],
]
export const cottages = [
  [-64, -24, 0],
  [176, -24, 1],
  [-176, 104, 2],
  [-96, -136, 1],
]
export const gardens = [
  [-104, 48],
  [152, 96],
  [-216, -72],
]
export const people = [
  { ...at(-2, 2), style: 1 },
  { ...at(3, -1), style: 2 },
  { ...at(13, 4), style: 3 },
  { ...at(-8, -4), style: 4 },
  { ...at(-4, 9), style: 5 },
]
export const pets = [
  [-32, -16],
  [160, -16],
  [-192, 48],
  [32, -144],
]
export const homes = [...people, ...pets.map(([x, y]) => ({ x, y, style: 6 }))]
export type Kind = 'tree' | 'bush' | 'rock' | 'house' | 'fence' | 'rail' | 'sign' | 'mail'
export type Prop = Point & { kind: Kind; style: number }
export const props: Prop[] = []
const blocked = new Set<string>()
function block(x: number, y: number) {
  blocked.add(x + ',' + y)
}
function put(kind: Kind, x: number, y: number, style = 0) {
  props.push({ kind, x, y, style })
}
// River bends follow the tile edges. The low banks are drawn a few pixels inside the water.
export function river(y: number) {
  const row = Math.round(y / tile)
  return tile * (row <= -5 ? 7 : row <= -3 ? 6 : row <= 3 ? 5 : 4)
}
export function breadth(_y: number) {
  return tile * 1.5 - 2
}

for (const [x, y, style] of cottages) {
  put('house', x, y, style)
  for (let dx = -2; dx <= 2; dx++)
    for (let dy = 0; dy < 3; dy++) block(x + dx * tile, y - tile / 2 - dy * tile)
  put('mail', x + tile, y + tile / 2, style === 0 ? 1 : 0)
  block(x + tile, y + tile / 2)
}
for (const [x, y] of bridges) {
  put('rail', x, y - 10, 4)
  put('rail', x, y + 13, 4)
}
function fence(left: number, row: number, count: number) {
  // End posts sit inside the first and last occupied cells.
  put('fence', (left + (count - 1) / 2) * tile, row * tile + 2, count)
  for (let i = 0; i < count; i++) block((left + i) * tile, row * tile)
}
for (const [x, y, n] of [
  [-8, -1, 2],
  [2, -3, 2],
  [2, 2, 2],
  [10, 2, 3],
  [-7, 2, 4],
  [-7, 4, 4],
  [9, 7, 4],
  [-14, -3, 4],
  [-12, 2, 3],
  [-4, 6, 2],
  [2, 10, 2],
  [10, -6, 2],
  [-3, -9, 2],
])
  fence(x, y, n)

function feature(kind: Kind, col: number, row: number, style = 0) {
  const { x, y } = at(col, row)
  put(kind, x, y, style)
  block(x, y)
}
for (const [x, y] of [
  [1, -1],
  [-10, 1],
  [8, -1],
  [-2, 7],
  [2, -7],
])
  feature('sign', x, y)

for (let y = -14; y <= 15; y++) {
  for (let x = -19; x <= 19; x += 2) {
    if ((Math.abs(x) > 14 || y < -10 || y > 10) && y % 2 === 0) {
      feature('tree', x, y + 1, Math.abs(x * 7 + y * 3) % 4)
    }
  }
}
const clusters: Partial<Record<Kind, number[][]>> = {
  tree: [
    [-8, -3],
    [-10, -3],
    [-7, -6],
    [-10, -7],
    [-13, -7],
    [-13, -1],
    [-2, -5],
    [-5, -6],
    [2, -4],
    [4, -4],
    [2, -6],
    [4, -6],
    [10, -8],
    [12, -8],
    [13, -5],
    [-9, 3],
    [-10, 5],
    [-6, 6],
    [-2, 6],
    [2, 5],
    [7, 4],
    [9, 4],
    [11, 4],
    [8, 6],
    [14, 8],
    [7, 10],
    [-8, 10],
    [-12, 10],
    [-14, 10],
    [-1, 10],
  ],
  bush: [
    [-7, -2],
    [-1, -2],
    [-9, -6],
    [-11, -6],
    [3, -2],
    [4, -3],
    [8, -2],
    [13, -2],
    [12, -6],
    [3, -7],
    [-3, -5],
    [-9, 2],
    [-8, 3],
    [-2, 4],
    [2, 3],
    [7, 3],
    [9, 3],
    [12, 3],
    [-5, 6],
    [-8, 7],
    [-6, 10],
    [6, 4],
    [8, 7],
    [10, 9],
    [-8, 5],
  ],
  rock: [
    [-8, -2],
    [1, 4],
    [-5, -5],
    [-12, -6],
    [5, -6],
    [10, -5],
    [11, 3],
    [-8, 6],
    [12, 9],
    [-3, 10],
  ],
}
for (const kind of ['tree', 'bush', 'rock'] as const) {
  clusters[kind]!.forEach(([x, y], i) => feature(kind, x, y, (i * 7 + 3) % 12))
}

export function openGround(x: number, y: number) {
  if (Math.abs(x) > 14 * tile || y < -9 * tile || y > 10 * tile || blocked.has(x + ',' + y)) return false
  return Math.abs(x - river(y)) > breadth(y) || bridges.some(([, by]) => by === y)
}

export type Occupant = Point & { destination?: Point }
export function canStand(x: number, y: number, occupants: Occupant[] = homes) {
  // A moving resident reserves both cells until the footfall.
  return (
    openGround(x, y) &&
    !occupants.some(
      (a) =>
        (Math.abs(a.x - x) < tile && Math.abs(a.y - y) < tile) ||
        (a.destination?.x === x && a.destination.y === y),
    )
  )
}
