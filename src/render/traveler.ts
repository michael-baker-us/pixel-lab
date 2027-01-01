import { horse, spurMeter } from '../art/areas/riding.ts'
import { maxSpurs } from '../movement/riding.ts'
import { staminaWheel } from '../art/areas/outdoors.ts'
import type { Adventure } from '../combat/adventure.ts'
import { actionFrames } from '../movement/actions.ts'
import type { Walker } from '../movement/walker.ts'
import { C } from '../art/palette.ts'
import type { Pose } from '../world/residents.ts'
import { gliding, swimming, climbing } from '../art/traveler/traversal.ts'
import { boot, cloakAndHead, flinch, ranger } from '../art/traveler/body.ts'
import type Phaser from 'phaser'
import { Art } from '../art/pixel.ts'
import { overCliff, climbAt, outdoorActivity, terrain } from '../world/map.ts'

export function createTraveler(
  scene: Phaser.Scene,
  adventure: Adventure,
  texture: (name: string, draw: () => Art) => string,
) {
  const art = new Art(96, 176, 48, 140)
  const sprite = scene.add.image(
    0,
    -12,
    texture('traveler', () => art),
  )
  let lastPose = ''

  function render(player: Walker, traveler: Pose, t: number, impactFrame: number) {
    const pos = player.position,
      action = player.action
    const lab = adventure.practice
    const x = Math.round(pos.x),
      y = Math.round(pos.y)
    const recoil = action?.kind === 'recoil'
    const flight = player.flight
    const altitude = Math.round(flight?.height ?? 0)
    const swing = adventure.swing
    const surface = outdoorActivity(pos) ?? terrain(pos)
    const falling = action?.kind === 'fall'
    const rescue = action?.kind === 'rescue'
    const onVines = climbAt(pos) === 'vine'
    const { spurs, progress, ready } = player.gallop
    const charge = player.mounted && (progress > 0 || spurs < maxSpurs) ? Math.floor(spurs * 7) : -1
    const spurBar = charge < 0 ? 0 : progress ? Math.ceil(progress * 25) : Math.floor(spurs / maxSpurs * 25)
    const canChain = progress > 0 && ready
    const recovering = !player.mounted && !flight && !falling && !onVines && surface === 'grass' && player.stamina < 1
    const showStamina = flight || surface === 'swim' || onVines || falling || recovering
    const meter = showStamina ? Math.ceil(player.stamina * 100) : -1
    const pulse = meter >= 0 && meter <= 25 && Math.floor(t * 6) % 2 === 1
    const gait = player.moving ? traveler.frame : Math.floor(t * 4) % 8
    const key = [
      player.mounted ? gait : -1,
      player.fishing.active,
      charge,
      spurBar,
      canChain,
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
      else if (player.fishing.active) {
        art.oval(0, -1, 7, 2, C.h)
        boot(art, -3, 0)
        boot(art, 3, 0)
        cloakAndHead(art, false, false, traveler.eyes !== 'open', false)
        art.stamp(3, -8, ['.kkk.', 'keedk', 'kFFSk', '.kkk.'], C)
      } else if (flight) {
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
      if (charge >= 0) spurMeter(art, charge, spurBar, canChain)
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
    sprite.setVisible(!player.boat && (recoil || !adventure.invulnerable || Math.floor(impactFrame) % 6 < 4))
  }
  return { render, invalidate: () => { lastPose = '' } }
}
