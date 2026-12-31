import * as Phaser from 'phaser'
import { direction, travelerPose } from './residents.ts'
import './style.css'
import { Adventure } from './adventure.ts'
import { enableEffects, sound } from './sounds.ts'
import { icons, hearts } from './art/icons.ts'
import { createScene } from './scene.ts'
import { halfWidth, mapTop, stations, stationAt, type Facing } from './world.ts'
import { Walker, type Mode } from './movement.ts'

const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const canvas = get<HTMLCanvasElement>('game')
new Phaser.Game({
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
  let health = -1,
    gems = -1
  function attack(key: string) {
    enableEffects()
    adventure.press(key)
  }
  strike.onpointerdown = (e) => {
    e.preventDefault()
    strike.setPointerCapture(e.pointerId)
    attack('touch')
  }
  strike.onlostpointercapture = () => adventure.release('touch')
  icons()
  const player = new Walker(game)
  const menu = get<HTMLDialogElement>('menu')
  const zoom = get<HTMLSelectElement>('zoom')
  const controls = get<HTMLSelectElement>('controls')
  const palette = get<HTMLSelectElement>('palette')
  const walkStyle = get('walkStyle')
  function changeMode(mode: Mode) {
    player.switchMode(mode, [])
    controls.value = player.mode
    walkStyle.textContent = controls.selectedOptions[0].text
    if (menu.open) return
    get('modeName').textContent = walkStyle.textContent
    get('modeName')
      .getAnimations()
      .forEach((a) => a.cancel())
    get('modeName').animate([{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], {
      duration: 1500,
    })
  }
  const requested = new URLSearchParams(location.search).get('mode')
  if (requested === 'four' || requested === 'free' || requested === 'grid')
    player.switchMode(requested, [])
  controls.value = player.mode
  walkStyle.textContent = controls.selectedOptions[0].text
  controls.onchange = () => changeMode(controls.value as Mode)
  palette.onchange = () => {
    const mono = palette.value === 'mono'
    scene.palette(mono)
    document.body.classList.toggle('mono', mono)
    icons()
    health = -1
  }
  const always = get<HTMLInputElement>('run')
  const show = get<HTMLInputElement>('show')
  const tips = get('tips')
  const pad = get('pad')
  const runKey = get('runKey')
  const runButtons = new Set<string>()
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
  if (matchMedia('(pointer:coarse)').matches)
    tips.textContent = 'D-pad to walk · Sword to slash · B to run'
  document.querySelector('.chart')!.append(scene.atlas)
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
    adventure.reset()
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
  show.onchange = () => tips.classList.toggle('away', !show.checked)
  const resize = () => scene.resize(Number(zoom.value))
  zoom.onchange = resize
  window.addEventListener('resize', resize)
  resize()

  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
    if (!menu.open) {
      if (e.code === 'KeyR') return restart(stationAt(player.position))
      if (/^(Digit|Numpad)[0-3]$/.test(e.code)) return restart(Number(e.code.slice(-1)))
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
      player.press(e.code, keys[e.code])
    }
    if (e.code === 'KeyB' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') runButtons.add(e.code)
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
      if (player.mode === 'free' && Math.min(Math.abs(dx), Math.abs(dy)) > distance * 0.38) {
        player.press(
          'cross',
          Math.abs(dx) > Math.abs(dy) ? (dy > 0 ? 'south' : 'north') : dx > 0 ? 'east' : 'west',
        )
      } else player.release('cross')
      player.press('pointer', facing)
    }
    if (e.currentTarget === canvas && distance > 60) runButtons.add('drag')
    else runButtons.delete('drag')
  }
  for (const surface of [canvas, pad]) {
    surface.onpointerdown = (e) => {
      if (pointer !== undefined || e.button !== 0) return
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
    runButtons.add('button')
  }
  runKey.onlostpointercapture = () => {
    runKey.classList.remove('down')
    runButtons.delete('button')
  }

  let time = 1
  game.events.on('update', (_now: number, delta: number) => {
    const dt = Math.max(0, Math.min(0.05, delta / 1000))
    if (!menu.open) {
      time += dt
      player.advance(dt, always.checked || runButtons.size > 0, [])
      adventure.advance(dt, player.position, player.facing, player.aim)
      if (adventure.health === 0) {
        restart(1)
        get('modeName').textContent = 'Monsters reset'
        get('modeName').animate([{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], {
          duration: 1600,
        })
      }
      if ((player.moving || adventure.swing) && !show.checked) tips.classList.add('away')
    }
    const zone = stationAt(player.position)
    if (zone !== current) {
      current = zone
      for (const button of jumps)
        button.setAttribute('aria-current', Number(button.dataset.zone) === zone ? 'location' : 'false')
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
    scene.render(player.position, pose, time)
  })
}
