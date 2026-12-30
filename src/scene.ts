import type { Pose, Resident } from './residents.ts'
import { ranger, grass, effects, wisp } from './art/adventure.ts'
import type { Adventure } from './adventure.ts'
import type Phaser from 'phaser'
import { ground, ripple } from './art/ground.ts'
import { setPalette } from './art/palette.ts'
import { Art } from './art/pixel.ts'
import { foliage, stone } from './art/grove.ts'
import { fence, house, sign, sentinel } from './art/village.ts'
import { bun, heart, person } from './art/actors.ts'
import {
  tile,
  bridges,
  halfHeight,
  halfWidth,
  homes,
  people,
  props,
  river,
  type Point,
} from './world.ts'

const clamp = (x: number, range: number) => Math.max(-range, Math.min(range, x))

export function createScene(scene: Phaser.Scene, canvas: HTMLCanvasElement, adventure: Adventure) {
  const camera = scene.cameras.main
  camera.roundPixels = true
  const redraw = new Map<Phaser.Textures.CanvasTexture, () => Art>()
  function texture(name: string, draw: () => Art) {
    const key = 'village-' + name
    if (!scene.textures.exists(key)) {
      const tex = scene.textures.addCanvas(key, draw().canvas)!
      redraw.set(tex, draw)
    }
    return key
  }
  const scenery: Phaser.GameObjects.Image[] = []
  function place(key: string, x: number, y: number, depth: number) {
    const image = scene.add.image(x, y, key).setDepth(depth)
    scenery.push(image)
    return image
  }
  function paint(ctx: CanvasRenderingContext2D) {
    for (const image of scenery.slice().sort((a, b) => a.depth - b.depth)) {
      const source = image.texture.getSourceImage() as HTMLCanvasElement
      ctx.drawImage(source, image.x - source.width / 2, image.y - source.height / 2)
    }
  }

  place(texture('land', ground), 0, 0, -1000)
  const objects = props.map(({ x, y, kind, style }) => {
    const art = {
      tree: () => foliage(style, false, style % 4 === 2),
      bush: () => foliage(style, true, style % 3 === 0),
      house: () => house(style),
      fence: () => fence(style),
      rail: () => fence(style, true),
      mail: () => (style ? sentinel() : sign(true)),
      sign: () => sign(),
      rock: () => stone(style),
    }
    const offset = { tree: 18, bush: 18, rock: 6, house: 28, sign: 8, mail: 8, fence: 6, rail: 6 }
    const solid = texture(kind + style, art[kind])
    // Punch out alternate pixels when the traveler passes behind a roof or canopy.
    // This keeps the outlines readable and avoids blending extra colors into the palette.
    const cutaway =
      kind === 'tree' || kind === 'house'
        ? texture(kind + style + '-cutaway', () => {
            const drawing = art[kind]()
            const { canvas, ctx } = drawing
            ctx.resetTransform()
            for (let row = 0; row < canvas.height; row++) {
              for (let col = row % 2; col < canvas.width; col += 2) ctx.clearRect(col, row, 1, 1)
            }
            return drawing
          })
        : solid
    return { image: place(solid, x, y - offset[kind], y), solid, cutaway }
  })

  const atlas = document.createElement('canvas')
  atlas.width = halfWidth * 2
  atlas.height = halfHeight * 2
  const ctx = atlas.getContext('2d')!
  ctx.translate(halfWidth, halfHeight)
  paint(ctx)

  // Water changes by swapping two cels, without glints or blended highlights.
  const waves = [0, 1].map((i) => texture('wave' + i, () => ripple(i)))
  const water: ReturnType<typeof place>[] = []
  for (let y = -halfHeight + 4; y < halfHeight; y += 8) {
    if (bridges.some(([, by]) => Math.abs(y - by) < 16)) continue
    for (let x = -1; x <= 1; x++) {
      water.push(place(waves[0], river(y) + x * 12 + ((y + halfHeight) % 16 === 4 ? 1 : -1), y, -900))
    }
  }

  const blades = [texture('tuft', () => grass(false)), texture('stubble', () => grass(true))]
  const tufts = adventure.patches.map((p) => scene.add.image(p.x, p.y - 4, blades[0]).setDepth(p.y - 2))
  const monsters = adventure.enemies.map((_, i) => {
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

  const actors = [...homes, { style: 0, x: 0, y: 0 }].map(({ style, x, y }, i) => {
    const art = new Art(64, 80, 32, 54)
    const tex = texture('actor' + i, () => art)
    const sprite = scene.add.image(x, y - 14, tex).setDepth(y + 0.5)
    return { style, sprite, art, last: '' }
  })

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
    for (const actor of actors) {
      actor.last = ''
    }
    for (const { image, solid } of objects) image.setTexture(solid)
    paint(ctx)
  }

  let w = 0,
    h = 0
  function resize(zoom: number) {
    // Scale to whole display pixels. Crop the outermost row/column instead of stretching the grid.
    const ratio = window.devicePixelRatio || 1
    const scale = Math.max(
      1,
      Math.ceil(Math.max(innerWidth / (2 * halfWidth), innerHeight / (2 * halfHeight)) * ratio),
      Math.round(
        Math.max(
          Math.min(innerWidth / 184, innerHeight / 144),
          Math.max(innerWidth, innerHeight) / 270,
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
  function render(pos: Point, traveler: Pose, residents: Resident[], t: number) {
    const x = Math.round(pos.x),
      y = Math.round(pos.y)
    const cx = clamp(x, halfWidth - w / 2),
      cy = clamp(y - 9, halfHeight - h / 2)
    camera.setScroll(cx - w / 2, cy - h / 2)
    objects.forEach(({ image, solid, cutaway }, i) => {
      const o = props[i]
      const behind =
        o.y > y &&
        ((o.kind === 'tree' && o.y - y < 34 && Math.abs(o.x - x) < 18) ||
          (o.kind === 'house' && o.y - y < 60 && Math.abs(o.x - x) < tile * 2.5))
      const key = behind ? cutaway : solid
      if (image.texture.key !== key) image.setTexture(key)
    })
    actors.forEach((actor, i) => {
      const { sprite, art, style } = actor
      const resident = residents[i]
      const { x: ax, y: ay } = resident ?? pos
      const pose = resident?.pose ?? traveler
      const { facing, activity, frame, eyes, glance } = pose
      const affection =
        style === 6 && resident.near && resident.greeting < 1.25 ? Math.floor(resident.greeting * 8) : -1
      const swing = style === 0 ? adventure.swing : undefined
      const key = [
        facing,
        activity,
        frame,
        eyes,
        glance,
        affection,
        swing?.heading,
        swing?.time,
        swing?.kind,
        style === 0 && adventure.guarding > 0,
      ].join('-')
      if (key !== actor.last) {
        art.ctx.clearRect(-32, -54, 64, 80)
        art.ctx.save()
        if (style === 6) bun(art, pose, i - people.length)
        else if (style === 0) ranger(art, pose, swing, adventure.guarding > 0)
        else person(art, style, pose)
        art.ctx.restore()
        if (affection >= 0) heart(art, affection)
        actor.last = key
      }
      sprite.setPosition(Math.round(ax), Math.round(ay) - 14)
      sprite.setDepth(ay + 0.5)
      if (style === 0)
        sprite.setVisible(!adventure.invulnerable || Math.floor(adventure.invulnerable * 14) % 3 !== 1)
    })
    tufts.forEach((image, i) => {
      const key = blades[adventure.patches[i].timer > 0 ? 1 : 0]
      if (image.texture.key !== key) image.setTexture(key)
    })
    monsters.forEach(({ art, image }, i) => {
      const e = adventure.enemies[i]
      image.setVisible(e.hp > 0)
      if (!e.hp) return
      image.setPosition(Math.round(e.x), Math.round(e.y) - 10).setDepth(e.y)
      art.ctx.clearRect(-12, -22, 24, 24)
      art.ctx.save()
      wisp(art, e)
      art.ctx.restore()
    })
    sparks.setVisible(Boolean(adventure.particles.length || adventure.drops.length))
    if (sparks.visible) {
      fx.ctx.clearRect(-halfWidth, -halfHeight, halfWidth * 2, halfHeight * 2)
      effects(fx, adventure)
    }
    const frame = Math.floor(t * 2)
    if (frame !== lastFrame) {
      water.forEach((image, i) => image.setTexture(waves[(frame + i) % 2]))
      lastFrame = frame
    }
  }
  return { render, resize, atlas, palette }
}
