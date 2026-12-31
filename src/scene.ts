import { goldShoe, horse, spurMeter } from './art/riding.ts'
import { ember } from './laststand.ts'
import { fieldWisp, warning, spirit } from './art/laststand.ts'
import { checkDuration } from './stamina.ts'
import { goldBerry, pickupCheck, staminaWheel, swimRing } from './art/outdoors.ts'
import { extras, prop } from './art/practice.ts'
import { protectionFrames, spawnPoints } from './adventure.ts'
import { actionFrames, type Walker } from './movement.ts'
import { C } from './art/palette.ts'
import type { Pose } from './residents.ts'
import { featherShadow, goldFeather, wind } from './art/glider.ts'
import { gliding, swimming, climbing, flinch, ranger, grass, effects, wisp } from './art/adventure.ts'
import type { Adventure } from './adventure.ts'
import type Phaser from 'phaser'
import { forestBottom, ground, ripple } from './art/ground.ts'
import { setPalette } from './art/palette.ts'
import { Art } from './art/pixel.ts'
import {
  cliffBase,
  overCliff,
  gliderCliff,
  onSummit,
  feathers,
  updraft,
  rings,
  horseshoes,
  vineBerry,
  climbAt,
  outdoorActivity,
  terrain,
  halfHeight,
  halfWidth,
  mapHeight,
  mapTop,
  type Point,
} from './world.ts'

const clamp = (x: number, range: number) => Math.max(-range, Math.min(range, x))

