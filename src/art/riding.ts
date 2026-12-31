import { hay, paddock, track, type Facing } from '../world.ts'
import { maxSpurs } from '../riding.ts'
import type { Pose } from '../residents.ts'
import { cloakAndHead } from './adventure.ts'
import { flower } from './grove.ts'
import { C } from './palette.ts'
import { Art, random } from './pixel.ts'

export function ridingGround(p: Art) {
  const { west, east, north, south, gate } = paddock
  const rand = random(144)
  const width = east - west + 16
  p.rect(west - 8, north - 12, width, south - north + 22, C.v)
  p.rect(gate - 24, south, 48, 59, C.s)
  p.rect(gate - 20, south, 40, 59, C.f)
  for (let y = south + 15; y < -218; y += 8)
    for (let x = gate - 18; x < gate + 16; x += 6)
      p.stamp(x + Math.floor(rand() * 4), y + Math.floor(rand() * 6), ['..s.', 's...'], C)
  // Concentric capsule shapes form a continuous packed-earth track.
  for (const [radius, color] of [[70,C.l],[67,C.s],[64,C.f],[33,C.s],[30,C.l],[27,C.v]] as const) {
    for (let y = -radius; y <= radius; y++) {
      const dx = Math.round(Math.sqrt(radius ** 2 - y ** 2))
      p.rect(track.left - dx, track.y + y, track.right - track.left + 1 + 2 * dx, 1, color)
    }
  }
  for (let i = 0; i < 660; i++) {
    const x = west - 4 + Math.floor(rand() * (width - 10))
    const y = north - 5 + Math.floor(rand() * 136)
    const r = Math.round(Math.hypot(Math.max(0, Math.abs(x + 144) - 80), y + 336))
    if (r > 34 && r < 63) p.rect(x, y, 3, 1, i % 3 ? C.s : C.w)
    else if (r < 24 || r > 72) {
      if (i % 8 === 0) flower(p, x, y, i % 3)
      else p.stamp(x, y, ['.l..l', '..ll.'], C)
    }
  }
  // Checkered stripe and twin red pennants at the start.
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 2; j++) p.rect(-108 + j * 4, -304 + i * 4, 4, 4, (i + j) % 2 ? C.w : C.h)
  for (const x of [-104, -192]) {
    for (const y of [-310, -362]) {
      p.oval(x, y, 6, 2, C.l)
      p.rect(x - 1, y - 16, 3, 17, C.h)
      p.rect(x, y - 16, 1, 15, C.w)
      p.stamp(x - 1, y - 18, [
        'kyk..........','kykaaaaaaaa..','khkawwaaaaaa.','khkaaaaaaaakk',
        'khkaaaaakkk..','khkaakkk.....','khkkk........',
      ], C)
    }
  }
  // Hay bales in the infield leave the course open in both directions.
  for (const { x, y } of [...hay, { x: hay[0].x + 8, y: hay[0].y - 8 }]) {
    p.oval(x, y + 4, 9, 3, C.l)
    p.stamp(x - 7, y - 8, [
      '..hhhhhhhhhhh..','.hyyhyyyyyhyyh.','hywwhyywywhyyyh','hyyytyyyyytyyyh',
      'hffftffffftfffh','htyyhyyyyyhytyh','hyythtyytyhyyth','httyhyytyyhtyth',
      'hbtthttytthttbh','.hhhhhhhhhhhhh.',
    ], C)
  }
  const post = (x: number, y: number) => {
    p.stamp(x - 3, y - 12, [
      '.kkkkk.','kwwfffk','kftttbk','kbbbbhk','kfttbhk','kttbbhk','kttbbhk',
      'kttbbhk','kbtbbhk','kbtbbhk','kbbbhhk','khhhhhk','.kkkkk.',
    ], C)
  }
  for (const x of [west - 10, east + 10]) {
    p.rect(x - 2, north - 12, 5, 150, C.h)
    p.rect(x - 1, north - 12, 2, 150, C.f)
    for (let y = north; y <= south; y += 16) post(x, y)
  }
  for (const y of [north - 8, south + 11]) {
    for (let x = west - 8; x < east + 8; x += 16) {
      if (y > south && Math.abs(x + 8 - gate) <= 16) continue
      for (const dy of [-8, -3]) {
        p.rect(x, y + dy, 16, 3, C.h)
        p.rect(x, y + dy, 16, 1, C.f)
      }
    }
    for (let x = west - 8; x <= east + 8; x += 16)
      if (y < south || Math.abs(x - gate) >= 24) post(x, y)
  }
}

