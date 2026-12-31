import { Art } from '../pixel.ts'
import { C } from '../palette.ts'

// A repeating 32-pixel canopy built out of small overlapping leaf clusters.
export function foliage(seed: number, small = false, fruit = false) {
  const p = new Art(36, 40, 18, 38)
  const leaf = { ...C, k: C.d, b: C.g, g: C.l, l: C.v }
  function tuft(x: number, y: number, bright = false) {
    p.stamp(
      x - 6,
      y - 6,
      [
        '....kkk......',
        '..kkgggkkk...',
        '.kggllggggk..',
        '.kglgggglggk.',
        'kggggbgggggk.',
        'kggbggggbggbk',
        'kgblgbgbgggbk',
        '.kgggggggbbk.',
        '.kbbgbbbgbbk.',
        '..kkbbkbkkk..',
        '....kk.k.....',
      ],
      bright ? leaf : { ...leaf, l: C.l, g: C.g, b: C.d },
    )
  }
  if (small) {
    tuft(-4, -4)
    tuft(4, -4, true)
    tuft(0, -8, true)
  } else {
    p.stamp(
      -8,
      -13,
      [
        '...kbbbbbbbbk...',
        '...khbbbbbbhk...',
        '...khbbbbbbhk...',
        '...khhbbbbbhk...',
        '...khbhbbhbhk...',
        '...khbhttbbhk...',
        '...khbhttbbhk...',
        '...khbhtbbbhk...',
        '..kbhbtbbhbbhk..',
        '..khbhbbbhbbhk..',
        '.kbhbbbhhbbhbhk.',
        'kbhbhhbbbbhhbhhk',
        'kkkggkkkkkkggkkk',
      ],
      C,
    )
    for (const x of [-9, 0, 9]) tuft(x, -11)
    tuft(-10, -17, true)
    tuft(10, -17)
    tuft(0, -14, true)
    tuft(-6, -23, true)
    tuft(6, -23, true)
    tuft(0, -29, true)
    if (seed % 3 === 2) tuft(5, -17, true)
  }
  if (fruit)
    for (const [x, y] of small
      ? [
          [-3, -9],
          [4, -6],
        ]
      : [
          [-9, -18],
          [3, -25],
          [8, -14],
          [-2, -11],
        ]) {
      p.stamp(x - 2, y - 2, ['..d..', '.kkk.', 'kaaak', 'karak', '.kkk.'], C)
    }
  return p
}

export function stone(_seed: number) {
  const p = new Art(16, 16, 8, 14)
  p.stamp(
    -8,
    -12,
    [
      '.....kkkkkk.....',
      '...kkcccccuk....',
      '..kcccccccuuk...',
      '.kccciiccuuunk..',
      '.kcccccccuuunk..',
      'kuucccccuuununk.',
      'kcuucccuuunnunk.',
      'kccuukuuunnunnk.',
      'kcuuunkunnnunnk.',
      '.kuunnkunnnnnk..',
      '..kkknnnnkkkk...',
      '....kkkkk.......',
    ],
    C,
  )
  return p
}
export function flower(p: Art, x: number, y: number, tone: number) {
  p.stamp(x - 2, y - 5, ['..a..', '.awa.', 'aayaa', '.dad.', 'gl.dg', '.gdg.'], {
    ...C,
    a: [C.a, C.w, C.y, C.z][tone],
    w: C.y,
    y: C.r,
  })
}
