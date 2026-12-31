import { expect, test } from 'vitest'
import { Adventure } from '../../src/combat/adventure.ts'
import { Duel, ember, maxHp, patterns, powerFaces, radius, Trial } from '../../src/combat/laststand.ts'
import { spawn, stations } from '../../src/world/map.ts'

test('the dash stays on the telegraphed lane and sweeps across the player even in one frame', () => {
  const trial = new Trial()
  const player = { ...stations[14] }
  trial.start(player)
  player.x += 32
  trial.advance(1, player)
  expect(trial.state.kind).toBe('dash')
  expect(trial.advance(0.32, player)?.hit).toBe(true)
  expect(trial.position.x).toBeCloseTo(stations[14].x)
  trial.strike(true)
  expect(trial.hp).toBe(maxHp - 2)
  trial.advance(1, spawn)
  expect(trial.target).toBeUndefined()
  expect(trial.position).toEqual(ember)
  expect(trial.hp).toBe(maxHp)
})

test('the hunt connects once, the flare is fixed, and the second phase accelerates', () => {
  const trial = new Trial()
  const player = { ...stations[14] }
  trial.start(player)
  player.y -= 30
  trial.advance(1, player)
  expect(trial.advance(0.32, player)).toBeUndefined()
  trial.advance(1.15, player)
  expect(trial.advance(0.5, player)?.hit).toBe(true)
  expect(trial.advance(0.7, player)).toBeUndefined()
  const marked = { ...player }
  expect(trial.state.kind).toBe('mark')
  player.x += radius + 1
  trial.hp = 5
  expect(trial.advance(0.88, player)).toEqual({ point: marked, hit: false })
  trial.advance(0.77, player)
  expect(trial.state.kind).toBe('aim')
  trial.advance(0.77, player)
  expect(trial.state.kind).toBe('dash')
})

test('rolling through the dash avoids damage and a lethal hit knocks the traveler back', () => {
  const a = new Adventure()
  const player = stations[14]
  a.trial.start(player)
  a.practice.dodging = true
  a.advance(1, player, 'east')
  expect(a.advance(0.32, player, 'east')).toBeUndefined()
  expect(a.health).toBe(3)
  a.practice.dodging = false
  a.health = 1
  a.advance(1.15, player, 'east')
  expect(a.advance(0.1, player, 'east')?.x).toBe(-20)
  expect(a.health).toBe(0)
  a.reset(14)
  expect(a.trial.target).toBeUndefined()
  expect(a.health).toBe(3)
})

test('a lethal strike cancels a blast before damage is taken', () => {
  const a = new Adventure()
  const player = { x: ember.x - 16, y: ember.y }
  a.trial.start(player)
  for (const dt of [1, 0.32, 1.15, 1.2]) a.trial.advance(dt, player)
  expect(a.trial.state.kind).toBe('mark')
  a.trial.hp = 1
  a.health = 1
  a.press('sword')
  a.release('sword')
  a.advance(0.9, player, 'east')
  expect(a.trial.hp).toBe(0)
  expect(a.trial.target).toBeUndefined()
  expect(a.health).toBe(1)
})

function parry(duel: Duel, offset: number) {
  duel.play('parry')
  expect(duel.play('strike')).toBeUndefined()
  duel.timing = duel.center + offset
  return duel.play('parry')
}

function dodge(duel: Duel) {
  duel.play('dodge')
  const action = duel.dodge!
  for (let i = 1; i <= 3; i++) {
    expect(action.wave).toBe(i)
    expect(action.lane).not.toBe(action.safe)
    action.move(action.safe)
    duel.advanceDodge(action.duration + 0.2)
  }
  expect(duel.dodge).toBeUndefined()
  expect(duel.dodged).toBe(true)
}

test('Dodge waits for movement and locks the lane at impact, even on the last wave', () => {
  for (const miss of [1, 2, 3]) {
    const duel = new Duel(7, 1, 2)
    duel.play('dodge')
    const action = duel.dodge!
    action.move(1)
    expect(duel.advanceDodge(30)).toBeUndefined()
    expect(action.progress).toBe(0)
    expect(duel.play('strike')).toBeUndefined()
    expect(duel.play('parry')).toBeUndefined()
    for (let i = 1; i < miss; i++) {
      action.move(action.safe)
      duel.advanceDodge(action.duration + 0.2)
    }
    action.move(action.safe === 0 ? 2 : 0)
    duel.advanceDodge(action.duration)
    expect(action.progress).toBe(1)
    action.move(action.safe)
    expect(duel.advanceDodge(0.21)).toEqual({ damage: 0, taken: 1 })
    expect(duel.result).toBe('broken')
    expect(duel.boosted).toBe(false)
    expect(duel.hp).toBe(7)
  }
})

