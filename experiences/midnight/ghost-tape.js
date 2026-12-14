// Version the inputs and the stock physics together. Time Trial files and
// live rooms share a control alphabet. Only Time Trial uses file import.
;(function (root) {
  'use strict'
  const kind = 'midnight/time-trial'
  // Blackpine's wet-road handling changed in On the Limit. A time trial
  // stores controls, so playing an old tape on the new road would give
  // a different line and finish. Keep the four unchanged roads compatible.
  const version = (track) => (track === 1 ? 2 : 1)
  // Local ghosts predate input files and have their own storage history.
  // Route takes priority here so Blackpine's grid/traffic runs move too.
  const recordVersion = ({ track, grid, traffic }) =>
    track === 1 ? 6 : track === 3 || grid || traffic ? 5 : 3
  const maxTicks = 120 * 240
  function checkCar(track, id) {
    if (
      !Number.isInteger(track) ||
      track < 0 ||
      track >= root.Club.tracks.length ||
      typeof id !== 'string' ||
      !root.Club.getCar(id)
    ) {
      throw new Error('Unknown time trial course or car')
    }
  }
  // Three steering states and three independent buttons make 24 possible
  // inputs per tick. ASCII A–X requires no JSON escaping or decompression.
  function encode({ steering = 0, throttle = false, brake = false, drift = false }) {
    if (
      !Number.isInteger(steering) ||
      Math.abs(steering) > 1 ||
      typeof throttle !== 'boolean' ||
      typeof brake !== 'boolean' ||
      typeof drift !== 'boolean'
    )
      throw new Error('Invalid time trial controls')
    const buttons = +throttle | (+brake << 1) | (+drift << 2)
    return String.fromCharCode(65 + steering + 1 + 3 * buttons)
  }
  function decode(code) {
    const buttons = Math.floor(code / 3)
    return {
      steering: (code % 3) - 1,
      throttle: !!(buttons & 1),
      brake: !!(buttons & 2),
      drift: !!(buttons & 4),
    }
  }
  function record(track, id) {
    checkCar(track, id)
    let inputs = ''
    return {
      push(input) {
        if (inputs === null) return
        inputs = inputs.length < maxTicks ? inputs + encode(input) : null
      },
      finish() {
        return inputs ? { kind, version: version(track), track, id, inputs } : null
      },
    }
  }
  function read(data) {
    if (
      !data ||
      typeof data !== 'object' ||
      Array.isArray(data) ||
      Object.keys(data).length !== 5 ||
      !['kind', 'version', 'track', 'id', 'inputs'].every((key) => Object.hasOwn(data, key)) ||
      data.kind !== kind
    )
      throw new Error('Unsupported time trial file')
    const { track, id, inputs } = data
    checkCar(track, id)
    if (data.version !== version(track)) {
      const error = new Error('Unsupported time trial version')
      if (track === 1 && data.version === 1) error.code = 'OLD_BLACKPINE'
      throw error
    }
    if (
      typeof inputs !== 'string' ||
      !inputs.length ||
      inputs.length > maxTicks ||
      /[^A-X]/.test(inputs) ||
      !decode(inputs.charCodeAt(0) - 65).throttle
    )
      throw new Error('Invalid time trial inputs')

    const pass = root.Pass,
      previous = pass.track
    try {
      pass.selectTrack(track)
      const p = pass.spawn(),
        lap = []
      p.tune = root.Club.spec(id).tune
      for (let i = 0; i < inputs.length; i++) {
        if (p.done) throw new Error('Extra inputs after the finish')
        // The live ghost samples immediately before every sixth physics step.
        if (i % 6 === 0)
          lap.push([
            +p.s.toFixed(2),
            +p.x.toFixed(3),
            p.lane,
            +p.slide.toFixed(2),
            +p.speed.toFixed(2),
          ])
        pass.step(p, decode(inputs.charCodeAt(i) - 65))
      }
      if (!p.done || p.s !== pass.finish || !Number.isFinite(p.time))
        throw new Error('Incomplete time trial')
      return { lap, time: p.time, track, id }
    } finally {
      pass.selectTrack(previous)
    }
  }
  root.GhostTape = { record, read, maxTicks, encode, decode, version, recordVersion }
})(typeof window === 'undefined' ? globalThis : window)
