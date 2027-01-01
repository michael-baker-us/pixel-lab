import { ember, maxHp, radius, type Dodge, type Trial } from '../../combat/laststand.ts'
import { northYards } from '../../world/map.ts'
import { ranger } from '../traveler/body.ts'
import { travelerPose } from '../../world/residents.ts'
import { Art, random } from '../pixel.ts'
import { C, isNight } from '../palette.ts'

// A broken gold ring and a pair of ember banners mark the north court.
export function court(p: Art) {
  p.ctx.save()
  const { width, north, south, center } = northYards
  const w = width / 2, h = (south - north) / 2
  p.ctx.translate(center, ember.y)
  const rand = random(59)
  for (const d of [0, 2, 4]) p.rect(-w - 4 + d, -h - 4 + d, 2 * (w + 4 - d), 2 * (h + 4 - d), [C.k, C.y, C.n][d / 2])
  for (let y = -h; y < h; y += 16)
    for (let x = -w; x < w; x += 16) {
      p.rect(x, y, 15, 15, C.q)
      p.rect(x, y, 15, 1, C.j)
      p.rect(x + 1 + Math.floor(rand() * 9), y + Math.floor(rand() * 10) + 3, 4, 1, C.n)
    }
  // Carry the central crossing through the gold border on the west side.
  for (let y = -24; y < 24; y += 8) {
    p.rect(-w - 4, y, 8, 8, C.s)
    p.rect(-w - 4, y, 7, 7, C.f)
  }
  const entry = northYards.eastPath - center
  for (let y = h - 4; y < 124; y += 8)
    for (let x = entry - 24; x < entry + 24; x += 8) {
      p.rect(x, y, 8, 8, C.b)
      p.rect(x, y, 7, 7, C.f)
    }
  for (const [r, color] of [[63,C.k],[61,C.r],[58,C.y],[56,C.r],[54,C.h],[51,C.r]] as const)
    p.oval(0, 0, r, Math.round(r * 0.84), color)
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6
    p.oval(Math.round(59 * Math.cos(a)), Math.round(50 * Math.sin(a)), 2, 2, C.w)
  }
  for (const r of [20, 13, 5]) {
    for (const d of [-1, 1]) {
      p.line(-r, 0, 0, d * r, C.o, 2)
      p.line(r, 0, 0, d * r, C.o, 2)
    }
  }
  for (const x of [-136, 136])
    for (const y of [-59, 67]) {
      p.oval(x, y, 8, 3, C.n)
      p.rect(x - 2, y - 24, 4, 25, C.k)
      p.rect(x - 1, y - 24, 1, 24, C.y)
      p.stamp(x - 8, y - 28, [
        '.......kkk.......','......kkykk......','kkkkkkkkkkkkkkkkk','kyyyyyyyyyyyyyyyk',
        'kkkkkkkkkkkkkkkkk','..kyraaaaaaaryk..','..kyrraaaaarryk..',
        '..kyrrrrwrrrryk..','..kyrrrwwwrrryk..','..kyrrwwywwrryk..',
        '..kyrrrwwwrrryk..','..kyrrrrwrrrryk..','..kyrrrrrrrrryk..','...kyrrrrrrryk...',
        '....kyrrrrryk....','.....kyrrryk.....','......kyryk......','.......kyk.......',
      ], C)
    }
  p.ctx.restore()
}

