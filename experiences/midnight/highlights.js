// The replay lives for one run only. Four fixed-size shots, sampled from the
// simulation clock, preserve both cars' real movements even on a slow display.
;(function (root) {
  const { path, clamp, mix, finish } = root.Pass
  const fps = 30,
    seconds = 5,
    limit = fps * seconds
  const continuous = ['s', 'x', 'speed', 'slide', 'drift', 'steer', 'sway', 'tilt', 'boost', 'time']
  function interpolate(from, to, t) {
    const at = { ...from }
    for (const k of continuous) at[k] = mix(from[k], to[k], t)
    return Object.assign(at, root.Pass.sample(from, to, t))
  }
  function tape() {
    const distance =
      root.Pass.track === 4
        ? [0, root.Pass.tunnelEnd, 2770, finish]
        : root.Pass.track === 3
          ? [0, 1840, root.Lumen.gate - 110, finish]
          : root.Pass.track === 2
            ? [0, root.Pass.split + 23, root.Club.pierStation - 35, finish]
            : root.Pass.track === 1
              ? [0, root.Pass.pins[2].apex, root.PineRun.finish + 20, finish]
              : [0, 995, root.Pass.split + 23, finish]
    const shots = distance.map(() => [])
    let shot = 0,
      frame = 0
    // Capture the visible traffic timeline, including driver decisions,
    // rather than advancing AI a second time during a replay.
    function pose(v) {
      const { s, x, lane, speed, slide, drift, steer, sway, tilt, boost, time, brake, done } = v
      return { s, x, lane, speed, slide, drift, steer, sway, tilt, boost, time, brake, done }
    }
    function sample(p, r, throttle, brake, field) {
      const point = {
        p: { ...p },
        r: { ...r },
        throttle,
        brake,
        field: field ? { racers: field.racers.map(pose), cars: field.cars.map(pose) } : null,
      }
      if (shots[0].length < limit) shots[0].push(point)
      for (let i = 1; i < 4; i++) {
        const strip = shots[i]
        if (p.s >= distance[i] - 420 && p.s <= distance[i] && strip.length <= limit) {
          strip.push(point)
          // Leave the last two seconds of each approach on the reel.
          if (i === 3 || p.s < distance[i]) {
            const keep = i === 3 ? limit : 60
            if (strip.length > keep) strip.shift()
          }
        } else if (i !== 3 && p.s > distance[i] && strip.length < limit) strip.push(point)
      }
    }
    function play() {
      shot = 0
      frame = 0
    }
    function view(delta) {
      frame += delta * fps
      if (frame >= shots[shot].length) {
        frame -= shots[shot].length
        if (++shot === shots.length) return null
      }
      const strip = shots[shot],
        index = Math.floor(frame)
      const a = strip[index],
        b = strip[index + 1] || a
      if (!a) return null
      return {
        p: interpolate(a.p, b.p, frame - index),
        r: interpolate(a.r, b.r, frame - index),
        field: a.field && {
          racers: a.field.racers.map((v, i) => interpolate(v, b.field.racers[i], frame - index)),
          cars: a.field.cars.map((v, i) => interpolate(v, b.field.cars[i], frame - index)),
        },
        throttle: a.throttle,
        brake: a.brake,
        shot,
        phase: frame / strip.length,
      }
    }
    return { play, sample, view }
  }

  function direct(camera, p, shot, phase, portrait) {
    const at = path(p.s, p.lane, p.x)
    // Chase the launch from low on the centre line, drop toward the road in the
    // tunnel, rise above the fork, then lead the car through the finish.
    let ahead = -6.7,
      side = -2.1 * (1 - phase),
      height = 1.35 + phase * 0.89,
      fov = 53
    let look = 2.2,
      focus = 0.84
    const docks = root.Pass.track === 2
    if (root.Pass.track === 4 && shot === 1) {
      // Rise off the bumper through the last arch, leaving the horizon in view.
      ahead = -5.4 - 3 * phase
      height = 1.2 + phase * 1.68
      side = -0.8 + phase
      look = 5.6
      fov = 58
    } else if (root.Pass.track === 4 && shot === 2) {
      ahead = -8
      height = 2.4 + phase * 2.6
      side = 2.3
      look = 4.8
      fov = 63
    } else if (root.Pass.track === 3 && shot === 1) {
      ahead = -7.6
      side = p.lane ? 1.6 : -2.7
      height = p.lane ? 2.3 : 4.6
      fov = 66
      look = 5.6
    } else if (root.Pass.track === 3 && shot === 2) {
      ahead = -5.6
      side = 4.7
      height = 1.55
      look = 2.4
      fov = 71
    } else if (root.Pass.track === 1 && shot === 1) {
      ahead = -9.2
      side = -2.3
      height = 4.6 - phase * 1.85
      look = 6
      fov = 59
    } else if (root.Pass.track === 1 && shot === 2) {
      ahead = -6.3
      height = 1.35 + 0.8 * phase
      side = 1.4
      look = 5
      fov = 65
    } else if (docks && shot === 2) {
      ahead = -7.6
      height = 2.8
      side = 1.8
      look = 10
      fov = 66
    } else if (shot === 1 && !docks) {
      ahead = -4.85 - phase * 1.2
      height = 1.04 + phase * 0.63
      side = 1.18
      look = 4.5
      fov = 66
    } else if (shot === 2 || (docks && shot === 1)) {
      ahead = -10
      height = 3.6 + clamp((p.s - root.Pass.split - 25) / 80) * 8
      side = 0
      look = 2
      fov = 49
    } else if (shot === 3) {
      ahead = 8.9 - phase * 2.5
      side = -2.45 + 1.55 * phase
      height = 1.28 + (1 - phase) * 1.8
      look = 0
      fov = 40
    }
    const eye = root.Pass.look(p, ahead, 1, side)
    camera.position.set(eye.x, eye.y + height, eye.z)
    camera.fov = portrait ? Math.min(105, fov * 1.72) : fov
    camera.lookAt(
      at.x + Math.sin(at.a) * look,
      at.y + focus + look * at.pitch,
      at.z - Math.cos(at.a) * look
    )
  }
  root.MotorHighlights = { tape, direct }
})(typeof window === 'undefined' ? globalThis : window)
