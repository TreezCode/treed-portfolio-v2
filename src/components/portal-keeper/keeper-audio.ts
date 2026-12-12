import type { MixLevels as Levels } from '@/components/arcade/SoundControls'

export type KeeperChime = 'move' | 'wake' | 'enter' | 'visit'
export type KeeperCue = {
  room?: string
  piece?: number
  pan?: number
  linked?: boolean
  lit?: number[]
  newLight?: number[]
}

// Root, pedal and four voices in socket order. The last room answers
// the Observatory's suspended D minor in the parallel major.
const rooms: Record<string, number[]> = {
  observatory: [50, 57, 62, 69, 65, 76],
  glasshouse: [53, 60, 69, 65, 72, 79],
  tide: [45, 52, 60, 64, 67, 71],
  kiln: [48, 55, 64, 67, 69, 74],
  orrery: [43, 50, 62, 66, 69, 71],
  garden: [50, 57, 66, 69, 74, 76],
}

const rate = 24000
type Material = 'clasp' | 'porcelain' | 'glass' | 'breath'

// Strike a small family of resonators once at enable time. In each pair,
// the two vibrating axes disagree slightly, leaving a slow beat as the
// upper modes die away. A source can then retune the whole strike at once.
function makeSample(context: AudioContext, material: Material) {
  const breath = material === 'breath'
  const clasp = material === 'clasp'
  const soft = material === 'porcelain'
  const length = clasp ? 0.18 : soft ? 1.1 : breath ? 4.2 : 3.2
  const channels = breath || material === 'glass' ? 2 : 1
  const buffer = context.createBuffer(channels, Math.ceil(rate * length), rate)
  const data = buffer.getChannelData(0)
  function mode(hz: number, strength: number, decay: number, start = 0) {
    const angle = (2 * Math.PI * hz) / rate
    const damping = Math.exp(-1 / (rate * decay))
    const a = 2 * Math.cos(angle) * damping
    const b = damping * damping
    let last = 0,
      current = strength * Math.sin(angle)
    for (let i = Math.round(start * rate); i < data.length; i++) {
      data[i] += current
      const next = current * a - last * b
      last = current
      current = next
    }
  }

  // A catch, a tiny spring and the second impact of the stop.
  if (clasp) {
    mode(740, 0.45, 0.009)
    mode(2430, 0.28, 0.005)
    mode(410, 0.68, 0.024, 0.031)
    mode(1320, 0.31, 0.013, 0.031)
    mode(3180, 0.16, 0.01, 0.031)
    mode(1720, 0.11, 0.008, 0.044)
  } else if (breath) {
    // A rubbed rim and its octave below the struck notes.
    mode(146.83, 0.54, 1.1)
    mode(147.36, 0.29, 1.34)
    mode(293.28, 0.24, 1.16)
    mode(292.19, 0.16, 1.51)
    mode(439.62, 0.13, 0.93)
    mode(441.11, 0.11, 1.32)
    mode(734.1, 0.052, 0.76)
  } else {
    mode(293.66, 0.63, soft ? 0.17 : 0.64)
    mode(soft ? 296.41 : 294.49, 0.25, soft ? 0.13 : 0.78)
    mode(587.96, 0.15, soft ? 0.08 : 0.3)
    mode(soft ? 821 : 779, 0.21, soft ? 0.03 : 0.2)
    mode(soft ? 1339 : 1510, 0.12, soft ? 0.022 : 0.116)
    mode(2480, 0.055, soft ? 0.012 : 0.049)
  }

  // The felt attack becomes filtered air for the bowed voice.
  let seed = 1974
  let low = 0,
    high = 0
  const attack = rate * (breath ? 0.42 : clasp ? 0.0008 : soft ? 0.003 : 0.009)
  for (let i = 0; i < data.length; i++) {
    seed = Math.imul(16807, seed)
    const noise = seed / 2147483648
    low += 0.07 * (noise - low)
    high += 0.31 * (noise - high)
    const edge = Math.min(1, i / attack, (data.length - i) / (rate * 0.085))
    const touch = breath
      ? 0.23 * Math.exp(-i / (rate * 1.33))
      : clasp
        ? 0.7 * Math.exp(-i / 153) + 0.91 * Math.exp(-Math.abs(i - 744) / 90)
        : 0.18 * Math.exp(-i / 239)
    data[i] = (data[i] + (high - low) * touch) * edge * (breath ? edge : 1)
  }

  // Different reflection paths to each ear, with darker returns off the
  // back wall. Keep the close mechanical double click dry and local.
  for (let channel = channels - 1; !clasp && channel >= 0; channel--) {
    const ear = buffer.getChannelData(channel)
    if (channel) ear.set(data)
    const walls = channel ? [643, 1123, 1411, 2119, 3391] : [761, 1031, 1399, 2153, 3167]
    for (const delay of walls) {
      let wall = 0
      const damping = 0.29 - delay / 20000
      for (let i = delay; i < ear.length; i++) {
        wall += damping * (ear[i - delay] - wall)
        ear[i] += wall * (soft ? 0.104 : 0.204)
      }
    }
    for (let i = 1; i <= 1200; i++) ear[ear.length - i] *= i / 1200
  }
  return buffer
}

