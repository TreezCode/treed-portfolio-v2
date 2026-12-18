// Native Web Audio voices. The game's mixer owns playback permission and suspension.
;(function (root) {
  'use strict'
  root.createMidnightEngine = function (c, effectsGain, ambienceGain) {
    const { sin, cos, abs, min, max, exp, PI } = Math
    const clamp = (x, lo = 0, hi = 1) => min(hi, max(x, lo))
    const rate = c.sampleRate
    const voices = new Set()
    let seed = 31821
    const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
    const set = (param, value, lag = 0.046) => param.setTargetAtTime(value, c.currentTime, lag)

    function fader(destination, level = 0) {
      const node = c.createGain()
      node.gain.value = level
      node.connect(destination)
      return node
    }
    function filter(dest, frequency, q = 0.7, type = 'bandpass') {
      const node = c.createBiquadFilter()
      node.type = type
      node.frequency.value = frequency
      node.Q.value = q
      node.connect(dest)
      return node
    }
    function pan(dest, side = 0) {
      const node = c.createStereoPanner()
      node.pan.value = side
      node.connect(dest)
      return node
    }
    function start(node, when, offset = 0, length = 0) {
      voices.add(node)
      node.onended = () => voices.delete(node)
      node.start(when, offset)
      if (length) node.stop(when + length)
    }
    function loop(buf, dest, offset = 0) {
      const source = c.createBufferSource()
      source.buffer = buf
      source.loop = true
      source.connect(dest)
      start(source, c.currentTime, offset)
      return source
    }
    // Two crank revolutions form one cycle. The entries describe individual
    // combustion pressures in firing order. A boxer and a cross-plane eight
    // have different collector timing, even at the same speed and throttle.
    const profiles = {
      // Unequal bank pressure and a quiet low pipe for the twin-turbo sedan.
      velt: {
        order: [1, 0.52, 0.87, 0.62, 0.96, 0.56],
        pipe: 111,
        airbox: 426,
        idle: 832,
        spool: 0.111,
        rasp: 0.14,
        turbo: 1.04,
        cut: 0.115,
        level: 1.04,
      },
      pax: {
        order: [1, 0.91, 0.36, 0.48],
        pipe: 103,
        airbox: 389,
        idle: 988,
        spool: 0.227,
        rasp: 0.35,
        turbo: 1.17,
        cut: 0.098,
        level: 1.08,
      },
      strata: {
        order: [1, 0.76, 0.87, 0.97, 0.74, 0.83],
        pipe: 147,
        airbox: 641,
        idle: 928,
        spool: 0.147,
        rasp: 0.28,
        turbo: 0.86,
        cut: 0.101,
        level: 1,
      },
      caldera: {
        order: [1, 0.69, 0.9, 0.96, 0.62, 0.78],
        pipe: 121,
        airbox: 557,
        idle: 871,
        spool: 0.292,
        rasp: 0.22,
        turbo: 1.34,
        cut: 0.157,
        level: 1.08,
      },
      kite: {
        order: [1, 0.54, 0.94, 0.72, 0.8, 0.66],
        pipe: 179,
        airbox: 832,
        idle: 1130,
        spool: 0.072,
        rasp: 0.36,
        turbo: 0,
        cut: 0.082,
        level: 0.98,
      },
      tr33z: {
        order: [1, 0.59, 0.95, 0.67],
        pipe: 150,
        airbox: 506,
        idle: 890,
        spool: 0.148,
        rasp: 0.22,
        turbo: 0.61,
        cut: 0.135,
        level: 1,
      },
      kestrel: {
        order: [1, 0.71, 0.87],
        pipe: 178,
        airbox: 649,
        idle: 1050,
        spool: 0.084,
        rasp: 0.26,
        turbo: 1.18,
        cut: 0.11,
        level: 0.93,
      },
      hammer: {
        order: [1, 0.24, 0.42, 1, 0.41, 1, 1, 0.46],
        pipe: 94,
        airbox: 245,
        idle: 735,
        spool: 0.28,
        rasp: 0.1,
        turbo: 0.08,
        cut: 0.185,
        level: 1.18,
      },
      comet: {
        order: [1, 0.94, 0.49, 0.65],
        pipe: 118,
        airbox: 368,
        idle: 974,
        spool: 0.186,
        rasp: 0.25,
        turbo: 0.92,
        cut: 0.097,
        level: 1.07,
      },
      // A free-breathing straight six. Paired three-into-one collectors
      // produce a second, softer pressure pulse behind alternate cylinders.
      rookery: {
        order: [1, 0.55, 0.88, 0.95, 0.52, 0.79],
        pipe: 129,
        airbox: 705,
        idle: 938,
        spool: 0.092,
        rasp: 0.32,
        turbo: 0,
        cut: 0.148,
        level: 1.025,
      },
      // A tiny turbocharged five. High idle and short intake give it a
      // coarse flutter on lift and a distinct offbeat bark on each shift.
      tern: {
        order: [1, 0.44, 0.86, 0.54, 0.76],
        pipe: 162,
        airbox: 784,
        idle: 1120,
        spool: 0.065,
        rasp: 0.35,
        turbo: 1.26,
        cut: 0.084,
        level: 0.97,
      },
      // Eight cylinders with a low, long return from the far bank.
      relay: {
        order: [1, 0.76, 0.45, 0.87, 0.61, 0.7, 0.97, 0.41],
        pipe: 109,
        airbox: 343,
        idle: 806,
        spool: 0.214,
        rasp: 0.16,
        turbo: 0.49,
        cut: 0.102,
        level: 1.07,
      },
      // Short equal-length headers and twelve evenly spaced pulses.
      meridian: {
        order: [1, 0.62, 0.86, 0.65, 0.88, 0.71, 0.96, 0.72, 0.88, 0.67, 0.94, 0.64],
        pipe: 290,
        airbox: 1080,
        idle: 1220,
        spool: 0.08,
        rasp: 0.32,
        turbo: 0,
        cut: 0.064,
        level: 0.87,
      },
      vesper: {
        order: [1, 0.72, 0.86, 0.69, 0.93, 0.71],
        pipe: 195,
        airbox: 576,
        idle: 850,
        spool: 0.127,
        rasp: 0.18,
        turbo: 0.46,
        cut: 0.085,
        level: 0.94,
      },
      specter: { electric: true, pipe: 240, turbo: 0, cut: 0, level: 0.78, idle: 0, spool: 0.03 },
      solstice: {
        order: [1, 0.58, 0.86, 0.78, 0.64, 0.97, 0.55, 1, 0.74, 0.53],
        pipe: 245,
        airbox: 928,
        idle: 1190,
        spool: 0.12,
        rasp: 0.37,
        turbo: 0.1,
        cut: 0.07,
        level: 0.91,
      },
    }
    const motors = new Map()
    function levelLoop(data) {
      const mean = data.reduce((a, b) => a + b, 0) / data.length
      let power = 0
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.tanh(1.21 * (data[i] - mean))
        power += data[i] * data[i]
      }
      const trim = 0.239 / Math.sqrt(power / data.length)
      for (let i = 0; i < data.length; i++) data[i] *= trim
    }
    function motor(id) {
      if (motors.has(id)) return motors.get(id)
      // Choosing a different car first must not change this engine's firing pattern.
      const previousSeed = seed
      seed = 2017 + id.charCodeAt(0) * 101 + id.charCodeAt(1)
      const spec = profiles[id],
        cycles = 24
      const buffer = c.createBuffer(2, Math.round(rate * cycles * 0.04), rate)
      for (let side = 0; side < 2; side++) {
        const out = buffer.getChannelData(side)
        if (spec.electric) {
          // Rotor and reduction-gear orders, with a little inverter ripple.
          // This buffer follows road speed continuously across virtual shifts.
          for (let i = 0; i < out.length; i++) {
            const shaft = (2 * PI * i) / out.length
            const angle = shaft * cycles + 0.018 * sin(shaft * 5 + side)
            out[i] =
              0.55 * sin(4 * angle + 0.13 * sin(11 * angle)) +
              0.26 * sin(9 * angle + 0.026 * sin(21 * angle)) +
              0.132 * sin(19 * angle + 0.12 * side) +
              0.022 * sin(41 * angle) +
              0.34 * (random() - 0.5)
          }
        } else {
          const impulses = Array.from({ length: 7 }, () => {
            const hit = new Float32Array(Math.ceil(rate * 0.038))
            const form = spec.pipe * (0.955 + side * 0.037 + random() * 0.085)
            function pulse(t, hz, loss) {
              if (t <= 0) return 0
              return (
                (1 - exp(-8750 * t)) *
                exp(-loss * t) *
                sin(2 * PI * (t * hz + 0.28 * (1 - exp(-970 * t))))
              )
            }
            for (let j = 0; j < hit.length; j++) {
              const t = j / rate
              const snap =
                0.4 * pulse(t - 0.00026, form * 2.9, 291) +
                0.21 * pulse(t - 0.00051, form * 5.7, 522) +
                0.56 * exp(-t * 235) * (random() - 0.5)
              hit[j] =
                pulse(t, form, 159) +
                spec.rasp * 4.4 * snap +
                0.24 * pulse(t - 0.0048, form * 1.24, 211)
            }
            return hit
          })
          const count = spec.order.length,
            heavy = id === 'hammer'
          for (let i = 0; i < cycles * count; i++) {
            const order = spec.order[(i + side) % count]
            const pressure = order * (1 + (random() - 0.5) * (heavy ? 1.1 : 0.72))
            const uneven =
              id === 'comet' ? ((i % 2) * 2 - 1) * 0.088 : heavy ? (i % 2 ? 0.11 : -0.09) : 0
            const jitter = rate * (heavy ? 0.00028 : 0.000118) * (random() - 0.5)
            const pos = Math.round(((i + uneven) * out.length) / (cycles * count) + jitter)
            const hit = impulses[Math.floor(random() * impulses.length)]
            for (let j = 0; j < hit.length; j++)
              out[(pos + j + out.length) % out.length] += pressure * hit[j]
            // The long twin pipes return a lower-pressure wave behind the first pulse.
            if (id === 'rookery' && i % 2 === side) {
              const delay = Math.round(rate * (0.0028 + side * 0.0006))
              for (let j = 0; j < hit.length; j++)
                out[(pos + delay + j) % out.length] += pressure * hit[j] * 0.46
            } else if (id === 'relay' && i % 2 !== side) {
              const delay = Math.round(rate * 0.0056)
              for (let j = 0; j < hit.length; j++)
                out[(pos + delay + j) % out.length] += pressure * hit[j] * 0.56
            } else if (heavy && !(i % 2)) {
              const delay = Math.round(rate * (0.0014 + 0.0012 * side))
              for (let j = 0; j < hit.length; j++) {
                out[(pos + delay + j) % out.length] += pressure * hit[j >> 1] * 0.72
              }
            }
          }
        }
        levelLoop(out)
      }
      motors.set(id, buffer)
      seed = previousSeed
      return buffer
    }
    const road = fader(effectsGain, 1)
    const ambience = fader(ambienceGain, 1)
    // Late returns bloom in the tunnel. Keep direct sound at the wheel.
    const walls = fader(effectsGain)
    const delays = []
    const tunnelIn = filter(walls, 2200, -3, 'lowpass')
    for (const [side, lag] of [
      [-0.84, 0.068],
      [0.86, 0.097],
    ]) {
      const delay = c.createDelay(0.12)
      delay.delayTime.value = lag
      delay.connect(pan(tunnelIn, side))
      road.connect(delay)
      delay.connect(fader(delay, 0.26))
      delays.push(delay)
    }
    const throttleGain = fader(road)
    const shell = filter(throttleGain, 1300, -3, 'lowpass')
    const resonance = filter(shell, 140, 0.85, 'peaking')
    resonance.gain.value = 2.6
    const intake = filter(resonance, 41, -3, 'highpass')
    // A second path from the crank itself, so the open intake follows the
    // firing order. The electric drive has no induction roar.
    const intakeGain = fader(throttleGain)
    const airbox = filter(intakeGain, 480, 2.2)
    intake.connect(airbox)
    let shaft,
      model = ''
    function crossfade(previous, id, output, offset) {
      const next = fader(output)
      const src = loop(motor(id), next, offset)
      src.playbackRate.value = profiles[id].idle / 3000 || 0.2
      set(next.gain, 1, 0.037)
      if (previous) {
        set(previous.gain, 0, 0.022)
        previous.src.stop(c.currentTime + 0.16)
      }
      return { id, src, gain: next.gain }
    }
    function selectMotor(id) {
      if (id === model) return
      model = id
      shaft = crossfade(shaft, id, intake, 0)
      set(resonance.frequency, profiles[id].pipe, 0.04)
      set(resonance.gain, id === 'hammer' ? 3.9 : id === 'specter' ? 1 : 2.2, 0.07)
    }
    const otherSide = pan(road)
    const other = fader(otherSide)
    const outside = filter(other, 1090, -3, 'lowpass')
    let neighbor

    // Separate water patter, tyre spray, air rush and slip. All use native
    // buffer playback and filters, keeping audio DSP off the drawing thread.
    const noise = c.createBuffer(2, Math.round(rate * 2.7), rate)
    const drops = c.createBuffer(2, Math.round(rate * 4.1), rate)
    for (let k = 0; k < 2; k++) {
      const hiss = noise.getChannelData(k)
      for (let i = 0; i < hiss.length; i++) hiss[i] = random() - 0.5
      const rain = drops.getChannelData(k)
      for (let i = 0; i < 720; i++) {
        const at = Math.floor(random() * rain.length)
        const decay = exp(-(215 + 140 * random()) / rate)
        let s = random() ** 4
        for (let j = 0; j < rate * 0.017; j++) {
          rain[(at + j) % rain.length] += s * (random() - 0.5)
          s *= decay
        }
      }
    }
    const patter = fader(ambience)
    loop(drops, patter)
    function wash(dest, hz, q, offset, layers) {
      const gain = fader(dest)
      const band = filter(gain, hz, q)
      const source = loop(noise, band, offset)
      layers?.push(source)
      return (level, freq = hz, response = 0.046) => {
        set(gain.gain, level, response)
        set(band.frequency, freq)
      }
    }
    const air = wash(ambience, 260, 0.54, 0.63)
    const spray = wash(ambience, 2500, 0.84, 1.36)
    const skidPan = pan(road)
    const rubber = wash(skidPan, 875, 18, 0.13)
    const skid = wash(skidPan, 1600, 3, 0.28)
    const induction = wash(road, 330, 0.91, 0.86)
    const turboAir = wash(road, 1260, 7, 0.4)
    const clutch = wash(road, 225, 1.05, 0.66)
    const mesh = wash(road, 1140, 33, 1.12)

    // Blackpine. Keep the river and branches on Ambience. Wheel contact with
    // the trestle travels through the same effects path as the tires.
    let forest
    function blackpineSound() {
      const layers = []
      const woods = fader(ambience, 1)
      const deck = fader(road, 1)
      const needles = wash(pan(woods, -0.57), 1350, 1.2, 1.71, layers)
      const gust = wash(pan(woods, 0.51), 370, 0.89, 0.54, layers)
      const wheel = pan(woods)
      const torrent = wash(wheel, 510, 0.51, 1.1, layers)
      const foam = wash(wheel, 2900, 0.87, 0.21, layers)
      // Sidewall strain precedes the shared skid voice. Place the sound at
      // the outside wheel even when the driver countersteers through a drift.
      const outside = pan(deck)
      const tread = wash(outside, 610, 1.65, 1.93, layers)
      const pads = wash(deck, 1180, 1.21, 2.27, layers)
      // Bake the short, hollow body of a beam once. A strained timber
      // releases in irregular little slips with a much longer envelope.
      const grain = noise.getChannelData(0)
      function timber(creak) {
        const buffer = c.createBuffer(1, Math.round(rate * (creak ? 1.25 : 0.17)), rate)
        const data = buffer.getChannelData(0)
        let pressure = 0
        for (let i = 0; i < data.length; ) {
          const u = i / data.length
          const strain = creak ? sin(PI * u) ** 2 : 1
          const hit = 0.72 + 0.53 * grain[i]
          const body = 96 + 8 * grain[i]
          const snap = creak ? 488 + 95 * pressure - 156 * u : 570 + 119 * grain[i]
          for (let j = 0; j < rate * 0.16 && i + j < data.length; j++) {
            const t = j / rate
            const knock = sin(2 * PI * body * t) * exp(-38 * t)
            const crack = (sin(2 * PI * snap * t) + grain[i + j]) * exp(-(creak ? 76 : 116) * t)
            data[i + j] += strain * hit * (creak ? crack + 0.21 * knock : knock + 0.64 * crack)
          }
          if (!creak) break
          pressure = 0.57 * pressure + 0.43 * grain[i]
          i += Math.round(rate * (0.099 - 0.088 * strain) * (1 + pressure))
        }
        return buffer
      }
      const joint = timber(false)
      const strain = timber(true)
      // 112 half-metre planks at 40 m/s. Vary the loading and gaps so the
      // deck has texture even at a steady speed. Let the tires drive the rate.
      const boards = c.createBuffer(1, Math.round(rate * 1.4), rate)
      const track = boards.getChannelData(0)
      for (let j = 0; j < 112; j++) {
        const at = Math.round(((j + 0.47 + 0.38 * grain[j]) * track.length) / 112)
        for (let i = 0; i < rate * 0.011; i++) {
          const t = i / rate
          track[(at + i) % track.length] +=
            (0.59 + grain[j]) * (grain[at + i] + sin(1270 * t)) * exp(-456 * t)
        }
      }
      const rumble = fader(deck)
      const roll = loop(boards, filter(rumble, 720, -2, 'lowpass'))
      layers.push(roll)
      function strike(buffer, dest, level, pitch = 1, delay = 0) {
        const source = c.createBufferSource()
        source.buffer = buffer
        source.playbackRate.value = pitch
        source.connect(fader(dest, level))
        start(source, c.currentTime + delay)
      }
      let last, time, replay
      function update(p, area, speed, pace, brake, tune) {
        const { s } = area
        const t = c.currentTime
        // Use the same load as the dash. This follows the current compound,
        // speed and drift allowance instead of playing at fixed road marks.
        const onset = root.Pass.tireWarning
        const edge = clamp(((p.tireLoad || 0) - onset) / (1 - onset))
        const scrub = clamp((p.scrub || 0) / 0.36)
        const rolling = clamp((speed - 2) / 22)
        const pressure = rolling * (0.18 * edge + 0.13 * scrub) * (1 - 0.5 * (p.drift || 0))
        if (pressure) {
          const bend = root.Pass.path(s, p.lane).k
          set(outside.pan, clamp(-22 * bend, -0.48, 0.48), 0.021)
        }
        const soft = tune?.sportTires
        tread(pressure, (soft ? 370 : 560) + 420 * edge + 415 * scrub, brake ? 0.019 : 0.031)
        // Stock linings give a low, broad rub. Track pads bite faster and
        // higher in the mix. Both quiet down with wheel speed and pedal lift.
        const trackPads = tune?.trackPads
        pads(
          brake ? rolling * (0.055 + 0.115 * pace) : 0,
          (trackPads ? 1480 : 460) + 790 * pace,
          trackPads ? 0.012 : 0.037
        )
        const breeze = 0.58 + 0.19 * sin(t * 1.7) + 0.14 * sin(t * 0.74) + 0.09 * sin(s * 0.08)
        const span = clamp(min(s - 3120, 3400 - s) / 5)
        gust((0.24 + span * 0.13) * breeze, 240 + 160 * breeze)
        needles(0.083 * (1 - span) * (1 - breeze), 1030 + 740 * breeze)
        // The wheel is stationary. It can be heard again across the valley
        // as the road doubles back, now on the opposite side of the car.
        let water = 0
        if (s > 2220 && s < 3100) {
          const mill = root.Pass.path(2510, 0, 20)
          const car = root.Pass.path(s, p.lane, p.x)
          const x = mill.x - car.x,
            z = mill.z - car.z
          const d = Math.hypot(x, mill.y - car.y, z)
          set(wheel.pan, clamp((x * cos(car.a) + z * sin(car.a)) / max(d, 8), -0.85, 0.85))
          water = clamp(min(s - 2220, 3100 - s) / 90) / (1 + (d / 48) ** 2)
        }
        torrent(water * (0.36 + 0.08 * sin(t * 3)), 420 + 283 * water)
        foam(water * (0.088 + 0.03 * sin(t * 4.45)), 1730 + 1770 * water)
        set(roll.playbackRate, max(0.04, speed / 40), 0.021)
        set(rumble.gain, span * pace * 0.12, 0.016)
        // Trigger the two axles separately by position, even when braking.
        // Never fire missed impacts on a replay cut, restart or resume.
        const delta = s - last
        if (delta > 0 && delta < 10 && speed > 2 && replay === area.replay) {
          if (last < 2478 && s >= 2478) strike(strain, wheel, 0.076)
          if (s >= 3118 && last < 3402) {
            for (const axle of [1.33, -1.33]) {
              const index = Math.floor((s + axle - 3120) / 14)
              const at = 3120 + index * 14 - axle
              if (index < 0 || index > 20 || last >= at) continue
              const amount = (axle > 0 ? 0.105 : 0.079) * (1 + grain[index]) * clamp(speed / 35)
              const delay = ((at - last) / delta) * min(0.055, t - time)
              strike(joint, deck, amount, 1 + grain[index + 39] * 0.27, delay)
            }
          }
        }
        last = s
        time = t
        replay = area.replay
      }
      function leave() {
        set(woods.gain, 0, 0.028)
        set(deck.gain, 0, 0.019)
        for (const layer of layers) layer.stop(c.currentTime + 0.21)
      }
      return { update, leave }
    }

    // The express and passing traffic are environmental sources. Pan each
    // against the player's local road frame, including the flyover height.
    let train, passing
    function wayside(rail) {
      const layers = []
      const level = fader(ambience, 1)
      const field = pan(level)
      const pressure = wash(field, 103, 0.74, 0.81, layers)
      const slipstream = wash(field, 780, 1.15, 0.02, layers)
      const wheel = rail ? wash(field, 360, 9, 1.81, layers) : null
      const flange = rail ? wash(field, 1910, 27, 0.39, layers) : null
      let prior
      // Short flange transients as the two trucks on each car sweep by.
      // The wheel position controls the event, even when overtaking slowly.
      function truckPass(offset, power, doppler, replay) {
        const delta = offset - prior?.offset
        if (abs(delta) > 0 && abs(delta) < 9 && replay === prior.replay) {
          const from = min(offset, prior.offset),
            to = max(offset, prior.offset)
          const startAt = max(0, Math.floor(from / 18))
          const endAt = min(5, Math.floor(to / 18))
          for (let i = startAt; i <= endAt; i++) {
            for (const axle of [3.35, 14.65]) {
              const point = i * 18 + axle
              if (point <= from || point > to) continue
              const at = c.currentTime
              const impact = envelope(field, 0.59 * power, 0.15, at, 0.007)
              const band = filter(impact, (694 + i * 27) * doppler, 1.38)
              band.frequency.exponentialRampToValueAtTime(185 * doppler, at + 0.094)
              const source = c.createBufferSource()
              source.buffer = noise
              source.connect(band)
              start(source, at, 0.5 + i * 0.22 + axle * 0.018, 0.15)
            }
          }
        }
        prior = { offset, replay }
      }
      function update(p, data) {
        const track = root.Pass
        const active =
          data && (rail || !(p.lane !== data.lane && track.divided(p.s) && track.divided(data.s)))
        if (!active) {
          set(level.gain, 0, 0.018)
          return
        }
        const at = track.path(p.s, p.lane, p.x)
        const offset = rail ? data.front - data.s : data.s - p.s
        // Distance to the nearest part of the consist. A driver level with
        // the last car can be more than a hundred metres from its nose.
        const source = rail
          ? track.rail(clamp(data.s, data.front - 108, data.front))
          : track.path(data.s, data.lane, data.x)
        const x = source.x - at.x,
          z = source.z - at.z
        const d = Math.hypot(x, z, source.y - at.y)
        const near = rail ? 22 : 6
        const side = clamp((x * cos(at.a) + z * sin(at.a)) / max(rail ? 7 : 3, d), -0.94, 0.94)
        const forward = x * sin(at.a) - z * cos(at.a)
        const closing = ((p.speed - data.speed) * forward) / max(1, d)
        const doppler = clamp(1 + closing / 340, 0.76, 1.25)
        set(field.pan, side, 0.023)
        const gap = rail ? max(-offset, offset - 108, 0) : abs(offset)
        const fade = clamp((near * 9 - gap) / (near * 3)) / (1 + (d / near) ** 2)
        set(level.gain, fade, 0.025)
        if (rail) {
          const rolling = clamp(data.speed / 53)
          // Stand beside each two-axle truck as it goes by. The deck blocks
          // most of the upper frequencies from reaching the street below.
          const under = clamp((source.y - at.y - 2) / 9)
          const span = clamp(offset, 0, 108) % 18
          const axle = Math.min(abs(span - 3.35), abs(span - 14.65))
          const pulse = 0.65 + 0.35 * exp(-0.44 * axle * axle)
          const nose = 1 / (1 + (min(abs(offset), abs(offset - 108)) / 14) ** 2)
          const corner = clamp(abs(source.k) * 155)
          const high = rolling * (1 - 0.86 * under)
          pressure(rolling * (1.1 * pulse + 0.35 * nose), doppler * (56 + 58 * rolling))
          slipstream(high * (0.21 + 0.28 * nose), doppler * (615 + 345 * nose))
          wheel(high * 0.5 * pulse, doppler * (234 + 238 * rolling))
          flange(high * (0.016 + 0.25 * corner), doppler * (1680 + 490 * corner))
          truckPass(offset, high * clamp(abs(p.speed - data.speed) / 14), doppler, data.replay)
        } else {
          const relative = clamp(abs(p.speed - data.speed) / 32)
          pressure(0.69 * relative, doppler * (150 + 45 * relative))
          slipstream(0.39 * relative, doppler * (610 + 465 * relative))
        }
      }
      function leave() {
        set(level.gain, 0, 0.02)
        for (const layer of layers) layer.stop(c.currentTime + 0.19)
      }
      return { update, leave }
    }
    // Water beyond the gantry. Wind carries a filtered wash and little splashes
    // in opposite directions. These voices are routed through Ambience.
    const swell = wash(pan(ambience, -0.59), 185, 0.61, 0.23)
    const breakwater = wash(pan(ambience, 0.55), 1730, 1.9, 0.97)
    let hornBuffer
    // A single, air-driven ship horn. It catches as the valve opens, settles
    // under pressure and rattles on release. Bake just once per audio session.
    let hornAt = -3
    function shipHorn(distant) {
      hornAt = c.currentTime
      if (!hornBuffer) {
        const previousSeed = seed
        seed = 13013
        hornBuffer = c.createBuffer(1, Math.round(rate * 1.14), rate)
        const data = hornBuffer.getChannelData(0)
        let phase = 0,
          breath = 0
        for (let i = 0; i < data.length; i++) {
          const t = i / rate
          const pressure = (1 - exp(-32 * t)) * clamp((0.86 - t) * 8)
          const tail = exp(-max(0, t - 0.81) * 13)
          phase +=
            ((2 * PI) / rate) *
            (89.1 + 7.42 * pressure + 0.37 * sin(t * 19) + 0.45 * (random() - 0.5))
          breath = 0.76 * breath + 0.24 * (random() - 0.5)
          const bell =
            0.47 * sin(phase) +
            0.46 * sin(phase * 2 + 0.1) +
            0.38 * sin(phase * 3) +
            0.135 * sin(phase * 4.015) +
            0.09 * sin(phase * 6.072)
          data[i] =
            (1 - exp(-t * 48)) * tail * (0.82 * pressure + 0.18) * Math.tanh(bell + 0.38 * breath)
        }
        seed = previousSeed
      }
      for (const [side, delay, level] of [
        [-0.57, 0, 0.211],
        [0.72, 0.197, 0.087],
        [-0.29, 0.41, 0.041],
      ]) {
        const blast = c.createBufferSource()
        blast.buffer = hornBuffer
        blast.connect(fader(pan(ambience, side), level * (distant ? 0.89 : 1)))
        start(blast, c.currentTime + delay)
      }
    }
    let lastClock,
      lastStation,
      pierPlayed = false
    function port(p, harbor, race, grid, speed, pace, tunnel, prior) {
      const section = race || grid ? harbor?.section : null
      const clock = harbor?.time ?? p.time
      const dock = section === 'pier' || section === 'quay'
      const yard = section === 'yard'
      const wet =
        section && section !== 'tunnel'
          ? (1 - 0.86 * tunnel) * (dock ? 0.91 : yard ? 0.55 : 0.74)
          : 0
      const time = c.currentTime
      swell(
        wet * (0.34 + 0.115 * sin(time * 1.83) + 0.071 * sin(time * 3.02)),
        197 + 37 * sin(time * 2.26)
      )
      breakwater(
        wet * (0.023 + 0.077 * Math.pow(0.5 + 0.5 * sin(time * 2.11), 3)),
        1470 + 327 * sin(time * 3.3)
      )
      if (grid) pierPlayed = false
      const live = harbor && race && !harbor.replay
      if (live) {
        const launch = prior === 'countdown' && clock < 0.4
        const atPier =
          !pierPlayed &&
          prior === 'driving' &&
          lastClock < harbor.target &&
          clock >= harbor.target &&
          clock - lastClock < 0.5
        if (atPier) pierPlayed = true
        if (launch || atPier) shipHorn(!launch)
      }
      if (
        harbor &&
        race &&
        prior === 'driving' &&
        speed > 5 &&
        p.s > lastStation &&
        p.s - lastStation < 10
      ) {
        const pitch = section === 'pier' ? 18.75 : section === 'quay' ? 30 : yard ? 43 : 0
        if (pitch && Math.floor(p.s / pitch) !== Math.floor(lastStation / pitch)) {
          const power = (section === 'pier' ? 0.44 : 0.31) * (0.4 + 0.6 * pace)
          const rear = 2.66 / speed
          for (const delta of [0, rear]) {
            rush(276, 76, power, 0.148, 0.003, delta ? 0.15 : -0.12, 1.14, delta)
            rush(1840, 540, power * 0.21, 0.108, 0.003, 0, 1.2, delta)
          }
        }
      }
      lastClock = live ? clock : undefined
      lastStation = harbor && race ? p.s : undefined
      const echo = section === 'tunnel' ? 1 : tunnel
      const amount = yard ? 0.244 : dock ? 0.132 : section ? 0.067 : 0
      set(walls.gain, race || grid ? amount + (1 - amount) * echo * 0.47 : 0, 0.097)
      set(tunnelIn.frequency, 2200 + echo * 630 + (dock ? 1420 : 0), 0.08)
    }
    function envelope(dest, level, duration, at, attack) {
      const node = fader(dest)
      node.gain.setValueAtTime(0, at)
      node.gain.linearRampToValueAtTime(level, at + attack)
      node.gain.exponentialRampToValueAtTime(0.00001, at + duration)
      return node
    }
    function rush(from, to, level, length, attack = 0.006, side = 0, q = 0.72, delay = 0) {
      const at = c.currentTime + delay
      const band = filter(envelope(pan(road, side), level, length, at, attack), from, q)
      band.frequency.setValueAtTime(from, at)
      band.frequency.exponentialRampToValueAtTime(to, at + length * 0.55)
      const src = c.createBufferSource()
      src.buffer = noise
      src.connect(band)
      start(src, at, random(), length)
    }
    function note(from, to, level, length, delay = 0) {
      const at = c.currentTime + delay
      const o = c.createOscillator()
      o.frequency.setValueAtTime(from, at)
      o.frequency.exponentialRampToValueAtTime(to, at + length * 0.4)
      o.connect(envelope(road, level, length, at, 0.006))
      voices.add(o)
      o.onended = () => voices.delete(o)
      o.start(at)
      o.stop(at + length)
    }

    let disposed = false,
      lastMode = '',
      shiftAt = -1,
      gearNow = 1,
      lastBoost = 0,
      lastHits = 0
    function play(event) {
      if (disposed) return
      switch (event) {
        case 'tick':
        case 'go': {
          const go = event === 'go'
          const hz = go ? 990 : 660
          rush(3100, 1420, 0.208, 0.085)
          note(hz * 1.018, hz, go ? 0.138 : 0.101, go ? 0.92 : 0.36)
          note(hz * 2.02, hz * 2, 0.036, 0.16)
          if (go) note(494, 494, 0.064, 0.45, 0.024)
          break
        }
        case 'ready':
          note(1100, 1100, 0.077, 0.21)
          note(1470, 1470, 0.069, 0.33, 0.055)
          break
        case 'win':
        case 'finish':
          rush(430, 4550, 0.3, 0.92, 0.105)
          if (event === 'win') {
            note(495, 495, 0.082, 0.6)
            note(660, 660, 0.077, 0.7, 0.094)
            note(990, 990, 0.07, 0.97, 0.188)
          } else note(660, 495, 0.066, 0.56)
      }
    }
    let priorLoad = 0,
      priorRPM = 940,
      blip = 0,
      revAt = -20,
      revHeld = false,
      releaseAt = -1
    function update({
      mode,
      player: p,
      rival: r,
      throttle,
      brake,
      tunnel = 0,
      gear = 1,
      carId = 'tr33z',
      rivalId = 'vesper',
      rpm,
      tune,
      harbor,
      blackpine,
      coast,
      express,
      commuter,
      garageRev = false,
    }) {
      if (disposed || !p) return
      const id = Object.hasOwn(profiles, carId) ? carId : 'tr33z'
      const spec = profiles[id],
        hot = !!(tune || p.tune)?.gears,
        boostStage = (tune || p.tune)?.boostStage || 0,
        turboGain = spec.electric ? 0 : spec.turbo + boostStage * 0.13
      const t = c.currentTime
      const race = mode === 'driving'
      const grid = mode === 'countdown'
      const changing = mode !== lastMode || model !== id
      const boost = race && p.boost > 0
      const drift = race ? p.drift || 0 : 0
      const speed = race ? p.speed || 0 : 0
      const pace = clamp(speed / 64)
      const rev = mode === 'garage' && garageRev
      if (rev && (!revHeld || changing)) revAt = t
      revHeld = rev
      const load = rev || ((race || grid) && throttle && !brake) ? 1 : 0
      selectMotor(id)
      port(p, harbor, race, grid, speed, pace, tunnel, lastMode)
      if (express && race) {
        train ??= wayside(true)
        train.update(p, express)
      } else if (train) {
        train.leave()
        train = null
      }
      if (commuter && race) passing ??= wayside(false)
      if (passing && race) passing.update(p, commuter)
      else if (passing) {
        passing.leave()
        passing = null
      }
      if (blackpine && (race || grid)) {
        forest ??= blackpineSound()
        forest.update(p, blackpine, speed, pace, brake, tune || p.tune)
      } else if (forest) {
        forest.leave()
        forest = null
      }
      if (changing) {
        gearNow = gear
        shiftAt = -1
        blip = 0
      }
      if (race && !changing) {
        if (!spec.electric && gear !== gearNow && t - shiftAt > 0.158) {
          const up = gear > gearNow
          gearNow = gear
          shiftAt = t
          blip = up ? 0 : 610
          // A close-ratio dog box strikes more sharply and interrupts torque briefly.
          rush(hot ? 614 : 395, 120, hot ? 0.47 : 0.36, hot ? 0.129 : 0.186)
          if (hot) rush(2130, 542, 0.254, 0.115, 0.003, 0.05, 1.34, 0.035)
          if (up && load) {
            rush(3960, 710, 0.061 + turboGain * 0.143, 0.536, 0.021)
            if (id === 'hammer' || id === 'comet')
              rush(256, 98, 0.39, 0.18, 0.005, -0.1, 0.78, 0.058)
          }
        }
        if (boost && p.boost > lastBoost + 0.12) {
          note(137, 53, 0.129, 0.47)
          rush(3700, 285, 0.46, 1.17, 0.023)
          rush(650, 5900, 0.404, 1.09, 0.16)
        }
        if (p.impacts > lastHits) {
          const side = Math.sign(p.x) * 0.66
          note(119, 45, 0.125, 0.24)
          rush(520, 160, 0.54, 0.4, 0.004, side)
          rush(5200, 1230, 0.29, 0.51, 0.01, side, 1.8)
        }
      }
      if (
        !changing &&
        !spec.electric &&
        priorLoad &&
        !load &&
        priorRPM > 2500 &&
        t - releaseAt > 0.29
      ) {
        releaseAt = t
        rush(4110, 474, 0.058 + turboGain * 0.221, 0.642, 0.017, 0.26, 1.22)
        // Small, irregular combustion discharges on the overrun.
        const count = id === 'hammer' ? 4 : id === 'comet' ? 3 : id === 'solstice' ? 1 : 2
        for (let j = 0; j < count; j++) {
          const delay = 0.043 + j * 0.093 + 0.043 * random()
          rush(354, 96, (0.28 + 0.21 * random()) / (1 + j * 0.29), 0.19, 0.004, -0.23, 1.12, delay)
          rush(3300, 870, 0.105, 0.117, 0.003, 0.17, 1.42, delay)
        }
      }
      lastMode = mode
      lastBoost = p.boost || 0
      lastHits = p.impacts || 0
      const revSpan = t - revAt
      const idle = spec.idle ? spec.idle + (id === 'hammer' ? 46 : 18) * sin(6 * t) : 0
      const cut = spec.electric ? 0 : clamp(1 - (t - shiftAt) / (spec.cut * (hot ? 0.65 : 1)))
      const fallback =
        gearNow === 1
          ? 940 + speed * 310
          : 2680 + (gearNow - 2) * 214 + (speed - 10 * (gearNow - 1)) * (168 - gearNow * 9)
      const shaftRPM = race
        ? rpm || p.rpm || fallback
        : rev
          ? idle + 5030 * (1 - exp(-5 * revSpan)) + 190 * sin(12 * revSpan)
          : grid && load
            ? 2640 + 547 * sin(8 * t)
            : idle
      const engineRPM = clamp(
        shaftRPM + (race ? load * 110 + drift * 204 + blip * cut : 0) + 25 * sin(19 * t),
        0,
        9500
      )
      const spin = clamp(engineRPM / 6800)
      const power =
        race || rev
          ? 0.082 + load * 0.114 + spin * 0.064 + drift * 0.017 + (boost ? 0.031 : 0)
          : grid
            ? 0.083 + load * 0.074
            : 0.043
      const clearHorn = harbor && t - hornAt < 1.2 ? 1 - 0.24 * clamp((1.2 - t + hornAt) / 0.35) : 1
      const cruise = race && !boost && !drift ? 1 - 0.17 * clamp((speed - 39) / 14) : 1
      const depth =
        clearHorn *
        cruise *
        spec.level *
        power *
        (1 - 0.81 * cut) *
        (spec.electric ? (rev ? 1 : 0.13 + 0.87 * pace) : 1)
      const playback = spec.electric
        ? race
          ? 0.246 + speed * 0.042
          : 0.2 + engineRPM * 0.000418
        : engineRPM / 3000
      set(
        shaft.src.playbackRate,
        playback,
        !load && !race ? 0.174 : id === 'solstice' || hot ? 0.023 : 0.041
      )
      // Let the free-rev wind back down with the crank instead of cutting it off.
      set(throttleGain.gain, depth, mode === 'garage' && !rev && revSpan < 1.8 ? 0.154 : 0.021)
      set(
        shell.frequency,
        486 +
          spin * (hot ? 1302 : 979) +
          load * (id === 'solstice' ? 1963 : id === 'hammer' ? 410 : 1036) +
          drift * 227,
        0.034
      )
      priorLoad = load
      priorRPM = engineRPM
      const cabin = mode === 'garage'
      const sunrise = coast ? clamp((p.s - root.Pass.tunnelEnd + 48) / 60) : 0
      set(patter.gain, (race ? 0.043 : 0.066) * (1 - 0.85 * tunnel) * (1 - sunrise), 0.12)
      const breathing = (spec.airbox || 450) * (0.72 + spin * 0.81)
      set(airbox.frequency, breathing, 0.031)
      set(
        intakeGain.gain,
        spec.electric ? 0 : load * (0.09 + spin * 0.3 + (boost ? 0.11 : 0)) * (1 - cut),
        0.035
      )
      induction(spec.electric ? 0 : (0.025 + spin * 0.127) * load, breathing)
      clutch(
        (0.011 + load * 0.071 + drift * 0.013) * (id === 'hammer' ? 1.8 : spec.electric ? 0.27 : 1),
        113 + spin * 202
      )
      // Regeneration excites the reduction gear on lift. An EV does not
      // follow the virtual combustion gearbox through its six shifts.
      if (spec.electric) {
        mesh((brake ? 0.22 : load ? 0.123 : 0.065) * pace, 540 + 1920 * pace)
      } else mesh((hot ? 0.166 : 0.028) * load * spin, 745 + 1510 * spin)
      turboAir(
        0.14 * turboGain * spin * load * (boost ? 1.29 : 1),
        1150 + 2610 * spin,
        load ? spec.spool : 0.041
      )
      air(
        (cabin ? 0.054 : 0.082) + pace * 0.17 + (boost ? 0.168 : 0) + sunrise * 0.052,
        310 + 615 * pace + 130 * sunrise
      )
      spray(
        (0.028 + pace * 0.056) * (1 - 0.4 * tunnel) * (1 - sunrise * 0.71) + drift * 0.074,
        2420 + 1400 * pace
      )
      const scrub = race ? clamp(p.scrub || 0) : 0
      const slip = max(drift, brake && race ? pace * 0.54 : 0, scrub * 0.84)
      set(skidPan.pan, clamp(-(p.steer || 0) * 0.38, -0.5, 0.5))
      rubber(0.82 * slip, 735 + abs(p.slide || 0) * 14 + pace * 232 + 23 * sin(t * 45))
      skid(0.19 * slip + 0.093 * scrub, 1260 + pace * 761 - scrub * 970)
      // Opposite routes can share a course marker but be 150 metres apart.
      let distance = 1e3,
        side = 0,
        doppler = 1
      if ((race || grid) && r && abs(p.s - r.s) < 100) {
        const a = root.Pass.path(p.s, p.lane, p.x)
        const b = root.Pass.path(r.s, r.lane, r.x)
        const x = b.x - a.x,
          z = b.z - a.z
        distance = Math.hypot(x, z, b.y - a.y)
        side = clamp((x * cos(a.a) + z * sin(a.a)) / max(6, distance), -0.91, 0.91)
        doppler =
          1 + clamp(((p.speed - r.speed) * (r.s - p.s)) / max(4, distance) / 340, -0.16, 0.16)
      }
      set(otherSide.pan, side)
      if (distance >= 100) {
        set(other.gain, 0)
      } else {
        const rival = Object.hasOwn(profiles, rivalId) ? rivalId : 'vesper'
        if (neighbor?.id !== rival) neighbor = crossfade(neighbor, rival, outside, 0.32)
        const voice = profiles[rival]
        const rate = voice.electric
          ? 0.246 + (r.speed || 0) * 0.042
          : (r.rpm || voice.idle + min(4400, (r.speed || 0) * 69)) / 3000
        set(neighbor.src.playbackRate, doppler * rate)
        set(
          outside.frequency,
          (voice.electric ? 2150 : 820 + voice.pipe * 2) / (1 + distance * 0.013)
        )
        const gain = ((0.051 + pace * 0.112) * voice.level) / (1 + (distance / 13) ** 2)
        set(other.gain, voice.electric ? gain * clamp((r.speed || 0) / 30) : gain)
      }
    }
    function dispose() {
      if (disposed) return
      disposed = true
      for (const voice of voices) {
        voice.stop()
        voice.disconnect()
      }
      voices.clear()
      motors.clear()
      for (const d of delays) d.disconnect()
      road.disconnect()
      ambience.disconnect()
      walls.disconnect()
    }
    return { update, play, dispose }
  }
})(window)
