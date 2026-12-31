import type { Art } from '../pixel.ts'
import { C } from '../palette.ts'
import { person } from '../actors.ts'
import { idlePose } from '../../world/residents.ts'
import { openGround } from '../../world/map.ts'
import type { Adventure } from '../../combat/adventure.ts'
import type { Prop } from '../../world/props.ts'
import type { Walker } from '../../movement/walker.ts'

function pot(p: Art, x: number, y: number) {
  p.stamp(
    x - 6,
    y - 12,
    [
      '.kkkkkkkkkk.',
      '.kywwyyyytk.',
      '..ktttttbk..',
      '.kfoooorrak.',
      'kfwoooooorrk',
      'kfooooooorrk',
      'kywwyyyyyybk',
      'kbbbyybbbbhk',
      'kttooooorrrk',
      '.ktoooorrrk.',
      '..krrrrrrk..',
      '..kkkkkkkk..',
    ],
    C,
  )
}
function target(p: Art, x: number, y: number) {
  for (const [r, c] of [
    [8, C.k],
    [7, C.r],
    [6, C.a],
    [5, C.w],
    [3, C.r],
    [2, C.y],
  ] as const)
    p.oval(x, y, r, r, c)
}
export function prop(p: Art, o: Prop, t: number) {
  if (o.active && o.kind === 'pot' && !o.flash) return
  p.oval(0, 1, 8, 2, C.d)
  const kick = o.kind === 'block' ? o.flash / 0.14 : Math.sin(o.flash * 10)
  p.ctx.translate(Math.round(o.push.x * kick), Math.round(o.push.y * kick))
  switch (o.kind) {
    case 'dummy':
    case 'target':
      p.rect(-3, -21, 7, 22, C.k)
      p.rect(-2, -20, 4, 20, C.b)
      p.rect(-2, -20, 1, 20, C.t)
      p.rect(-7, -3, 15, 4, C.k)
      p.rect(-6, -2, 13, 2, C.b)
      if (o.kind === 'dummy') {
        p.rect(-12, -14, 25, 4, C.h)
        p.rect(-12, -14, 25, 2, C.y)
        p.stamp(
          -7,
          -27,
          [
            '....h...h.....',
            '...hyh.hyhh...',
            '..hhyyyyyyhh..',
            '.hywwyyyyyyth.',
            'hywwyyyyyyytth',
            'hyfyhyyyyhyyth',
            'htyyhyyyyhyytb',
            '.htyyyyyyyyth.',
            '..hhtttttthh..',
            '.kraaaaaaaark.',
            'kraarrrrrrrark',
          ],
          C,
        )
      }
      target(p, 0, o.kind === 'dummy' ? -9 : -13)
      break
    case 'shooter': {
      const charge = o.timer < 0.42
      p.rect(-8, -7, 17, 8, C.k)
      p.rect(-7, -6, 15, 5, C.q)
      p.rect(-7, -6, 15, 2, C.i)
      p.stamp(
        -9,
        -21,
        [
          '.kk...........kk.',
          '.kykk.......kkyk.',
          '.ktyykkkkkkkyytk.',
          '..kruXXXXXXXurk..',
          '.krxXXXXXXxxxxrk.',
          'kuxxxxxxxxxxxxuuk',
          'kxxkkkkkkkkkkkxxk',
          'kxkdddddddddddkxk',
          'kxkdwwydddywwdkxk',
          'kxkdyyaadaayydkxk',
          'kuxkdddddddddkxuk',
          '.kuxkkkkkkkkkxuk.',
          '..kkuxxxxxxxukk..',
          '....kkkkkkkkk....',
        ],
        C,
      )
      if (charge) {
        p.oval(0, -9, 4, 4, C.a)
        p.oval(0, -9, 2, 2, C.w)
      }
      break
    }
    case 'pot':
      if (!o.active) pot(p, 0, 0)
      break
    case 'block':
      p.rect(-8, -14, 16, 19, C.k)
      p.rect(-7, -13, 14, 17, C.h)
      p.rect(-7, -13, 14, 13, C.t)
      p.rect(-6, -12, 12, 11, C.b)
      p.line(-5, -11, 4, -2, C.f, 2)
      p.line(-5, -2, 4, -11, C.f, 2)
      p.rect(-7, -14, 14, 2, C.y)
      p.rect(-7, 1, 14, 1, C.t)
      break
    case 'guide': {
      const pose = idlePose('east', t, 1)
      if (o.active) {
        pose.activity = 'wave'
        pose.frame = 2 + (Math.floor(t * 5) % 4)
      }
      person(p, 2, pose)
      break
    }
    case 'sign':
      p.rect(-2, -14, 5, 15, C.h)
      p.rect(-1, -9, 2, 9, C.t)
      p.rect(-9, -18, 19, 12, C.k)
      p.rect(-8, -17, 17, 10, C.t)
      p.rect(-8, -17, 17, 2, C.f)
      p.rect(-6, -13, 13, 1, C.h)
      p.rect(-6, -10, 8, 1, C.h)
      break
    case 'gate':
      for (const x of [-8, 6]) p.rect(x, -21, 3, 24, C.k)
      if (!o.active) {
        for (let x = -5; x <= 5; x += 5) {
          p.rect(x - 1, -20, 3, 22, C.n)
          p.rect(x, -19, 1, 21, C.i)
        }
        p.rect(-7, -11, 14, 4, C.k)
        p.rect(-3, -12, 6, 6, C.y)
        p.rect(-1, -11, 2, 4, C.h)
      }
      break
    case 'switch':
      p.rect(-7, -6, 15, 7, C.k)
      p.rect(-6, -5, 13, 3, C.j)
      p.line(-1, -6, o.active ? 4 : -6, -14, C.k, 3)
      p.oval(o.active ? 5 : -5, -14, 4, 4, C.k)
      p.oval(o.active ? 5 : -5, -14, 3, 3, o.active ? C.l : C.a)
      p.rect(o.active ? 4 : -6, -16, 2, 2, C.w)
      break
    case 'chest':
      p.rect(-8, -13, 17, 14, C.k)
      p.rect(-7, -12, 15, 12, C.r)
      p.rect(-7, -12, 15, 3, C.a)
      p.rect(-7, -7, 15, 1, C.h)
      for (const x of [-6, 5]) p.rect(x, -12, 2, 12, C.y)
      if (o.active) p.rect(-7, -12, 15, 6, C.k)
      p.rect(-2, -8, 5, 5, C.y)
      p.rect(0, -7, 1, 3, C.h)
      break
  }
  if (o.flash && o.kind !== 'block') {
    const r = 10 + Math.floor(18 * (0.32 - o.flash))
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4
      p.rect(Math.cos(a) * r, -10 + Math.sin(a) * r, 2, 2, i % 2 ? C.w : C.y)
    }
    if (o.hits) {
      const y = -21 - Math.round(r / 2)
      p.rect(-6, y - 1, 12, 7, C.k)
      p.stamp(-4, y + 1, ['.w.', 'www', '.w.'], C)
      p.stamp(
        1,
        y,
        o.lastDamage === 2 ? ['www', '..w', 'www', 'w..', 'www'] : ['.w.', 'ww.', '.w.', '.w.', 'www'],
        C,
      )
    }
  }
}