function makeBank(context: AudioContext) {
  return {
    clasp: makeSample(context, 'clasp'),
    porcelain: makeSample(context, 'porcelain'),
    glass: makeSample(context, 'glass'),
    breath: makeSample(context, 'breath'),
  }
}
type Voice = { source: AudioBufferSourceNode; gain: GainNode; pan: StereoPannerNode }

type AudioOptions = {
  createContext?: () => AudioContext
  isVisible?: () => boolean
  onUnavailable: () => void
}

function createContext() {
  const Audio =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Audio) throw new Error('Web Audio is unavailable')
  return new Audio()
}

/** Owns opt-in, short feedback sounds. Call play/enable directly from a user gesture. */
export class KeeperAudio {
  private context: AudioContext | null = null
  private enabled = false
  private attempt = 0
  private resumeTimer: ReturnType<typeof setTimeout> | undefined
  private voices = new Set<Voice>()
  private bank: ReturnType<typeof makeBank> | null = null
  private buses: Record<keyof Levels, GainNode> | null = null
  private levels: Levels = { music: 100, effects: 100, ambience: 100 }
  private options: AudioOptions

  constructor(options: AudioOptions) {
    this.options = options
  }

  setLevels(levels: Levels) {
    this.levels = levels
    if (this.buses && this.context) {
      for (const name of Object.keys(this.buses) as (keyof Levels)[]) {
        this.buses[name].gain.setTargetAtTime(levels[name] / 100, this.context.currentTime, 0.016)
      }
    }
  }

  setEnabled(enabled: boolean, room?: string) {
    this.enabled = enabled
    if (enabled) this.play('visit', { room })
    else this.release()
  }

  play(kind: KeeperChime, cue: KeeperCue = {}) {
    if (!this.enabled || !this.isVisible()) return
    this.clearResumeTimer()
    const attempt = ++this.attempt
    let context: AudioContext
    const current = () => this.enabled && this.attempt === attempt
    const unavailable = () => {
      if (!current()) return
      this.enabled = false
      this.release()
      this.options.onUnavailable()
    }
    try {
      if (!this.context || this.context.state === 'closed') {
        this.stopVoices()
        this.context = (this.options.createContext ?? createContext)()
      }
      context = this.context
      const ready = () => {
        if (!current() || this.context !== context) return
        this.clearResumeTimer()
        if (!this.isVisible()) return
        if (context.state !== 'running') return unavailable()
        this.chime(kind, context, cue)
      }
      if (context.state === 'running') {
        ready()
      } else {
        // Mobile browsers can require a fresh gesture after interruption. Do not
        // await anything before resume, or lock future taps behind this promise.
        this.stopVoices()
        this.resumeTimer = setTimeout(unavailable, 2000)
        void context.resume().then(ready).catch(unavailable)
      }
    } catch {
      unavailable()
    }
  }

  /** A hidden tab drops old notes; the next explicit action creates fresh audio. */
  quiet() {
    this.release()
  }

  dispose() {
    this.enabled = false
    this.release()
  }

  private isVisible() {
    return this.options.isVisible?.() ?? !document.hidden
  }

  private clearResumeTimer() {
    if (this.resumeTimer !== undefined) clearTimeout(this.resumeTimer)
    this.resumeTimer = undefined
  }

  private release() {
    ++this.attempt
    this.clearResumeTimer()
    const context = this.context
    this.context = null
    this.bank = null
    this.stopVoices()
    if (context && context.state !== 'closed') void context.close().catch(() => {})
  }

