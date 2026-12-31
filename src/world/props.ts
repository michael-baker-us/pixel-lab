import { tile, type Point } from './map.ts'

export const tools = ['Bow', 'Bomb', 'Boomerang'] as const
export type PropKind =
  'dummy' | 'shooter' | 'guide' | 'sign' | 'switch' | 'gate' | 'chest' | 'block' | 'pot' | 'target'
export type Prop = Point & {
  kind: PropKind
  active: boolean
  flash: number
  hits: number
  lastDamage: number
  push: Point
  timer: number
}
export type Shot = Point & {
  kind: (typeof tools)[number] | 'Pot' | 'Bolt' | 'Return'
  dx: number
  dy: number
  age: number
  hit: Set<Prop>
  exploded?: boolean
}
export const prompts: Partial<Record<PropKind, string>> = {
  block: 'Push',
  pot: 'Lift',
  guide: 'Talk',
  switch: 'Flip',
  gate: 'Check',
  chest: 'Open',
  sign: 'Read',
}
const props: [PropKind, number, number][] = [
  ['dummy', -14, 0],
  ['dummy', -17, -1],
  ['dummy', -17, 2],
  ['dummy', -12, -2],
  ['shooter', 17, 0],
  ['shooter', 16, -2],
  ['shooter', 16, 2],
  ['guide', -12, -9],
  ['sign', -16, -9],
  ['chest', -14, -11],
  ['switch', -9, -10],
  ['gate', -11, -12],
  ['block', 0, -10],
  ['block', -3, -9],
  ['pot', 2, -9],
  ['pot', 3, -11],
  ['pot', -2, -12],
  ['target', 16, 9],
  ['target', 17, 7],
  ['target', 17, 11],
  ['pot', 14, 7],
  ['pot', 14, 11],
]
export function fixtures(): Prop[] {
  return props.map(([kind, x, y]) => ({
    kind,
    x: x * tile,
    y: y * tile,
    active: false,
    flash: 0,
    hits: 0,
    lastDamage: 0,
    push: { x: 0, y: 0 },
    timer: 0.8,
  }))
}
export const plates = [
  { x: 0, y: -192 },
  { x: -48, y: -176 },
]
