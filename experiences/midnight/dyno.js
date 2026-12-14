// A repeatable comparison for the workshop. No driver profile or live car is used.
;(function (root) {
  'use strict'
  const runs = new Map()
  const hundred = 100 / 3.6

  // Find each upshift on a rising road-speed sweep. The last one can require
  // boost. Starting in the lower gear avoids measuring downshift hysteresis.
  function shifts(pass, tune) {
    const probe = { tune, gear: 1, time: 1, speed: tune.top }
    const last = pass.powertrain(probe).gear
    const markers = []
    for (; probe.gear < last; probe.gear++) {
      let low = 0,
        high = tune.top
      for (let i = 0; i < 32; i++) {
        probe.speed = (low + high) / 2
        if (pass.powertrain(probe).gear > probe.gear) high = probe.speed
        else low = probe.speed
      }
      markers.push(high * 3.6)
    }
    return markers
  }

  function testRun(pass, tune) {
    // Two independent standing tests on the Sable Pass start straight,
    // including its actual grade. No drift, boost, steering or traffic.
    const run = { ...pass.spawn(), tune }
    const stop = { ...pass.spawn(), tune, speed: hundred }
    let launch
    for (let i = 0; i < 10 / pass.dt && (!launch || stop.speed > 0); i++) {
      if (!launch) {
        const before = run.speed
        pass.step(run, { throttle: true })
        if (run.speed >= hundred) {
          // Interpolate the crossing between physics ticks.
          launch = run.time - (pass.dt * (run.speed - hundred)) / (run.speed - before)
        }
      }
      if (stop.speed > 0) pass.step(stop, { brake: true })
    }
    if (!launch || stop.speed > 0) throw Error('Incomplete Sable Pass calibration')
    return {
      launch, // seconds to 100 km/h
      stop: stop.s, // metres from 100 km/h
      // Grip threshold at the apex of The Needle, not a guaranteed exit speed.
      corner: pass.cornerSpeed({ s: 2990, lane: 0, tune }) * 3.6,
      cruise: tune.cruise * 3.6,
      boost: tune.top * 3.6,
      shifts: shifts(pass, tune),
    }
  }

  function measure({ tune, rating }) {
    // Paint, plate and driver slot never invalidate a physical comparison.
    const key = JSON.stringify(tune)
    if (!runs.has(key)) {
      const pass = root.Pass,
        track = pass.track
      try {
        pass.selectTrack(0)
        runs.set(key, testRun(pass, tune))
      } finally {
        pass.selectTrack(track)
      }
    }
    const result = runs.get(key)
    return { ...result, rating, shifts: [...result.shifts] }
  }
  root.Dyno = { measure }
})(typeof window === 'undefined' ? globalThis : window)
