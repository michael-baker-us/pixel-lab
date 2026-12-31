import { Art } from './pixel.ts'
import { C } from './palette.ts'
import type { Adventure } from '../combat/adventure.ts'

export function grass(cut: boolean) {
  const p = new Art(10, 12)
  p.stamp(
    0,
    cut ? 7 : 1,
    cut
      ? ['..l..g.l..', 'lg.g.lggl.', '.lgllgll..', '..lllll...']
      : [
          '.....d....',
          '.d..dl..d.',
          '.ld.dl.dg.',
          'dglglplglg',
          'lgplglplgd',
          'glglplglgd',
          'dglglggdgd',
          '.dgdggdgd.',
          '..dddddd..',
          '..llllll..',
        ],
    C,
  )
  return p
}

export function wisp(p: Art, e: Adventure['enemies'][number]) {
  p.oval(0, -1, 7, 2, C.d)
  const rise = Math.round(e.hop * 5)
  p.ctx.translate(0, -rise)
  const c =
    e.hurt > 0 && !e.recoil.blocked && Math.round(e.hurt * 60) % 5 < 3
      ? { ...C, u: C.w, z: C.w, r: C.y }
      : { ...C, u: e.swift ? C.e : e.hp === 2 ? C.r : C.x, z: e.swift ? C.c : e.hp === 2 ? C.o : C.X }
  p.stamp(
    -8,
    -13,
    [
      '..kk........kk..',
      '..kykk....kkyk..',
      '..ktyykkkkyytk..',
      '..kkzzzzzzzzkk..',
      '..kzzwwzzzzzuk..',
      '.kzzzzzzzzzzuuk.',
      '.kzukkuuuukkuuk.',
      'kzuukkkkkkkkuuuk',
      'kzuukwykkywkuuuk',
      'kuuukkkkkkkkuuuk',
      'kuuurruuuurruuuk',
      '.kkuuuuuuuuuukk.',
      '..kkkkkkkkkkkk..',
    ],
    c,
  )
}

export function effects(p: Art, game: Adventure) {
  for (const gem of game.drops) {
    const y = gem.y - 11 - Math.abs(Math.sin(gem.age * 5)) * 3
    p.oval(gem.x, gem.y - 1, 4, 1, C.g)
    p.stamp(
      Math.round(gem.x) - 4,
      Math.round(y),
      ['..kkkk..', '.kywwyk.', 'kywwyyok', 'kyyoytok', 'kyooytok', 'kyooytok', '.kyootk.', '..kkkk..'],
      C,
    )
  }
  for (const part of game.particles) {
    if (part.kind === 'leaf') p.stamp(Math.round(part.x), Math.round(part.y), ['.dl', 'lgd', 'gd.'], C)
    else {
      const n = part.age < 0.12 ? 2 : 1
      p.rect(part.x - n, part.y, 2 * n + 1, 1, C.y)
      p.rect(part.x, part.y - n, 1, 2 * n + 1, C.w)
    }
  }
}
