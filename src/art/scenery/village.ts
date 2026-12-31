import { Art } from '../pixel.ts'
import { C } from '../palette.ts'
import { flower } from './grove.ts'

export function house(style: number) {
  if (style === 0) return sunGate()
  const p = new Art(80, 64, 40, 60)
  const roof = [
    { a: C.a, r: C.r },
    { a: C.m, r: C.n },
    { a: C.t, r: C.h },
  ][style]
  p.rect(-34, -33, 68, 34, C.k)
  p.rect(-32, -30, 64, 29, C.w)
  p.rect(-32, -29, 64, 9, C.f)
  for (const x of [-33, -12, 9, 30]) {
    p.rect(x, -25, 4, 24, C.h)
    p.rect(x + 1, -24, 2, 22, C.t)
  }
  for (let x = -32; x < 32; x += 8) {
    p.rect(x, -4, 8, 4, C.h)
    p.rect(x, -4, 7, 3, C.b)
  }
  // Recessed door and stone threshold.
  p.rect(-9, -22, 18, 22, C.k)
  p.rect(-8, -21, 16, 21, C.h)
  p.rect(-6, -20, 12, 20, C.t)
  for (const x of [-4, -1, 2, 5]) p.rect(x, -11, 1, 11, C.b)
  p.rect(-5, -19, 10, 8, C.k)
  p.rect(-4, -18, 8, 6, C.c)
  p.rect(-1, -18, 2, 6, C.h)
  p.rect(3, -8, 3, 3, C.k)
  p.rect(3, -8, 2, 2, C.y)
  p.rect(-10, -1, 20, 4, C.k)
  p.rect(-9, 0, 18, 2, C.s)
  for (const x of [-21, 21]) {
    p.rect(x - 7, -19, 14, 13, C.h)
    p.rect(x - 6, -18, 12, 11, C.k)
    for (const u of [-5, 1])
      for (const v of [-17, -12]) {
        p.rect(x + u, v, 4, 4, C.c)
        p.rect(x + u, v, 4, 1, C.m)
      }
    p.rect(x - 8, -8, 16, 5, C.h)
    p.rect(x - 7, -7, 14, 2, C.t)
    for (let i = -5; i < 7; i += 5) flower(p, x + i, -7, i === 0 ? 2 : 0)
  }
  // Flat courses of roof tiles, with a staggered seam every eight pixels.
  for (let j = 0; j < 26; j++) {
    const x = 31 + Math.floor(j / 4)
    p.rect(-x, -53 + j, 2 * x, 1, C.k)
    p.rect(-x + 2, -53 + j, 2 * x - 4, 1, j % 6 === 4 ? roof.r : roof.a)
    for (let i = -x + 6 + (Math.floor(j / 6) % 2) * 4; i < x - 2; i += 8) {
      if (j % 6 >= 2) p.rect(i, -53 + j, 1, 1, roof.r)
    }
  }
  p.rect(-38, -28, 76, 5, C.k)
  p.rect(-37, -27, 74, 2, roof.r)
  p.rect(-32, -55, 64, 5, C.k)
  p.rect(-31, -54, 62, 2, roof.a)
  p.rect(-31, -52, 62, 1, roof.r)
  for (let i = -30; i < 32; i += 8) p.rect(i, -54, 1, 3, roof.r)
  p.rect(18, -59, 10, 12, C.k)
  p.rect(19, -58, 8, 10, C.b)
  p.rect(20, -54, 5, 2, C.h)
  p.rect(17, -60, 12, 4, C.k)
  p.rect(18, -59, 10, 2, C.t)
  for (let i = 0; i <= 17; i++) {
    p.rect(-i, -42 + i, 2 * i + 1, 1, C.k)
    if (i > 3) p.rect(3 - i, -42 + i, 2 * i - 5, 1, C.f)
  }
  for (const d of [-1, 1]) {
    p.line(-2, -44, d * 17 - 2, -27, C.k, 4)
    p.line(-1, -43, d * 17 - 1, -26, C.t, 2)
  }
  p.stamp(
    -4,
    -35,
    [
      '..kkkkk..',
      '.khhhhhk.',
      'khcchcchk',
      'khcchcchk',
      'khhhhhhhk',
      'khcchcchk',
      'khcchcchk',
      '.khhhhhk.',
      '..kkkkk..',
    ],
    C,
  )
  return p
}

