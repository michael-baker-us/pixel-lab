import { expect, test, vi } from 'vitest'
import { enableEffects, sound } from '../src/sounds.ts'
import type { Cue } from '../src/adventure.ts'

test('effects handle missing or suspended audio and produce short, bounded sound buffers', async () => {
  const ctx = new OfflineAudioContext(1, 24000, 48000)
  const resume = vi.spyOn(ctx, 'resume').mockResolvedValue()
  const state = vi.spyOn(ctx, 'state', 'get')
  try {
    vi.stubGlobal('AudioContext', undefined)
    enableEffects()
    sound('hurt')
    vi.stubGlobal('AudioContext', class { constructor() { return ctx } })
    state.mockReturnValue('suspended')
    enableEffects()
    expect(resume).toHaveBeenCalledOnce()
    state.mockReturnValue('running')
    enableEffects()
    const cues: Cue[] = ['pickup', 'swing', 'guard', 'hurt', 'spin', 'hit', 'chop', 'charge', 'sail']
    const sources = vi.spyOn(ctx, 'createBufferSource')
    cues.forEach(sound)
    expect(sources).toHaveBeenCalledTimes(cues.length)
    for (const { value } of sources.mock.results) {
      const buffer = (value as AudioBufferSourceNode).buffer!
      expect(buffer.duration).toBeGreaterThan(0)
      expect(buffer.duration).toBeLessThan(0.3)
    }
    state.mockRestore()
    const rendered = (await ctx.startRendering()).getChannelData(0)
    expect(rendered.some((v) => Math.abs(v) > 0.001)).toBe(true)
    expect(rendered.slice(-2000).every((v) => Math.abs(v) < 0.0001)).toBe(true)
  } finally {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  }
})
