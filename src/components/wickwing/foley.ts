import type { Flight } from './flight'

// Strike one tine once, then resample it. The slightly stretched upper modes
// die away before the paired fundamentals, like two reeds on a wooden box.
function tine(ctx: AudioContext) {
  const rate = ctx.sampleRate
  const buffer = ctx.createBuffer(1, Math.ceil(1.55 * rate), rate)
  const samples = buffer.getChannelData(0)
  for (const [multiple, level, decay] of [
    [1, 0.48, 0.43],
    [1.004, 0.17, 0.32],
    [2.01, 0.21, 0.17],
    [3.15, 0.09, 0.038],
    [3.99, 0.16, 0.072],
    [5.84, 0.11, 0.024],
    [0.56, 0.25, 0.012],
  ]) {
    const angle = (Math.PI * 2 * 440 * multiple) / rate
    const damping = Math.exp(-1 / (rate * decay))
    const a = 2 * Math.cos(angle) * damping
    const b = damping * damping
    let last = 0
    let current = level * Math.sin(angle)
    for (let i = 0; i < Math.min(samples.length, rate * decay * 7); i++) {
      samples[i] += current
      const next = a * current - b * last
      last = current
      current = next
    }
  }
  return buffer
}

// A short stereo reflection, shared by the distant dive and lanterns.
function grove(ctx: AudioContext, out: GainNode) {
  const tail = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * 0.88), ctx.sampleRate)
  for (let channel = 0; channel < 2; channel++) {
    const samples = tail.getChannelData(channel)
    let leaf = 0
    for (let i = Math.floor(0.018 * ctx.sampleRate); i < samples.length; i++) {
      leaf = leaf * 0.76 + (Math.random() - 0.5) * 0.24
      samples[i] = leaf * (1 - i / samples.length) ** 4
    }
  }
  const room = ctx.createConvolver()
  room.buffer = tail
  const wet = ctx.createGain()
  wet.gain.value = 1.1
  room.connect(wet).connect(out)
  return room
}