export function fence(spans: number, rail = false) {
  const w = rail ? 56 : spans * 16
  const p = new Art(w, 16, w / 2, 14)
  p.rect(-w / 2, -10, w, rail ? 6 : 7, C.k)
  p.rect(-w / 2, -9, w, rail ? 4 : 5, C.t)
  p.rect(-w / 2, -7, w, 1, C.b)
  for (let i = 0; i < spans; i++) {
    const x = -w / 2 + Math.round((i * (w - 8)) / (spans - 1))
    p.stamp(
      x,
      -14,
      [
        '.kkkkkk.',
        'kttttttk',
        'ktbbbbtk',
        'kttttttk',
        'khhhhhhk',
        '.ktttbk.',
        '.ktbtbk.',
        '.ktttbk.',
        '.ktttbk.',
        '.kttbbk.',
        '.kbtbbk.',
        '.kbtbbk.',
        '.kbbbbk.',
        '.kkkkkk.',
      ],
      rail ? { ...C, t: C.s } : C,
    )
  }
  return p
}
export function deck(p: Art, x: number, y: number) {
  p.rect(x - 27, y - 13, 54, 28, C.k)
  for (let u = x - 26; u < x + 26; u += 5) {
    p.rect(u, y - 12, 4, 25, C.t)
    p.rect(u + 1, y - 8, 1, 2, C.h)
    p.rect(u + 2, y + 7, 1, 2, C.h)
    p.rect(u + 2, y - 3 + (u % 3), 1, 5, C.b)
  }
}
export function sign(mail = false) {
  const p = new Art(20, 20, 10, 18)
  p.rect(-2, -10, 5, 11, C.k)
  p.rect(-1, -9, 3, 9, C.b)
  if (mail)
    p.stamp(
      -7,
      -15,
      [
        '..........kkk.',
        '..........kak.',
        '...kkkkkk.kak.',
        '..kaaaaak.kkk.',
        '.kaaaaaaakk...',
        'kaakkkkkakk...',
        'kaaaaaaaark...',
        'krrrrrrrrrk...',
        'kkkkkkkkkkk...',
      ],
      C,
    )
  else
    p.stamp(
      -8,
      -15,
      [
        '.kkkkkkkkkkkkkk.',
        'kttttttttttttttk',
        'kttttttttkkttttk',
        'ktthhhhhhhkktttk',
        'kttkkkkkkkkkkttk',
        'kttttttttkkttttk',
        'kttttttttttttttk',
        'khhhhhhhhhhhhhhk',
        '.kkkkkkkkkkkkkk.',
      ],
      C,
    )
  return p
}

export function farm(p: Art, x: number, y: number) {
  p.rect(x - 8, y - 16, 64, 29, C.h)
  for (let j = -1; j <= 1; j++) {
    p.rect(x - 8, y + j * 9 - 6, 64, 8, C.b)
    for (let i = 0; i < 7; i++)
      p.stamp(
        x - 7 + i * 9,
        y + j * 9 - 9,
        [
          '.dd...dd',
          'dggd.dgd',
          'dlggdggd',
          '.ddggdd.',
          '..hddh..',
          '.haaaah.',
          '.hrarah.',
          '..hrrh..',
          '...hh...',
        ],
        j === 1 ? { ...C, a: C.y, r: C.a } : C,
      )
  }
}

