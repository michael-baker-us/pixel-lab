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
  ['dummy', -20, -3],
  ['dummy', -19, 1],
  ['dummy', -15, -3],
  ['shooter', 17, 0],
  ['shooter', 20, -3],
  ['shooter', 20, 2],
  ['guide', -12, -21],
  ['sign', -16, -20],
  ['chest', -12, -25],
  ['switch', -7, -22],
  ['gate', -11, -23],
  ['block', -11, -10],
  ['block', -16, -9],
  ['pot', -9, -9],
  ['pot', -5, -11],
  ['pot', -14, -12],
  ['target', 16, 9],
  ['target', 20, 7],
  ['target', 20, 12],
  ['pot', 14, 7],
  ['pot', 14, 12],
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
  { x: -176, y: -192 },
  { x: -256, y: -176 },
]