export function createScene(scene: Phaser.Scene, canvas: HTMLCanvasElement, adventure: Adventure) {
  const camera = scene.cameras.main
  camera.roundPixels = true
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
  const atlas = document.createElement('canvas')
  atlas.width = halfWidth * 2
  atlas.height = mapHeight
  const ctx = atlas.getContext('2d')!
  function paint(player: Walker) {
    ctx.drawImage(
      scene.textures.get(land).getSourceImage() as HTMLCanvasElement,
      0,
      -mapTop - halfHeight,
    )
    if (!player.mounted) {
      const pony = new Art(48, 40, 24, 36)
      horse(pony, player.horse.facing, 0)
      ctx.drawImage(pony.canvas, halfWidth + player.horse.x - 24, player.horse.y - mapTop - 36)
    }
    const shoe = goldShoe(0).canvas
    for (const item of horseshoes) {
      if (!player.shoes.has(item)) ctx.drawImage(shoe, halfWidth + item.x - 10, item.y - mapTop - 19)
    }
    for (const ring of rings) {
      if (adventure.practice.pickups.collected.has(ring)) continue
      ctx.drawImage(swimRing(false, 0).canvas, halfWidth + ring.x - 12, ring.y - mapTop - 12)
    }
    if (!adventure.practice.pickups.collected.has(vineBerry))
      ctx.drawImage(goldBerry(0).canvas, halfWidth + vineBerry.x - 10, vineBerry.y - mapTop - 18)
    const foe = new Art(32, 32, 16, 30)
    spirit(foe, 0)
    const boss = adventure.trial
    if (boss.hp) ctx.drawImage(foe.canvas, halfWidth + boss.position.x - 16, boss.position.y - mapTop - 30)
    const feather = goldFeather(0).canvas
    for (const f of feathers) {
      if (!adventure.practice.pickups.collected.has(f))
        ctx.drawImage(feather, halfWidth + f.x - 12, f.y - mapTop - 12)
    }
    const tuft = grass(false).canvas
    for (const patch of adventure.patches)
      ctx.drawImage(tuft, halfWidth + patch.x - 5, patch.y - mapTop - 10)
    for (const o of adventure.practice.props) {
      const icon = new Art(40, 40, 20, 32)
      prop(icon, o, 0)
      ctx.drawImage(icon.canvas, halfWidth + o.x - 20, o.y - mapTop - 32)
    }
    for (const enemy of adventure.enemies) {
      const icon = new Art(24, 24, 12, 21)
      wisp(icon, { ...enemy, ...enemy.home, hop: 0, hurt: 0 })
      ctx.drawImage(icon.canvas, halfWidth + enemy.home.x - 12, enemy.home.y - mapTop - 21)
    }
  }
  // Ripples share a depth and a two-frame cycle. Draw each body of water
  // as one layer, preserving the alternating phase of the original tiles.
  const river: Point[] = []
  const pond: Point[] = []
  for (let y = 60; y <= 82; y += 11)
    for (let x = -halfWidth + 10; x < halfWidth; x += 22) {
      const cx = x + (y % 2) * 9
      if (Math.abs(cx) > 34) river.push({ x: cx, y })
    }
  for (let y = 264; y <= 344; y += 16)
    for (let x = 80; x <= 248; x += 28)
      pond.push({ x: x + (y % 32 === 8 ? 8 : 0), y })

  const water = [river, pond].map((tiles, band) => {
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
  const prizes = horseshoes.map(point => scene.add.image(point.x, point.y - 8, shoeFrames[0]).setDepth(point.y - 2))
  const floats = [false, true].map((done) =>
    [0, 1].map((i) => texture('ring' + done + i, () => swimRing(done, i))),
  )
  const berries = [0, 1].map((i) => texture('berry' + i, () => goldBerry(i)))
  const featherFrames = [0, 1].map((i) => texture('feather' + i, () => goldFeather(i)))
  const shade = texture('plume-shadow', featherShadow)
  const check = texture('pickup-check', pickupCheck)
  function marker(
    point: Point & { shadowY?: number },
    frames: string[],
    offset: number,
    checkOffset: Point,
    spent?: string[],
  ) {
    const image = scene.add.image(point.x, point.y - offset, frames[0]).setDepth(point.y - 10)
    const tick = scene.add.image(point.x + checkOffset.x, point.y, check).setDepth(1000).setVisible(false)
    const shadow = point.shadowY !== undefined
      ? scene.add.image(point.x, point.shadowY, shade).setDepth(-700)
      : undefined
    return { point, frames, image, tick, checkOffset, spent, shadow }
  }
  const markers = [
    ...rings.map((p) => marker(p, floats[0], 2, { x: 0, y: -24 }, floats[1])),
    marker(vineBerry, berries, 8, { x: 0, y: -32 }),
    ...feathers.map((p) => marker(p, featherFrames, 0, { x: 30, y: -38 })),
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
  const fxTexture = sparks.texture as Phaser.Textures.CanvasTexture

  const foe = new Art(40, 48, 20, 42)
  const wispImage = scene.add.image(ember.x, ember.y - 18, texture('ember', () => foe)).setDepth(ember.y)
  const warningArt = new Art(256, 192, 128, 96)
  const circle = scene.add.image(192, ember.y, texture('warning', () => warningArt)).setDepth(-700)
  const air = new Art(64, 72, 32 - updraft.x, 44 - updraft.y)
  const gust = scene.add.image(updraft.x, updraft.y - 8, texture('wind', () => air)).setDepth(-800)
  let windFrame = -1
  const art = new Art(96, 176, 48, 140)
  const sprite = scene.add.image(
    0,
    -12,
    texture('traveler', () => art),
  )
  let lastPose = ''

  function palette(mono: boolean) {
    setPalette(mono)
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
    lastPose = ''
    blades = [grass(false), grass(true)]
    for (const row of grassRows) row.cut.length = 0
    for (const entry of [...objects, ...monsters]) entry.last = ''
  }

  let w = 0,
    h = 0
  function resize(zoom: number) {
    // Scale to whole display pixels. Crop the outermost row/column instead of stretching the grid.
    const ratio = window.devicePixelRatio || 1
    const scale = Math.max(
      1,
      Math.ceil(Math.max(innerWidth / (2 * halfWidth), innerHeight / 480) * ratio),
      Math.round(
        Math.max(
          Math.min(innerWidth / 296, innerHeight / 180),
          Math.max(innerWidth, innerHeight) / 352,
        ) *
          ratio *
          zoom,
      ),
    )
    w = Math.ceil((innerWidth * ratio) / scale / 2) * 2
    h = Math.ceil((innerHeight * ratio) / scale / 2) * 2
    scene.scale.resize(w, h)
    canvas.style.imageRendering = 'pixelated'
    canvas.style.width = (w * scale) / ratio + 'px'
    canvas.style.height = (h * scale) / ratio + 'px'
    canvas.style.left = Math.floor((innerWidth * ratio - w * scale) / 2) / ratio + 'px'
    canvas.style.top = Math.floor((innerHeight * ratio - h * scale) / 2) / ratio + 'px'
    camera.setSize(w, h)
    fxTexture.setSize(w, h)
    sparks.setSizeToFrame()
  }

  let lastFrame = -1
  let drift = { x: 0, y: 0 }

  function render(player: Walker, traveler: Pose, t: number) {
    const pos = player.position,
      action = player.action
    const lab = adventure.practice
    const x = Math.round(pos.x),
      y = Math.round(pos.y)
    // Let the traveler slide across the field, then ease the camera back to center.
    const recoil = action?.kind === 'recoil'
    if (recoil) drift = { x: pos.x - action.from.x, y: pos.y - action.from.y }
    const impactFrame = protectionFrames - adventure.invulnerable * 60
    const catchUp = Math.min(1, Math.max(0, (impactFrame - 10) / 18))
    const lag = 1 - catchUp * catchUp * (3 - 2 * catchUp)
    // Frame the cliff from base to summit. On small screens keep the climber in view.
    const flight = player.flight
    const altitude = Math.round(flight?.height ?? 0)
    const cliff = Math.max(0, Math.min(1, -pos.x / 80, (pos.y - 200) / 40, (392 - pos.y) / 24))
    const frameX = clamp(pos.x + 144, Math.max(0, w / 2 - 66)) * cliff
    const frameY = clamp(pos.y - 296, Math.max(0, h / 2 - 58)) * cliff
    const cx = clamp(Math.round(pos.x - drift.x * lag - frameX), halfWidth - w / 2)
    // Leave room for the touch controls below the slalom on tall screens.
    const offset = h > w ? Math.round(h * 0.05) : -9
    // Look down over the drop before stepping off. Preserve that framing in free fall.
    const stairHeight = terrain(pos) === 'stairs' && pos.y > gliderCliff.south
      ? cliffBase.south - 8 - pos.y
      : 0
    const lookDown = (flight ? altitude : onSummit(pos) ? gliderCliff.height : stairHeight) / 2
    const focusY = Math.round(pos.y - drift.y * lag - frameY - altitude + lookDown) + offset
    const cy = Math.min(forestBottom - h / 2, Math.max(-halfHeight + h / 2, focusY))
    if (!lag) drift.x = drift.y = 0
    camera.setScroll(cx - w / 2, cy - h / 2)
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
    prizes.forEach((prize, i) => {
      prize.setVisible(!player.shoes.has(horseshoes[i]))
      const frame = shoeFrames[(Math.floor(t * 3) + i) % 2]
      if (prize.texture.key !== frame) prize.setTexture(frame)
    })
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
    const swing = adventure.swing
    const surface = outdoorActivity(pos) ?? terrain(pos)
    const falling = action?.kind === 'fall'
    const rescue = action?.kind === 'rescue'
    const onVines = climbAt(pos) === 'vine'
    const charge = player.mounted ? Math.floor(player.gallop.spurs * 7) : -1
    const burst = Math.ceil(player.gallop.progress * 25)
    const recovering = !player.mounted && !flight && !falling && !onVines && surface === 'grass' && player.stamina < 1
    const showStamina = flight || surface === 'swim' || onVines || falling || recovering
    const meter = showStamina ? Math.ceil(player.stamina * 100) : -1
    const pulse = meter >= 0 && meter <= 25 && Math.floor(t * 6) % 2 === 1
    const gait = player.moving ? traveler.frame : Math.floor(t * 4) % 8
    const key = [
      player.mounted ? gait : -1,
      charge,
      burst,
      player.gallop.ready,
      flight?.frame,
      meter,
      recovering,
      pulse,
      surface,
      surface === 'swim' ? Math.floor(t * 10) : 0,
      surface === 'climb' ? x + ',' + y : '',
      traveler.facing,
      traveler.activity,
      traveler.frame,
      traveler.eyes,
      swing?.heading,
      swing?.time,
      swing?.kind,
      adventure.guarding > 0,
      action?.kind,
      action?.frame,
      lab.tuning.reach,
    ].join('-')
    if (key !== lastPose) {
      art.ctx.clearRect(-48, -140, 96, 176)
      art.ctx.save()
      if (action && !recoil && !falling && !rescue) {
        art.oval(0, 0, 7, 2, C.d)
        const progress = action.frame / actionFrames[action.kind]
        if (action.kind === 'jump') {
          art.ctx.translate(0, -Math.round(14 * Math.sin(progress * Math.PI)))
        } else {
          const sign = player.aim.x < 0 ? -1 : 1
          art.ctx.translate(0, -10)
          art.ctx.rotate((sign * Math.round(progress * 8) * Math.PI) / 4)
          art.ctx.scale(0.8, 0.76)
          art.ctx.translate(0, 11)
        }
      }
      if (player.mounted) horse(art, traveler.facing, gait, traveler)
      else if (flight) {
        const size = 8 - Math.floor(altitude / 14)
        if (!overCliff(pos.x, pos.y)) art.oval(0, 0, size, 2, C.d)
        art.ctx.translate(0, -altitude)
        if (flight.open) gliding(art, traveler, Math.round(player.aim.y * 2), flight.frame, flight.spread)
        else flinch(art, traveler.facing, flight.frame, true)
      } else if (falling) {
        art.oval(0, Math.round(action.to.y - pos.y), 6, 2, C.d)
        flinch(art, 'south', action.frame, true)
      } else if (recoil) flinch(art, traveler.facing, action.frame)
      else if (surface === 'climb') climbing(art, x, y)
      else if (surface === 'swim')
        swimming(art, traveler, t, rescue ? action.frame / actionFrames.rescue : 0)
      else ranger(art, traveler, swing, adventure.guarding > 0, lab.tuning.reach, !action)
      if (!action && surface === 'water') {
        art.stamp(-8, -2, ['...cccc.....ccc..', 'cc.....ccccc...cc', '...ii.......ii...'], C)
      } else if (!action && surface === 'reeds') {
        art.stamp(
          -8,
          -5,
          [
            '..g....g....l..g.',
            '.gl..l.gl..g..lg.',
            '.gllgl.gllgllglg.',
            'gllgdglglglgllldg',
            'gdggldglgdggdgldg',
            '..dgdgddgdgddgd..',
          ],
          C,
        )
      }
      art.ctx.restore()
      if (player.mounted) spurMeter(art, charge, burst, player.gallop.ready)
      else if (meter >= 0) {
        art.ctx.save()
        art.ctx.translate(flight ? 18 : 15, (flight ? -10 : -17) - altitude)
        staminaWheel(art, meter, recovering, pulse)
        art.ctx.restore()
      }
      lastPose = key
    }
    // Phaser queues a display-list sort for every depth write, even unchanged ones.
    sprite.setPosition(x, y - 52)
    if (sprite.depth !== y + 0.5) sprite.setDepth(y + 0.5)
    sprite.setVisible(recoil || !adventure.invulnerable || Math.floor(impactFrame) % 6 < 4)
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
    sparks.setVisible(
      Boolean(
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
      effects(fx, adventure)
      extras(fx, adventure, player, t)
    }
    const frame = Math.floor(t * 2)
    markers.forEach(({ point, image, tick, frames, checkOffset, spent, shadow }, i) => {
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
        const key = active[(frame + i) % 2]
        if (image.texture.key !== key) image.setTexture(key)
      }
      if (remaining) {
        const progress = 1 - remaining / checkDuration
        tick.setY(point.y + checkOffset.y - Math.round(8 * progress))
      }
    })
    if (frame !== lastFrame) {
      water.forEach(({ image, frames }) => image.setTexture(frames[frame % 2]))
      lastFrame = frame
    }
  }
  return { render, resize, atlas, palette, paint }
}
