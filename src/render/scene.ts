import { lakeActivity } from '../art/areas/lake.ts'
import { goldShoe, horse } from '../art/areas/riding.ts'
import { ember } from '../combat/laststand.ts'
import { fieldWisp, warning } from '../art/areas/laststand.ts'
import { checkDuration } from '../movement/stamina.ts'
import { goldBerry, pickupCheck, swimRing } from '../art/areas/outdoors.ts'
import { extras, prop } from '../art/areas/practice.ts'
import { protectionFrames, type Adventure } from '../combat/adventure.ts'
import { spawnPoints } from '../combat/enemies.ts'
import type { Walker } from '../movement/walker.ts'
import { C, isNight, setPalette } from '../art/palette.ts'
import type { Pose } from '../world/residents.ts'
import { featherShadow, goldFeather, wind } from '../art/areas/glider.ts'
import { grass, effects, wisp } from '../art/effects.ts'
import type Phaser from 'phaser'
import { fireflies } from '../art/scenery/night.ts'
import { ground, ripple } from '../art/scenery/ground.ts'
import { Art } from '../art/pixel.ts'
import {
  feathers,
  updraft,
  rings,
  northYards,
  pond,
  horseshoes,
  vineBerry,
  lake,
  halfHeight,
  halfWidth,
  type Point,
} from '../world/map.ts'
import { createAtlas } from './atlas.ts'
import { createCamera } from './camera.ts'
import { createTraveler } from './traveler.ts'

