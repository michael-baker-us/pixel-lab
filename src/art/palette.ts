// Shared inks. Each swatch has an explicit four-tone counterpart so grass, actors,
// buildings and the river keep their outlines even when they share a luminance.
const inks = {
  k: ['#222236', 0], // ink
  h: ['#5e4140', 1],
  b: ['#997051', 1],
  t: ['#ca955f', 2],
  f: ['#eec587', 3],
  w: ['#fff1c9', 3],
  s: ['#d9b77b', 2],
  r: ['#a33645', 1],
  a: ['#ea5644', 2],
  y: ['#f6bf54', 3],
  d: ['#16404a', 0],
  g: ['#27785b', 1],
  l: ['#61ae55', 2],
  v: ['#a6d768', 3],
  p: ['#c7e977', 3],
  n: ['#365275', 0],
  m: ['#387fbe', 1],
  c: ['#69bfcd', 2],
  i: ['#c1eae0', 3],
  x: ['#75459a', 1],
  X: ['#bc7dc2', 2],
  o: ['#e78039', 2],
  e: ['#1b9691', 2],
  j: ['#a7aaa2', 2],
  q: ['#717686', 1],
  u: ['#806284', 1],
  z: ['#ce8890', 2],
} as const
const lcd = ['#172e2c', '#46613b', '#94ac55', '#d5df88']
export const C = {} as Record<keyof typeof inks, string>
export function setPalette(mono: boolean) {
  for (const key of Object.keys(inks) as (keyof typeof inks)[]) {
    const [color, shade] = inks[key]
    C[key] = mono ? lcd[shade] : color
  }
}
setPalette(false)
