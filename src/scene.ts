import { checkDuration } from './stamina.ts'
import { goldBerry, pickupCheck, staminaWheel, swimRing } from './art/outdoors.ts'
import { extras, prop } from './art/practice.ts'
import { protectionFrames, spawnPoints } from './adventure.ts'
import { actionFrames, type Walker } from './movement.ts'
import { C } from './art/palette.ts'
import type { Pose } from './residents.ts'
import { swimming, climbing, flinch, ranger, grass, effects, wisp } from './art/adventure.ts'
import type { Adventure } from './adventure.ts'
import type Phaser from 'phaser'
import { ground, ripple } from './art/ground.ts'
import { setPalette } from './art/palette.ts'
import { Art } from './art/pixel.ts'
import {
  rings,
  vineBerry,
  climbAt,
  outdoorActivity,
  terrain,
  halfHeight,
  halfWidth,
  mapHeight,
  mapTop,
} from './world.ts'

const clamp = (x: number, range: number) => Math.max(-range, Math.min(range, x))

export function createScene(scene: Phaser.Scene, canvas: HTMLCanvasElement, adventure: Adventure) {
  const camera = scene.cameras.main
  camera.roundPixels = true
  const redraw = new Map<Phaser.Textures.CanvasTexture, () => Art>()
  function texture(name: string, draw: () => Art) {
    const key = 'practice-' + name
    if (!scene.textures.exists(key)) {
      const tex = scene.textures.addCanvas(key, draw().canvas)!
      redraw.set(tex, draw)
    }
    return key
  }
  const land = texture('land', ground)
  scene.add.image(0, 0, land).setDepth(-1000)
  const atlas = document.createElement('canvas')
  atlas.width = halfWidth * 2
  atlas.height = mapHeight
  const ctx = atlas.getContext('2d')!
  function paint() {
    ctx.drawImage(
      scene.textures.get(land).getSourceImage() as HTMLCanvasElement,
      0,
      -mapTop - halfHeight,
    )
    for (const ring of rings) {
      if (adventure.practice.pickups.collected.has(ring)) continue
      ctx.drawImage(swimRing(false, 0).canvas, halfWidth + ring.x - 12, ring.y - mapTop - 12)
    }
    if (!adventure.practice.pickups.collected.has(vineBerry))
      ctx.drawImage(goldBerry(0).canvas, halfWidth + vineBerry.x - 10, vineBerry.y - mapTop - 18)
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
  paint()
  const waves = [0, 1].map((i) => texture('wave' + i, () => ripple(i)))
  const water: Phaser.GameObjects.Image[] = []
  for (let y = 60; y <= 82; y += 11)
    for (let x = -halfWidth + 10; x < halfWidth; x += 22) {
      const cx = x + (y % 2) * 9
      if (Math.abs(cx) > 34) water.push(scene.add.image(cx, y, waves[0]).setDepth(-900))
    }

  for (let y = 264; y <= 344; y += 16)
    for (let x = 80; x <= 248; x += 28) {
      water.push(scene.add.image(x + (y % 32 === 8 ? 8 : 0), y, waves[0]).setDepth(-900))
    }
  const floats = [false, true].map((done) =>
    [0, 1].map((i) => texture('ring' + done + i, () => swimRing(done, i))),
  )
  const berries = [0, 1].map((i) => texture('berry' + i, () => goldBerry(i)))
  const check = texture('pickup-check', pickupCheck)
  const markers = [...rings, vineBerry].map((point) => {
    const berry = point === vineBerry
    const image = scene.add.image(point.x, point.y - (berry ? 8 : 2), berry ? berries[0] : floats[0][0])
    return {
      point,
      image: image.setDepth(point.y - 10),
      tick: scene.add.image(point.x, point.y, check).setDepth(490).setVisible(false),
    }
  })
  const blades = [texture('tuft', () => grass(false)), texture('stubble', () => grass(true))]
  const tufts = adventure.patches.map((p) => scene.add.image(p.x, p.y - 4, blades[0]).setDepth(p.y - 2))
  const objects = adventure.practice.props.map((_, i) => {
    const art = new Art(64, 64, 32, 40)
    const image = scene.add.image(
      0,
      0,
      texture('prop' + i, () => art),
    )
    return { art, image }
  })
  const monsters = spawnPoints.map((_, i) => {
    const art = new Art(24, 24, 12, 22)
    const image = scene.add.image(
      0,
      0,
      texture('enemy' + i, () => art),
    )
    return { art, image }
  })
  const fx = new Art(halfWidth * 2, halfHeight * 2, halfWidth, halfHeight)
  const sparks = scene.add
    .image(
      0,
      0,
      texture('effects', () => fx),
    )
    .setDepth(500)

  const art = new Art(96, 96, 48, 60)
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
    lastPose = ''
    paint()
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
    const cliff = Math.max(0, Math.min(1, -pos.x / 80, (pos.y - 200) / 40))
    const frameX = clamp(pos.x + 144, Math.max(0, w / 2 - 66)) * cliff
    const frameY = clamp(pos.y - 296, Math.max(0, h / 2 - 58)) * cliff
    const cx = clamp(Math.round(pos.x - drift.x * lag - frameX), halfWidth - w / 2)
    // Leave room for the touch controls below the slalom on tall screens.
    const offset = h > w ? Math.round(h * 0.05) : -9
    const cy = clamp(Math.round(pos.y - drift.y * lag - frameY) + offset, halfHeight - h / 2)
    if (!lag) drift.x = drift.y = 0
    camera.setScroll(cx - w / 2, cy - h / 2)
    const swing = adventure.swing
    const surface = outdoorActivity(pos) ?? terrain(pos)
    const falling = action?.kind === 'fall'
    const rescue = action?.kind === 'rescue'
    const onVines = climbAt(pos) === 'vine'
    const recovering = !falling && !onVines && surface === 'grass' && player.stamina < 1
    const meter = surface === 'swim' || onVines || falling || recovering ? Math.ceil(player.stamina * 100) : -1
    const pulse = meter >= 0 && meter <= 25 && Math.floor(t * 6) % 2 === 1
    const key = [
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
      art.ctx.clearRect(-48, -60, 96, 96)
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
      if (falling) {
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
      if (meter >= 0) {
        art.ctx.save()
        art.ctx.translate(15, -17)
        staminaWheel(art, meter, recovering, pulse)
        art.ctx.restore()
      }
      lastPose = key
    }
    sprite.setPosition(x, y - 12).setDepth(y + 0.5)
    sprite.setVisible(recoil || !adventure.invulnerable || Math.floor(impactFrame) % 6 < 4)
    tufts.forEach((image, i) => {
      const key = blades[adventure.patches[i].timer > 0 ? 1 : 0]
      if (image.texture.key !== key) image.setTexture(key)
    })
    const target = lab.useTarget(pos, player.facing)
    objects.forEach(({ art, image }, i) => {
      const o = lab.props[i]
      const visible = Math.abs(cx - o.x) < w / 2 + 32 && Math.abs(cy - o.y) < h / 2 + 40
      image.setVisible(visible)
      if (!visible) return
      image.setPosition(o.x, o.y - 8).setDepth(o.active && o.kind === 'gate' ? -10 + o.y : o.y)
      art.ctx.clearRect(-32, -40, 64, 64)
      art.ctx.save()
      prop(art, o, t)
      art.ctx.restore()
      if (o === target && (o.kind === 'block' || o.kind === 'pot')) {
        art.stamp(
          -4,
          -24,
          ['kkkkkkkkk', 'kwwwwwwwk', '.kyyyyyk.', '..kyyyk..', '...kyk...', '....k....'],
          C,
        )
      }
    })
    monsters.forEach(({ art, image }, i) => {
      const e = adventure.enemies[i]
      image.setVisible(Boolean(e?.hp || e?.hurt))
      if (!image.visible) return
      image.setPosition(Math.round(e.x), Math.round(e.y) - 10).setDepth(e.y)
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
      fx.ctx.clearRect(-halfWidth, -halfHeight, halfWidth * 2, halfHeight * 2)
      effects(fx, adventure)
      extras(fx, adventure, player, t)
    }
    const frame = Math.floor(t * 2)
    markers.forEach(({ point, image, tick }, i) => {
      const remaining = lab.pickups.collected.get(point)
      const berry = point === vineBerry
      image.setVisible(remaining === undefined || (!berry && remaining > 0))
      tick.setVisible(!!remaining)
      if (image.visible) {
        const frames = berry ? berries : floats[Number(remaining !== undefined)]
        const key = frames[(frame + i) % 2]
        if (image.texture.key !== key) image.setTexture(key)
      }
      if (remaining) {
        const progress = 1 - remaining / checkDuration
        tick.setY(point.y - (berry ? 32 : 24) - Math.round(8 * progress))
      }
    })
    if (frame !== lastFrame) {
      water.forEach((image, i) => image.setTexture(waves[(frame + i) % 2]))
      lastFrame = frame
    }
  }
  return { render, resize, atlas, palette, paint }
}