  private stopVoices() {
    for (const voice of this.voices) {
      voice.source.onended = null
      voice.source.stop()
      this.disconnect(voice)
    }
    if (this.buses) for (const bus of Object.values(this.buses)) bus.disconnect()
    this.buses = null
  }

  private disconnect(voice: Voice) {
    voice.source.disconnect()
    voice.gain.disconnect()
    voice.pan.disconnect()
    this.voices.delete(voice)
  }

  private chime(kind: KeeperChime, context: AudioContext, cue: KeeperCue) {
    const bank = (this.bank ??= makeBank(context))
    if (!this.buses) {
      this.buses = {
        music: context.createGain(),
        effects: context.createGain(),
        ambience: context.createGain(),
      }
      for (const channel of Object.keys(this.buses) as (keyof Levels)[]) {
        const bus = this.buses[channel]
        bus.gain.value = this.levels[channel] / 100
        bus.connect(context.destination)
      }
    }
    const buses = this.buses
    const now = context.currentTime
    // A fast room change or entering mid-cadence should never stack two
    // endings. Fade through the join and cancel any queued attacks.
    if (kind !== 'move' || this.voices.size > 18) {
      for (const { source, gain } of this.voices) {
        gain.gain.setTargetAtTime(0, now, 0.052)
        source.stop(now + 0.3)
      }
    }
    const chord = rooms[cue.room ?? 'observatory'] ?? rooms.observatory
    const [root, pedal, third, fourth, fifth, top] = chord
    const pan = cue.pan ?? 0

    const sound = (
      material: Material,
      note: number,
      level: number,
      delay: number,
      position: number
    ) => {
      // Include queued attacks in the limit, even on repeated input in
      // the same audio block.
      if (this.voices.size >= 32) {
        const oldest = this.voices.values().next().value!
        oldest.source.onended = null
        oldest.source.stop()
        this.disconnect(oldest)
      }
      const source = context.createBufferSource()
      const gain = context.createGain()
      const panner = context.createStereoPanner()
      const voice = { source, gain, pan: panner }
      this.voices.add(voice)
      source.buffer = bank[material]
      source.playbackRate.value = 2 ** ((note - (material === 'breath' ? 50 : 62)) / 12)
      gain.gain.value = level * (material === 'glass' || material === 'breath' ? 1.22 : 1)
      panner.pan.value = position
      source.connect(gain)
      gain.connect(panner)
      panner.connect(
        material === 'breath' ? buses.ambience : material === 'glass' ? buses.music : buses.effects
      )
      source.onended = () => this.disconnect(voice)
      source.start(now + delay)
    }

    if (kind === 'visit') {
      sound('glass', pedal, 0.13, 0, -0.18)
      sound('breath', root, 0.16, 0, 0.16)
      sound('glass', third, 0.078, 0.24, 0.23)
      return
    }

    if (kind !== 'enter') {
      const variation = (Math.random() - 0.5) * 1.8
      sound('clasp', 62 + variation, 0.22, 0, pan)
      if (cue.linked) sound('clasp', 58 - variation, 0.108, 0.062, -pan)
      if (cue.piece !== undefined) {
        sound('porcelain', chord[1 + (cue.piece % 5)], 0.113, 0.031, pan)
      }
      // A socket has a stable pitch. Let a newly lit one sing against the
      // others, which return as much quieter sympathetic tones.
      if (cue.newLight?.length) {
        for (const [i, socket] of (cue.lit ?? []).entries()) {
          const fresh = cue.newLight.includes(socket)
          sound(
            'glass',
            chord[2 + socket],
            fresh ? 0.125 : 0.055,
            0.08 + i * 0.102,
            socket % 2 ? 0.35 : -0.35
          )
        }
        if (kind === 'move') sound('breath', root, 0.109, 0.085, -pan)
      }
    }
    if (kind === 'wake') {
      sound('breath', root, 0.21, 0.02, -0.15)
      sound('glass', pedal, 0.154, 0.055, 0.12)
      sound('glass', fifth, 0.096, 0.38, -0.29)
      sound('glass', top, 0.066, 0.68, 0.23)
    } else if (kind === 'enter') {
      sound('breath', root, 0.215, 0, -0.21)
      sound('breath', pedal, 0.123, 0.29, 0.29)
      sound('glass', fourth, 0.125, 0.016, 0.24)
      sound('glass', third, 0.129, 0.211, -0.23)
      sound('glass', root + 12, 0.139, 0.635, 0)
    }
  }
}
