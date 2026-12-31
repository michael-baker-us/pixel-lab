import type { Pose } from './residents.ts'
import { ranger, grass, effects, wisp } from './art/adventure.ts'
import type { Adventure } from './adventure.ts'
import type Phaser from 'phaser'
import { ground, ripple } from './art/ground.ts'
import { setPalette } from './art/palette.ts'
import { Art } from './art/pixel.ts'
import { halfHeight, halfWidth, mapHeight, mapTop, type Point } from './world.ts'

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
    const tuft = grass(false).canvas
    for (const patch of adventure.patches)
      ctx.drawImage(tuft, halfWidth + patch.x - 5, patch.y - mapTop - 10)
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

  const art = new Art(64, 80, 32, 54)
  const sprite = scene.add.image(
    0,
    -14,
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
  function render(pos: Point, traveler: Pose, t: number) {
    const x = Math.round(pos.x),
      y = Math.round(pos.y)
    // Leave room for the touch controls below the slalom on tall screens.
    const cx = clamp(x, halfWidth - w / 2)
    const offset = h > w ? Math.round(h * 0.05) : -9
    const cy = clamp(y + offset, Math.min(166, halfHeight - h / 2))
    camera.setScroll(cx - w / 2, cy - h / 2)
    const swing = adventure.swing
    const key = [
      traveler.facing,
      traveler.activity,
      traveler.frame,
      traveler.eyes,
      swing?.heading,
      swing?.time,
      swing?.kind,
      adventure.guarding > 0,
    ].join('-')
    if (key !== lastPose) {
      art.ctx.clearRect(-32, -54, 64, 80)
      art.ctx.save()
      ranger(art, traveler, swing, adventure.guarding > 0)
      art.ctx.restore()
      lastPose = key
    }
    sprite.setPosition(x, y - 14).setDepth(y + 0.5)
    sprite.setVisible(!adventure.invulnerable || Math.floor(adventure.invulnerable * 14) % 3 !== 1)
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
