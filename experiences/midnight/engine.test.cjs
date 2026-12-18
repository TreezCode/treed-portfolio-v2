// Run with node --test experiences/midnight/engine.test.cjs from the repo root.
// Chrome's offline audio context exercises native buffers, filters and the effects
// envelopes without starting any speakers or running the Three.js renderer.
;(async () => {
  const { test } = await import('node:test')
  const { default: assert } = await import('node:assert/strict')
  const { resolve } = await import('node:path')
  const { chromium } = await import('playwright')

  async function pageWithEngine(t) {
    const browser = await chromium.launch({ channel: 'chrome' })
    t.after(() => browser.close())
    const page = await browser.newPage()
    for (const file of ['drive.js', 'engine.js']) {
      await page.addScriptTag({ path: resolve(__dirname, file) })
    }
    return page
  }

  test('Sable Pass audio is stereo, has headroom and stops without a tail', async (t) => {
    const page = await pageWithEngine(t)
    const readings = await page.evaluate(async () => {
      const rate = 48000
      const c = new OfflineAudioContext(2, 12 * rate, rate)
      const motor = c.createGain()
      const water = c.createGain()
      motor.connect(c.destination)
      water.connect(c.destination)
      const e = window.createMidnightEngine(c, motor, water)
      const { spawn, step, ai, separate } = window.Pass
      const p = spawn(),
        r = spawn(true)
      const events = new Map([
        [0, 'tick'],
        [15, 'tick'],
        [30, 'go'],
        [195, 'ready'],
        [262, 'win'],
      ])
      let boost = false
      const draw = (frame) => {
        const mode = frame < 30 ? 'countdown' : frame < 262 ? 'driving' : 'finish'
        if (events.has(frame)) e.play(events.get(frame))
        if (mode === 'driving') {
          const steer = ai(p, 1.2, 1).steering
          const steering = Math.abs(steer) > 0.26 ? Math.sign(steer) : 0
          for (let k = 0; k < 4; k++) {
            step(p, { steering, throttle: true, drift: p.s > 130 && p.s < 160 })
            step(r, ai(r, 1, 0, p))
            separate(p, r)
          }
          if (p.boost > 0) boost = true
        }
        // Explicitly cover a wall scrape in a tunnel on a short drive.
        if (frame === 240) p.impacts++
        if (frame === 300) {
          e.dispose()
          e.dispose()
          e.play('go')
        }
        e.update({
          mode,
          player: p,
          rival: r,
          tunnel: frame > 220 && frame < 262 ? 1 : 0,
          throttle: true,
          gear: Math.min(6, 1 + Math.floor(p.speed / 10)),
        })
      }
      draw(0)
      let resumeAt = c.suspend(1 / 30)
      const rendering = c.startRendering()
      for (let i = 1; i <= 300; i++) {
        await resumeAt
        draw(i)
        if (i < 300) resumeAt = c.suspend((i + 1) / 30)
        await c.resume()
      }
      const samples = await rendering
      const l = samples.getChannelData(0),
        rgt = samples.getChannelData(1)
      let peak = 0,
        difference = 0,
        after = 0
      for (let i = 0; i < samples.length; i++) {
        const a = Math.max(Math.abs(l[i]), Math.abs(rgt[i]))
        peak = Math.max(a, peak)
        difference += Math.abs(l[i] - rgt[i])
        if (i > rate * 10.25) after = Math.max(after, a)
      }
      return { peak, boost, stereo: difference / samples.length, after }
    })
    assert.equal(readings.boost, true)
    assert.ok(readings.peak > 0.08 && readings.peak < 0.8, JSON.stringify(readings))
    assert.ok(readings.stereo > 0.005)
    assert.equal(readings.after, 0)
  })

  test('powertrains, workshop throttle and Harbor cues respond to race telemetry', async (t) => {
    const page = await pageWithEngine(t)
    const readings = await page.evaluate(async () => {
      const rate = 32000
      const p = window.Pass.spawn()
      let peak = 0
      // Render identical inputs on separate graphs and measure only the difference.
      // This catches, for example, a horn that sounds during the replay too.
      async function render(seconds, update, bus = 'both') {
        const c = new OfflineAudioContext(2, seconds * rate, rate)
        const motor = c.createGain(),
          water = c.createGain()
        // Default arcade mix before score and output filtering.
        motor.gain.value = bus === 'water' ? 0 : 0.83 * 1.29 * 0.84 ** 1.55
        water.gain.value = bus === 'motor' ? 0 : 0.83 * 2.25 * 0.53 ** 1.55
        motor.connect(c.destination)
        water.connect(c.destination)
        const engine = window.createMidnightEngine(c, motor, water)
        const frame = (i) => engine.update({ player: p, mode: 'driving', ...update(i / 30) })
        frame(0)
        let wait = c.suspend(1 / 30)
        const result = c.startRendering()
        for (let i = 1; i < seconds * 30; i++) {
          await wait
          frame(i)
          if (i + 1 < seconds * 30) wait = c.suspend((i + 1) / 30)
          await c.resume()
        }
        const buffer = await result
        engine.dispose()
        for (const channel of [0, 1]) {
          for (const sample of buffer.getChannelData(channel))
            peak = Math.max(peak, Math.abs(sample))
        }
        return buffer.getChannelData(0)
      }
      function delta(a, b, start, end) {
        let power = 0
        for (let i = Math.round(start * rate); i < Math.round(end * rate); i++)
          power += (a[i] - b[i]) ** 2
        return Math.sqrt(power / ((end - start) * rate))
      }
      function acceleration(carId, gears = false) {
        return render(2, (t) => ({
          carId,
          player: { ...p, speed: 8 + 14 * t, tune: { gears } },
          throttle: true,
          gear: t < 1 ? 2 : 3,
          rpm: t < 1 ? 2300 + 4040 * t : 4250 + (t - 1) * 1920,
        }))
      }
      const runs = []
      let closest = Infinity
      for (const id of [
        'tr33z',
        'kestrel',
        'hammer',
        'comet',
        'vesper',
        'specter',
        'solstice',
        'rookery',
        'tern',
        'relay',
        'meridian',
        'velt',
        'pax',
        'strata',
        'caldera',
        'kite',
      ]) {
        const samples = await acceleration(id)
        for (const prev of runs) closest = Math.min(closest, delta(samples, prev, 0.25, 0.95))
        runs.push(samples)
      }
      const upgraded = await acceleration('tr33z', true)
      const opponent = (rivalId, gap) =>
        render(
          1,
          () => ({
            rivalId,
            player: { ...p, speed: 38 },
            rival: { ...p, speed: 35, s: p.s + gap, x: 1, rpm: 4400 },
          }),
          'motor'
        )
      const near = delta(await opponent('hammer', 5), await opponent('specter', 5), 0.2, 0.93)
      const far = delta(await opponent('hammer', 155), await opponent('specter', 155), 0.2, 0.93)
      const garage = await render(2, (t) => ({
        mode: 'garage',
        carId: t < 1.4 ? 'hammer' : 'specter',
        garageRev: t >= 0.45 && t < 1.22,
      }))
      const idle = new Float32Array(garage.length)
      const trip = (replay) =>
        render(
          7,
          (t) => ({
            mode:
              t < 0.3
                ? 'countdown'
                : t < 0.7
                  ? 'garage'
                  : t < 1
                    ? 'countdown'
                    : t < 6
                      ? 'driving'
                      : 'finish',
            harbor: { section: 'open', target: 2.5, time: t < 1 ? 0 : t - 1, replay },
          }),
          'water'
        )
      const live = await trip(false)
      const replay = await trip(true)
      const dock = (moving, section) =>
        render(
          1,
          (t) => ({
            player: { ...p, speed: 33, s: moving ? 33 * t : 1 },
            harbor: { section, time: t, target: 30 },
          }),
          'motor'
        )
      const pier = await dock(true, 'pier'),
        still = await dock(false, 'pier')
      const tunnel = await dock(false, 'tunnel')
      return {
        peak,
        closest,
        near,
        far,
        shift: delta(runs[0], upgraded, 1, 1.18),
        rev: delta(garage, idle, 0.69, 1.22) / delta(garage, idle, 0.15, 0.4),
        early: delta(live, replay, 0, 0.98),
        launch: delta(live, replay, 1.15, 1.85),
        beforeTarget: delta(live, replay, 2.75, 3.45),
        target: delta(live, replay, 3.6, 4.25),
        tail: delta(live, replay, 5.3, 7),
        joint: delta(pier, still, 0.55, 0.8),
        beforeJoint: delta(pier, still, 0, 0.5),
        echo: delta(still, tunnel, 0.15, 0.5),
      }
    })
    const info = JSON.stringify(readings)
    assert.ok(readings.peak > 0.1 && readings.peak < 0.75, info)
    assert.ok(readings.closest > 0.01 && readings.shift > 0.005 && readings.rev > 2, info)
    assert.ok(readings.near > 0.005 && readings.far === 0, info)
    assert.ok(readings.launch > 0.025 && readings.target > 0.025, info)
    assert.ok(Math.max(readings.early, readings.beforeTarget, readings.tail) < 0.00001, info)
    assert.ok(
      readings.joint > 0.0005 && readings.beforeJoint < 0.00001 && readings.echo > 0.001,
      info
    )
  })
})()
