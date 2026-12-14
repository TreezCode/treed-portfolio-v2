import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

async function open(t, names) {
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const page = await browser.newPage()
  const source = await Promise.all(
    names.map((n) => readFile(new URL('./' + n + '.js', import.meta.url), 'utf8'))
  )
  if (names.includes('express')) {
    const three = await readFile('node_modules/three/build/three.cjs', 'utf8')
    source.unshift('const THREE={};(function(exports){' + three + '})(THREE)')
  }
  await page.addScriptTag({ content: source.join(';\n') })
  return page
}

test('Lumen follows the elevated rails continuously and clears both driving decks', async (t) => {
  const page = await open(t, ['drive', 'textures', 'express'])
  const result = await page.evaluate(() => {
    Pass.selectTrack(3)
    INK.selectTrack(3)
    const scene = new THREE.Scene()
    const update = buildExpress(scene)
    const train = scene.getObjectByName('Lumen 03')
    const structures = scene.getObjectByName('Lumen viaduct')
    const ray = new THREE.Raycaster()
    ray.far = 6.25
    scene.updateMatrixWorld()
    const up = new THREE.Vector3(0, 1, 0)
    const blocked = []
    for (let s = 0; s < Pass.finish; s += 4) {
      for (const lane of Pass.divided(s) ? [0, 1] : [0]) {
        for (const k of [-1, 0, 1]) {
          const p = Pass.path(s, lane, k * (Pass.path(s, lane).w - 0.85))
          ray.set(new THREE.Vector3(p.x, p.y + 0.12, p.z), up)
          if (ray.intersectObjects(structures.children, false).length && blocked.length < 8)
            blocked.push([s, lane, k])
        }
      }
    }
    let previous,
      longest = 0,
      shortest = 99,
      jump = 0
    for (let s = 0; s <= Pass.finish; s++) {
      update(s, s, 0, false)
      const head = train.children[0].position
      if (previous) jump = Math.max(jump, head.distanceTo(previous))
      previous = head.clone()
      for (let i = 1; i < train.children.length; i++) {
        const length = train.children[i].position.distanceTo(train.children[i - 1].position)
        longest = Math.max(length, longest)
        shortest = Math.min(length, shortest)
      }
    }
    const head = () => train.children[0].localToWorld(new THREE.Vector3(0, 0, -9))
    update(3000, 2970, 3, true)
    const nose = head()
    const target = Pass.rail(3000)
    const miss = nose.distanceTo(new THREE.Vector3(target.x, target.y, target.z))
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setSize(640, 360)
    const cam = new THREE.PerspectiveCamera(62, 640 / 360, 0.09, 950)
    const q = Pass.path(2970),
      v = Pass.path(2985)
    cam.position.set(q.x, q.y + 2.7, q.z)
    cam.lookAt(v.x, v.y + 0.8, v.z)
    const gl = renderer.getContext()
    const frame = (s, time) => {
      update(s, 2970, time, true)
      renderer.render(scene, cam)
      const pixels = new Uint8Array(640 * 360 * 4)
      gl.readPixels(0, 0, 640, 360, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      return pixels
    }
    const compare = (a, b) => a.reduce((n, x, i) => n + (Math.abs(x - b[i]) > 24 ? 1 : 0), 0)
    const first = frame(3000, 0)
    const stationary = compare(first, frame(3000, 1))
    const motion = compare(first, frame(3080, 3))
    const calls = renderer.info.render.calls
    update(4100, 1800, 5, false)
    return {
      calls,
      blocked,
      shortest,
      longest,
      jump,
      miss,
      stationary,
      motion,
      count: train.children.length,
      hidden: !train.visible,
    }
  })
  const msg = JSON.stringify(result)
  assert.deepEqual(result.blocked, [])
  assert.equal(result.count, 6)
  assert.ok(result.shortest > 17 && result.longest < 18.01 && result.jump < 1.8, msg)
  assert.ok(result.miss < 0.01 && result.hidden, msg)
  assert.ok(result.calls < 50 && result.stationary < 50 && result.motion > 3000, msg)
})

test('Glass traffic follows its own deck in stereo and Lumen fades with distance', async (t) => {
  const page = await open(t, ['drive', 'engine'])
  const result = await page.evaluate(async () => {
    Pass.selectTrack(3)
    const hz = 32000,
      c = new OfflineAudioContext(4, 8 * hz, hz),
      mixer = c.createChannelMerger(4)
    mixer.connect(c.destination)
    function bus(i) {
      const gain = c.createGain(),
        split = c.createChannelSplitter(2)
      gain.connect(split)
      split.connect(mixer, 0, i)
      split.connect(mixer, 1, i + 1)
      return gain
    }
    const player = Pass.spawn()
    Object.assign(player, { speed: 61, s: 2800, x: 0 })
    const world = createMidnightEngine(c, c.createGain(), bus(0))
    const reference = createMidnightEngine(c, c.createGain(), bus(2))
    function draw(t) {
      if (t >= 7) {
        world.dispose()
        reference.dispose()
        return
      }
      player.s = t < 4 ? 2800 : 1820
      const state = { mode: 'driving', player }
      reference.update(state)
      const express =
        t < 3
          ? { front: t < 1 ? 3500 : t < 2 ? 2865 : 2430, s: player.s, lane: 0, speed: 51 }
          : null
      const commuter =
        t >= 3 && t < 6
          ? { s: player.s, x: t < 4 ? -3.5 : 3.5, speed: 28, lane: t >= 4 && t < 5 ? 1 : 0 }
          : null
      world.update({ ...state, express, commuter })
    }
    draw(0)
    let wait = c.suspend(1 / 30)
    const end = c.startRendering()
    for (let i = 1; i <= 210; i++) {
      await wait
      draw(i / 30)
      if (i < 210) wait = c.suspend((i + 1) / 30)
      await c.resume()
    }
    const audio = await end
    let peak = 0
    const levels = Array.from({ length: 8 }, (_, t) =>
      [0, 1].map((channel) => {
        let power = 0
        const wet = audio.getChannelData(channel),
          dry = audio.getChannelData(channel + 2)
        for (let i = (t + 0.5) * hz; i < (t + 0.99) * hz; i++) {
          power += (wet[i] - dry[i]) ** 2
          peak = Math.max(peak, Math.abs(wet[i]))
        }
        return Math.sqrt(power / (hz * 0.49))
      })
    )
    return { peak, levels }
  })
  const msg = JSON.stringify(result)
  const [ahead, lumen, behind, left, under, right, off, disposed] = result.levels
  assert.ok(Math.max(...ahead, ...behind, ...under, ...off, ...disposed) < 0.0001, msg)
  assert.ok(lumen[0] > 0.008 && lumen[0] > lumen[1] * 1.5, msg)
  assert.ok(left[0] > 0.006 && left[0] > left[1] * 1.5, msg)
  assert.ok(right[1] > 0.006 && right[1] > right[0] * 1.5, msg)
  assert.ok(result.peak < 0.48, msg)
})
