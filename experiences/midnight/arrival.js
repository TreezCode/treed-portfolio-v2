// Workshop foley. Render short mechanical sources once per mixer, then seek
// to the scene clock. All playback stays behind the shared effects fader.
;(function (root) {
  'use strict'
  const createEngine = root.createMidnightEngine
  const { PI, min, max, exp, sin, cos, sqrt } = Math
  const rate = 24000
  const ramp = (t, a, b) => min(1, max(0, (t - a) / (b - a)))

  // Impulse response of a vibrating surface, driven by a succession of hits.
  function resonance(hz, decay) {
    const pole = exp(-1 / (decay * rate))
    const angle = (2 * PI * hz) / rate
    const a = 2 * pole * cos(angle),
      b = pole * pole,
      gain = sin(angle)
    let last = 0,
      prior = 0
    return (hit) => {
      const out = gain * hit + a * last - b * prior
      prior = last
      last = out
      return out
    }
  }

  const seconds = {
    purchase: 0.34,
    shutter: 1.8,
    stamp: 0.26,
    lights: 0.32,
    arrival: 3.55,
    astra: 2,
    gone: 1.9,
  }
  function render(c, cue) {
    const duration = seconds[cue]
    const buffer = c.createBuffer(2, rate * duration, rate)
    const left = buffer.getChannelData(0),
      right = buffer.getChannelData(1)
    let seed = 4177
    const noise = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648 - 1
    function strike(t, level, body, side = 0) {
      // Metal latch, spring return and dull contact against the door frame.
      const start = Math.round(t * rate)
      const ring = resonance(body, 0.028)
      const click = resonance(2450, 0.006)
      for (let i = 0; i < 0.17 * rate && i + start < left.length; i++) {
        const hit = i ? noise() * exp((-570 * i) / rate) * 0.15 : 1
        const sample = level * (ring(hit) + 0.42 * click(hit))
        left[start + i] += sample * (1 - side)
        right[start + i] += sample * (1 + side)
      }
    }
    if (cue === 'lights') {
      strike(0.015, 0.074, 1430)
      strike(0.19, 0.06, 1120)
      return buffer
    }
    if (cue === 'stamp') {
      strike(0.01, 0.38, 115)
      strike(0.031, 0.17, 284, 0.12)
      strike(0.084, 0.076, 720, -0.15)
      return buffer
    }
    const arriving = cue === 'arrival',
      leaving = cue === 'gone'
    const shutter = cue === 'shutter'
    if (arriving || shutter || cue === 'purchase') {
      if (!shutter) {
        strike(0.018, 0.094, 1730, -0.17)
        strike(0.062, 0.052, 2640, 0.17)
        strike(0.144, 0.168, 177)
        if (!arriving) return buffer
      }
      const start = shutter ? 0.12 : 0.47,
        end = shutter ? 1.42 : 2.04
      strike(start, 0.114, 242, 0.21)
      strike(end, 0.128, 122, -0.12)
      strike(end + 0.054, 0.048, 292, 0.12)
      // Uneven shutter slats over the drum and a fluorescent ballast
      // catching twice as the contactor closes.
      const steel = resonance(349, 0.013)
      const drum = resonance(96, 0.036)
      let roll = 0
      for (let i = 0; i < Math.min(2.28 * rate, left.length); i++) {
        const t = i / rate
        const travel = ramp(t, start, start + 0.21) * ramp(t, end, end - 0.17)
        roll += (travel * 14) / rate
        const hit = roll > 1 ? 0.64 + noise() * 0.33 : 0
        if (hit) roll--
        const drive = hit + travel * 0.057 * noise()
        const blink = (t > 0.257 && t < 0.35) || t > 0.398 ? 1 : 0
        const mains = sin(2 * PI * 120 * t)
        const buzz = 0.012 * blink * ramp(t, 1.47, 0.53) * (mains ** 5 + 0.25 * noise())
        left[i] += buzz + 0.063 * drum(drive)
        right[i] += buzz + 0.071 * steel(drive)
      }
      if (shutter) return buffer
    }

    // Solstice V10. Each cylinder excites the exhaust and a shorter intake
    // resonance. A change in crank speed changes the interval between firings.
    const order = [1, 0.58, 0.86, 0.78, 0.64, 0.97, 0.55, 1, 0.74, 0.53]
    const exhaust = resonance(245, 0.006)
    const block = resonance(113, 0.012)
    const rasp = resonance(1230, 0.0017)
    let crank = 0,
      cylinder = 0,
      distant = 0,
      air = 0
    // Warm the idle loop before copying it. The last 80 ms blend into the
    // first, so the visitor may wait indefinitely at Astra's question.
    const idle = cue === 'astra'
    const overlap = idle ? rate * 0.08 : 0
    for (let i = -overlap; i < left.length; i++) {
      const t = i / rate
      let rpm = 960 + 24 * sin(9 * t) + 14 * sin(16 * t),
        level = 0.052,
        pan = 0.24,
        rush = 0,
        open = 0.32
      if (arriving) {
        if (t < 0.81) continue
        const approach = ramp(t, 0.84, 2.8)
        const braking = ramp(t, 2.28, 3.47)
        rpm += (2110 + 1320 * approach) * (1 - braking) + 640 * max(0, 1 - 8 * Math.abs(t - 2.84))
        level *= ramp(t, 0.81, 1.72) * (0.31 + 2.2 * approach - 1.51 * braking)
        open = 0.074 + 0.39 * approach - 0.144 * braking
        pan = 0.8 - 0.56 * ramp(t, 1.82, 3.48)
        rush = 0.036 * ramp(t, 2.03, 2.9) * ramp(t, 3.45, 3.14)
      } else if (leaving) {
        const gas = ramp(t, 0.39, 0.72)
        const moving = max(0, t - 0.46)
        // Accelerate from the right bay through the listener's left side.
        const x = 4 - 28 * moving * moving
        const distance = sqrt(10 + x * x)
        const doppler = 343 / (343 - (56 * moving * x) / distance)
        const gear = ramp(t, 1.004, 1.072)
        rpm = (rpm + gas * 4460 + moving * 1540 - gear * 2100) * doppler
        pan += ((0.82 * x) / distance - pan) * gas
        const pass = min(1, 3.6 / distance)
        level = (0.052 + 0.141 * gas) * pass * ramp(t, 1.88, 1.4)
        open = 0.08 + 0.68 * pass
        rush = 0.073 * gas * pass * pass
      }
      crank += rpm / (12 * rate)
      let pulse = 0
      if (crank >= 1) {
        crank--
        pulse = order[cylinder] * (1 + 0.09 * noise())
        cylinder = (cylinder + 1) % 10
      }
      const engine = exhaust(pulse) + 0.58 * block(pulse) + 0.33 * rasp(pulse + 0.05 * noise())
      distant += open * (engine - distant)
      air += 0.31 * (noise() - air)
      const fade = idle ? 1 : ramp(duration - t, 0, 0.026)
      const sample = fade * (level * Math.tanh(distant) + rush * air)
      const j = i < 0 ? left.length + i : i
      const blend = idle ? ramp(left.length - i, 0, overlap) : 1
      if (idle) {
        left[j] *= 1 - blend
        right[j] *= 1 - blend
      }
      left[j] += sample * (1 - pan * 0.63) * blend
      right[j] += sample * (1 + pan * 0.63) * blend
    }
    return buffer
  }

  root.createMidnightEngine = function (c, effectsGain, ambienceGain) {
    const engine = createEngine(c, effectsGain, ambienceGain)
    const buffers = new Map(),
      active = new Set()
    let phase,
      disposed = false
    function prepare(cue) {
      if (!buffers.has(cue)) buffers.set(cue, render(c, cue))
      return buffers.get(cue)
    }
    function start(cue, elapsed, calm) {
      const loop = cue === 'astra'
      if (!loop && elapsed >= seconds[cue]) return
      const buffer = prepare(cue)
      const source = c.createBufferSource(),
        level = c.createGain()
      source.buffer = buffer
      source.loop = loop
      source.connect(level).connect(effectsGain)
      level.gain.value = 0
      level.gain.setTargetAtTime(calm ? 0.54 : 1, c.currentTime, 0.005)
      const voice = { source, level, cue }
      active.add(voice)
      source.onended = () => {
        active.delete(voice)
        level.disconnect()
      }
      source.start(c.currentTime, elapsed % buffer.duration)
    }
    function update(state) {
      if (disposed) return
      engine.update(state)
      const night = state.firstNight
      if (phase === night?.phase) return
      phase = night?.phase
      for (const voice of active) {
        if (voice.cue === 'purchase' || voice.cue === 'lights') continue
        voice.level.gain.setTargetAtTime(0, c.currentTime, 0.007)
        voice.source.stop(c.currentTime + 0.05)
      }
      const elapsed = max(0, night?.seconds || 0)
      if (phase === 'arrival' || phase === 'astra' || phase === 'gone') {
        start(phase, elapsed, night.calm)
        if (phase === 'gone' && night.reply === 'lights') start('lights', elapsed, night.calm)
      }
      // Prepare the next cue between frames when supported. A fast click
      // or a late unmute can still go straight to the requested cue above.
      const next = { keys: 'arrival', arrival: 'astra', astra: 'gone' }[phase]
      if (next && !buffers.has(next)) {
        const current = phase
        root.requestIdleCallback?.(() => {
          if (!disposed && current === phase) prepare(next)
        })
      }
    }
    function play(kind, strength) {
      if (disposed) return
      if (['purchase', 'lights', 'shutter', 'stamp'].includes(kind)) start(kind, 0, false)
      else engine.play(kind, strength)
    }
    function dispose() {
      if (disposed) return
      disposed = true
      for (const voice of active) {
        voice.source.stop()
        voice.level.disconnect()
      }
      active.clear()
      buffers.clear()
      engine.dispose()
    }
    return { update, play, dispose }
  }
})(window)
