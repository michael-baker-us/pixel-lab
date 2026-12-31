import { shortcuts, stations } from '../world/map.ts'

// Pair the keyboard binding with the label the player sees on the touch controls.
type Instruction = [key: string, touch: string, action: string]
type Lesson = [Instruction, Instruction]
const move = (action: string): Instruction => ['WASD / Arrows', 'D-pad', action]
const slash = (action: string): Instruction => ['Space', 'Sword', action]
const spin = slash('Hold until gold, release to spin')
const roll: Instruction = ['C', 'Roll', 'Roll to dodge']
const lessons: Record<(typeof stations)[number]['name'], Lesson> = {
  Center: [move('Walk and aim'), ['M', 'Areas', 'Pick a practice area']],
  Monsters: [slash('Tap to slash a wisp'), move('Face it to block between slashes')],
  Grass: [slash('Tap to cut grass'), spin],
  Movement: [move('Weave between rocks'), ['Shift', 'B', 'Hold while moving to run']],
  Dummies: [slash('Tap to test range and damage'), spin],
  'Shield range': [move('Face shots to reflect them'), roll],
  Interactions: [
    move('Approach a person or object'),
    ['E', 'Use', 'Talk, read, open or flip the switch'],
  ],
  Objects: [
    ['E', 'Push', 'Push wooden crates onto plates'],
    ['E', 'Lift / Throw', 'Lift a clay pot, aim and press again'],
  ],
  Terrain: [move('Cross water, mud, ice and reeds'), ['Shift', 'B', 'Run, then stop steering to slide']],
  Traversal: [['E', 'Jump', 'Face the ledge and jump across'], move('Walk back down the stairs')],
  Climbing: [
    move('Climb the ladder or vines'),
    ['Shift', 'B', 'Climb faster · Berry +1/3 stamina'],
  ],
  Gliding: [
    move('Walk off any edge · Steer'),
    ['E', 'Open', 'Open / fold · Feather +1/3 stamina'],
  ],
  Fishing: [
    ['E', 'Cast', 'Cast from the pier · Watch the float'],
    ['E', 'Reel', 'Reel when ! appears · Catch three'],
  ],
  Sailing: [
    ['E', 'Board', 'Board · Use Dock to return'],
    move('Steer to the gold buoy'),
  ],
  Riding: [
    ['E', 'Mount', 'Mount / dismount by the horse'],
    ['Shift', 'B', 'Tap to gallop · Horseshoe +1 spur'],
  ],
  'Last Stand': [
    ['E', 'Fight', 'Fight the wisp · Fall to duel'],
    slash('Slash · Dodge lines and circles'),
  ],
  Swimming: [move('Rings give +1/3 stamina each'), ['Shift', 'B', 'Swim faster · Uses more stamina']],
  Items: [
    ['E', 'Bow', 'Aim and fire at a target'],
    ['Q', 'Next item', 'Cycle bow, bomb and boomerang'],
  ],
}

const ridingLesson: Lesson = [
  ['Shift', 'B', 'Tap to gallop · Repeat on green'],
  ['C', 'Brake', 'Stop early · Horseshoe +1 spur'],
]

export function setupIntro() {
  const card = document.getElementById('tips')!
  const help = document.getElementById('help')!
  const keep = document.getElementById('show') as HTMLInputElement
  const touch = matchMedia('(pointer: coarse)')
  let item = 'Bow'
  let zone = 0
  let mounted = false
  let remaining = 0

  function hide() {
    remaining = 0
    card.hidden = true
    help.setAttribute('aria-expanded', 'false')
  }
  function show(index: number) {
    zone = index
    const name = stations[index].name
    const title = document.createElement('h2')
    const badge = document.createElement('span')
    badge.textContent = shortcuts[index]
    title.append(badge, name)
    card.replaceChildren(title)
    const lesson = name === 'Riding' && mounted ? ridingLesson : lessons[name]
    for (const [key, button, action] of lesson) {
      const line = document.createElement('div')
      const binding = document.createElement('kbd')
      const label = name === 'Items' && key === 'E' ? item : button
      binding.textContent = touch.matches ? label : key
      line.append(binding, action)
      card.append(line)
    }
    remaining = 6
    card.hidden = false
    help.setAttribute('aria-expanded', 'true')
  }
  const toggle = () => (card.hidden ? show(zone) : hide())
  help.onclick = () => {
    toggle()
    help.blur()
  }
  keep.onchange = () => (keep.checked ? show(zone) : hide())
  touch.onchange = () => {
    if (!card.hidden) show(zone)
  }
  function updateItem(name: string) {
    item = name
    if (touch.matches && stations[zone].name === 'Items') card.querySelector('kbd')!.textContent = name
  }
  function tick(seconds: number) {
    if (!card.hidden && !keep.checked && (remaining -= seconds) <= 0) hide()
  }
  function riding(value: boolean) {
    mounted = value
    if (!card.hidden) show(zone)
  }
  return { show, toggle, tick, updateItem, riding }
}