export function createScene(scene: Phaser.Scene, canvas: HTMLCanvasElement, adventure: Adventure) {
  const camera = scene.cameras.main
  const redraw = new Map<Phaser.Textures.CanvasTexture, () => Art>()
  function texture(name: string, draw: () => Art) {
    const key = 'practice-' + name
    // The texture manager outlives a scene. A stale canvas would show the
    // old sprite while the replacement scene paints into an unattached one.
    if (scene.textures.exists(key)) scene.textures.remove(key)
    const tex = scene.textures.addCanvas(key, draw().canvas)!
    redraw.set(tex, draw)
    return key
  }
  const land = texture('land', ground)
  scene.add.image(-halfWidth, -halfHeight, land).setOrigin(0).setDepth(-1000)
  const { atlas, paint } = createAtlas(scene, land, adventure)
  // Ripples share a depth and a two-frame cycle. Draw each body of water
  // as one layer, preserving the alternating phase of the original tiles.
  const river: Point[] = []
  const pondRipples: Point[] = []
  for (let y = 60; y <= 82; y += 11)
    for (let x = -halfWidth + 10; x < halfWidth; x += 22) {
      const cx = x + (y % 2) * 9
      if (Math.abs(cx) > 34) river.push({ x: cx, y })
    }
  for (let y = 264; y <= 344; y += 16)
    for (let x = 80; x < pond.right - 12; x += 28)
      pondRipples.push({ x: x + (y % 32 === 8 ? 8 : 0), y })

  const water = [river, pondRipples].map((tiles, band) => {
    const left = Math.min(...tiles.map((p) => p.x)) - 6
    const top = tiles[0].y - 3
    const width = Math.max(...tiles.map((p) => p.x)) + 6 - left
    const height = tiles.at(-1)!.y + 3 - top
    const frames = [0, 1].map((frame) =>
      texture('water-' + band + '-' + frame, () => {
        const layer = new Art(width, height)
        const waves = [ripple(0), ripple(1)]
        const phase = frame + (band ? river.length : 0)
        tiles.forEach(({ x, y }, i) =>
          layer.ctx.drawImage(waves[(i + phase) % 2].canvas, x - left - 6, y - top - 3),
        )
        return layer
      }),
    )
    return { frames, image: scene.add.image(left, top, frames[0]).setOrigin(0).setDepth(-900) }
  })
  const pony = new Art(48, 40, 24, 36)
  const steed = scene.add.image(0, 0, texture('horse', () => pony))
  const shoeFrames = [0, 1].map(i => texture('shoe' + i, () => goldShoe(i)))
  const floats = [false, true].map((done) =>
    [0, 1].map((i) => texture('ring' + done + i, () => swimRing(done, i))),
  )
  const berries = [0, 1].map((i) => texture('berry' + i, () => goldBerry(i)))
  const featherFrames = [0, 1].map((i) => texture('feather' + i, () => goldFeather(i)))
  const shade = texture('plume-shadow', featherShadow)
  const check = texture('pickup-check', pickupCheck)
  const spurCheck = texture('pickup-check-spur', () => pickupCheck(true))
  function marker(
    point: Point & { shadowY?: number },
    frames: string[],
    offset: number,
    checkOffset: Point,
    spent?: string[],
  ) {
    const riding = horseshoes.includes(point)
    const image = scene.add.image(point.x, point.y - offset, frames[0]).setDepth(point.y - (riding ? 2 : 10))
    const tick = scene.add.image(point.x, point.y, riding ? spurCheck : check).setDepth(1000).setVisible(false)
    const shadow = point.shadowY !== undefined
      ? scene.add.image(point.x, point.shadowY, shade).setDepth(-700)
      : undefined
    return { point, frames, image, tick, checkOffset, spent, shadow, riding }
  }
  const markers = [
    ...rings.map((p) => marker(p, floats[0], 2, { x: 0, y: -24 }, floats[1])),
    marker(vineBerry, berries, 8, { x: 0, y: -32 }),
    ...feathers.map((p) => marker(p, featherFrames, 0, { x: 30, y: -38 })),
    ...horseshoes.map((p) => marker(p, shoeFrames, 8, { x: 23, y: -44 })),
  ]
  // Grass in the same row shares depth. Repaint a row only when a blade
  // is cut, regrows, or changes palette.
  const rows = new Map<number, Adventure['patches']>()
  for (const patch of adventure.patches) {
    const row = rows.get(patch.y) ?? []
    row.push(patch)
    rows.set(patch.y, row)
  }
  let blades = [grass(false), grass(true)]
  const grassRows = Array.from(rows, ([y, patches]) => {
    const left = Math.min(...patches.map((p) => p.x)) - 5
    const width = Math.max(...patches.map((p) => p.x)) + 5 - left
    const art = new Art(width, 12)
    scene.add.image(left, y - 10, texture('grass-' + y, () => art)).setOrigin(0).setDepth(y - 2)
    const cut = new Array<boolean>(patches.length)
    return { art, left, patches, cut }
  })
  const objects = adventure.practice.props.map((_, i) => {
    const art = new Art(64, 64, 32, 40)
    const image = scene.add.image(
      0,
      0,
      texture('prop' + i, () => art),
    )
    return { art, image, last: '' }
  })
  const monsters = spawnPoints.map((_, i) => {
    const art = new Art(24, 24, 12, 22)
    const image = scene.add.image(
      0,
      0,
      texture('enemy' + i, () => art),
    )
    return { art, image, last: '' }
  })
  // Effects are drawn in world coordinates into a camera-sized surface.
  const fx = new Art(1, 1)
  const sparks = scene.add.image(0, 0, texture('effects', () => fx)).setOrigin(0).setDepth(500)
  const { resize, follow } = createCamera(scene, canvas, sparks)

  const foe = new Art(40, 48, 20, 42)
  const wispImage = scene.add.image(ember.x, ember.y - 18, texture('ember', () => foe)).setDepth(ember.y)
  // Include the west entrance and the flare radius outside the last walkable tile.
  const warningArt = new Art(448, 256, 224, 128)
  const circle = scene.add.image(northYards.center, ember.y, texture('warning', () => warningArt)).setDepth(-700)
  const air = new Art(64, 72, 32 - updraft.x, 44 - updraft.y)
  const gust = scene.add.image(updraft.x, updraft.y - 8, texture('wind', () => air)).setDepth(-800)
  let windFrame = -1
  const hero = createTraveler(scene, adventure, texture)

  function palette(mono: boolean, night: boolean) {
    setPalette(mono, night)
    for (const [tex, draw] of redraw) {
      const source = draw().canvas
      if (source === tex.canvas) continue
      tex.context.save()
      tex.context.resetTransform()
      tex.context.clearRect(0, 0, source.width, source.height)
      tex.context.drawImage(source, 0, 0)
      tex.context.restore()
    }
    windFrame = -1
    hero.invalidate()
    blades = [grass(false), grass(true)]
    for (const row of grassRows) row.cut.length = 0
    for (const entry of [...objects, ...monsters]) entry.last = ''
  }

  let lastFrame = -1

  function render(player: Walker, traveler: Pose, t: number) {
    const { position: pos, flight } = player
    const lab = adventure.practice
    const impactFrame = protectionFrames - adventure.invulnerable * 60
    const { cx, cy, w, h } = follow(player, impactFrame)
    gust.visible = Math.abs(updraft.x - cx) < w / 2 + 32 && Math.abs(updraft.y - cy) < h / 2 + 44
    const phase = Math.floor(t * 15)
    if (gust.visible && phase !== windFrame) {
      air.ctx.clearRect(updraft.x - 32, updraft.y - 44, 64, 72)
      wind(air, phase / 15)
      windFrame = phase
    }
    const parked = player.horse
    steed.setVisible(!player.mounted && Math.abs(cy - parked.y) < h / 2 + 36)
    if (steed.visible) {
      steed.setPosition(parked.x, parked.y - 16)
      if (steed.depth !== parked.y) steed.setDepth(parked.y)
      pony.ctx.clearRect(-24, -36, 48, 40)
      horse(pony, parked.facing, Math.floor(t * 4))
    }
    const trial = adventure.trial
    const boss = trial.position
    wispImage.setVisible(trial.hp > 0 && Math.abs(cy - boss.y) < h / 2 + 42)
    if (wispImage.visible) {
      wispImage.setPosition(Math.round(boss.x), Math.round(boss.y) - 18)
      if (wispImage.depth !== boss.y) wispImage.setDepth(boss.y)
      fieldWisp(foe, trial, t)
    }
    circle.setVisible(!!trial.target && ['aim', 'mark'].includes(trial.state.kind))
    if (circle.visible) warning(warningArt, trial)
    hero.render(player, traveler, t, impactFrame)
    for (const { patches, cut, art, left } of grassRows) {
      let changed = false
      for (let i = 0; i < patches.length; i++) {
        const trimmed = patches[i].timer > 0
        if (cut[i] !== trimmed) changed = true
        cut[i] = trimmed
      }
      if (!changed) continue
      art.ctx.clearRect(0, 0, art.canvas.width, art.canvas.height)
      patches.forEach((p, i) => art.ctx.drawImage(blades[Number(cut[i])].canvas, p.x - left - 5, 0))
    }
    const target = lab.useTarget(pos, player.facing)
    objects.forEach((entry, i) => {
      const { art, image } = entry
      const o = lab.props[i]
      const visible = Math.abs(cx - o.x) < w / 2 + 32 && Math.abs(cy - o.y) < h / 2 + 40
      image.setVisible(visible)
      if (!visible) return
      image.setPosition(o.x, o.y - 8)
      const depth = o.active && o.kind === 'gate' ? o.y - 10 : o.y
      if (image.depth !== depth) image.setDepth(depth)
      const selected = o === target && (o.kind === 'block' || o.kind === 'pot')
      const pose = [o.active, selected, o.kind === 'shooter' && o.timer < 0.42].join()
      // The guide blinks and waves. Flashing props move and display damage.
      if (o.kind !== 'guide' && !o.flash && entry.last === pose) return
      entry.last = o.flash ? '' : pose
      art.ctx.clearRect(-32, -40, 64, 64)
      art.ctx.save()
      prop(art, o, t)
      art.ctx.restore()
      if (selected) {
        art.stamp(
          -4,
          -24,
          ['kkkkkkkkk', 'kwwwwwwwk', '.kyyyyyk.', '..kyyyk..', '...kyk...', '....k....'],
          C,
        )
      }
    })
    monsters.forEach((entry, i) => {
      const { art, image } = entry
      const e = adventure.enemies[i]
      if (!e || (!e.hp && !e.hurt) || Math.abs(cx - e.x) > w / 2 + 13 || Math.abs(cy - e.y) > h / 2 + 23) {
        image.setVisible(false)
        return
      }
      image.setVisible(true).setPosition(Math.round(e.x), Math.round(e.y) - 10)
      if (image.depth !== e.y) image.setDepth(e.y)
      const pose = [e.swift, e.hp, Math.round(e.hop * 5)].join()
      if (!e.hurt && entry.last === pose) return
      entry.last = e.hurt ? '' : pose
      art.ctx.clearRect(-12, -22, 24, 24)
      art.ctx.save()
      wisp(art, e)
      art.ctx.restore()
    })
    const byLake = cy + h / 2 >= lake.shore
    sparks.setVisible(
      Boolean(
        isNight ||
        byLake ||
        adventure.particles.length ||
        adventure.drops.length ||
        lab.tuning.hitboxes ||
        lab.shards.length ||
        lab.shots.length ||
        lab.held,
      ),
    )
    if (sparks.visible) {
      sparks.setPosition(camera.scrollX, camera.scrollY)
      fx.ctx.setTransform(1, 0, 0, 1, -camera.scrollX, -camera.scrollY)
      fx.ctx.clearRect(camera.scrollX, camera.scrollY, w, h)
      if (isNight) fireflies(fx, camera.scrollX, camera.scrollY, t)
      if (byLake) lakeActivity(fx, player, t)
      effects(fx, adventure)
      extras(fx, adventure, player, t)
    }
    const frame = Math.floor(t * 2)
    markers.forEach(({ point, image, tick, frames, checkOffset, spent, shadow, riding }, i) => {
      const remaining = lab.pickups.collected.get(point)
      const active = remaining === undefined ? frames : remaining && spent
      image.setVisible(!!active)
      tick.setVisible(!!remaining)
      if (shadow) {
        shadow.setVisible(!!active)
        // Keep the shadow planted and the feather above walkers, clear of the glider HUD.
        const depth = flight ? point.y - 10 : 900
        if (image.depth !== depth) image.setDepth(depth)
        const phase = t * Math.PI + i * 2
        image.setPosition(point.x + Math.round(2 * Math.cos(phase)), point.y + Math.round(3 * Math.sin(phase)))
      }
      if (active) {
        const phase = riding ? Math.floor(t * 3) : frame
        const key = active[(phase + i) % 2]
        if (image.texture.key !== key) image.setTexture(key)
      }
      if (remaining) {
        const progress = 1 - remaining / checkDuration
        // At gallop speed the horse leaves the pickup behind in a few frames.
        const anchor = riding ? pos : point
        tick.setPosition(Math.round(anchor.x) + checkOffset.x, Math.round(anchor.y - 8 * progress) + checkOffset.y)
      }
    })
    if (frame !== lastFrame) {
      water.forEach(({ image, frames }) => image.setTexture(frames[frame % 2]))
      lastFrame = frame
    }
  }
  return { render, resize, atlas, palette, paint }
}
