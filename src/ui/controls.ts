import type { setupDuel } from './duel.ts'
import type { setupIntro } from './intro.ts'
import type { setupLab } from './lab.ts'
import { tools } from '../world/props.ts'
import { direction } from '../world/residents.ts'
import type { Adventure } from '../combat/adventure.ts'
import { enableEffects, sound } from '../audio/sounds.ts'
import { outdoorActivity, onSummit, shortcuts, stationAt, type Facing } from '../world/map.ts'
import type { Walker } from '../movement/walker.ts'
import { get } from './dom.ts'
import type { setupMenu } from './menu.ts'

type Controls = {
  player: Walker
  adventure: Adventure
  canvas: HTMLCanvasElement
  areas: ReturnType<typeof setupMenu>
  lab: ReturnType<typeof setupLab>
  intro: ReturnType<typeof setupIntro>
  duel: ReturnType<typeof setupDuel>
  restart: (index: number) => void
  challenge: () => void
}

export function setupControls(options: Controls) {
  const { player, adventure, canvas, areas, lab, intro, duel, restart, challenge } = options
  const { menu, panel, cycleMode } = areas
  const use = get('use')
  const cycle = get('cycle')
  const strike = get('strike')
  const field = adventure.practice
  function attack(key: string) {
    enableEffects()
    if (!player.onWater && !player.mounted && !player.action && !player.flight && !onSummit(player.position) && !field.held && !outdoorActivity(player.position)) adventure.press(key)
  }
  strike.onpointerdown = (e) => {
    e.preventDefault()
    strike.setPointerCapture(e.pointerId)
    attack('touch')
  }
  strike.onlostpointercapture = () => adventure.release('touch')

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

  function interact() {
    if (player.action || adventure.swing) return
    enableEffects()
    const area = stationAt(player.position)
    if ((area === 16 || area === 17) && !field.held) {
      adventure.clear()
      const cue = player.useDock(area === 16)
      if (cue) sound(cue)
    } else if (area === 15 && !field.held) {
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
    if (e.code === 'KeyZ') return areas.toggleNight()
    if (e.code === 'KeyV') return cycleMode()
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
      if ((player.boat || player.flight || player.mode === 'free') && Math.min(Math.abs(dx), Math.abs(dy)) > distance * 0.38) {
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

  return { release, running: () => always.checked || runButtons.size > 0 }
}