// The sun gate is sealed. Its moss-covered ramparts occupy the old western foundation.
function sunGate() {
  const p = new Art(80, 64, 40, 60)
  function block(x: number, y: number, w: number, h: number) {
    p.rect(x, y, w, h, C.k)
    p.rect(x + 1, y + 1, w - 2, h - 2, C.q)
    p.rect(x + 1, y + 1, w - 4, h - 4, C.j)
    p.rect(x + 1, y + 1, w - 4, 1, C.i)
    p.rect(x + 3, y + 3, 2, 1, C.q)
  }
  function ivy(x: number, y: number, n: number) {
    for (let i = 0; i < n; i++) {
      p.stamp(x + (i % 2) * 2, y + 3 * i, ['..dd..', 'ddlgdd', 'glgllg', 'dgldgg', '.dd.d.'], C)
    }
  }
  p.rect(-36, -35, 72, 36, C.k)
  for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) block(j * 12 - 36, i * 7 - 35, 13, 8)
  for (const side of [-1, 1]) {
    const x = side * 28
    for (let i = 0; i < 4; i++) block(x - 6, -41 + i * 10, 13, 11)
    block(x - 9, -46, 19, 8)
    block(x - 8, -8, 17, 10)
    p.stamp(
      x - 4,
      -30,
      [
        '...kkk...',
        '..kkykk..',
        '.kkyyykk.',
        'kkyowoykk',
        '.kkoyokk.',
        '..kkykk..',
        '..ktttk..',
        '.kkkkkkk.',
        '..ktttk..',
        '...khk...',
        '...khk...',
        '...kkk...',
      ],
      C,
    )
  }
  for (let j = 0; j < 4; j++) block(-21, -42 + 8 * j, 43, 9)
  for (let i = 0; i < 3; i++) {
    const r = 16 - i * 3
    p.oval(0, -17, r, r, [C.k, C.q, C.k][i])
    p.rect(-r, -17, r * 2 + 1, 17, [C.k, C.q, C.k][i])
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 3; j++) block(side * 15 - 3, -20 + j * 7, 7, 8)
    block(side * 15 - 5, -22, 11, 5)
    block(side * 15 - 5, -5, 11, 7)
    for (let y = -32; y < -21; y += 5) p.line(side * 9, y, side * 17, y - 3, C.k)
  }
  // Recessed bronze double doors.
  for (let i = 0; i < 3; i++) {
    const x = 9 - i * 2
    p.rect(-x, -19 - i * 2, x * 2 + 1, 19 + i * 2, C.h)
  }
  for (let x = -8; x <= 8; x += 4) p.rect(x, -19, 1, 19, C.k)
  for (const y of [-17, -5]) {
    p.rect(-9, y, 19, 3, C.k)
    p.rect(-9, y, 19, 1, C.b)
  }
  p.stamp(
    -5,
    -16,
    [
      '....kkk....',
      '...kkykk...',
      '..kkyyykk..',
      '.kkyyktykk.',
      'kkyykkktykk',
      '.kkytktykk.',
      '..kkytykk..',
      '...kkykk...',
      '....kkk....',
    ],
    C,
  )
  for (let j = 0; j < 3; j++) block(-12 - j * 2, -2 + j * 2, 25 + j * 4, 3)
  block(-22, -46, 45, 7)
  p.oval(0, -39, 10, 10, C.k)
  p.oval(0, -39, 9, 9, C.q)
  p.oval(0, -39, 8, 8, C.j)
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    p.line(5 * Math.cos(a), -39 + 5 * Math.sin(a), 7 * Math.cos(a), -39 + 7 * Math.sin(a), C.h)
  }
  p.oval(0, -39, 4, 4, C.k)
  p.oval(0, -39, 3, 3, C.o)
  p.oval(0, -40, 2, 2, C.y)
  for (const [x, y, n] of [
    [-37, -46, 4],
    [-31, -46, 2],
    [-24, -45, 6],
    [-18, -46, 3],
    [-11, -45, 1],
    [10, -45, 2],
    [14, -46, 4],
    [22, -45, 1],
    [29, -47, 3],
    [33, -44, 6],
    [-38, -11, 3],
    [28, -7, 2],
  ])
    ivy(x, y, n)
  return p
}

export function sentinel() {
  const p = new Art(16, 20, 8, 18)
  p.stamp(
    -7,
    -18,
    [
      '.kk........kk.',
      '.kjkk....kkjk.',
      '.kjijkkkkjijk.',
      '..kjjjjjjjjk..',
      '..kqjjjjjjqk..',
      '..kqkkyykkqk..',
      '..kkykyykykk..',
      '..kqkkttkkqk..',
      '..kjjqjjqjjk..',
      '..kqjqjjqjqk..',
      '...kqjjjjqk...',
      '..kkkkkkkkkk..',
      '.kiiiiiijjjjk.',
      '.kqjjjjjjjqqk.',
      '..kqjjjjjqqk..',
      '..kqjjjjjqqk..',
      '.kkjjjjjjjqkk.',
      '.kqjjjjjjjqqk.',
      '.kkkkkkkkkkkk.',
    ],
    C,
  )
  return p
}
