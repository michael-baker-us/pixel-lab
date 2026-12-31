import type { Adventure } from '../combat/adventure.ts'
import type { createScene } from '../render/scene.ts'
import { track, halfWidth, mapTop, mapHeight, shortcuts, stations, stationAt } from '../world/map.ts'
import type { Walker } from '../movement/walker.ts'
import { startingMode, type Mode } from '../movement/steering.ts'
import { get } from './dom.ts'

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
  palette.onchange = () => {
    const mono = palette.value === 'mono'
    scene.palette(mono)
    document.body.classList.toggle('mono', mono)
    refreshIcons()
  }
  const chart = document.querySelector('.chart')!
  chart.append(scene.atlas)
  // Center markers within their courts even when the arrival point sits at the entrance.
  const markerX: Record<number, number> = {
    1: -104, 2: 104, 4: -224, 5: 224, 8: 184, 12: 160, 14: 192, 15: 0,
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
    const markerY = i === 15 ? track.y : station.y + (i === 3 ? 48 : 0)
    marker.style.top = ((markerY - mapTop) / mapHeight) * 100 + '%'
    chart.append(marker)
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
  return { menu, panel, cycleMode, highlight }
}
