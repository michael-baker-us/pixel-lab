import { fishingPier, island, lake, marina } from '../../world/map.ts'
import type { Walker } from '../../movement/walker.ts'
import type { Fishing } from '../../world/fishing.ts'
import { Art, random } from '../pixel.ts'
import { C } from '../palette.ts'
import { lantern } from '../scenery/night.ts'
import { stone, flower } from '../scenery/grove.ts'
import { sailboat, course } from './sailboat.ts'

function palm(p: Art, x: number, y: number) {
  p.oval(x, y, 12, 3, C.s)
  for (let i = 0; i < 7; i++) {
    p.stamp(x - 3 + Math.round(i / 2), y - 4 * i - 5, ['khbbbbk', 'kbtftbk', 'kbtftbk', 'khtbbhk', '.khhhk.'], C)
  }
  for (const side of [-1, 1]) {
    p.ctx.save()
    p.ctx.translate(x, y - 28)
    p.ctx.scale(side, 1)
    for (const a of [-0.75, 0, 0.85]) {
      for (let i = 0; i <= 18; i++) {
        const h = Math.floor(4 * Math.sin(i / 6))
        const v = Math.round(a * i + i * (i - 14) / 22)
        p.rect(i, v - h, 1, 2 * h + 4, C.d)
        p.rect(i, v - h + 1, 1, 2 * h + 1, i % 5 ? C.g : C.d)
        p.rect(i, v - h + 1, 1, h, C.l)
        p.rect(i, v - h + 1, 1, 1, C.p)
      }
    }
    p.ctx.restore()
  }
  p.stamp(x - 4, y - 28, ['.kkk.kkk.', 'ktbbktbbk', 'kbhhkhbhk', '.kkk.kkk.'], C)
}

function pier(p: Art, x: number) {
  p.rect(x - 25, 824, 50, 72, C.n)
  p.rect(x - 25, 824, 50, 67, C.h)
  for (let i = 0; i < 8; i++) {
    const y = 824 + i * 8
    p.rect(x - 24, y, 48, 7, C.t)
    p.rect(x - 24, y, 48, 1, C.f)
    p.rect(x - 24, y + 6, 48, 1, C.b)
    p.rect(x - 15 + (i * 13) % 27, y + 3, 9, 1, C.b)
    for (const d of [-20, 20]) p.rect(x + d, y + 2, 2, 2, C.h)
  }
  for (const side of [-24, 24]) {
    for (const y of [834, 860, 887]) {
      p.rect(x + side - 4, y - 10, 9, 14, C.k)
      p.rect(x + side - 3, y - 9, 6, 12, C.b)
      p.rect(x + side - 2, y - 9, 2, 12, C.t)
      for (const [r, c] of [[5, C.k], [4, C.f], [2, C.b]] as const) p.oval(x + side, y - 10, r, r / 2, c)
    }
  }
  for (const side of [-24, 24]) lantern(p, x + side, 869)
  p.stamp(x - 5, 864, ['ww.......ww', '.ww.....ww.', '..ww...ww..', '...ww.ww...', '....www....'], C)
}

export function waterfront(p: Art) {
  const rand = random(149)
  const { edge, top, shore, bottom, divider } = lake
  p.rect(-24, 738, 48, 60, C.s)
  p.rect(-22, 738, 44, 60, C.f)
  p.rect(-edge - 8, top - 8, edge * 2 + 16, 70, C.v)
  p.rect(-edge - 8, shore - 32, edge * 2 + 16, bottom - shore + 44, C.f)
  for (let x = -edge; x < edge; x += 4) {
    const lip = Math.round(3 * Math.sin(x * 0.15))
    p.rect(x, 797 + lip, 4, 7, C.f)
    p.rect(x, 839 + lip, 4, 10, C.s)
    p.rect(x, 842 + lip, 4, 8, C.w)
    p.rect(x, 844 + lip, 4, bottom - 844 - lip, C.i)
    p.rect(x, 848 + lip, 4, bottom - 852 - lip, C.c)
    if (Math.abs(x) < edge - 10) p.rect(x, 856 + lip, 4, bottom - 870 - lip, C.m)
  }
  for (let i = 0; i < 540; i++) {
    const x = Math.floor(rand() * 650) - 325
    const y = 860 + Math.floor(rand() * 290)
    p.stamp(x, y, i % 4 ? ['cc...c'] : ['..cc....ccc', 'cc..cccc...'], C)
    if (i % 3 === 0) p.stamp(x, 805 + Math.floor(rand() * 32), ['s..s', '..s.'], C)
  }
  for (const x of [-298, -100, 133, 296]) palm(p, x, 798)
  const rock = stone(0).canvas
  for (let y = 850; y < bottom; y += 10 + Math.floor(rand() * 7)) {
    const x = divider + Math.round(8 * Math.sin(y / 14))
    p.oval(x, y, 14, 9, C.c)
    p.ctx.drawImage(rock, x - 8, y - 10)
    p.stamp(x - 12, y + 2, ['.ccw..ccc....cccc....wc.', '...www..wwwww...wwww....'], C)
    if (y % 3) p.stamp(x + 1, y - 9, [
      '..y..y...', '..b..b..l', 'l.g..g.l.', 'glg.lgl.g', '.lglgl.gg', '.gglglgg.', '..gdggd..',
    ], C)
  }
  for (const [r, c] of [[46, C.c], [41, C.i], [39, C.w], [37, C.f], [27, C.s], [26, C.v]] as const)
    p.oval(island.x, island.y, r, r * 0.82, c)
  palm(p, island.x - 6, island.y + 2)
  for (let i = 0; i < 4; i++) flower(p, island.x + 8 + 3 * i, island.y + i * 3, i)
  for (const { x } of [fishingPier, marina]) pier(p, x)
  // Bait pail and a life ring on opposite piers.
  p.stamp(fishingPier.x - 21, 852, [
    '.kkkkkkkkk.', 'kijjjjjjjik', 'kjnnmmmmmjk', 'kijjjjjjjik', '.kibjjjjqk.', '.kijijjjqk.',
    '.kijjjjjqk.', '.kijjjjjqk.', '..kkkkkkk..',
  ], C)
  p.stamp(marina.x + 18, 846, [
    '....kkkkk....', '..kkwwwwwkk..', '.kaawwwwwaak.', '.kaakkkkkaak.', 'kwak.....kawk',
    'kwwk.....kwwk', 'kwwk.....kwwk', 'kwwk.....kwwk', 'kwak.....kawk', '.kaakkkkkaak.',
    '.kaawwwwwaak.', '..kkwwwwwkk..', '....kkkkk....',
  ], C)
  for (const x of [-274, -243, -126, -138, -295]) {
    const y = 891 + Math.abs(x * 7) % 57
    p.oval(x, y + 1, 8, 4, C.n)
    p.oval(x, y, 8, 4, C.l)
    p.stamp(x - 4, y - 6, ['x..x..x', 'xwwwwwx', '.xwywx.', '..xxx..'], C)
  }
}

