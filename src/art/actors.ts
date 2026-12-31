import type { Art } from './pixel.ts'
import { C } from './palette.ts'
import type { Pose } from '../world/residents.ts'

// The three facing cels share foot and sleeve poses. West mirrors the east cel.
const front = [
  '..kkkkkkkkkk..',
  '.khhhhhhhhhhk.',
  'khhbhhhbhhbhhk',
  'khbhffhhffhbhk',
  'khhffffffffhhk',
  'khffkffffkffhk',
  'ksffkffffkffsk',
  '.kffffssffffk.',
  '..ksffffffsk..',
  '...kkkkkkkk...',
]
const side = [
  '..kkkkkkkkk...',
  '.khhhbhhhhhk..',
  'khhhbbhhhbbhk.',
  'khhhhhhbhffhk.',
  'khhhhhhhffffk.',
  'khhhkfhfffkfk.',
  'khhhksffffkffk',
  '.khhhkffffffk.',
  '..kkhkfsffsk..',
  '....kkkkkkk...',
]
const rear = [
  '..kkkkkkkkkk..',
  '.khhhhhhhhhhk.',
  'khbbhhhhhhbbhk',
  'khhhhhhhhhhhhk',
  'khhhhhhhhhhhhk',
  'khhhbhhhbhhhhk',
  'khhbhhhhhbhhhk',
  '.khhhhhhhhhhk.',
  '..kkhhhhhhkk..',
  '....kkkkkk....',
]

export function person(p: Art, style: number, pose: Pose) {
  const { facing, frame, activity, eyes } = pose
  const profile = facing === 'west' || facing === 'east',
    back = facing === 'north'
  if (facing === 'west') p.ctx.scale(-1, 1)
  const c = {
    ...C,
    ...[
      { j: C.a, q: C.r, h: C.k, b: C.h },
      { j: C.g, q: C.d, h: C.r, b: C.a },
      { j: C.z, q: C.u, h: C.u, b: C.z },
      { j: C.t, q: C.h, h: C.s, b: C.w },
      { j: C.g, q: C.d, h: C.k, b: C.u, f: C.t, s: C.b },
      { j: C.u, q: C.n, h: C.b, b: C.t },
    ][style],
  }
  const walking = activity === 'walk' || activity === 'run'
  const foot = walking && frame % 4 < 2 ? (frame < 4 ? 1 : -1) : 0
  const wave = activity === 'wave' && frame > 0 && frame < 7
  // One footfall per tile. A planted pose occupies the second half of each step.
  for (const d of [-1, 1]) {
    const x = profile ? (foot === 0 ? d : d * foot * (activity === 'run' ? 4 : 3)) : d * 2
    const raised = d * foot === -1
    p.stamp(x - 2, raised ? -5 : -4, ['kkkk', 'knnk', 'kbbk', d > 0 ? 'kkk.' : '.kkk'], {
      ...c,
      b: c.h,
    })
  }
  if (walking && foot !== 0) p.ctx.translate(0, -1)
  p.stamp(
    -5,
    -10,
    ['.kkkkkkkk.', 'kjjjjjjjjk', 'kqqjwwjqqk', 'kfjqwwqjfk', 'kkjjjjjjkk', '.kqqqqqqk.', '.kkkkkkkk.'],
    c,
  )
  if (profile) p.stamp(-2 - foot, -8, ['kkk', 'kjk', 'kfk', 'kkk'], c)
  else for (const d of [-1, 1]) p.stamp(d * 4 - 2, -8 + foot * d, ['.kk.', 'kjjk', 'kffk', '.kk.'], c)
  if (style === 2) {
    p.oval(-5, -10, 3, 5, C.k)
    p.oval(-5, -10, 2, 4, C.u)
    if (!profile) {
      p.oval(5, -10, 3, 5, C.k)
      p.oval(5, -10, 2, 4, C.u)
    }
  }
  p.stamp(-7, -18, profile ? side : back ? rear : front, c)
  if (!back && eyes !== 'open')
    for (const x of profile ? [3] : [-3, 2]) {
      p.rect(x, -13, 1, 2, c.f)
      p.stamp(x - 1, -13, eyes === 'happy' ? ['.k.', 'k.k'] : ['...', 'kk.'], c)
    }
  if (!back && !profile && eyes === 'open' && pose.glance !== 0) {
    for (const x of [-3, 2]) {
      p.rect(x, -13, 1, 2, c.f)
      p.rect(x + pose.glance, -13, 1, 2, C.k)
    }
  }
  if (!back && eyes === 'happy') p.rect(profile ? 4 : -1, -10, 2, 1, C.r)
  switch (style) {
    case 1:
      p.stamp(
        -9,
        -21,
        [
          '......kkkkkk......',
          '....kkyyyyyykk....',
          '...kyyyyyyyyyyk...',
          '...krrrrrrrrrrk...',
          '.kkyyyyyyyyyyyykk.',
          'kttttttttttttttttk',
          'kkkkkkkkkkkkkkkkkk',
        ],
        c,
      )
      break
    case 2:
      p.stamp(
        -7,
        -20,
        ['....kkkkkk....', '..kkuuuuuukk..', '.kuuuuuuuuuuk.', 'kuuzzuuuuzzuuk', 'kuuuuukuuuuuuk'],
        c,
      )
      p.stamp(profile ? -6 : 3, -18, ['.kkk.', 'kwwwk', 'kwywk', 'kwwwk', '.kkk.'], c)
      break
    case 3:
      if (!back)
        p.stamp(
          profile ? 1 : -5,
          -11,
          profile
            ? ['.wwwk', 'wwwwk', 'kwkk.']
            : ['.wwwwwwww.', 'kwwwkkwwwk', '.kwwwwwwk.', '..kkwwkk..', '....kk....'],
          c,
        )
      break
    case 4:
      p.stamp(-6, -22, ['.kkkkk.', 'khbbbhk', 'khhhhhk', 'kaaaaak', '.kkkkk.'], c)
      break
    case 5:
      p.stamp(
        -8,
        -21,
        [
          '....kkkkkkk.....',
          '...kuuuuuuukk...',
          '..kuuuuuuuuukk..',
          '.kuuuuuuuuuuuk..',
          'kzzzzzzzzzzzzzk.',
          'kkkkkkkkkkkkkkk.',
        ],
        c,
      )
      break
  }
  if (wave) {
    p.stamp(
      frame % 2 ? 6 : 7,
      frame % 2 ? -14 : -13,
      ['.kk.', 'kffk', 'kffk', '.kjk', 'kjjk', 'kjk.', 'kk..'],
      c,
    )
  } else if (!back && !walking) {
    if (style === 1) {
      p.stamp(3, -7, ['..kkk....', '..kcck.kk', '.knnnkkck', '.kcccmck.', '.kmmmkk..', '.kkkkk...'], c)
      if (activity === 'tend')
        for (let i = 0; i < 2; i++) p.rect(13 + i, -5 + ((frame + i * 3) % 6), 1, 2, C.m)
    }
    if (style === 2) {
      const y = activity === 'tend' && frame > 2 && frame < 7 ? -13 : -10
      const x = profile ? 6 : -4
      p.rect(x, y + 2, 1, -y - 7, C.d)
      p.stamp(x - 2, y, ['.rrr.', 'rayar', '.rrr.'], c)
    }
    if (style === 3) {
      p.rect(7, -9, 1, 10, C.k)
      p.rect(6, -10, 3, 2, C.h)
    }
    if (style === 4 && activity === 'tend') p.stamp(2, -13, ['kkkkkk', 'kytttk', 'kkkkkk'], c)
    if (style === 5 && activity === 'tend') p.stamp(8, -15 + (frame % 3), ['a.a', 'yky', '.k.'], c)
  }
}