test('Dodge is unavailable on a free hit or the final turn', () => {
  const duel = new Duel(8, 0, 2)
  for (const round of [2, 4]) {
    duel.round = round
    duel.play('dodge')
    expect(duel.dodge).toBeUndefined()
    expect(duel.round).toBe(round)
  }
})

test('Strike previews match actual retaliation and finishing damage across every Opening', () => {
  for (const [pattern, plan] of patterns.entries()) {
    for (const power of [1, 2, 3]) {
      for (const boosted of [true, false]) {
        for (let hp = 1; hp <= maxHp; hp++) {
          const duel = new Duel(hp, pattern, power)
          duel.round = plan.indexOf('Opening')
          duel.boosted = boosted
          const preview = duel.strikeOutcome
          duel.play('strike')
          expect(duel.health).toBe(1)
          if (duel.result === 'won') {
            expect(preview).toBe('finish')
            continue
          }
          expect(duel.strikePower).toBe(power)
          const followUp = duel.strikeOutcome
          duel.play('strike')
          expect(duel.result).toBe(duel.hp ? 'broken' : 'won')
          expect(preview).toBe(duel.hp ? 'free' : 'double')
          expect(followUp).toBe(duel.hp ? 'fatal' : 'finish')
        }
      }
    }
  }
})

test('every plan is winnable from full boss health with two normal parries and smart use of Dodge', () => {
  for (const [index, plan] of patterns.entries()) {
    const duel = new Duel(maxHp, index, 2)
    expect(duel.health).toBe(1)
    for (const [turn, attack] of plan.entries()) {
      if (plan[turn + 1] === 'Opening') dodge(duel)
      else if (attack === 'Opening' || duel.hp <= 2) duel.play('strike')
      else parry(duel, 0.06)
    }
    expect(duel.result).toBe('won')
    expect(duel.round).toBe(4)
    expect(duel.health).toBe(1)
    expect(duel.play('strike')).toBeUndefined()
  }
})

test('every die face has a winning line against every full-health attack pattern', () => {
  expect(powerFaces).toEqual([1, 1, 2, 2, 2, 3])
  for (const power of powerFaces) {
    for (const [index, plan] of patterns.entries()) {
      const duel = new Duel(maxHp, index, power)
      for (const [turn, attack] of plan.entries()) {
        if (duel.result) break
        if (plan[turn + 1] === 'Opening') dodge(duel)
        else if (attack === 'Opening') {
          expect(duel.strikePower).toBe(power + 2)
          duel.play('strike')
          expect(duel.strikePower).toBe(power)
        } else if (duel.hp <= power) duel.play('strike')
        else parry(duel, 0)
      }
      expect(duel.result).toBe('won')
      expect(duel.health).toBe(1)
      const reckless = new Duel(maxHp, index, power)
      expect(reckless.play('strike')?.damage).toBe(power)
      expect(reckless.result).toBe('broken')
    }
  }
})

test('one miss ends the attempt, a finishing blow wins before retaliation, and timing matters', () => {
  const missed = new Duel(5, 0, 2)
  parry(missed, -0.09)
  expect(missed.result).toBe('broken')
  expect(missed.health).toBe(0)
  const strike = new Duel(3, 0, 2)
  strike.play('strike')
  expect(strike.result).toBe('broken')
  const close = new Duel(2, 0, 2)
  close.play('strike')
  expect(close.result).toBe('won')
  const perfect = new Duel(3, 1, 2)
  expect(parry(perfect, 0)).toEqual({ damage: 3, taken: 0 })
  expect(perfect.result).toBe('won')
})

test('Dodge is single use, its bonus expires, and missing the deadline is a loss', () => {
  const duel = new Duel(10, 0, 2)
  dodge(duel)
  expect(duel.play('dodge')).toBeUndefined()
  expect(duel.strikePower).toBe(2)
  parry(duel, 0.04)
  expect(duel.strikePower).toBe(2)
  expect(duel.play('parry')).toBeUndefined()
  duel.play('strike')
  parry(duel, 0.04)
  parry(duel, 0.04)
  expect(duel.result).toBe('timeout')
  expect(duel.hp).toBe(2)
})
