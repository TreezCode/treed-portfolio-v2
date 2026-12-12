// Original Rooftail movement foley. A finite noise plate excites each material.
// The host owns activation, the effects bus, muting and the AudioContext lifetime.
window.makeRooftailFoley = function makeRooftailFoley(context, bus) {
  'use strict'
  const active = new Set(),
    last = new Map()
  const limits = new Map(
    Object.entries({
      step: 0.082,
      grip: 0.1,
      kick: 0.07,
      jump: 0.08,
      wing: 0.095,
      land: 0.086,
      spring: 0.12,
      bounce: 0.09,
      dash: 0.11,
      mail: 0.24,
      letter: 0.32,
      feather: 0.24,
      return: 0.26,
      glide: 0.27,
      wind: 1.8,
    })
  )
  // Repeating paws sit under the plucked strings. Save the foreground for letters and lifts.
  const trim = {
    step: 0.52,
    jump: 0.72,
    kick: 0.78,
    land: 0.7,
    dash: 0.76,
    spring: 0.77,
    bounce: 0.77,
  }
  // Distinct grain on each contact without touching the game's random stream.
  let seed = 0x628d731,
    left = false,
    dead = false
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const between = (a, b) => a + (b - a) * rnd()
  const rate = context.sampleRate
  let plate = context.createBuffer(1, Math.ceil(rate * 2.65), rate)
  const data = plate.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = rnd() * 2 - 1
  function play(kind, strength = 1) {
    if (
      dead ||
      !limits.has(kind) ||
      !Number.isFinite(strength) ||
      strength <= 0 ||
      context.state === 'closed' ||
      (context.state !== 'running' && !context.startRendering) ||
      document.hidden ||
      active.size >= 8
    )
      return false
    const now = context.currentTime
    if (now - (last.get(kind) ?? -10) < limits.get(kind)) return false
    if (
      kind === 'step' &&
      ['land', 'kick', 'jump', 'return'].some((k) => now - (last.get(k) ?? -10) < 0.088)
    )
      return false
    const group = context.createGain()
    group.gain.value = 1.62 * (trim[kind] ?? 1) * Math.min(1.2, strength) * between(0.93, 1.03)
    group.connect(bus)
    const voices = new Set()
    const color = between(0.92, 1.085)
    const stop = () => {
      for (const src of voices) {
        src.onended = null
        try {
          src.stop()
        } catch {}
        src.disconnect()
      }
      voices.clear()
      group.disconnect()
      active.delete(stop)
    }
    active.add(stop)
    // Times in ms. A broad, damped passband shapes an unpitched source.
    // Gain is specified at the peak of the envelope as approximate RMS.
    function grain(at, attack, tail, hz, endHz, q, level, pan = 0) {
      const src = context.createBufferSource(),
        f = context.createBiquadFilter(),
        g = context.createGain()
      const start = now + at / 1000,
        peak = start + attack / 1000,
        end = peak + tail / 1000
      const freq = Math.min(hz * color, rate * 0.38)
      const amp = level * Math.sqrt((rate * q * 3) / (Math.PI * freq))
      src.buffer = plate
      f.type = 'bandpass'
      f.Q.value = q
      f.frequency.setValueAtTime(freq, start)
      f.frequency.exponentialRampToValueAtTime(Math.min(endHz * color, rate * 0.38), end)
      g.gain.setValueAtTime(0, start)
      g.gain.linearRampToValueAtTime(amp, peak)
      g.gain.exponentialRampToValueAtTime(amp * 0.32, peak + tail * 0.00031)
      g.gain.exponentialRampToValueAtTime(amp * 0.003, end)
      g.gain.linearRampToValueAtTime(0, end + 0.004)
      src.connect(f).connect(g)
      if (pan && context.createStereoPanner) {
        const p = context.createStereoPanner()
        p.pan.value = pan
        g.connect(p).connect(group)
      } else g.connect(group)
      voices.add(src)
      src.onended = () => {
        voices.delete(src)
        src.disconnect()
        if (!voices.size) {
          group.disconnect()
          active.delete(stop)
        }
      }
      src.start(start, between(0.08, 0.72), end - start + 0.006)
    }
    function paw(at, mass, size = 1) {
      // Sole, a little hollow clay beneath it, then a dry edge and a scuff.
      const hz = between(150, 203) / size
      grain(at, 3.8, 94 * size, hz, hz * 0.86, 1.72, 0.035 * mass)
      grain(at + 1, 1.3, 33 * size, 473 / size, 434 / size, 3.4, 0.021 * mass)
      grain(at + between(1, 5), 0.7, 15, 1760, 1250, 1.65, 0.01 * mass)
      grain(at + between(5, 12), 5, 31, 2680, 1180, 0.84, 0.006 * mass)
    }
    function cloth(at, scale, ms) {
      grain(at, 0.23 * ms, 0.77 * ms, 680, 320, 0.8, 0.013 * scale)
      grain(at + 0.05 * ms, 0.29 * ms, 0.66 * ms, 1600, 740, 1.05, 0.01 * scale)
      for (let i = 0; i < 4; i++)
        grain(
          at + ms * (0.085 + i * 0.102 + between(0, 0.047)),
          4,
          ms * 0.26,
          2400,
          1170,
          0.94,
          between(0.003, 0.009) * scale
        )
    }
    function lift(at, mass) {
      grain(at, 22, 163, 218, 143, 1.76, 0.024 * mass)
      cloth(at + 15, mass * 0.88, 201)
    }
    try {
      switch (kind) {
        case 'step':
          left = !left
          paw(0, left ? 0.89 : 0.77, left ? 1.05 : 0.92)
          grain(between(41, 62), 4, 37, 329, 247, 2.2, 0.009)
          break
        case 'grip':
          grain(0, 5, 62, 960, 530, 1.26, 0.015)
          grain(9, 8, 54, 2480, 1220, 0.98, 0.009)
          break
        case 'kick':
          paw(0, 1.31, 0.82)
          grain(3, 4, 58, 1830, 912, 1.7, 0.019)
          grain(23, 4, 69, 715, 343, 1.7, 0.018)
          grain(47, 3, 49, 1730, 1155, 1.1, 0.007)
          cloth(9, 0.56, 129)
          break
        case 'jump':
        case 'spring':
        case 'bounce':
          paw(0, kind === 'jump' ? 0.84 : 1.13)
          lift(8, kind === 'spring' ? 1.37 : 1)
          break
        case 'wing':
        case 'feather':
          cloth(0, 0.88, 223)
          cloth(133, 0.7, 252)
          grain(0, 44, 228, 309, 125, 1.5, 0.02, -0.21)
          grain(115, 24, 268, 402, 184, 1.26, 0.019, 0.21)
          break
        case 'land':
          paw(0, 1.38, 1.24)
          paw(between(23, 37), 0.73, 0.94)
          cloth(15, 0.56, 146)
          break
        case 'dash':
          grain(0, 55, 312, 393, 102, 1.83, 0.045)
          grain(4, 69, 243, 1400, 290, 1.88, 0.019)
          grain(23, 16, 121, 3130, 1240, 1.41, 0.011)
          grain(87, 23, 202, 381, 174, 1.37, 0.019)
          cloth(97, 0.38, 210)
          break
        case 'mail':
        case 'letter':
          // An envelope flexes, folds and settles against the bag.
          grain(0, 15, 76, 884, 1230, 1.56, 0.019)
          for (let i = 0; i < 12; i++) {
            const hz = between(1320, 4750)
            grain(
              9 + i * between(6, 10),
              0.64,
              between(9, 31),
              hz,
              hz * 0.76,
              1.34,
              between(0.005, 0.015)
            )
          }
          grain(89, 2, 97, 512, 320, 1.6, 0.028)
          grain(92, 4, 58, 1540, 953, 1.33, 0.013)
          cloth(145, 0.56, 140)
          break
        case 'return':
          grain(0, 118, 282, 180, 435, 1.25, 0.02)
          cloth(10, 0.68, 303)
          paw(195, 0.6, 1.23)
          break
        case 'glide':
          grain(0, 69, 269, 381, 155, 1.38, 0.013)
          grain(8, 79, 225, 1194, 721, 0.88, 0.006)
          break
        case 'wind':
          grain(0, 278, 1235, 181, 119, 1, 0.017, -0.44)
          grain(50, 433, 1213, 336, 220, 1.34, 0.014, 0.45)
          grain(123, 259, 945, 855, 386, 0.89, 0.006, 0.2)
          grain(571, 258, 997, 234, 170, 1.43, 0.009, -0.22)
          break
      }
      last.set(kind, now)
      return true
    } catch {
      stop()
      return false
    }
  }
  function dispose() {
    dead = true
    for (const stop of active) stop()
    last.clear()
    plate = null
  }
  return { play, dispose }
}
