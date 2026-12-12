import assert from 'node:assert/strict'
import { test } from 'node:test'
import { KeeperAudio } from '../src/components/portal-keeper/keeper-audio.ts'

// Deterministic browser boundaries: the tests control interruption and unresolved
// resume promises instead of depending on the host machine's audio device.
class FakeContext {
  constructor(state = 'running', resumeMode = 'immediate') {
    this.state = state
    this.resumeMode = resumeMode
    this.currentTime = 5
    this.destination = {}
    this.resumes = []
    this.sources = []
    this.gains = []
    this.closeCalls = 0
  }

  resume() {
    let resolve
    let reject
    const promise = new Promise((yes, no) => {
      resolve = yes
      reject = no
    })
    this.resumes.push({ resolve, reject })
    if (this.resumeMode === 'immediate') {
      this.state = 'running'
      resolve()
    } else if (this.resumeMode === 'reject') {
      reject(new Error('Audio device is unavailable'))
    }
    return promise
  }

  resolveResume(index, state = 'running') {
    this.state = state
    this.resumes[index].resolve()
  }

  close() {
    this.closeCalls += 1
    this.state = 'closed'
    return Promise.resolve()
  }

  createBuffer(channels, length) {
    const data = new Float32Array(length)
    return { getChannelData: () => data }
  }

  createStereoPanner() {
    return {
      pan: { value: 0 },
      connect(node) {
        this.bus = node
      },
      disconnect() {},
    }
  }

  createBufferSource() {
    const source = {
      playbackRate: { value: 0 },
      starts: [],
      stops: [],
      disconnected: false,
      onended: null,
      connect(node) {
        this.output = node
      },
      disconnect() {
        this.disconnected = true
      },
      start(time) {
        this.starts.push(time)
      },
      stop(time) {
        this.stops.push(time)
      },
    }
    this.sources.push(source)
    return source
  }

  createGain() {
    const gain = {
      gain: {
        setTargetAtTime(value) {
          this.value = value
        },
      },
      disconnected: false,
      connect(node) {
        this.output = node
      },
      disconnect() {
        this.disconnected = true
      },
    }
    this.gains.push(gain)
    return gain
  }
}

function setup(contextFactory = () => new FakeContext()) {
  const contexts = []
  const state = { visible: true, failures: 0 }
  const audio = new KeeperAudio({
    createContext: () => {
      const context = contextFactory(contexts.length)
      contexts.push(context)
      return context
    },
    isVisible: () => state.visible,
    onUnavailable: () => {
      state.failures += 1
    },
  })
  return { audio, contexts, state }
}

const flush = async () => {
  await Promise.resolve()
  await Promise.resolve()
}

test('audio is lazy, opt-in and releases both nodes and device when muted', () => {
  const { audio, contexts, state } = setup()
  audio.play('move')
  assert.equal(contexts.length, 0)

  audio.setEnabled(true)
  const context = contexts[0]
  assert.equal(context.sources.length, 3)
  assert.equal(context.sources[0].starts.length, 1)
  assert.equal(state.failures, 0)

  audio.setEnabled(false)
  assert.equal(context.closeCalls, 1)
  assert.equal(context.state, 'closed')
  assert.equal(context.sources[0].onended, null)
  assert.equal(context.sources[0].stops.length, 1)
  assert.ok(context.sources[0].disconnected)
  assert.ok(context.gains[0].disconnected)
  audio.play('enter')
  assert.equal(contexts.length, 1)
  assert.equal(context.sources.length, 3)
})

test('the next explicit action resumes suspended or interrupted sound immediately', async (t) => {
  for (const interruptedState of ['suspended', 'interrupted']) {
    await t.test(interruptedState, async () => {
      const { audio, contexts } = setup()
      audio.setEnabled(true)
      const context = contexts[0]
      context.state = interruptedState
      audio.play('wake')
      // resume must run in this call stack, before the browser gesture expires.
      assert.equal(context.resumes.length, 1)
      await flush()
      assert.equal(context.state, 'running')
      assert.equal(context.sources.length, 8)
      assert.equal(contexts.length, 1)
      audio.dispose()
    })
  }
})

test('muting or disposing while resume is unresolved cancels late sounds and failures', async (t) => {
  for (const action of ['mute', 'dispose']) {
    for (const settlement of ['resolve', 'reject']) {
      await t.test(`${action}, then ${settlement}`, async () => {
        const { audio, contexts, state } = setup(() => new FakeContext('suspended', 'pending'))
        audio.setEnabled(true)
        const context = contexts[0]
        assert.equal(context.resumes.length, 1)
        if (action === 'mute') audio.setEnabled(false)
        else audio.dispose()
        assert.equal(context.closeCalls, 1)

        if (settlement === 'resolve') context.resolveResume(0)
        else context.resumes[0].reject(new Error('Late browser rejection'))
        await flush()
        assert.equal(context.sources.length, 0)
        assert.equal(state.failures, 0)
        audio.play('move')
        assert.equal(contexts.length, 1)
      })
    }
  }
})

