import { maxHp } from './laststand.ts'
import { setupDuel } from './duel.ts'
import { setupIntro } from './intro.ts'
import { setupLab } from './lab.ts'
import { tools } from './practice.ts'
import * as Phaser from 'phaser'
import { direction, travelerPose } from './residents.ts'
import './style.css'
import { Adventure } from './adventure.ts'
import { enableEffects, sound } from './sounds.ts'
import { icons, hearts } from './art/icons.ts'
import { createScene } from './scene.ts'
import {
  outdoorActivity,
  feathers,
  horseshoes,
  paddock,
  onSummit,
  halfWidth,
  mapTop,
  mapHeight,
  shortcuts,
  stations,
  stationAt,
  type Facing,
} from './world.ts'
import { Walker, startingMode, type Mode } from './movement.ts'

const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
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
  const strike = get('strike')
  const field = adventure.practice
  let health = -1,
    gems = -1
  function attack(key: string) {
    enableEffects()
    if (!player.mounted && !player.action && !player.flight && !onSummit(player.position) && !field.held && !outdoorActivity(player.position)) adventure.press(key)
  }
  strike.onpointerdown = (e) => {
    e.preventDefault()
    strike.setPointerCapture(e.pointerId)
    attack('touch')
  }
  strike.onlostpointercapture = () => adventure.release('touch')
  icons()
  const player = new Walker(game, field.pickups)
  const menu = get<HTMLDialogElement>('menu')
  const zoom = get<HTMLSelectElement>('zoom')
  const controls = get<HTMLSelectElement>('controls')
  const palette = get<HTMLSelectElement>('palette')
  const intro = setupIntro()
  function changeMode(mode: Mode) {
    player.switchMode(mode, field.solid)
    controls.value = player.mode
    if (menu.open) return
    get('modeName').textContent = controls.selectedOptions[0].text
    get('modeName')
      .getAnimations()
      .forEach((a) => a.cancel())
    get('modeName').animate([{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], {
      duration: 1500,
    })
  }
  player.switchMode(startingMode(location.search), [])
  controls.value = player.mode
  controls.onchange = () => changeMode(controls.value as Mode)
  palette.onchange = () => {
    const mono = palette.value === 'mono'
    scene.palette(mono)
    document.body.classList.toggle('mono', mono)
    icons()
    health = -1
  }
  const always = get<HTMLInputElement>('run')
  const pad = get('pad')
  const runKey = get('runKey')
  const runButtons = new Set<string>()
  function runOrSpur(key: string) {
    if (player.mounted && !runButtons.has(key)) player.gallop.spur()
    runButtons.add(key)
  }
  const keys: Record<string, Facing> = {
    ArrowDown: 'south',
    ArrowUp: 'north',
    ArrowLeft: 'west',
    ArrowRight: 'east',
    KeyW: 'north',
    KeyS: 'south',
    KeyA: 'west',
    KeyD: 'east',
  }
  const chart = document.querySelector('.chart')!
  chart.append(scene.atlas)
  // Center markers within their courts even when the arrival point sits at the entrance.
  const markerX: Record<number, number> = {
    1: -104, 2: 104, 4: -224, 5: 224, 8: 184, 12: 160, 14: 192,
  }
  for (const [i, station] of stations.entries()) {
    if (!i) continue
    const button = document.createElement('button')
    button.dataset.zone = String(i)
    const key = document.createElement('kbd')
    key.textContent = shortcuts[i]
    button.append(key, station.name)
    get('destinations').append(button)
    const marker = document.createElement('button')
    marker.textContent = shortcuts[i]
    marker.title = station.name
    marker.setAttribute('aria-label', 'Go to ' + station.name)
    marker.onclick = () => restart(i)
    marker.style.left = 50 + ((markerX[i] ?? station.x) / halfWidth) * 50 + '%'
    marker.style.top = ((station.y - mapTop + (i === 3 ? 48 : 0)) / mapHeight) * 100 + '%'
    chart.append(marker)
  }
  const lab = setupLab(adventure, () => restart(1))
  const use = get('use'),
    cycle = get('cycle'),
    drill = get('drill'),
    readout = get('readout')
  const useLabel = use.querySelector('span')!
  function challenge() {
    restart(14)
    adventure.trial.start(player.position)
    sound('charge')
  }
  const duel = setupDuel((outcome) => {
    if (outcome === 'retry') return challenge()
    if (outcome === 'revive') {
      release()
      adventure.health = 1
      adventure.invulnerable = 0
      adventure.trial.target = undefined
      adventure.trial.hp = 0
      adventure.trial.survived = true
      sound('pickup')
    } else restart(14)
  })
  function interact() {
    if (player.action || adventure.swing) return
    enableEffects()
    const area = stationAt(player.position)
    if (area === 15 && !field.held) {
      adventure.clear()
      player.ride()
    } else if (area === 14 && !field.held) {
      if (!adventure.trial.target) challenge()
    } else if (area === 13 && !field.held) {
      adventure.clear()
      player.glide()
      if (player.flight?.open) sound('sail')
    } else if (area === 9 && !field.held) {
      if (!player.maneuver('jump', field.solid)) field.say('Face the ledge and stand closer', 1)
    } else adventure.use(player.position, player.facing, player.aim)
  }
  function changeItem() {
    field.item = (field.item + 1) % tools.length
    intro.updateItem(tools[field.item])
  }
  const rollButton = get('roll')
  function roll() {
    if (player.mounted) return player.gallop.brake()
    if (adventure.swing || field.held) return
    enableEffects()
    if (player.maneuver('roll', field.solid)) sound('swing')
  }
  use.onclick = () => {
    interact()
    use.blur()
  }
  cycle.onclick = () => {
    changeItem()
    cycle.blur()
  }
  rollButton.onpointerdown = roll
  let pointer: number | undefined
  function release() {
    adventure.clear()
    player.clear()
    runButtons.clear()
    runKey.classList.remove('down')
    pad.removeAttribute('data-facing')
    pointer = undefined
  }
  function panel(map: boolean) {
    if (menu.open && get('guide').hidden !== map) {
      menu.close()
      return
    }
    release()
    lab.close()
    menu.setAttribute('aria-labelledby', map ? 'areasTitle' : 'settingsTitle')
    if (map) scene.paint(player)
    get('guide').hidden = !map
    get('options').hidden = map
    get('pin').style.left = 50 + (player.position.x / halfWidth) * 50 + '%'
    get('pin').style.top = ((player.position.y - mapTop) / scene.atlas.height) * 100 + '%'
    if (!menu.open) menu.showModal()
  }
  get('map').onclick = () => panel(true)
  get('settings').onclick = () => panel(false)
  menu.querySelector('button')!.onclick = () => menu.close()
  menu.onclick = (e) => {
    if (e.target !== menu) return
    const box = menu.getBoundingClientRect()
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
      menu.close()
  }
  const jumps = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-zone]'))
  let current = -1
  function restart(index: number) {
    const zone = stations[index]
    release()
    player.reset(zone, zone.facing)
    current = -1
    adventure.reset(index)
    lab.close()
    get('modeName')
      .getAnimations()
      .forEach((a) => a.cancel())
    if (menu.open) menu.close()
  }
  for (const button of jumps)
    button.onclick = () => {
      restart(Number(button.dataset.zone))
      button.blur()
    }
  get('reset').onclick = () => {
    restart(stationAt(player.position))
    get('reset').blur()
  }
  get('home').onclick = () => restart(0)
  const resize = () => scene.resize(Number(zoom.value))
  zoom.onchange = resize
  window.addEventListener('resize', resize)
  resize()

  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
    if (duel.dialog.open) return duel.key(e)
    if (e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) {
      if (!menu.open && e.code === 'Escape') lab.close()
      if (e.code !== 'KeyM' && e.code !== 'KeyB') return
    }
    if (!menu.open || !get('guide').hidden) {
      if (/^(Digit|Numpad)[0-9]$/.test(e.code)) return restart(Number(e.code.slice(-1)))
      const index = shortcuts.findIndex((key) => e.code === 'Key' + key)
      if (index >= 0) return restart(index)
    }
    if (!menu.open) {
      if (e.code === 'KeyR') return restart(stationAt(player.position))
      if (e.code === 'KeyL') return lab.toggle()
      if (e.code === 'KeyH') return intro.toggle()
      if (e.code === 'Escape' && lab.visible()) return lab.close()
      if (e.code === 'KeyC') return roll()
      if (e.code === 'KeyE') return interact()
      if (e.code === 'KeyQ') return changeItem()
    }
    if (e.code === 'KeyM') return panel(true)
    if (menu.open) {
      if (e.code === 'KeyB') menu.close()
      return
    }
    if (e.code === 'Escape' || (e.code === 'Enter' && document.activeElement === document.body)) {
      e.preventDefault()
      panel(false)
    }
    if (['Space', 'KeyJ', 'KeyX'].includes(e.code)) {
      e.preventDefault()
      attack(e.code)
      return
    }
    if (e.code === 'KeyV') {
      const next = (controls.selectedIndex + 1) % controls.length
      return changeMode(controls.options[next].value as Mode)
    }
    if (keys[e.code]) {
      e.preventDefault()
      enableEffects()
      player.press(e.code, keys[e.code])
    }
    if (e.code === 'KeyB' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') runOrSpur(e.code)
  })
  window.addEventListener('keyup', (e) => {
    adventure.release(e.code)
    player.release(e.code)
    runButtons.delete(e.code)
  })
  window.addEventListener('blur', release)

  // In free walk a diagonal drag holds both axes on the virtual pad.
  let origin = { x: 0, y: 0 }
  function steer(e: PointerEvent) {
    if (e.pointerId !== pointer) return
    const dx = e.clientX - origin.x,
      dy = e.clientY - origin.y
    const distance = Math.hypot(dx, dy)
    if (distance < 10) {
      player.release('pointer')
      player.release('cross')
      pad.removeAttribute('data-facing')
    } else {
      const facing = direction(dx, dy)
      pad.dataset.facing = facing
      if ((player.flight || player.mode === 'free') && Math.min(Math.abs(dx), Math.abs(dy)) > distance * 0.38) {
        player.press(
          'cross',
          Math.abs(dx) > Math.abs(dy) ? (dy > 0 ? 'south' : 'north') : dx > 0 ? 'east' : 'west',
        )
      } else player.release('cross')
      player.press('pointer', facing)
    }
    if (e.currentTarget === canvas && distance > 60) runOrSpur('drag')
    else runButtons.delete('drag')
  }
  for (const surface of [canvas, pad]) {
    surface.onpointerdown = (e) => {
      if (pointer !== undefined || e.button !== 0) return
      enableEffects()
      pointer = e.pointerId
      surface.setPointerCapture(pointer)
      const box = surface.getBoundingClientRect()
      origin =
        surface === canvas
          ? { x: e.clientX, y: e.clientY }
          : { x: box.x + box.width / 2, y: box.y + box.height / 2 }
      steer(e)
    }
    surface.onpointermove = steer
    surface.onlostpointercapture = (e) => {
      if (e.pointerId !== pointer) return
      player.release('pointer')
      player.release('cross')
      pad.removeAttribute('data-facing')
      pointer = undefined
      runButtons.delete('drag')
    }
  }
  runKey.onpointerdown = (e) => {
    runKey.setPointerCapture(e.pointerId)
    runKey.classList.add('down')
    runOrSpur('button')
  }
  runKey.onlostpointercapture = () => {
    runKey.classList.remove('down')
    runButtons.delete('button')
  }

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
      const finished = player.advance(dt, always.checked || runButtons.size > 0, field.solid)
      if (player.shoes.size > collected) sound('pickup')
      else if (player.mounted && player.moving && (player.gallop.spurs < spurs || (player.stride < beat) !== step))
        sound('hoof')
      const busy = player.mounted || !!player.flight || onSummit(player.position) || !!outdoorActivity(player.position) || player.action?.kind === 'fall'
      strike.toggleAttribute('disabled', busy)
      rollButton.toggleAttribute('disabled', busy && !player.mounted)
      const rollLabel = player.mounted ? 'Brake' : 'Roll'
      if (rollButton.textContent !== rollLabel) {
        intro.riding(player.mounted)
        rollButton.textContent = rollLabel
        runKey.setAttribute('aria-label', player.mounted ? 'Tap to gallop' : 'Hold to run')
      }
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
          release()
          lab.close()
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
      for (const button of jumps)
        button.setAttribute('aria-current', Number(button.dataset.zone) === zone ? 'location' : 'false')
    }
    const active = zone >= 4 || field.held || field.remaining > 0
    if (drill.hidden === active) drill.hidden = !active
    if (active) {
      let status = field.status(player.position)
      const gliding = zone === 13 && !field.held
      const riding = zone === 15 && !field.held
      const trial = zone === 14 && !field.held
      const boss = adventure.trial
      const fighting = !!boss.target
      if (riding) {
        const count = player.shoes.size
        const gait = player.running ? 'Gallop' : player.moving ? 'Trot' : player.gallop.spurs < 1 ? 'Resting' : 'Mounted'
        if (!player.mounted) status = player.nearHorse ? 'Ready to ride' : 'Walk up to the horse'
        else if (player.position.y >= paddock.south && Math.abs(player.position.x - paddock.gate) <= 24)
          status = 'Dismount to leave'
        else status = count === horseshoes.length ? 'All horseshoes collected!' :
          gait + ' · ' + count + ' / ' + horseshoes.length + ' horseshoes'
      } else if (trial) {
        if (fighting) status = 'Ember Wisp ' + boss.hp + '/' + maxHp + ' · ' + boss.state.hint
        else if (boss.hp) status = 'Challenge the Ember Wisp'
        else status = boss.survived ? 'Survived · 1 heart' : 'Victory · Ember Wisp defeated!'
      } else if (gliding) {
        const flight = player.flight
        if (flight) {
          const state = player.winded ? 'Exhausted' : !flight.open ? 'Falling' : flight.rising ? 'Lift' : 'Gliding'
          status = state + ' · ' + Math.ceil(flight.height / 4) + ' m'
          if (feathers.some((f) => field.pickups.collected.get(f))) status += ' · +1/3 stamina'
        } else if (player.landing) status = player.landing
        else status = onSummit(player.position) ? 'Walk off any edge' : 'Return to the cliff'
      } else if (player.action?.kind === 'rescue') status = 'Out of stamina! · Back to shore'
      else if (player.winded && zone === 12) status = 'Recovering · Wait to swim'
      else if (player.action?.kind === 'fall') status = 'Out of stamina!'
      else if (player.winded && zone === 11 && !outdoorActivity(player.position))
        status = 'Recovering · Wait to grip vines'
      if (readout.hidden === Boolean(status)) readout.hidden = !status
      if (readout.textContent !== status) readout.textContent = status
      const canUse = riding || (trial && !fighting) || gliding || field.held || [6, 7, 9, 10].includes(zone)
      use.toggleAttribute('disabled', riding ? !player.mounted && !player.nearHorse :
        gliding && (player.flight ? player.winded : onSummit(player.position)))
      const canCycle = zone === 10 && !field.held
      if (use.hidden === canUse) use.hidden = !canUse
      if (cycle.hidden === canCycle) cycle.hidden = !canCycle
      if (canUse) {
        const text = riding ? (player.mounted ? 'Dismount' : 'Mount') :
          trial ? 'Fight' : gliding ? player.gliderLabel : field.label(player.position, player.facing)
        if (useLabel.textContent !== text) useLabel.textContent = text
      }
    }
    if (health !== adventure.health) {
      health = adventure.health
      hearts(health)
    }
    if (gems !== adventure.gems) {
      gems = adventure.gems
      get('count').textContent = String(gems).padStart(2, '0')
    }
    strike.classList.toggle('down', Boolean(adventure.swing))
    const pose = travelerPose(player.facing, time, player.stride, player.moving, player.running)
    scene.render(player, pose, time)
  })
}