export function goldShoe(frame: number) {
  const p = new Art(20, 22)
  p.oval(10, 19, 6, 2, C.b)
  p.stamp(3, frame + 2, [
    '..kkk...kkk..','.kwyyk.kyyyk.','kwyyk...kyyyk','kwoyk...kyoyk','kyyyk...kyyyk',
    'kyoyk...kyoyk','kyyyk...kyyyk','.kyyykkkyyyk.','.koyywyyyyok.','..kkooyookk..',
    '....kkkkk....',
  ], C)
  p.stamp(frame ? 1 : 14, frame ? 6 : 0, ['..w..','..w..','wwyww','..w..','..w..'], C)
  return p
}

const rowel = [
  '...kkk...', '.kkkwkkk.', '.kwyyyok.', 'kkyykyokk',
  'kwykkkyok', 'kkyykookk', '.kyoyook.', '.kkkokkk.', '...kkk...',
]

// Each rowel fills from the bottom. Only a complete gold spur is ready.
export function spurMeter(p: Art, charge: number, burst: number, ready: boolean) {
  const empty = { k: C.k, w: C.h, o: C.h, y: C.h }
  for (let i = 0; i < maxSpurs; i++) {
    const x = (i - 1) * 10 - 4
    const rows = Math.max(0, Math.min(7, charge - i * 7))
    p.stamp(x, -54, rowel, empty)
    if (rows) p.stamp(x, -46 - rows, rowel.slice(8 - rows, 8), C)
  }
  if (burst) {
    p.rect(-13, -44, 27, 4, C.k)
    if (ready) {
      p.rect(-12, -43, 25, 2, C.l)
      p.rect(-12, -43, 25, 1, C.v)
      for (const x of [-15, 15]) p.stamp(x - 1, -44, ['.w.', 'www', '.w.'], C)
    } else p.rect(-12, -43, burst, 2, C.y)
  }
}

