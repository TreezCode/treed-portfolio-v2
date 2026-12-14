import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

test('Live passes use one masked shell and keep finish motion separate from race data', async (t) => {
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(-400))
  })
  const [three, ...files] = await Promise.all(
    [
      'node_modules/three/build/three.cjs',
      ...['drive', 'textures', 'coupe'].map((n) => 'experiences/midnight/' + n + '.js'),
    ].map((f) => readFile(f, 'utf8'))
  )
  await page.addScriptTag({
    content: 'const THREE={};(function(exports){\n' + three + '\n})(THREE);\n' + files.join(';\n'),
  })
  const data = await page.evaluate(() => {
    Pass.selectTrack(3)
    const scene = new THREE.Scene()
    scene.add(new THREE.HemisphereLight(0xffffff, 0xffffff, 2))
    const car = buildCoupe(scene, 'rival')
    const camera = new THREE.PerspectiveCamera(41, 2, 0.09, 350)
    const s = 2710
    const opponent = { name: 'Nova', paint: '#ff663d' }
    const player = Object.freeze({ ...Pass.spawn(), s, x: 0, time: 40, speed: 65 })
    const rival = Object.freeze({ ...player })
    const results = []
    for (const antialias of [true, false]) {
      const renderer = new THREE.WebGLRenderer({ antialias })
      renderer.setSize(220, 110, false)
      const gl = renderer.getContext()
      const pixels = new Uint8Array(220 * 110 * 4)
      function paint() {
        const { x, y, z } = car.group.position
        camera.position.set(x, y + 2, z + 7)
        camera.lookAt(x, y + 0.7, z)
        renderer.render(scene, camera)
        gl.readPixels(0, 0, 220, 110, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
        let lit = 0
        for (let i = 0; i < pixels.length; i += 4) lit += pixels[i] + pixels[i + 1] + pixels[i + 2]
        return lit
      }
      car.configure('vesper', undefined, opponent)
      const coverage = [3.5, 2.5, 2, 1, 0].map((x) =>
        car.setLive({ ...player, x }, rival, 4, false)
      )
      const faded = paint()
      const before = {
        calls: renderer.info.render.calls,
        programs: renderer.info.programs.length,
        ...renderer.info.memory,
      }
      car.setLive({ ...player, x: 4 }, rival, 4, false)
      const full = paint()
      car.setLive(player, rival, 4, true)
      const bumper = paint()
      const after = {
        calls: renderer.info.render.calls,
        programs: renderer.info.programs.length,
        ...renderer.info.memory,
      }
      const decks = car.setLive({ ...player, s: 1800 }, { ...rival, s: 1800, lane: 1 }, 4, false)
      const finished = Object.freeze({ ...rival, s: Pass.finish, done: true })
      const near = { ...player, s: Pass.finish - 4 }
      car.setLive(near, finished, 4, false)
      const stripe = car.group.position.clone()
      const atLine = car.group.visible
      car.setLive({ ...near, time: 40.5 }, finished, 4, false)
      const runOut = stripe.distanceTo(car.group.position)
      car.setLive({ ...near, time: 43 }, finished, 4, false)
      const cleared = !car.group.visible
      results.push({ coverage, faded, full, bumper, before, after, decks, atLine, runOut, cleared })
      // Rebuild before changing AA mode to exercise both shader paths.
      car.configure('comet')
      renderer.dispose()
    }
    car.dispose()
    return results
  })
  assert.deepEqual(errors, [])
  for (const r of data) {
    assert.deepEqual(r.before, r.after)
    assert.equal(r.coverage[0], 0)
    assert.ok(r.coverage[1] > 0 && r.coverage[2] > r.coverage[1])
    assert.equal(r.coverage[4], 1)
    assert.ok(r.bumper < r.faded && r.faded < r.full * 0.6)
    assert.equal(r.decks, 0)
    assert.ok(r.atLine && r.runOut > 25 && r.runOut < 35 && r.cleared)
  }
})
