import type { Adventure } from '../combat/adventure.ts'
import type { createScene } from '../render/scene.ts'
import { track, northYards, halfWidth, mapTop, mapHeight, shortcuts, stations, stationAt } from '../world/map.ts'
import type { Walker } from '../movement/walker.ts'
import { startingMode, type Mode } from '../movement/steering.ts'
import { get } from './dom.ts'

// Presentation order is independent of station IDs, map positions and hotkeys.
const areaGroups = {
  Stamina: [11, 12, 13, 15],
  'On foot': [3, 8, 9],
  Exploration: [6, 7, 16, 17],
  Swordplay: [2, 4],
  Combat: [1, 5, 10, 14],
}

export function setupMenu(
  player: Walker,
  adventure: Adventure,
  scene: ReturnType<typeof createScene>,
  restart: (index: number) => void,
  pause: () => void,
  refreshIcons: () => void,
) {
  const field = adventure.practice
  const menu = get<HTMLDialogElement>('menu')
  const zoom = get<HTMLSelectElement>('zoom')
  const controls = get<HTMLSelectElement>('controls')
  const palette = get<HTMLSelectElement>('palette')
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
  const night = get<HTMLInputElement>('night')
  function updatePalette() {
    const mono = palette.value === 'mono'
    scene.palette(mono, night.checked)
    document.body.classList.toggle('night', night.checked)
    document.body.classList.toggle('mono', mono)
    refreshIcons()
  }
  palette.onchange = updatePalette
  night.onchange = updatePalette
  const chart = document.querySelector('.chart')!
  chart.append(scene.atlas)
  // Center markers within their courts even when the arrival point sits at the entrance.
  const markerX: Record<number, number> = {
    1: -104, 2: 104, 4: -248, 5: 248, 6: -northYards.center, 7: -northYards.center,
    8: northYards.center, 9: -248, 10: 248, 12: 184, 14: northYards.center, 15: 0, 17: 144,
  }
  const markerY: Record<number, number> = {
    1: -16, 2: -16, 3: 152, 4: -16, 5: -16, 7: -152, 8: -152, 9: 152, 10: 152,
    11: 304, 15: track.y, 16: 1008, 17: 1008,
  }
  for (const [i, station] of stations.entries()) {
    if (!i) continue
    const marker = document.createElement('button')
    marker.textContent = shortcuts[i]
    marker.title = station.name
    marker.setAttribute('aria-label', 'Go to ' + station.name)
    marker.onclick = () => restart(i)
    marker.style.left = 50 + ((markerX[i] ?? station.x) / halfWidth) * 50 + '%'
    marker.style.top = (((markerY[i] ?? station.y) - mapTop) / mapHeight) * 100 + '%'
    chart.append(marker)
  }
  for (const [title, zones] of Object.entries(areaGroups)) {
    const group = document.createElement('div')
    group.className = 'areaGroup'
    group.setAttribute('role', 'group')
    const heading = document.createElement('h2')
    heading.id = 'group-' + zones[0]
    heading.textContent = title
    group.setAttribute('aria-labelledby', heading.id)
    group.append(heading)
    for (const zone of zones) {
      const button = document.createElement('button')
      button.dataset.zone = String(zone)
      const key = document.createElement('kbd')
      key.textContent = shortcuts[zone]
      button.append(key, stations[zone].name)
      group.append(button)
    }
    get('destinations').append(group)
  }
  function panel(map: boolean) {
    if (menu.open && get('guide').hidden !== map) {
      menu.close()
      return
    }
    pause()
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

  function cycleMode() {
    const next = (controls.selectedIndex + 1) % controls.length
    changeMode(controls.options[next].value as Mode)
  }

  function highlight(zone: number) {
    for (const button of jumps)
      button.setAttribute('aria-current', Number(button.dataset.zone) === zone ? 'location' : 'false')
  }
  return { menu, panel, cycleMode, highlight, toggleNight: () => night.click() }
}
