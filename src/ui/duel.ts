import {
  Duel,
  dodgeWaves,
  maxHp,
  patterns,
  powerFaces,
  perfectSize,
  sweepSeconds,
  windowSize,
  type Move,
} from '../combat/laststand.ts'
import { battlefield, challenger, dodgeArena, powerDie, spirit } from '../art/areas/laststand.ts'
import { Art } from '../art/pixel.ts'
import { sound } from '../audio/sounds.ts'

export function setupDuel(finish: (outcome: 'revive' | 'retry' | 'reset') => void) {
  const el = (id: string) => document.getElementById(id)!
  const dialog = el('duel') as HTMLDialogElement
  const foe = el('foe')
  const fighter = el('fighter')
  const leave = el('finishDuel')
  const timing = el('timing')
  const needle = el('needle')
  const islands = el('islands')
  const lanes = el('lanes')
  const steps = Array.from(lanes.querySelectorAll('button'))
  let arena: ReturnType<typeof dodgeArena>
  const moves: Move[] = ['strike', 'dodge', 'parry']
  const powerRoll = el('powerRoll')
  const die = el('die')
  const keep = el('keepPower') as HTMLButtonElement
  const reroll = el('reroll') as HTMLButtonElement
  const rollButtons = [keep, reroll]
  const rollFace = () => Math.floor(Math.random() * powerFaces.length) + 1
  let face: number
  let finalRoll = false
  const buttons = moves.map((move) => el(move + 'Move') as HTMLButtonElement)
  let duel: Duel
  let delay = 0
  let sweep = 0
  let time = 0
  const art = new Art(32, 32, 16, 31)
  foe.append(art.canvas)
  el('foeBar').style.setProperty('--max', String(maxHp))
  el('zone').style.width = 200 * windowSize + '%'
  el('zone').firstElementChild!.setAttribute('style', 'width: ' + 100 * perfectSize / windowSize + '%')

  function showChoices(visible: boolean) {
    el('choices').hidden = el('forecast').hidden = !visible
  }

  function preview() {
    const outcome = duel.strikeOutcome
    const next = duel.nextAttack
    const setup = duel.canDodge && next === 'Opening'
    const [title, risk, hint] = {
      fatal: ['Wisp counters Strike', 'Fatal counter', setup
        ? 'Dodge all 3 waves for +2 damage on your free hit.'
        : 'If you Strike, the Wisp survives and knocks you out.'],
      free: ['1 safe Strike', 'Free hit', 'Hit now, then defend against ' + next + ' next turn.'],
      double: ['2 Strikes to win', 'Free hit',
        'Hit for ' + duel.strikePower + ' now, then take the last ' + (duel.hp - duel.strikePower) + ' HP before ' + next + '.'],
      finish: ['Strike to win!', 'Finisher', 'You hit first. The Wisp won’t get another attack.'],
    }[outcome]
    el('forecast').dataset.outcome = outcome
    el('currentAttack').textContent = duel.attack === 'Opening' ? 'Free hit' : duel.attack
    el('upcoming').hidden = !next
    el('nextAttack').textContent = next === 'Opening' ? 'Free hit' : next
    el('intent').textContent = title
    el('report').textContent = (duel.boosted ? 'Dodged! +2 damage. ' : '') + hint
    el('strikeDamage').textContent = String(duel.strikePower)
    el('strikeRisk').textContent = risk
    buttons[1].querySelector('small')!.textContent = duel.dodged ? 'Used' : setup ? '3 waves · +2 next hit' : '3 waves · Evade only'
    buttons[1].disabled = !duel.canDodge
    buttons[2].disabled = !duel.canCounter
  }

  function update(move?: Move) {
    el('turn').textContent = 'Turn ' + (duel.round + 1) + ' / ' + duel.plan.length
    el('hp').textContent = duel.hp + ' / ' + maxHp + ' HP'
    el('resolve').textContent = duel.health + ' / 3 HP'
    el('foeBar').style.setProperty('--points', String(duel.hp))
    el('resolveBar').style.setProperty('--points', String(duel.health))
    const result = duel.result
    timing.hidden = lanes.hidden = islands.hidden = true
    showChoices(!result)
    leave.hidden = !result
    el('retreat').hidden = result === 'won'
    if (result) {
      const won = result === 'won'
      el('intent').textContent = won ? 'Survived with 1 heart!' : 'Last Stand lost'
      el('report').textContent = {
        won: 'Ember Wisp defeated on turn ' + (duel.round + 1) + '.',
        broken: (move === 'dodge' ? 'Caught in the blast.' : move === 'parry' ? 'Missed the parry.' :
          'The wisp survived and struck back.') + ' The wisp had ' + duel.hp + ' HP left.',
        timeout: 'Out of turns. The wisp had ' + duel.hp + ' HP left.',
      }[result]
      leave.textContent = won ? 'Rise with 1 heart' : 'Retry fight'
      dialog.dataset.result = result
      leave.focus()
    } else preview()
  }

  function roll(final: boolean) {
    finalRoll = final
    delay = 0.7
    dialog.dataset.busy = 'true'
    powerRoll.hidden = false
    showChoices(false)
    el('turn').textContent = final ? 'Final roll' : 'Free roll'
    el('intent').textContent = 'Rolling for Strike power…'
    el('report').textContent = 'Your roll sets Strike damage for this duel.'
    keep.disabled = reroll.disabled = true
    keep.querySelector('span')!.textContent = final ? 'Fight' : 'Keep'
    die.replaceChildren(powerDie(1))
    die.animate([
      { transform: 'translateY(0) rotate(0)' },
      { transform: 'translateY(-14px) rotate(225deg)' },
      { transform: 'translateY(0) rotate(360deg)' },
    ], { duration: 550, easing: 'steps(12)' })
    sound('charge')
  }

  function reveal() {
    die.replaceChildren(powerDie(face))
    el('intent').textContent = 'Rolled ' + face + ' · Strike deals ' + duel.basePower
    el('report').textContent = finalRoll
      ? 'This is your Strike power for the duel.'
      : 'Keep your power or roll once more. The second roll is final.'
    keep.disabled = false
    reroll.disabled = finalRoll
    keep.focus()
    sound('pickup')
  }

  reroll.onclick = () => {
    face = rollFace()
    duel.basePower = powerFaces[face - 1]
    roll(true)
  }
  keep.onclick = () => {
    powerRoll.hidden = true
    update()
    buttons[0].focus()
  }

  function feedback(id: string, text: string) {
    const label = el(id)
    label.textContent = text
    label.animate([{ opacity: 1, translate: '0' }, { opacity: 0, translate: '0 -110%' }],
      { duration: 550, easing: 'steps(8)' })
  }

  function markLanes() {
    const dodge = duel.dodge!
    el('intent').textContent = 'Dodge ' + duel.attack + ' · Wave ' + dodge.wave + ' / ' + dodgeWaves
    el('report').textContent = dodge.started
      ? 'Reach SAFE before the fireballs land.'
      : 'Move to SAFE to start. Use ← → or tap an island.'
    steps.forEach((step, i) => {
      step.setAttribute('aria-pressed', String(i === dodge.lane))
      step.querySelector('span')!.textContent = i === dodge.safe ? 'SAFE' : '!'
      step.toggleAttribute('data-safe', i === dodge.safe)
    })
    steps[dodge.lane].focus()
  }

  function moveTo(lane: number) {
    const dodge = duel.dodge!
    const previous = dodge.lane
    dodge.move(lane)
    if (dodge.lane !== previous) {
      sound('swing')
      markLanes()
    }
  }
  steps.forEach((step, i) => step.onclick = () => moveTo(i))
  islands.onclick = (event) => {
    const bounds = islands.getBoundingClientRect()
    moveTo(Math.floor((event.clientX - bounds.left) * 3 / bounds.width))
  }

  function play(move: Move) {
    if (delay > 0) return
    const hit = duel.play(move)
    if (!hit) {
      if (duel.dodge) {
        showChoices(false)
        islands.hidden = lanes.hidden = false
        arena = dodgeArena(islands.clientWidth / Math.max(1, islands.clientHeight))
        islands.replaceChildren(arena.canvas)
        arena.draw(duel.dodge, time, 0)
        markLanes()
        sound('charge')
      } else if (duel.timing !== undefined) {
        showChoices(false)
        timing.hidden = false
        el('zone').style.left = duel.center * 100 + '%'
        sweep = 0
        needle.style.left = '0%'
        el('intent').textContent = 'Parry the ' + duel.attack
        el('report').textContent = 'Gold returns 2 damage. The bright center returns 3.'
        timing.focus()
        sound('charge')
      }
      return
    }
    resolveMove(move, hit)
  }

  function resolveMove(move: Move, hit: { damage: number; taken: number }) {
    delay = 0.45
    dialog.dataset.busy = 'true'
    const attack = hit.damage > 0
    sound(hit.taken ? 'hurt' : move === 'parry' ? 'guard' : attack ? 'hit' : 'swing')
    if (hit.damage) feedback('impact', '−' + hit.damage)
    if (hit.taken) feedback('response', '−1')
    else if (move === 'dodge') feedback('response', duel.boosted ? 'Evade! +2' : 'Evade')
    else if (move === 'parry') feedback('response', hit.damage === 3 ? 'Perfect!' : 'Parried!')
    const animation = { duration: 420, easing: 'steps(6)' }
    fighter.animate(
      hit.taken ? [{ translate: '10% 0' }, { translate: '-15% 0', filter: 'brightness(2)' }, { translate: '0' }]
        : [{ translate: '0' }, { translate: attack ? '20% -6%' : '-18% 0' }, { translate: '0' }], animation,
    )
    foe.animate(
      attack ? [{ filter: 'brightness(3)', translate: '16% 0' }, { filter: 'none', translate: '0' }]
        : [{ translate: '0' }, { translate: '-24% 10%' }, { translate: '0' }], animation,
    )
    update(move)
    if (!duel.result) buttons[0].focus()
  }
  buttons.forEach((button, i) => button.onclick = () => play(moves[i]))
  timing.onclick = () => play('parry')
  function close() {
    dialog.close()
    finish(duel.result === 'won' ? 'revive' : 'reset')
  }
  el('retreat').onclick = close
  dialog.oncancel = (event) => {
    event.preventDefault()
    close()
  }
  leave.onclick = () => {
    if (delay) return
    if (duel.result === 'won') close()
    else {
      dialog.close()
      finish('retry')
    }
  }
  function key(e: KeyboardEvent) {
    const code = e.code
    if (code === 'Tab' || code === 'Escape') return
    e.preventDefault()
    if (code === 'KeyR') return close()
    if (duel.dodge) {
      if (code === 'ArrowLeft' || code === 'KeyA') moveTo(duel.dodge.lane - 1)
      if (code === 'ArrowRight' || code === 'KeyD') moveTo(duel.dodge.lane + 1)
      return
    }
    const confirm = code === 'Space' || code === 'Enter' || code === 'KeyE'
    if (duel.timing !== undefined) {
      if (confirm || code === 'Digit3') timing.click()
      return
    }
    if (!powerRoll.hidden && delay) return
    if (confirm) {
      const selected = document.activeElement as HTMLElement
      selected.click()
      return
    }
    if (duel.result) return
    const direct = ['Digit1', 'Digit2', 'Digit3'].indexOf(code)
    if (direct >= 0) return powerRoll.hidden ? play(moves[direct]) : rollButtons[direct]?.click()
    const step = ['ArrowRight', 'KeyD', 'ArrowDown', 'KeyS'].includes(code) ? 1 :
      ['ArrowLeft', 'KeyA', 'ArrowUp', 'KeyW'].includes(code) ? -1 : 0
    if (step) {
      const list = (powerRoll.hidden ? buttons : rollButtons).filter((button) => !button.disabled)
      const index = list.findIndex((button) => button === document.activeElement)
      list[(index + step + list.length) % list.length].focus()
    }
  }
  function tick(dt: number) {
    if (delay > 0) {
      const frame = Math.ceil(delay * 12)
      delay = Math.max(0, delay - dt)
      if (!powerRoll.hidden && delay && frame !== Math.ceil(delay * 12))
        die.replaceChildren(powerDie(1 + frame % 6))
      if (!delay) {
        delete dialog.dataset.busy
        if (!powerRoll.hidden) reveal()
      }
    }
    if (duel.timing !== undefined) {
      // Fold each round trip into one bar, keeping overshoot when a frame crosses an edge.
      sweep = (sweep + dt / sweepSeconds) % 2
      duel.timing = 1 - Math.abs(1 - sweep)
      needle.style.left = duel.timing * 100 + '%'
    }
    if (duel.dodge) {
      const dodge = duel.dodge
      const wave = dodge.wave
      const hit = duel.advanceDodge(dt)
      if (hit) resolveMove('dodge', hit)
      else {
        if (dodge.wave !== wave) {
          markLanes()
          sound('charge')
        }
        arena.draw(dodge, time, dt)
      }
    }
    time += dt
    art.ctx.clearRect(-16, -31, 32, 32)
    spirit(art, time)
  }
  function open(hp: number) {
    face = rollFace()
    duel = new Duel(hp, Math.floor(Math.random() * patterns.length), powerFaces[face - 1])
    delete dialog.dataset.result
    el('battlefield').querySelector('canvas.backdrop')?.remove()
    const sky = battlefield()
    sky.className = 'backdrop'
    el('battlefield').prepend(sky)
    fighter.replaceChildren(challenger())
    update()
    roll(false)
    tick(0)
    dialog.showModal()
  }
  return { dialog, open, key, tick }
}
