import { setupDuel } from './ui/duel.ts'
import { setupIntro } from './ui/intro.ts'
import { setupLab } from './ui/lab.ts'
import * as Phaser from 'phaser'
import { travelerPose } from './world/residents.ts'
import './styles/index.css'
import { Adventure } from './combat/adventure.ts'
import { sound } from './audio/sounds.ts'
import { createScene } from './render/scene.ts'
import { stations, stationAt } from './world/map.ts'
import { Walker } from './movement/walker.ts'
import { get } from './ui/dom.ts'
import { setupMenu } from './ui/menu.ts'
import { setupControls } from './ui/controls.ts'
import { setupHud } from './ui/hud.ts'

const canvas = get<HTMLCanvasElement>('game')
export const game = new Phaser.Game({
  type: Phaser.CANVAS,
  canvas,
  parent: null,
  width: 240,
  height: 160,
  pixelArt: true,
  banner: false,
  audio: { noAudio: true },
  input: { keyboard: false, mouse: false, touch: false },
  fps: { smoothStep: false },
  physics: { default: 'arcade', arcade: { customUpdate: true } },
  scene: {
    create(this: Phaser.Scene) {
      start(this)
    },
  },
})

function start(game: Phaser.Scene) {
  const adventure = new Adventure(sound)
  const scene = createScene(game, canvas, adventure)
  const field = adventure.practice
  const player = new Walker(game, field.pickups)
  const intro = setupIntro()
  const lab = setupLab(adventure, () => restart(1))
  const hud = setupHud(player, adventure, intro)
  const areas = setupMenu(player, adventure, scene, restart, pause, hud.refreshIcons)
  const { menu } = areas
  let current = -1

  function pause() {
    controls.release()
    lab.close()
  }

  function restart(index: number) {
    const zone = stations[index]
    controls.release()
    player.reset(zone, zone.facing)
    current = -1
    adventure.reset(index)
    lab.close()
    get('modeName')
      .getAnimations()
      .forEach((a) => a.cancel())
    if (menu.open) menu.close()
  }

  function challenge() {
    restart(14)
    adventure.trial.start(player.position)
    sound('charge')
  }
  const duel = setupDuel((outcome) => {
    if (outcome === 'retry') return challenge()
    if (outcome === 'revive') {
      controls.release()
      adventure.health = 1
      adventure.invulnerable = 0
      adventure.trial.target = undefined
      adventure.trial.hp = 0
      adventure.trial.survived = true
      sound('pickup')
    } else restart(14)
  })
  const controls = setupControls({ player, adventure, canvas, areas, lab, intro, duel, restart, challenge })

  let time = 1
  game.events.on('update', (_now: number, delta: number) => {
    const elapsed = Math.max(0, Math.min(0.05, delta / 1000))
    if (duel.dialog.open) {
      duel.tick(elapsed)
      return
    }
    if (!menu.open) {
      const dt = elapsed * (field.tuning.slow ? 0.25 : 1)
      time += dt
      player.speed = field.tuning.speed
      const collected = player.shoes.size
      const spurs = player.gallop.spurs
      // The gallop has a short pair of hoof beats followed by a longer suspension.
      const beat = player.running ? 3 : 4
      const step = player.stride < beat
      const finished = player.advance(dt, controls.running(), field.solid)
      if (player.shoes.size > collected) sound('pickup')
      else if (player.mounted && player.moving && (player.gallop.spurs < spurs || (player.stride < beat) !== step))
        sound('hoof')
      hud.updateButtons()
      field.dodging = player.action?.kind === 'roll' || player.action?.kind === 'jump'
      if (adventure.health > 0) {
        const push = adventure.advance(dt, player.position, player.facing, player.aim)
        if (push) player.knockback(push, field.solid)
        else if (
          (finished === 'crash' || finished === 'fall' || finished === 'rescue') &&
          adventure.hurt(player.position, 0.5)
        ) {
          // Play the hit animation without pushing the traveler off the landing.
          player.knockback({ x: 0, y: 0 }, field.solid)
        }
      }
      // Finish the last flinch before resetting, even if the shove crossed an area boundary.
      if (adventure.health === 0 && !player.action) {
        if (adventure.trial.target) {
          pause()
          duel.open(adventure.trial.hp)
        } else {
          restart(current)
          get('modeName').textContent = 'Area reset'
          get('modeName').animate([{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], {
            duration: 1600,
          })
        }
      }
      intro.tick(Math.min(delta, 100) / 1000)
    }
    const zone = adventure.health === 0 ? current : stationAt(player.position)
    if (zone !== current) {
      current = zone
      intro.show(zone)
      areas.highlight(zone)
    }
    hud.update(zone)
    const pose = travelerPose(player.facing, time, player.stride, player.moving, player.running)
    scene.render(player, pose, time)
  })
}
