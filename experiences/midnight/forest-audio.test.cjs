;(async () => {
  const { test } = await import('node:test')
  const { default: assert } = await import('node:assert/strict')
  const { resolve } = await import('node:path')
  const { chromium } = await import('playwright')

  test('Blackpine warns before scrub, loads the outside wheel and distinguishes tires from pads', async (t) => {
    const browser = await chromium.launch({ channel: 'chrome' })
    t.after(() => browser.close())
    const page = await browser.newPage()
    for (const file of ['drive.js', 'club.js', 'engine.js']) {
      await page.addScriptTag({ path: resolve(__dirname, file) })
    }
    const readings = await page.evaluate(async () => {
      Pass.selectTrack(1)
      const rate = 32000
      const c = new OfflineAudioContext(8, 6 * rate, rate)
      const channels = c.createChannelMerger(8)
      channels.connect(c.destination)
      // Identical controls, engine, skid and throttle on four synchronized
      // stereo pairs. The last pair has the ordinary road mix for subtraction.
      const drivers = [[], ['grip'], ['brake'], []].map((parts, i) => {
        const bus = c.createGain()
        const split = c.createChannelSplitter(2)
        bus.connect(split)
        split.connect(channels, 0, i * 2)
        split.connect(channels, 1, i * 2 + 1)
        bus.gain.setValueAtTime(0, 5.5)
        const engine = createMidnightEngine(c, bus, c.createGain())
        const tune = Club.spec('comet', { parts }).tune
        return { engine, player: { ...Pass.spawn(), tune } }
      })
      const stage = (t) => {
        const s = t < 4 ? Pass.pins[2].apex : Pass.pins[3].apex
        const brake = t >= 2 && t < 3.5
        const drift = t >= 3.5 && t < 4 ? 0.86 : 0
        const speed = t >= 3 && t < 3.5 ? 0 : 38
        const scrub = t >= 1.5 && t < 2 ? 0.34 : 0
        const tireLoad =
          t < 0.5
            ? Pass.tireWarning - 0.01
            : t < 1
              ? (Pass.tireWarning + 1) / 2
              : t < 1.5
                ? 1
                : t < 2 || t >= 4
                  ? 1.35
                  : 0.38
        drivers.forEach(({ engine, player }, i) => {
          Object.assign(player, { s, speed, tireLoad, drift, scrub })
          const blackpine = i === 3 || (t >= 4.5 && t < 5.5) ? null : { s }
          engine.update({
            player,
            mode: 'driving',
            carId: 'comet',
            gear: 3,
            rpm: 4200,
            brake,
            blackpine,
          })
        })
      }
      stage(0)
      let wait = c.suspend(1 / 30)
      const result = c.startRendering()
      for (let i = 1; i < 180; i++) {
        await wait
        stage(i / 30)
        if (i < 179) wait = c.suspend((i + 1) / 30)
        await c.resume()
      }
      const buffer = await result
      for (const { engine } of drivers) engine.dispose()
      const delta = (start, a = 0, b = 6) => {
        const first = buffer.getChannelData(a)
        const other = buffer.getChannelData(b)
        let sum = 0
        for (let n = start * rate; n < (start + 0.18) * rate; n++) sum += (first[n] - other[n]) ** 2
        return Math.sqrt(sum / (0.18 * rate))
      }
      let peak = 0,
        muted = 0
      for (let k = 0; k < buffer.numberOfChannels; k++) {
        const data = buffer.getChannelData(k)
        for (let n = 0; n < data.length; n++) {
          peak = Math.max(peak, Math.abs(data[n]))
          if (n > rate * 5.55) muted = Math.max(muted, Math.abs(data[n]))
        }
      }
      return {
        peak,
        muted,
        quiet: delta(0.25),
        approach: delta(0.75),
        edge: delta(1.25),
        scrub: delta(1.75),
        inside: delta(1.25, 1, 7),
        reverse: delta(4.25, 1, 7),
        opposite: delta(4.25),
        sport: delta(1.25, 0, 2),
        padBeforeBrake: delta(1.25, 0, 4),
        stockBrake: delta(2.25),
        pads: delta(2.25, 0, 4),
        released: delta(2.25, 0, 2),
        stopped: delta(3.28),
        drift: delta(3.78),
        otherRoad: delta(5.25),
      }
    })
    t.diagnostic(JSON.stringify(readings))
    assert.ok(readings.peak < 0.8 && readings.muted === 0)
    assert.ok(readings.approach > 0.002 && readings.edge > 1.6 * readings.approach)
    assert.ok(readings.scrub > 1.4 * readings.edge)
    assert.ok(readings.edge > 1.35 * readings.inside && readings.reverse > 1.35 * readings.opposite)
    assert.ok(readings.sport > 0.002 && readings.pads > 0.004 && readings.stockBrake > 0.003)
    assert.ok(
      Math.max(
        readings.quiet,
        readings.padBeforeBrake,
        readings.released,
        readings.stopped,
        readings.drift,
        readings.otherRoad
      ) < 0.0001
    )
  })

  test('Blackpine places the mill on the right and plays the timber joints under the axles', async (t) => {
    const browser = await chromium.launch({ channel: 'chrome' })
    t.after(() => browser.close())
    const page = await browser.newPage()
    for (const file of ['drive.js', 'engine.js']) {
      await page.addScriptTag({ path: resolve(__dirname, file) })
    }
    const measures = await page.evaluate(async () => {
      Pass.selectTrack(1)
      const player = Pass.spawn()
      const rate = 32000
      // Two engines on the same clock. Subtracting their outputs isolates the
      // track-specific effects from the common vehicle, road and wind sounds.
      const c = new OfflineAudioContext(8, 8 * rate, rate)
      const channels = c.createChannelMerger(8)
      channels.connect(c.destination)
      const bus = (i) => {
        const gain = c.createGain()
        const split = c.createChannelSplitter(2)
        gain.connect(split)
        split.connect(channels, 0, i)
        split.connect(channels, 1, i + 1)
        return gain
      }
      const route = createMidnightEngine(c, bus(0), bus(2))
      const control = createMidnightEngine(c, bus(4), bus(6))
      function draw(t) {
        if (t >= 7) {
          route.dispose()
          control.dispose()
          return
        }
        const mode = t < 0.5 ? 'countdown' : 'driving'
        player.speed = t < 0.5 || t >= 4.5 ? 0 : 40
        player.s =
          t < 1
            ? 0
            : t < 3
              ? 2460 + (t - 1) * 40
              : t < 4.5
                ? 3108 + (t - 3) * 40
                : t < 5
                  ? 3168
                  : 3372
        const frame = { player, mode, throttle: true, gear: 3, rpm: 4800 }
        control.update(frame)
        route.update({ ...frame, blackpine: t < 6 ? { s: player.s, replay: t >= 5 } : null })
      }
      draw(0)
      let wait = c.suspend(1 / 30)
      const rendering = c.startRendering()
      for (let i = 1; i <= 210; i++) {
        await wait
        draw(i / 30)
        if (i < 210) wait = c.suspend((i + 1) / 30)
        await c.resume()
      }
      const buffer = await rendering
      function difference(channel, a, b) {
        const route = buffer.getChannelData(channel)
        const control = buffer.getChannelData(channel + 4)
        let power = 0
        for (let i = Math.round(a * rate); i < Math.round(b * rate); i++) {
          power += (route[i] - control[i]) ** 2
        }
        return Math.sqrt(power / ((b - a) * rate))
      }
      let peak = 0,
        after = 0
      for (const side of [0, 1]) {
        const effects = buffer.getChannelData(side)
        const ambience = buffer.getChannelData(side + 2)
        for (let i = 0; i < buffer.length; i++) {
          const mix = Math.abs(effects[i] + ambience[i])
          peak = Math.max(peak, mix)
          if (i >= 7.1 * rate) after = Math.max(after, mix)
        }
      }
      return {
        peak,
        after,
        canopy: difference(3, 0.1, 0.5),
        wheelLeft: difference(2, 2.1, 2.4),
        wheelRight: difference(3, 2.1, 2.4),
        approach: difference(0, 0, 3.25),
        front: difference(0, 3.28, 3.34),
        rear: difference(0, 3.36, 3.415),
        planks: difference(0, 3.47, 3.6),
        stopped: difference(0, 4.85, 5.8),
        leftTrack: difference(3, 6.45, 6.95),
      }
    })
    const msg = JSON.stringify(measures)
    assert.ok(measures.peak < 0.8 && measures.peak > 0.08 && measures.after === 0, msg)
    assert.ok(measures.canopy > 0.001 && measures.wheelRight > 1.5 * measures.wheelLeft, msg)
    assert.ok(measures.front > 0.007 && measures.rear > 0.006 && measures.planks > 0.001, msg)
    assert.ok(Math.max(measures.approach, measures.stopped, measures.leftTrack) < 0.00001, msg)
  })
})()