export function spirit(p: Art, t: number, flash = false) {
  p.stamp(-12, -23, [
    '............a...........',
    '..........raor..........',
    '......o..raoor....a.....',
    '.....ra..royyr...ra.....',
    '.....rooroyywor.raor....',
    '....raoyoywwyyooyyor....',
    '..kkrooyyywwwwwyyorkk...',
    '..kykkoywwwwwwwwokkyk...',
    '..ktyykkkkkkkkkkkyytk...',
    '..kktyyraaaaaaaarytkk...',
    '...krraoowwwooaaaark....',
    '..kraooowwoooaaaarrrk...',
    '..kraaoooaaaaarrrrrrk...',
    '.kraaakkrrrrrrrkkrrrhk..',
    '.kraarkkkkkkkkkkkrrrhk..',
    'krrarkkwwykkkywwkkrrhhk.',
    'krrrhkkyyykkkyyykkrrhhk.',
    'krrrhhkkkkkkkkkkkhhhhhk.',
    'krhhhhhhhrrrhhhhhhhhhhk.',
    '.khhhhhrrrorrhhhhhhhhk..',
    '..kkhhhhhhrrhhhhhhhkk...',
    '....kkkkkkkkkkkkkkk.....',
  ], flash ? { ...C, r: C.o, a: C.y, o: C.w } : C)
  for (let i = 0; i < 6; i++) {
    const f = (t * 1.5 + i / 6) % 1
    const x = Math.round(13 * Math.sin(i * 7 + f))
    p.rect(x, -12 - f * 17, 1, 2, i % 2 ? C.y : C.a)
  }
}

export function fieldWisp(p: Art, trial: Trial, t: number) {
  p.ctx.clearRect(-20, -42, 40, 48)
  p.oval(0, 0, 10, 3, C.d)
  p.ctx.save()
  const state = trial.state.kind
  const rushing = state === 'dash' || state === 'hunt'
  const hurt = trial.flash > 0.23
  p.ctx.translate(hurt ? 3 : 0, -3 + Math.round(2 * Math.sin(t * (rushing ? 12 : 5))))
  spirit(p, t, hurt)
  p.ctx.restore()
  if (trial.target) {
    p.rect(-16, -40, 31, 5, C.k)
    for (let i = 0; i < maxHp; i++) p.rect(-15 + i * 3, -39, 2, 3, i < trial.hp ? C.y : C.q)
    if (state === 'rest') {
      for (let i = 0; i < 3; i++) {
        const a = i * 2.1 + t * 6
        p.stamp(Math.round(10 * Math.cos(a)) - 2, Math.round(3 * Math.sin(a)) - 30,
          ['..y..', '.ywy.', 'yywyy', '.ywy.', '..y..'], C)
      }
    }
  }
}

// Paint the locked lane or blast radius under the traveler, in court coordinates.
export function warning(p: Art, trial: Trial) {
  const { width, height } = p.canvas
  p.ctx.clearRect(-width / 2, -height / 2, width, height)
  const to = trial.target!
  const x = Math.round(to.x) - northYards.center, y = Math.round(to.y) - ember.y
  const hot = trial.progress > 0.75
  if (trial.state.kind === 'aim') {
    const dx = trial.position.x - to.x, dy = trial.position.y - to.y
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy)))
    for (const border of [true, false]) {
      const size = border ? 4 : 2
      const color = border ? C.k : hot ? C.y : C.a
      for (let i = 0; i <= steps; i++) {
        const u = x + dx * i / steps, v = y + dy * i / steps
        for (const d of [-1, 1])
          p.rect(u + d * 12 * dy / steps - size / 2, v - d * 12 * dx / steps - size / 2, size, size, color)
        if ((i + Math.floor(trial.progress * 40)) % 10 < 5) p.rect(u, v, 2, 2, C.w)
      }
    }
  }
  const r = trial.state.kind === 'aim' ? 13 : radius
  for (let i = 0; i < 96; i++)
    p.rect(x + Math.cos(i * Math.PI / 48) * r - 2, y + Math.sin(i * Math.PI / 48) * r - 2, 4, 4, C.k)
  for (let i = 0; i < 96; i++) {
    const u = Math.cos(i * Math.PI / 48), v = Math.sin(i * Math.PI / 48)
    p.rect(x + u * r - 1, y + v * r - 1, 2, 2, hot ? C.y : C.a)
    if (i % 2) p.rect(x + u * r * (1 - trial.progress), y + v * r * (1 - trial.progress), 2, 2, C.w)
  }
}

