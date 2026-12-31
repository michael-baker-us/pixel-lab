import type { Walker } from '../movement/walker.ts'
import type Phaser from 'phaser'
import { forestBottom } from '../art/scenery/ground.ts'
import { cliffBase, gliderCliff, onSummit, terrain, halfHeight, halfWidth } from '../world/map.ts'

const clamp = (x: number, range: number) => Math.max(-range, Math.min(range, x))

export function createCamera(
  scene: Phaser.Scene,
  canvas: HTMLCanvasElement,
  sparks: Phaser.GameObjects.Image,
) {
  const camera = scene.cameras.main
  camera.roundPixels = true
  const fxTexture = sparks.texture as Phaser.Textures.CanvasTexture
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

  let drift = { x: 0, y: 0 }

  function follow(player: Walker, impactFrame: number) {
    const { position: pos, action } = player
    // Let the traveler slide across the field, then ease the camera back to center.
    const recoil = action?.kind === 'recoil'
    if (recoil) drift = { x: pos.x - action.from.x, y: pos.y - action.from.y }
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
    return { cx, cy, w, h }
  }

  return { resize, follow }
}
