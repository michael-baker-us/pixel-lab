export type Cue = 'swing' | 'chop' | 'hit' | 'hurt' | 'pickup' | 'guard' | 'charge' | 'spin' | 'sail' | 'hoof'

// Very short noise bursts with a sliding filter. Created only on a player gesture.
let context: AudioContext | undefined
export function enableEffects() {
  if (!window.AudioContext) return
  context ??= new AudioContext()
  if (context.state === 'suspended') void context.resume()
}
export function sound(cue: Cue) {
  const ctx = context
  if (!ctx || ctx.state !== 'running') return
  const [length, start, end, level] = {
    hoof: [0.08, 820, 125, 0.18],
    sail: [0.26, 1700, 260, 0.22],
    swing: [0.125, 4300, 750, 0.17],
    guard: [0.095, 5200, 2100, 0.27],
    charge: [0.17, 1350, 6700, 0.1],
    spin: [0.29, 5300, 580, 0.24],
    chop: [0.1, 5100, 900, 0.09],
    hit: [0.13, 2200, 170, 0.3],
    hurt: [0.22, 850, 120, 0.27],
    pickup: [0.12, 2400, 5200, 0.07],
  }[cue]
  const now = ctx.currentTime
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const src = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    gain = ctx.createGain()
  src.buffer = buffer
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(start, now)
  filter.frequency.exponentialRampToValueAtTime(end, now + length)
  filter.Q.value = cue === 'pickup' || cue === 'guard' || cue === 'charge' ? 12 : 1
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.linearRampToValueAtTime(level, now + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + length)
  src.connect(filter).connect(gain).connect(ctx.destination)
  src.start(now)
}