// The rider shares the traveler's cloak and head. The saddle and stirrups
// replace the walking pose so the rider rises with the horse's back.
export function horse(p: Art, facing: Facing, phase: number, rider?: Pose) {
  const side = facing === 'east' || facing === 'west'
  const back = facing === 'north'
  const moving = rider && rider.activity !== 'idle'
  const fast = rider?.activity === 'run'
  const beat = Math.sin(phase * Math.PI / 4)
  const lift = moving ? Math.round(fast ? (beat + 1) * 1.5 : Math.abs(beat) * 2) : 0
  p.ctx.save()
  if (facing === 'west') p.ctx.scale(-1, 1)
  p.oval(0, 0, side ? 15 : 9, 3, C.d)
  if (fast) {
    const dx = side ? -15 : 6
    p.rect(dx - phase, (back ? 1 : -1) * phase, 3, 2, C.w)
    p.rect(dx - phase - 4, -2, 2, 1, C.s)
  }
  for (const d of [-1, 1]) {
    for (const near of [-1, 1]) {
      const step = moving ? Math.sin((phase + (near < 0 ? 4 : 0) + (d < 0 ? (fast ? 2 : 4) : 0)) * Math.PI / 4) : 0
      const x = side ? d * 7 - (near < 0 ? 3 : 0) : d * (near < 0 ? 6 : 4)
      const hoof = x + (side ? Math.round(step * (fast ? 5 : 3)) : 0)
      const y = (near < 0 ? -3 : 0) - Math.round(Math.max(0, step * 3)) - (fast && lift === 3 ? 1 : 0)
      p.line(x - 2, -10 - lift, hoof - 2, y - 4, C.k, 4)
      p.line(x - 1, -9 - lift, hoof - 1, y - 4, near < 0 ? C.h : C.b, 2)
      p.rect(hoof - 1, y - 4, 2, 2, C.w)
      p.rect(hoof - 2, y - 2, 4, 2, C.k)
    }
  }
  p.ctx.translate(0, -lift)
  if (side) {
    p.stamp(-19, -16 + Math.round(beat * 2), [
      '.....kkkkk','...kkhhkkk','..kkhhkk..','.kkhhkk...','.kkhkk....','kkhkk.....','kkk.......',
    ], C)
    p.stamp(-12, -18, [
      '....kkkkkkkkkkkkkkkkk...', '..kkttttttttttttttttkk..','.kttbbbbbbbbbbbbbbbbbbk.',
      'ktbbbbbbbbbbbbbbbbbbbbbk','kbbbbbbbbbbbbbbbbbbbbbbk','kbbbbbbbbbbbbbbbbbbbbbbk',
      'kbbbbbbbbbbbbbbbbbbbhhhk','khhbbbbbbbbbbbbbbbhhhhk.','.khhhbbbhhhhhhhhhhhkkk..',
      '..kkkkkkkkkkkkkkkkk.....',
    ], C)
    p.stamp(-6, -18, ['kkkkkkkkkkkk','khaaaaaaaahk','khhrrrrrrhhk','kryyyyyyyyrk','krrrrrrrrrrk','.kkkkkkkkkk.'], C)
    p.stamp(5, -28 + (beat > 0 ? 1 : 0), [
      '....k...k......','...khk.kbk.....','..kkhhkbbkk....','.kkhhbbttttk...',
      '.khkbbbbbtwwk..','kkhbbhbbbkfwk..','khkbbhbbbkkfwk.','kkbbbybbbbbbffk',
      'khkbbyybbkkwwsk','kkbbbbbyykhwwkk','kbbbbbbk.kkkk..','kbbbbbk........',
      'kbbbbk.........','kbbbk..........',
    ], C)
    p.line(3, -15, 14, -19, C.k)
    p.rect(12, -20, 2, 2, C.y)
  } else {
    p.oval(0, -13, 8, 10, C.k)
    p.oval(0, -13, 7, 9, C.b)
    p.rect(-7, -17, 15, 6, C.r)
    p.rect(-7, -13, 15, 1, C.y)
    if (back) {
      p.stamp(-6, rider ? -34 : -29, [
        'k..........k','kbk..kk..kbk','kbbkkhhkkbbk','.kbbkhhkbbk.','.kbbkhhkbbk.',
        '.kbbkhhkbbk.','.kbbkhhkbbk.','..kkkhhkkk..','....kkkk....',
      ], C)
      p.stamp(-3 + Math.round(beat * 2), -10, ['.kkkkk.','kkhhhkk','kkhhkk.','.khhkk.','.khhkk.','.kkkk..','..kk...'], C)
    }
  }
  if (rider) {
    p.ctx.save()
    p.ctx.translate(side ? -1 : 0, -13)
    cloakAndHead(p, side, back, rider.eyes !== 'open', fast)
    p.ctx.restore()
    if (side) {
      p.stamp(-3, -18, ['.kkkk..','kdddek.','kdddk..','.khhk..','.kbbkk.','.kbbbk.','.kyyyk.','..kkk..'], C)
      p.stamp(1, -22, ['kkeek..','keeeekk','.kkffsk','...kkk.'], C)
    } else for (const d of [-1, 1]) p.stamp(d * 7 - 2, -16, ['kkkk','kddk','kbbk','kyyk','kkkk'], C)
  }
  if (facing === 'south') {
    p.stamp(-7, -22 + (beat > 0 ? 1 : 0), [
      'k.............k','khk..kkkkk..khk','kbbkkhhhhhkkbbk','.kbbkhhhhkbbbk.',
      '.kbbbhwwhbbbbk.','.kbbbbwfwbbbbk.','.kbkkbwwbbkkbk.','.kbkbbwwbbbkbk.',
      '..kyyywwyyyyk..','...kbbwwbbbk...','...kwwwwwwwk...','...kwkhhhkwk...',
      '....kssssssk...','.....kkkkk.....',
    ], C)
  }
  p.ctx.restore()
}