export function bun(p: Art, pose: Pose, id: number) {
  const { activity, frame, facing, eyes } = pose
  const up = activity === 'hop' ? [0, 1, 3, 4, 4, 3, 1, 0][frame] : 0
  const side = facing === 'west' || facing === 'east'
  if (facing === 'west') p.ctx.scale(-1, 1)
  const c = { ...C, w: [C.w, C.y, C.z, C.w][id] }
  p.ctx.translate(side ? 1 : 0, -up)
  if (side) p.stamp(-9, -5, ['.kk.', 'kwwk', 'kwwk', '.kk.'], c)
  p.stamp(
    -6,
    -10,
    [
      'k..kkkkkk..k',
      'kwkwwwwwwkwk',
      'kwwwwwwwwwwk',
      '.kwwwwwwwwk.',
      'kwwwwwwwwwwk',
      'kwwwwwwwwwwk',
      'kwwwwwwwwwwk',
      '.kwwwwwwwwk.',
      '..kswwwwsk..',
      '..kkkkkkkk..',
    ],
    c,
  )
  if (facing === 'north') p.rect(-1, -3, 3, 2, C.s)
  else {
    for (const x of side ? [2] : [-3, 2]) {
      p.rect(x, -6, 1, eyes === 'open' ? 2 : 1, C.k)
      if (eyes !== 'open') p.rect(x + 1, -6, 1, 1, C.k)
    }
    p.rect(side ? 4 : -1, activity === 'sniff' && frame % 2 ? -3 : -4, side ? 1 : 2, 1, C.r)
  }
  p.stamp(-4 + Number(frame > 4), -14, ['kk....kk', 'klk..klk', '.kgkkgk.', '..kggk..', '...kk...'], c)
}
export function heart(p: Art, frame: number) {
  p.stamp(
    -4,
    -25 - Math.floor(frame / 2),
    ['.kk.kk.', 'kaakaak', 'kaaaaak', '.kaaak.', '..kak..', '...k...'],
    C,
  )
}
