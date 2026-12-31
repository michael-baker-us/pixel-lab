// Each cast has a different wait. A nibble moves the float before a real bite.
const fish = ['Perch', 'Trout', 'Carp']
export class Fishing {
  phase: 'idle' | 'waiting' | 'bite' | 'caught' = 'idle'
  elapsed = 0
  catches = 0
  result = ''
  private casts = 0
  private wait = 1.7

  get active() {
    return this.phase !== 'idle'
  }

  get approach() {
    return Math.min(1, this.elapsed / this.wait)
  }

  use() {
    if (this.phase === 'caught') return
    this.elapsed = 0
    if (this.phase === 'idle') {
      this.phase = 'waiting'
      this.wait = 1.7 + (this.casts++ * 0.83) % 1.6
      return 'sail'
    }
    if (this.phase === 'waiting') {
      this.phase = 'idle'
      this.result = 'Too early!'
      return 'swing'
    }
    this.phase = 'caught'
    this.result = fish[this.catches++ % fish.length] + ' caught!'
    return 'pickup'
  }

  advance(dt: number) {
    this.elapsed += dt
    if (this.phase === 'waiting' && this.elapsed >= this.wait) {
      this.elapsed -= this.wait
      this.phase = 'bite'
      return 'guard'
    }
    if (this.phase === 'bite' && this.elapsed >= 0.9) {
      this.result = 'It got away!'
      this.phase = 'idle'
    }
    if (this.phase === 'caught' && this.elapsed >= 0.85) this.phase = 'idle'
  }

  get status() {
    if (this.phase === 'waiting') return 'Wait for the bite…'
    if (this.phase === 'bite') return 'Bite! Reel now!'
    if (this.catches >= 3) return this.result + ' · ' + this.catches + ' fish ✓'
    return (this.result || 'Cast a line') + ' · ' + this.catches + ' / 3'
  }
}