export function extras(p: Art, a: Adventure, player: Walker, t: number) {
  const { x, y } = player.position
  const lab = a.practice
  if (lab.held) pot(p, Math.round(x), Math.round(y) - 23)
  for (const piece of lab.shards) {
    const age = 0.32 - piece.life
    for (let i = 0; i < 8; i++) {
      const u = piece.x + Math.cos((i * Math.PI) / 4) * age * 50
      const v = piece.y - 4 + Math.sin((i * Math.PI) / 4) * age * 36 + 180 * age * age - 58 * age
      p.rect(u, v, 3, 3, C.h)
      p.rect(u, v, 2, 2, i % 2 ? C.o : C.f)
    }
  }
  for (const s of lab.shots) {
    p.ctx.save()
    p.ctx.translate(Math.round(s.x), Math.round(s.y))
    p.oval(0, 0, 4, 1, C.d)
    p.ctx.translate(0, -9)
    switch (s.kind) {
      case 'Return':
      case 'Bolt': {
        const color = s.kind === 'Bolt' ? C.a : C.e
        p.oval(0, 0, 5, 5, C.k)
        p.oval(0, 0, 4, 4, color)
        p.oval(0, 0, 2, 2, C.w)
        p.rect(-s.dx / 12, -s.dy / 12, 3, 3, color)
        break
      }
      case 'Pot':
        pot(p, 0, 6 - Math.round(13 * Math.sin(s.age * 6)))
        break
      case 'Bow':
        p.ctx.rotate(Math.atan2(s.dy, s.dx))
        p.stamp(
          -9,
          -3,
          [
            '............k..',
            'kk..........kk.',
            'kykkhhhhhhhkiik',
            '.kyyyyyyyyykiiwk',
            'kykkhhhhhhhkiik',
            'kk..........kk.',
            '............k..',
          ],
          C,
        )
        break
      case 'Boomerang':
        p.ctx.rotate((Math.floor(t * 16) * Math.PI) / 4)
        p.stamp(
          -6,
          -4,
          [
            '....kkkk....',
            '...kywwyk...',
            '..kyyaayyk..',
            '.kyykkkkyyk.',
            'kyyk....kyyk',
            'kkk......kkk',
          ],
          C,
        )
        break
      case 'Bomb':
        if (s.exploded) {
          const r = Math.round((s.age - 0.85) * 145)
          for (let i = 0; i < 12; i++) {
            const dx = Math.cos((i * Math.PI) / 6) * r,
              dy = Math.sin((i * Math.PI) / 6) * r
            p.oval(dx, dy, 7, 7, C.a)
            p.oval(dx, dy, 5, 5, C.y)
            p.oval(dx, dy, 3, 3, C.w)
          }
        } else {
          p.oval(0, 2, 6, 6, C.k)
          p.oval(0, 2, 5, 5, Math.floor(t * 10) % 2 ? C.n : C.r)
          p.rect(-3, -1, 2, 2, C.i)
          p.rect(-1, -6, 3, 3, C.h)
          p.rect(0, -8, 3, 3, C.y)
        }
    }
    p.ctx.restore()
  }
  if (!lab.tuning.hitboxes) return
  const ctx = p.ctx
  ctx.save()
  ctx.translate(0.5, 0.5)
  ctx.strokeStyle = '#ff4477'
  for (let i = -19; i <= 19; i++)
    for (let j = -14; j <= 24; j++) {
      const u = i * 16,
        v = j * 16
      if (Math.abs(u - x) < 200 && Math.abs(v - y) < 240 && !openGround(u, v))
        ctx.strokeRect(u - 8, v - 8, 16, 16)
    }
  for (const o of lab.solid) ctx.strokeRect(o.x - 8, o.y - 6, 16, 12)
  for (const e of [...a.enemies.filter((e) => e.hp), ...lab.shots]) {
    ctx.beginPath()
    ctx.arc(Math.round(e.x), Math.round(e.y), 10, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.strokeStyle = '#00fffc'
  ctx.strokeRect(Math.round(x) - 4, Math.round(y) - 3, 8, 6)
  ctx.strokeStyle = '#ffef33'
  ctx.beginPath()
  ctx.arc(x, y, lab.tuning.reach + 3, 0, Math.PI * 2)
  ctx.stroke()
  if (lab.sweep) {
    const { origin, angle, half } = lab.sweep
    ctx.fillStyle = '#ffed0080'
    ctx.beginPath()
    ctx.moveTo(origin.x, origin.y)
    ctx.arc(origin.x, origin.y, lab.tuning.reach + 3, angle - half, angle + half)
    ctx.fill()
  }
  ctx.restore()
}