export function makeEffects(ctx: AudioContext, effects: GainNode, ambience: GainNode) {
  const reed = tine(ctx)
  const room = grove(ctx, effects)
  const noise = ctx.createBuffer(1, Math.ceil(2.8 * ctx.sampleRate), ctx.sampleRate)
  const grain = noise.getChannelData(0)
  for (let i = 0; i < grain.length; i++) grain[i] = 2 * Math.random() - 1
  const voices = new Set<AudioBufferSourceNode>()
  let nextMote = 0
  let lastDive = -1

  function source(buffer: AudioBuffer) {
    const voice = ctx.createBufferSource()
    voice.buffer = buffer
    voices.add(voice)
    voice.onended = () => voices.delete(voice)
    return voice
  }

  function band(hz: number, q: number) {
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = hz
    filter.Q.value = q
    return filter
  }

  function envelope(at: number, pan: number, volume: number, attack: number, duration: number) {
    const amp = ctx.createGain()
    amp.gain.setValueAtTime(0, at)
    amp.gain.linearRampToValueAtTime(volume, at + attack)
    amp.gain.exponentialRampToValueAtTime(0.0001, at + duration)
    const spatial = ctx.createStereoPanner()
    spatial.pan.value = pan
    amp.connect(spatial).connect(effects)
    spatial.connect(room)
    return amp
  }

  function pluck(at: number, pan: number, semitones: number, volume: number, length = 1.1) {
    const strike = source(reed)
    strike.playbackRate.value = 2 ** (semitones / 12) * (0.998 + 0.004 * Math.random())
    strike.connect(envelope(at, pan, volume, 0.002, length))
    strike.start(at)
    strike.stop(at + length)
  }

  function gust(
    at: number,
    pan: number,
    from: number,
    to: number,
    volume: number,
    attack: number,
    length: number
  ) {
    const air = source(noise)
    const filter = band(from, 1.28)
    filter.frequency.setValueAtTime(from, at)
    filter.frequency.exponentialRampToValueAtTime(to, at + length)
    air.connect(filter).connect(envelope(at, pan, volume, attack, length))
    air.start(at, Math.random(), length)
  }

  function play(event: string, position = 0.5) {
    const t = ctx.currentTime
    const pan = (position - 0.5) * 1.12
    if (event.startsWith('mote')) {
      // A single pulse can catch five fireflies in the same simulation step.
      // Roll those strikes out so the final, higher voice signals a full load.
      const count = Number(event.slice(4))
      const at = Math.max(t, nextMote)
      nextMote = at + 0.064
      pluck(at, pan, [0, 3, 7, 10, 12][count - 1], 0.155, count === 5 ? 1.8 : 1.1)
      if (count === 5) pluck(at + 0.02, pan, 0, 0.058, 0.82)
    } else if (event === 'pulse') {
      gust(t, pan, 170, 69, 0.93, 0.015, 0.73)
      gust(t, pan, 600, 3400, 0.23, 0.12, 0.66)
      pluck(t, pan, -24, 0.15, 0.64)
    } else if (event === 'start') {
      nextMote = 0
      gust(t, 0.34, 710, 180, 0.25, 0.048, 0.45)
      gust(t + 0.085, -0.34, 1080, 340, 0.2, 0.046, 0.6)
    } else if (event === 'bank' || event === 'bonus') {
      pluck(t, pan, -12, 0.2, 0.74)
      pluck(t + 0.046, pan, event === 'bonus' ? 7 : -5, 0.1)
    } else if (event === 'lit' || event === 'double') {
      const at = Math.max(t, nextMote)
      gust(t, pan, 920, 180, 0.28, 0.041, 0.6)
      pluck(at, pan, -17, 0.18, 1.5)
      pluck(at + 0.055, pan, -5, 0.12, 1.3)
      pluck(at + 0.125, -pan, 0, 0.15, 1.8)
      if (event === 'double') pluck(at + 0.249, -pan, 12, 0.1, 1.4)
    } else if (event === 'dive' && t - lastDive > 0.3) {
      lastDive = t
      gust(t, pan, 190, 790, 0.23, 0.37, 0.98)
      gust(t + 0.13, pan, 245, 115, 0.36, 0.23, 0.84)
    } else if (event === 'hit') {
      gust(t, pan, 310, 74, 0.92, 0.006, 0.59)
      gust(t, pan, 3800, 380, 0.23, 0.009, 0.27)
      gust(t + 0.073, -pan, 1500, 420, 0.18, 0.016, 0.33)
    } else if (event === 'complete') {
      pluck(t + 0.25, 0, -21, 0.18, 2.5)
      pluck(t + 0.37, -0.2, 3, 0.13, 1.8)
      pluck(t + 0.5, 0.25, 7, 0.13, 1.8)
      pluck(t + 0.75, 0, 15, 0.1, 2.3)
    } else if (event === 'lost') {
      pluck(t + 0.22, 0, -5, 0.14, 1.5)
      pluck(t + 0.58, 0, -12, 0.16, 2.1)
    }
  }

  function breeze(out: GainNode, frequency: number, rate: number, pan: number) {
    const air = source(noise)
    air.loop = true
    air.playbackRate.value = rate
    const filter = band(frequency, 0.85)
    const level = ctx.createGain()
    level.gain.value = 0
    const stereo = ctx.createStereoPanner()
    stereo.pan.value = pan
    air.connect(filter).connect(level).connect(stereo).connect(out)
    air.start(0, Math.random())
    return { level: level.gain, pitch: filter.frequency, pan: stereo.pan }
  }
  const canopy = breeze(ambience, 310, 0.71, -0.54)
  const leaves = breeze(ambience, 1230, 0.83, 0.54)
  const wings = breeze(effects, 870, 1, 0)
  const shadow = breeze(effects, 140, 0.91, 0)

  function update(run: Flight) {
    const t = ctx.currentTime
    const hero = run.hero
    const speed = Math.hypot(hero.vx, hero.vy) / (365 * run.scale)
    const live = run.phase === 'flying' ? 1 : 0
    const sway = Math.sin(run.clock * 0.8)
    canopy.level.setTargetAtTime(live * (0.078 + 0.03 * sway), t, 0.31)
    leaves.level.setTargetAtTime(live * (0.018 - 0.008 * sway), t, 0.43)
    // Follow the same forewing hinge as the artwork, including the softer return stroke.
    const beat = Math.sin(run.clock * 21)
    wings.level.setTargetAtTime(
      live * (0.01 + 0.047 * speed) * (beat > 0 ? beat ** 3 : -0.45 * beat),
      t,
      0.016
    )
    wings.pitch.setTargetAtTime(450 + speed * 530 + 140 * beat + 150 * sway, t, 0.04)
    wings.pan.setTargetAtTime(hero.x / run.width - 0.5, t, 0.048)
    let danger = 0
    let side = 0
    for (const s of run.shadows) {
      if (s.age < s.delay) continue
      const range = 215 * run.scale
      const proximity = 1 - Math.hypot(s.x - hero.x, s.y - hero.y) / range
      if (proximity <= danger) continue
      danger = proximity
      side = (s.x - hero.x) / range
    }
    shadow.level.setTargetAtTime(live * danger * 0.3, t, 0.07)
    shadow.pitch.setTargetAtTime(125 + 110 * danger, t, 0.09)
    shadow.pan.setTargetAtTime(side, t, 0.1)
  }

  return {
    play,
    update,
    dispose() {
      for (const voice of voices) voice.stop()
      voices.clear()
      room.disconnect()
    },
  }
}
