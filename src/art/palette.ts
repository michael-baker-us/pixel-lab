// Day, night and four-tone index. Keep warnings and pickups bright in moonlight.
const inks = {
  k: ['#222236', '#10122a', 0], // ink
  h: ['#5e4140', '#30213f', 1],
  b: ['#997051', '#604060', 1],
  t: ['#ca955f', '#92617a', 2],
  f: ['#eec587', '#776f9c', 3],
  F: ['#eec587', '#f4c4a9', 3], // skin
  S: ['#d9b77b', '#c18486', 2],
  w: ['#fff1c9', '#dbedff', 3],
  s: ['#d9b77b', '#554e78', 2],
  r: ['#a33645', '#932957', 1],
  a: ['#ea5644', '#fe6561', 2],
  y: ['#f6bf54', '#ffcd64', 3],
  d: ['#16404a', '#101f40', 0],
  g: ['#27785b', '#163e55', 1],
  l: ['#61ae55', '#185460', 2],
  v: ['#a6d768', '#2b706f', 3],
  p: ['#c7e977', '#529a91', 3],
  n: ['#365275', '#1b2650', 0],
  m: ['#387fbe', '#254980', 1],
  c: ['#69bfcd', '#488cc0', 2],
  i: ['#c1eae0', '#90cedd', 3],
  x: ['#75459a', '#613e91', 1],
  X: ['#bc7dc2', '#c587eb', 2],
  o: ['#e78039', '#f1884d', 2],
  e: ['#1b9691', '#2cb4b1', 2],
  j: ['#a7aaa2', '#8287ad', 2],
  q: ['#717686', '#4c5077', 1],
  u: ['#806284', '#554877', 1],
  z: ['#ce8890', '#c4789b', 2],
} as const
const lcd = ['#172e2c', '#46613b', '#94ac55', '#d5df88']
const moon = ['#0c122b', '#374974', '#6089b7', '#94bde4']
export let isNight = false
export let isMono = false
export const C = {} as Record<keyof typeof inks, string>
export function setPalette(mono: boolean, night = false) {
  isNight = night
  isMono = mono
  const tones = night ? moon : lcd
  for (const key of Object.keys(inks) as (keyof typeof inks)[]) {
    const [daylight, moonlight, shade] = inks[key]
    C[key] = mono ? tones[shade] : night ? moonlight : daylight
  }
}
setPalette(false)
