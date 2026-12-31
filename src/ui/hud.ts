import { maxHp } from '../combat/laststand.ts'
import type { setupIntro } from './intro.ts'
import type { Adventure } from '../combat/adventure.ts'
import { icons, hearts } from '../art/icons.ts'
import { outdoorActivity, feathers, horseshoes, paddock, onSummit, marina, fishingPier } from '../world/map.ts'
import type { Walker } from '../movement/walker.ts'
import { get } from './dom.ts'

export function setupHud(player: Walker, adventure: Adventure, intro: ReturnType<typeof setupIntro>) {
  const strike = get('strike')
  const field = adventure.practice
  let health = -1,
    gems = -1
  const runKey = get('runKey')
  const rollButton = get('roll')
  const use = get('use'),
    cycle = get('cycle'),
    drill = get('drill'),
    readout = get('readout')
  const useLabel = use.querySelector('span')!

  function refreshIcons() {
    icons()
    health = -1
  }
  refreshIcons()

  function updateButtons() {
    const busy = player.onWater || player.mounted || !!player.flight || onSummit(player.position) || !!outdoorActivity(player.position) || player.action?.kind === 'fall'
    strike.toggleAttribute('disabled', busy)
    rollButton.toggleAttribute('disabled', busy && !player.mounted)
    const rollLabel = player.mounted ? 'Brake' : 'Roll'
    if (rollButton.textContent !== rollLabel) {
      intro.riding(player.mounted)
      rollButton.textContent = rollLabel
      runKey.setAttribute('aria-label', player.mounted ? 'Tap to gallop' : 'Hold to run')
    }
  }

  function update(zone: number) {
    const active = zone >= 4 || field.held || field.remaining > 0
    if (drill.hidden === active) drill.hidden = !active
    if (active) {
      let status = field.status(player.position)
      const gliding = zone === 13 && !field.held
      const riding = zone === 15 && !field.held
      const trial = zone === 14 && !field.held
      const boss = adventure.trial
      const fighting = !!boss.target
      const fishing = zone === 16 && !field.held
      const sailing = zone === 17 && !field.held
      const atPier = fishing && player.nearDock(fishingPier)
      const atMarina = sailing && player.nearDock(marina)
      if (fishing) status = atPier ? player.fishing.status : 'Walk to the fishing pier'
      else if (sailing) status = player.boat?.status ?? (atMarina ? 'Board the sailboat' : 'Walk to the sailboat')
      else if (riding) {
        const count = field.pickups.collected.size
        const gait = player.running ? 'Gallop' : player.moving ? 'Trot' : player.gallop.spurs < 1 ? 'Resting' : 'Mounted'
        if (!player.mounted) status = player.nearHorse ? 'Ready to ride' : 'Walk up to the horse'
        else if (player.position.y >= paddock.south && Math.abs(player.position.x - paddock.gate) <= 24)
          status = 'Dismount to leave'
        else if (horseshoes.some((shoe) => field.pickups.collected.get(shoe)))
          status = gait + ' · +1 spur · ' + count + ' / ' + horseshoes.length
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
      const canUse = fishing || sailing || riding || (trial && !fighting) || gliding || field.held || [6, 7, 9, 10].includes(zone)
      use.toggleAttribute('disabled', fishing ? !atPier || player.fishing.phase === 'caught' :
        sailing ? !player.boat && !atMarina :
        riding ? !player.mounted && !player.nearHorse :
        gliding && (player.flight ? player.winded : onSummit(player.position)))
      const canCycle = zone === 10 && !field.held
      if (use.hidden === canUse) use.hidden = !canUse
      if (cycle.hidden === canCycle) cycle.hidden = !canCycle
      if (canUse) {
        const text = fishing ? (player.fishing.active ? 'Reel' : 'Cast') :
          sailing ? (player.boat ? 'Dock' : 'Board') :
          riding ? (player.mounted ? 'Dismount' : 'Mount') :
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
  }
  return { update, updateButtons, refreshIcons }
}
