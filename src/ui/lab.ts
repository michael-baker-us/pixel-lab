import { defaults } from '../world/practice.ts'
import { spawnPoints, type SpawnType } from '../combat/enemies.ts'
import type { Adventure } from '../combat/adventure.ts'

export function setupLab(adventure: Adventure, enter: () => void) {
  const lab = document.getElementById('lab')!
  const toggle = document.getElementById('labToggle')!
  const tuning = adventure.practice.tuning
  function show(open: boolean) {
    lab.hidden = !open
    toggle.setAttribute('aria-expanded', String(open))
    const focused = document.activeElement
    if (focused instanceof HTMLElement && focused !== document.body) focused.blur()
  }
  toggle.onclick = () => show(Boolean(lab.hidden))
  document.getElementById('closeLab')!.onclick = () => show(false)
  const refresh: (() => void)[] = []
  for (const key of ['hitboxes', 'slow', 'invincible'] as const) {
    const input = document.getElementById(key) as HTMLInputElement
    input.onchange = () => {
      tuning[key] = input.checked
      input.blur()
    }
    refresh.push(() => (input.checked = tuning[key]))
  }
  for (const [key, title, min, max, step] of [
    ['speed', 'Walk speed', 0.5, 2, 0.1],
    ['sword', 'Sword speed', 0.5, 2, 0.1],
    ['knockback', 'Knockback', 0, 2, 0.1],
    ['reach', 'Sword reach', 16, 36, 1],
  ] as const) {
    const label = document.createElement('label')
    const input = document.createElement('input')
    const value = document.createElement('output')
    Object.assign(input, { id: key, type: 'range', min, max, step })
    const update = () => {
      input.value = String(tuning[key])
      value.textContent = key === 'reach' ? tuning[key] + ' px' : tuning[key].toFixed(1) + '×'
    }
    input.oninput = () => {
      tuning[key] = Number(input.value)
      update()
    }
    input.onchange = () => input.blur()
    refresh.push(update)
    label.append(title, value, input)
    document.getElementById('sliders')!.append(label)
  }
  const count = document.getElementById('quantity') as HTMLSelectElement
  const type = document.getElementById('species') as HTMLSelectElement
  for (let i = 1; i <= spawnPoints.length; i++) count.add(new Option(String(i), String(i)))
  count.value = String(adventure.spawnCount)
  document.getElementById('spawn')!.onclick = () => {
    adventure.spawnType = type.value as SpawnType
    adventure.spawnCount = Number(count.value)
    enter()
    show(false)
  }
  document.getElementById('defaults')!.onclick = () => {
    Object.assign(tuning, defaults)
    refresh.forEach((fn) => fn())
  }
  refresh.forEach((fn) => fn())
  return { toggle: () => show(Boolean(lab.hidden)), close: () => show(false), visible: () => !lab.hidden }
}