test('later gestures can recover pending resume and only their current feedback plays', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { audio, contexts, state } = setup(() => new FakeContext('suspended', 'pending'))
  audio.setEnabled(true)
  const context = contexts[0]
  audio.play('wake')
  audio.play('enter')
  assert.equal(context.resumes.length, 3)

  context.resolveResume(0)
  context.resumes[1].reject(new Error('Stale attempt rejected'))
  await flush()
  assert.equal(context.sources.length, 0)
  assert.equal(state.failures, 0)

  context.resolveResume(2)
  await flush()
  assert.deepEqual(
    context.sources
      .map((node) => node.starts[0] - context.currentTime)
      .map((delay) => Math.round(delay * 1000)),
    [0, 290, 16, 211, 635]
  )
  t.mock.timers.tick(3000)
  assert.equal(state.failures, 0)
  assert.equal(context.closeCalls, 0)
  audio.dispose()
})

test('a device context closed by the browser is replaced on the next explicit action', () => {
  const { audio, contexts, state } = setup()
  audio.setEnabled(true)
  contexts[0].state = 'closed'
  audio.play('move')
  assert.equal(contexts.length, 2)
  assert.equal(contexts[1].sources.length, 1)
  assert.equal(state.failures, 0)
  audio.dispose()
})

test('hiding drops active and queued notes; returning stays quiet until a fresh action', async () => {
  const { audio, contexts, state } = setup(() => new FakeContext())
  audio.setEnabled(true)
  const first = contexts[0]
  first.state = 'interrupted'
  first.resumeMode = 'pending'
  audio.play('wake')
  state.visible = false
  audio.quiet()
  assert.equal(first.closeCalls, 1)
  assert.equal(first.sources[0].onended, null)
  assert.ok(first.sources[0].disconnected)
  first.resolveResume(0)
  await flush()
  assert.equal(first.sources.length, 3)
  audio.play('enter')
  assert.equal(contexts.length, 1)

  state.visible = true
  await flush()
  assert.equal(contexts.length, 1)
  audio.play('move')
  assert.equal(contexts.length, 2)
  assert.equal(contexts[1].sources.length, 1)
  assert.equal(state.failures, 0)
  audio.dispose()
})

test('rejected resumes release the failed device and allow explicit retry', async () => {
  const { audio, contexts, state } = setup((index) =>
    index === 0 ? new FakeContext('suspended', 'reject') : new FakeContext()
  )
  audio.setEnabled(true)
  await flush()
  assert.equal(state.failures, 1)
  assert.equal(contexts[0].closeCalls, 1)
  assert.equal(contexts[0].sources.length, 0)
  audio.play('move')
  assert.equal(contexts.length, 1)
  audio.setEnabled(true)
  assert.equal(contexts.length, 2)
  assert.equal(contexts[1].sources.length, 3)
  audio.dispose()
})

test('a never-settled resume times out, releases its device and leaves retry usable', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { audio, contexts, state } = setup((index) =>
    index === 0 ? new FakeContext('suspended', 'pending') : new FakeContext()
  )
  audio.setEnabled(true)
  assert.equal(state.failures, 0)
  t.mock.timers.tick(3000)
  assert.equal(state.failures, 1)
  assert.equal(contexts[0].closeCalls, 1)
  audio.setEnabled(true)
  assert.equal(contexts.length, 2)
  assert.equal(contexts[1].sources.length, 3)
  contexts[0].resolveResume(0)
  await flush()
  assert.equal(contexts[0].sources.length, 0)
  assert.equal(state.failures, 1)
  audio.dispose()
})

test('ended notes clean their nodes and are not stopped again during later disposal', () => {
  const { audio, contexts } = setup()
  audio.setEnabled(true)
  const {
    sources: [source],
  } = contexts[0]
  const gain = source.output
  source.onended()
  assert.ok(source.disconnected)
  assert.ok(gain.disconnected)
  assert.equal(source.stops.length, 0)
  audio.dispose()
  assert.equal(source.stops.length, 0)
})

test('six room voicings share an instrument but have distinct opening intervals or roots', () => {
  const { audio, contexts } = setup()
  const keys = new Set()
  audio.setEnabled(true)
  const context = contexts[0]
  const glass = context.sources[0].buffer
  for (const room of ['observatory', 'glasshouse', 'tide', 'kiln', 'orrery', 'garden']) {
    audio.play('visit', { room })
    const [low, body, high] = context.sources.slice(-3)
    assert.equal(low.buffer, glass)
    assert.equal(high.buffer, glass)
    assert.notEqual(body.buffer, glass)
    keys.add([low, body, high].map((node) => node.playbackRate.value).join(','))
  }
  assert.equal(keys.size, 6)
  audio.dispose()
})

test('new sockets sing against held notes on separate, live mix channels', () => {
  const { audio, contexts } = setup()
  audio.setLevels({ effects: 38, music: 27, ambience: 12 })
  audio.setEnabled(true)
  const context = contexts[0]
  audio.play('move', { room: 'garden', piece: 1, lit: [0, 2], newLight: [2] })
  const [click, pot, held, fresh, air] = context.sources.slice(-5)
  const bus = (node) => node.output.output.bus.gain.value
  assert.deepEqual([click, pot, held, fresh, air].map(bus), [0.38, 0.38, 0.27, 0.27, 0.12])
  assert.ok(fresh.output.gain.value > held.output.gain.value)
  assert.notEqual(fresh.playbackRate.value, held.playbackRate.value)
  audio.setLevels({ effects: 0, music: 75, ambience: 50 })
  assert.deepEqual([click, pot, held, fresh, air].map(bus), [0, 0, 0.75, 0.75, 0.5])
  for (let i = 0; i < 90; i++) audio.play('move', { piece: 1 })
  assert.ok(context.sources.filter((source) => !source.disconnected).length <= 32)
  audio.dispose()
  assert.ok(context.sources.every((source) => source.disconnected))
})
