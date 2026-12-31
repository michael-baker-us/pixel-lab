import { Art } from './pixel.ts'
import { C } from './palette.ts'

export function icons() {
  const shapes = {
    gem: [
      '....kkkk....',
      '...kywwyk...',
      '..kywwyyok..',
      '..kwwyoytk..',
      '..kyyoyotk..',
      '..kyoyyotk..',
      '..kyoyyotk..',
      '..koyyootk..',
      '...kyoook...',
      '....kkkk....',
    ],
    strike: [
      '.........kkk',
      '........kwck',
      '.......kwcck',
      '......kwick.',
      '..k..kwick..',
      '..kykwick...',
      '..kyyick....',
      '...kyyk.....',
      '..ktkyyk....',
      '.ktk.kkk....',
      'kyk.........',
      'kk..........',
    ],
    mapIcon: [
      '....kk....kk',
      '..kkwwkkkksk',
      'kkwwlwwwkwwk',
      'kwglgwwrwwwk',
      'kwllwwrarwwk',
      'kwkwwwkrkclk',
      'kcwccwwkcclk',
      'kwwwwccwwlkk',
      'kwwkkwwwkk..',
      'kkk..kkk....',
    ],
    settings: [
      '............',
      'kkkkkkkkkkkk',
      'kkkkkkkkkkkk',
      '............',
      '............',
      'kkkkkkkkkkkk',
      'kkkkkkkkkkkk',
      '............',
      '............',
      'kkkkkkkkkkkk',
      'kkkkkkkkkkkk',
    ],
  }
  for (const [id, rows] of Object.entries(shapes)) {
    const p = new Art(12, rows.length)
    p.stamp(0, 0, rows, C)
    document.getElementById(id)!.replaceChildren(p.canvas)
  }
}

export function hearts(health: number) {
  const art = new Art(35, 10)
  const rows = [
    '.kkk...kkk.',
    'kaaakkkaaak',
    'kawwaaaaaak',
    'kawaaaaaaak',
    'kaaaaaaaark',
    '.kaaaaaark.',
    '..kaaaark..',
    '...kaark...',
    '....krk....',
    '.....k.....',
  ]
  const empty = { ...C, a: C.q, r: C.h, w: C.j }
  for (let i = 0; i < 3; i++) {
    const fill = health - i
    art.stamp(i * 12, 0, rows, fill >= 1 ? C : empty)
    if (fill === 0.5) art.stamp(i * 12, 0, rows.map((row) => row.slice(0, 6)), C)
  }
  const el = document.getElementById('hearts')!
  el.replaceChildren(art.canvas)
  el.setAttribute('aria-label', health + ' of 3 hearts')
}