// Sunset layers and two grassy outcrops behind the combatants.
export function battlefield(islands = false) {
  const p = new Art(256, 108)
  const rand = random(128)
  const sky = isNight ? [C.k, C.d, C.n, C.m, C.q, C.j, C.i] : [C.x, C.u, C.z, C.a, C.o, C.y, C.f]
  sky.forEach((color, i) => p.rect(0, i * 8, 256, 9, color))
  if (isNight) {
    const stars = random(72)
    for (let i = 0; i < 48; i++) p.rect(stars() * 256, stars() * 28, 1, 1, C.i)
    p.oval(133, 23, 14, 14, C.i)
    p.oval(133, 23, 12, 12, C.w)
    p.oval(128, 20, 3, 3, C.i)
    p.oval(135, 29, 2, 2, C.i)
  } else {
    p.oval(133, 36, 18, 18, C.y)
    p.oval(133, 36, 15, 15, C.w)
  }
  for (let i = 0; i < 55; i++) {
    const y = Math.floor(rand() * 40)
    p.rect(rand() * 256, y, rand() * 26, 1, sky[Math.floor(y / 8) + 1])
  }
  for (const [i, color] of [C.u, C.x, C.n].entries()) {
    for (let x = 0; x < 256; x++) {
      const rise = Math.abs(Math.sin(x * 0.035 + i)) * 13 + Math.abs(Math.sin(x * 0.1)) * 4
      p.rect(x, 50 + i * 7 - Math.round(rise), 1, 66, color)
    }
  }
  for (let x = 0; x < 256; x += 3) {
    const h = Math.round(7 + rand() * 11 + 27 * (Math.abs(x - 128) / 128) ** 4)
    for (let y = 0; y < h; y++) {
      const r = Math.floor(y / 6)
      p.rect(x - r, 65 - h + y, 2 * r + 1, 1, C.d)
    }
  }
  p.rect(0, 63, 256, 45, C.d)
  for (let i = 0; i < 245; i++)
    p.rect(rand() * 256, 63 + rand() * 46, 2 + rand() * 11, 1, i % 3 ? C.g : C.n)
  const platforms = islands ? [[43, 91, 38], [128, 91, 38], [213, 91, 38]] : [[190, 61, 43], [64, 98, 62]]
  for (const [x, y, r] of platforms) {
    for (const [dy, color] of [[7,C.k],[5,C.h],[3,C.t],[1,C.g],[0,C.l]] as const)
      p.oval(x, y + dy, r, Math.round(r / 5), color)
    p.oval(x, y - 1, r - 5, Math.round(r / 6), C.v)
    for (let i = 0; i < 45; i++) {
      const a = rand() * 6.28
      p.stamp(Math.round(x + (r - 6) * Math.sin(a)), Math.round(y - 2 + r / 6 * Math.cos(a)),
        ['.p..p', '..pp.'], C)
    }
    p.oval(x, y - 1, Math.round(r * 0.44), 4, C.g)
  }
  for (let i = 0; i < 48; i++) p.rect(rand() * 256, 8 + rand() * 82, 1, 1, C.w)
  return p.canvas
}