function fishShadow(p: Art, x: number, y: number, t: number) {
  p.oval(x, y, 6, 2, C.n)
  p.stamp(x + 4, y - 3 + Math.round(Math.sin(t * 8)), ['...nn', '..nnn', '.nnnn', 'nnnnn', '..nnn', '...nn'], C)
  p.rect(x - 4, y - 1, 1, 1, C.c)
}

function line(p: Art, f: Fishing, t: number) {
  const { x, y } = fishingPier
  const bite = f.phase === 'bite'
  const caught = f.phase === 'caught'
  const cast = Math.min(1, f.elapsed * 3)
  const u = caught ? 1 - cast : bite ? 1 : cast
  const tx = x - 22, ty = y - 27 + Math.round(u * 39)
  p.line(x - 7, y - 6, tx, ty, C.k, 3)
  p.line(x - 6, y - 5, tx + 1, ty + 1, C.y)
  p.stamp(x - 9, y - 8, ['.kkk.', 'kfwwk', 'ksffk', '.kkk.', '..kkk', '.kywk', '..kkk'], C)
  const bx = x - 7, by = y + Math.round(u * 51 - 15 * Math.sin(u * Math.PI))
  p.line(tx + 1, ty + 1, tx + 5, (ty + by) / 2, C.w)
  p.line(tx + 5, (ty + by) / 2, bx, by, C.w)
  if (caught) {
    p.stamp(bx - 6, by - 13 - Math.round(24 * cast), [
      '...kkk......k', '.kkwaykk..kyk', 'kyyyaaaakkayk', 'kwkaayyyyaakk', 'kyyywwwwkkayk', '.kkwwwkk..kyk', '...kkk......k',
    ], { ...C, a: [C.o, C.c, C.a][(f.catches - 1) % 3] })
    return
  }
  if (!bite) {
    const approach = f.approach
    fishShadow(p, bx + 7 + 46 * (1 - approach), y + 51 + 5 * Math.sin(approach * 6), t)
  }
  const ripple = Math.floor(t * 6) % 4
  p.oval(bx, by, 7 + ripple, 3, C.i)
  p.oval(bx, by, 6 + ripple, 2, C.m)
  const dip = bite ? 4 : Math.round(Math.sin(t * 11) + 2 * Math.sin(f.approach * Math.PI * 4))
  p.stamp(bx - 3, by - 9 + dip, ['...k...', '..kak..', '..kak..', '.kaaak.', 'kaaaaak', 'kwwwwwk', 'kwwwwwk', '.kkkkk.'], C)
  if (bite) {
    p.stamp(x - 4, y - 42, [
      '..kkkkk..', '.kwwwwwk.', 'kwkrrrkwk', 'kwkaaakwk', 'kwkaaakwk', 'kwkaaakwk', '.kwkakwk.',
      '.kwkkkwk.', '..kwwwk..', '.kwkkkwk.', '.kwkakwk.', '.kwkkkwk.', '..kwwwk..', '...kkk...',
    ], C)
    p.stamp(bx - 9, by - 9, ['.w..............w.', '..ww..........ww..', 'w..w..........w..w', '.ww............ww.'], C)
  }
}

export function lakeActivity(p: Art, player: Walker, t: number) {
  for (let i = 0; i < 46; i++) {
    const x = (i * 103 + Math.floor(t * 5)) % 634 - 317
    const y = 900 + (i * 53) % 244
    if (Math.abs(x - lake.divider) > 16 && Math.hypot(x - island.x, y - island.y) > 46)
      p.stamp(x, y, ['..c.', '.cwc', '..c.'], C)
  }
  fishShadow(p, -241 + Math.round(11 * Math.sin(t)), 920, t)
  fishShadow(p, -157 + Math.round(13 * Math.cos(t)), 956, t)
  if (player.fishing.active) line(p, player.fishing, t)
  course(p, player.boat, t)
  sailboat(p, player.boat, player.facing, t)
}
