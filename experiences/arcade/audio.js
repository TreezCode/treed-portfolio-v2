// Shared opt-in Web Audio mixer. Music follows the current scene, effects are live events only.
;(function (root) {
  'use strict'
  if (!root) return
  root.createArcadeSound = function ({
    tracks,
    makeEffects,
    report,
    onChange,
    onPlayback,
    wind = true,
    effectsTrim = 1.58,
    ambienceTrim = 1,
  }) {
    const defaults = { music: 72, effects: 84, ambience: 53 }
    const levels = { ...defaults }
    const key = 'treehouse:mix:v1'
    try {
      const saved = JSON.parse(localStorage.getItem(key))
      for (const name in levels) {
        const n = saved?.[name]
        if (Number.isInteger(n) && n >= 0 && n <= 100) levels[name] = n
      }
    } catch {
      /* The mix can live in memory. */
    }
    let context, master, buses, foley, playing, air, tone, suspending, analyser
    let musicPaused = false,
      bookmark = null
    let active = false,
      paused = false,
      scene = '',
      current = '',
      musicTrim = 1,
      musicGain = 1,
      filtered = false,
      epoch = 0
    const cache = new Map()
    const pending = new Map()
    const gain = (node, n, tau = 0.025) => {
      const t = context.currentTime
      node.gain.cancelScheduledValues(t)
      node.gain.setTargetAtTime(n, t, tau)
    }
    const live = () => active && !paused && !document.hidden
    function volume() {
      if (!master) return
      for (const name in levels) {
        const trim =
          name === 'effects' ? effectsTrim : name === 'music' ? musicTrim * musicGain : ambienceTrim
        gain(
          buses[name],
          Math.pow(levels[name] / 100, 1.55) * trim,
          name === 'music' ? 0.11 : 0.025
        )
      }
      tone.frequency.setTargetAtTime(
        filtered ? 1900 : Math.min(19700, context.sampleRate * 0.47),
        context.currentTime,
        0.24
      )
      gain(master, live() ? 0.83 : 0)
    }
    function setLevel(name, value) {
      if (!Object.hasOwn(levels, name)) return
      const n = Number(value)
      if (!Number.isFinite(n)) return
      levels[name] = Math.min(100, Math.max(0, Math.round(n)))
      try {
        localStorage.setItem(key, JSON.stringify(levels))
      } catch {
        /* optional */
      }
      volume()
      if (name === 'music' && levels.music && !playing) syncScore()
    }
    // An independent stereo air bed, filtered by area. No repeated sample or pitch cue.
    function breeze() {
      const c = context
      const wind = c.createBuffer(2, c.sampleRate * 5, c.sampleRate)
      let seed = 0x4c17b
      for (let i = 0; i < 2; i++) {
        const data = wind.getChannelData(i)
        for (let j = 0; j < data.length; j++) {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
          data[j] = seed / 2147483648 - 1
        }
      }
      const source = c.createBufferSource(),
        filter = c.createBiquadFilter(),
        amp = c.createGain()
      source.buffer = wind
      source.loop = true
      filter.type = 'bandpass'
      filter.frequency.value = 490
      filter.Q.value = 0.58
      const sway = c.createOscillator(),
        depth = c.createGain()
      sway.frequency.value = 0.129
      depth.gain.value = 105
      sway.connect(depth).connect(filter.frequency)
      source.connect(filter).connect(amp).connect(buses.ambience)
      amp.gain.value = 0
      source.start()
      sway.start()
      return (place) => {
        const [freq, level] = {
          flight: [840, 0.078],
          crown: [590, 0.055],
          grotto: [245, 0.045],
          orchard: [510, 0.033],
          race: [490, 0.039],
        }[place] || [410, 0.02]
        filter.frequency.setTargetAtTime(freq, c.currentTime, 0.45)
        gain(amp, level, 0.37)
      }
    }
    function init() {
      const Ctor = root.AudioContext || root.webkitAudioContext
      context = new Ctor()
      master = context.createGain()
      master.gain.value = 0
      master.connect(context.destination)
      tone = context.createBiquadFilter()
      tone.type = 'lowpass'
      tone.frequency.value = filtered ? 1900 : Math.min(19700, context.sampleRate * 0.47)
      tone.Q.value = -3
      tone.connect(master)
      buses = {}
      for (const name in levels) {
        const node = context.createGain()
        node.gain.value = 0
        node.connect(name === 'music' ? tone : master)
        buses[name] = node
      }
      if (onPlayback) {
        analyser = context.createAnalyser()
        analyser.fftSize = 512
        analyser.smoothingTimeConstant = 0.72
        buses.music.connect(analyser)
      }
      air = wind ? breeze() : () => {}
    }
    function dropPending() {
      for (const entry of pending.values()) entry.abort.abort()
      pending.clear()
    }
    async function load(track) {
      if (cache.has(track)) return cache.get(track)
      if (pending.has(track)) return pending.get(track).task
      const c = context,
        abort = new AbortController(),
        url = tracks[track].url
      const task = (async () => {
        const timer = setTimeout(() => abort.abort(), 15000)
        try {
          let bytes
          if (url.startsWith('data:audio/mpeg;base64,')) {
            bytes = Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (ch) =>
              ch.charCodeAt(0)
            ).buffer
          } else {
            const response = await fetch(url, { signal: abort.signal, mode: 'same-origin' })
            if (!response.ok) throw Error('Music unavailable')
            bytes = await response.arrayBuffer()
          }
          if (!bytes.byteLength || bytes.byteLength > 8 * 1024 * 1024)
            throw Error('Invalid score file')
          const buffer = await c.decodeAudioData(bytes)
          if (!abort.signal.aborted && c === context) {
            if (cache.size >= 2) cache.delete(cache.keys().next().value)
            cache.set(track, buffer)
          }
          return buffer
        } finally {
          clearTimeout(timer)
          if (pending.get(track)?.abort === abort) pending.delete(track)
        }
      })()
      pending.set(track, { task, abort })
      return task
    }
    function retire(seconds = 0.55) {
      if (!playing) return
      const { source, amp } = playing
      if (seconds > 0) gain(amp, 0, seconds / 5)
      else amp.disconnect()
      source.stop(context.currentTime + seconds)
      playing = null
    }
    async function syncScore() {
      const id = ++epoch
      if (!live() || !context || context.state !== 'running') return
      const track = current
      if (musicPaused) {
        if (playing?.track === track) {
          bookmark = { track, offset: context.currentTime - playing.started }
        }
        retire(0.13)
        return
      }
      if (playing?.track === track || playing?.carryTo === track) {
        onPlayback?.(track, 'playing')
        return
      }
      if (!tracks[track] || !levels.music) {
        retire()
        return
      }
      if (playing && !cache.has(track) && !onPlayback) retire(0.38)
      onPlayback?.(track, 'loading')
      try {
        const buffer = await load(track)
        if (epoch !== id || !live() || context.state !== 'running') return
        retire(0.7)
        const source = context.createBufferSource(),
          amp = context.createGain()
        source.buffer = buffer
        source.loop = tracks[track].loop
        source.loopStart = tracks[track].loopStart || 0
        amp.gain.value = 0
        source.connect(amp).connect(buses.music)
        source.onended = () => {
          source.disconnect()
          amp.disconnect()
          if (playing?.source !== source) return
          const next = playing.carryTo
          playing = null
          onPlayback?.(track, 'ended')
          if (next && current === next) syncScore()
        }
        let offset = bookmark?.track === track ? bookmark.offset : 0
        if (offset >= buffer.duration)
          offset = source.loop
            ? source.loopStart +
              ((offset - source.loopStart) % (buffer.duration - source.loopStart))
            : 0
        bookmark = null
        source.start(0, offset)
        playing = { track, source, amp, started: context.currentTime - offset }
        onPlayback?.(track, 'playing')
        gain(amp, 1, track === 'flight' ? 0.065 : 0.105)
      } catch {
        if (id === epoch && live()) {
          retire()
          onPlayback?.(track, 'error')
          report('Music unavailable. Effects are still on.')
        }
      }
    }
    function silence() {
      ++epoch
      dropPending()
      if (!context) return
      volume()
      // Suspension preserves exact musical position on a normal pause.
      foley?.dispose()
      foley = null
      const pendingSuspend = context.suspend().catch(() => {})
      suspending = pendingSuspend
      pendingSuspend.then(() => {
        if (suspending === pendingSuspend) suspending = null
      })
    }
    async function resume(entrance) {
      const id = ++epoch
      try {
        if (!context) init()
        const c = context
        if (suspending) await suspending
        if (context !== c || id !== epoch || !live()) return
        if (c.state !== 'running') await c.resume()
        if (context !== c || id !== epoch || !live()) return
        if (c.state !== 'running') throw Error('Audio blocked')
        if (!foley) foley = makeEffects(c, buses.effects, buses.ambience)
        air(scene)
        volume()
        if (entrance) play(entrance, 0.8)
        syncScore()
      } catch {
        if (epoch === id) {
          dispose()
          report('Sound unavailable. You can keep playing.')
        }
      }
    }
    function dispose() {
      active = false
      ++epoch
      dropPending()
      cache.clear()
      bookmark = null
      if (context) {
        retire(0)
        foley?.dispose()
        master?.disconnect()
        context.close().catch(() => {})
      }
      context = master = buses = foley = air = tone = suspending = null
      analyser = null
      onChange(false)
    }
    function enable(value) {
      if (!value) {
        dispose()
        return
      }
      if (document.hidden || active) return
      active = true
      onChange(true)
      if (!paused) resume()
    }
    function setScene(place, track, options = {}) {
      const held = paused
      paused = !!options.paused
      musicTrim = options.musicTrim ?? 1
      filtered = !!options.filtered
      scene = place
      if (track !== current) bookmark = null
      musicPaused = !!options.musicPaused
      if (musicPaused || (options.retune && track !== current)) dropPending()
      current = track
      if (!active) return
      if (!live()) {
        silence()
        return
      }
      if (options.restart) retire(0.16)
      if (options.carry && playing && !playing.source.loop) playing.carryTo = track
      if (held || suspending || !context || context.state !== 'running') resume(options.entrance)
      else {
        volume()
        air(place)
        if (options.entrance) play(options.entrance, 0.8)
        syncScore()
      }
    }
    function play(kind, strength = 1) {
      if (live() && levels.effects && context?.state === 'running') foley?.play(kind, strength)
    }
    function prepare(track) {
      if (live() && !musicPaused && levels.music && tracks[track] && context?.state === 'running')
        load(track).catch(() => {})
    }
    const hide = () => {
      if (document.hidden) silence()
    }
    // A hidden title screen has no pause menu. Resume only on a fresh interaction.
    function recover() {
      if (
        live() &&
        context &&
        (suspending || context.state === 'suspended' || context.state === 'interrupted')
      )
        resume()
    }
    document.addEventListener('pointerdown', recover, { passive: true })
    document.addEventListener('keydown', recover)
    document.addEventListener('visibilitychange', hide)
    root.addEventListener('pagehide', dispose)
    return {
      destroy() {
        document.removeEventListener('pointerdown', recover)
        document.removeEventListener('keydown', recover)
        document.removeEventListener('visibilitychange', hide)
        root.removeEventListener('pagehide', dispose)
        dispose()
      },
      enable,
      duck(on) {
        if (on === musicGain < 1) return
        musicGain = on ? 0.58 : 1
        if (master)
          gain(
            buses.music,
            Math.pow(levels.music / 100, 1.55) * musicTrim * musicGain,
            on ? 0.045 : 0.16
          )
      },
      play,
      update(state) {
        if (live() && context?.state === 'running') foley?.update?.(state)
      },
      prepare,
      spectrum(bytes) {
        if (analyser && live() && playing) analyser.getByteFrequencyData(bytes)
        else bytes.fill(0)
      },
      setScene,
      setLevel,
      levels,
      get enabled() {
        return active
      },
    }
  }
})(typeof window === 'undefined' ? null : window)