// Static scenery is cached for all three volleys. Only the two marked lanes take damage.
export function dodgeArena(aspect: number) {
  const stride = Math.max(50, Math.min(132, Math.round(aspect * 18) * 2))
  const p = new Art(stride * 3, 108)
  const center = stride * 1.5
  const radius = Math.floor(stride * 0.41)
  const sky = battlefield(true)
  const hero = new Art(32, 32, 16, 31)
  ranger(hero, travelerPose('north', 1, 0, false, false), undefined, true, 25, false)
  let x = center
  function draw(dodge: Dodge, time: number, dt: number) {
    const progress = dodge.progress
    p.ctx.drawImage(sky, 0, 0, stride * 3, 108)
    const target = stride * (dodge.lane + 0.5)
    const distance = target - x
    x += Math.sign(distance) * Math.min(Math.abs(distance), dt * stride * 12)
    const jump = Math.round(10 * Math.abs(Math.sin(Math.PI * (target - x) / stride)))
    for (let lane = 0; lane < 3; lane++) {
      const cx = stride * (lane + 0.5)
      if (lane === dodge.safe) {
        p.oval(cx, 91, radius, 7, C.w)
        p.oval(cx, 91, radius - 3, 5, C.g)
        p.oval(cx, 91, radius - 7, 4, C.l)
        p.stamp(cx - 7, 47 + Math.round(2 * Math.sin(time * 9)), [
          'kkkkkkkkkkkkkkk','kwwwwwwwwwwwwwk','.kvvvvvvvvvvvk.',
          '..kvvvvvvvvvk..','...kvvvvvvvk...','....kvvvvvk....',
          '.....kvvvk.....','......kvk......','.......k.......',
        ], C)
      } else {
        p.ctx.globalAlpha = 0.36
        p.rect(cx - radius + 3, 34, 2 * radius - 6, 57, C.r)
        p.ctx.globalAlpha = 1
        for (const side of [-1, 1]) {
          p.rect(cx + (radius - 4) * side, 34, 2, 57, C.a)
          for (let j = 0; j < 6; j++)
            p.rect(cx + (radius - 4) * side, 34 + (j * 9 + progress * 45) % 54, 2, 3, C.y)
        }
        p.oval(cx, 91, radius, 7, C.r)
        p.oval(cx, 91, radius - 4, 5, C.a)
        p.oval(cx, 91, Math.round((radius - 6) * (1 - progress)), 3, C.y)
      }
    }
    p.oval(x, 91, 11, 3, C.d)
    p.ctx.drawImage(hero.canvas, Math.round(x) - 16, 60 - jump)
    p.ctx.save()
    p.ctx.translate(center, 28 + Math.round(2 * Math.sin(time * 6)))
    spirit(p, time)
    p.ctx.restore()
    for (const lane of [0, 1, 2]) {
      if (lane === dodge.safe) continue
      const cx = stride * (lane + 0.5)
      const y = Math.round(39 + 50 * progress)
      if (progress === 1) {
        p.oval(cx, 89, radius, 10, C.y)
        p.oval(cx, 87, radius - 4, 7, C.w)
        for (let i = -3; i <= 3; i++) p.rect(cx + i * 7, 65 + i * i, 3, 8, C.y)
      } else {
        for (let i = 0; i < 5; i++) p.rect(cx - 6 + i * 3, y - 6 - (i * 7 + time * 32) % 10, 2, 11, C.a)
        for (const [r, color] of [[9,C.k],[8,C.r],[6,C.a],[5,C.y],[3,C.w]] as const)
          p.oval(cx, y, r, r, color)
      }
    }
  }
  return { canvas: p.canvas, draw }
}

export function challenger() {
  const p = new Art(34, 30, 13, 28)
  ranger(p, travelerPose('north', 1, 0, false, false), undefined, true, 25, false)
  p.line(5, -4, 19, -22, C.k, 3)
  p.line(6, -5, 19, -22, C.i, 2)
  p.line(6, -6, 19, -22, C.w)
  p.line(5, -12, 12, -6, C.k, 3)
  p.line(6, -11, 13, -5, C.y)
  p.stamp(5, -9, ['.kkk.', 'ktttk', 'kFFtk', '.kkk.'], C)
  return p.canvas
}

// Chunky ivory die with a recessed gold rim. Pips are indexed row by row.
export function powerDie(face: number) {
  const p = new Art(21, 23)
  p.rect(2, 2, 17, 21, C.b)
  p.rect(0, 4, 21, 17, C.t)
  p.rect(2, 0, 17, 21, C.y)
  p.rect(0, 2, 21, 17, C.y)
  p.rect(3, 1, 15, 17, C.w)
  p.rect(1, 3, 19, 13, C.w)
  const pips = [[4], [2, 6], [2, 4, 6], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]]
  for (const pip of pips[face - 1])
    p.rect(4 + pip % 3 * 5, 3 + Math.floor(pip / 3) * 5, 3, 3, C.k)
  return p.canvas
}
