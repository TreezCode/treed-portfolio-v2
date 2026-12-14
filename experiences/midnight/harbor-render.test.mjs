import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

// Exercise the actual Three.js assets without touching the driver's profile.
test('Neon Harbor shows a live basin, stable reduced motion and a visible pier signal', async (t) => {
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  const names = ['drive', 'club', 'textures', 'harbor', 'pass', 'coupe']
  const [three, ...scripts] = await Promise.all([
    readFile('node_modules/three/build/three.cjs', 'utf8'),
    ...names.map((name) => readFile(new URL('./' + name + '.js', import.meta.url), 'utf8')),
  ])
  await page.addScriptTag({
    content: 'const THREE = {}; (function(exports){' + three + '})(THREE);' + scripts.join(';\n'),
  })
  const result = await page.evaluate(() => {
    const T = THREE,
      w = 844,
      h = 390
    const renderer = new T.WebGLRenderer({ antialias: true })
    renderer.setSize(w, h)
    const gl = renderer.getContext(),
      cam = new T.PerspectiveCamera(66, w / h, 0.09, 950),
      scene = new T.Scene()
    Pass.selectTrack(2)
    INK.selectTrack(2)
    const course = new T.Group()
    scene.add(course, new T.HemisphereLight('#fff0ed', '#a676b0', 1.7))
    scene.fog = new T.FogExp2(INK.fog, 0.004)
    const sky = buildPass(course),
      car = buildCoupe(scene, 'you')
    car.configure('tr33z', '#ff5827')
    const water = course.children.filter((o) => o.name === 'Basin')
    let flooded = 0,
      calls = 0
    const ray = new T.Raycaster()
    // Check both branches and the two inner tire paths on the way to the pier.
    for (let s = Pass.split; s < 3000; s += 4) {
      for (const lane of Pass.divided(s) ? [0, 1] : [0]) {
        for (const sign of [-1, 0, 1]) {
          const q = Pass.path(s, lane, sign * (Pass.path(s, lane).w - 1.18))
          ray.set(new T.Vector3(q.x, q.y + 0.05, q.z), new T.Vector3(0, 1, 0))
          if (ray.intersectObjects(water, false).length) flooded++
        }
      }
    }
    function draw(s, lane, time, still = false, signal = '') {
      const p = Object.assign(Pass.spawn(), { s, lane, x: Pass.line(s, lane), speed: 55 })
      const a = Pass.path(s, lane, p.x),
        target = Pass.look(p, 12, 0.88)
      cam.position.set(a.x - 8 * Math.sin(a.a), a.y + 2.69 - a.pitch * 8, a.z + 8 * Math.cos(a.a))
      cam.lookAt(target.x, target.y + 0.44, target.z)
      sky.position.copy(cam.position)
      car.set(p, 0, false)
      course.userData.harbor(s, time, still, signal)
      renderer.render(scene, cam)
      calls = Math.max(calls, renderer.info.render.calls)
      const pixels = new Uint8Array(w * h * 4)
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      return pixels
    }
    function changes(a, b) {
      let total = 0
      for (let i = 0; i < a.length; i += 4)
        if (
          Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) >
          9
        )
          total++
      return total
    }
    const yard = draw(1450, 1, 12),
      quay = draw(1450, 0, 12),
      tunnel = draw(Pass.tunnelStart + 65, 1, 18)
    const launch = changes(draw(0, 0, 0), draw(0, 0, 0, false, 'start'))
    const pier = draw(2650, 1, 29),
      motion = changes(pier, draw(2650, 1, 30)),
      horn = changes(pier, draw(2650, 1, 29, false, 'horn'))
    const still = changes(draw(2650, 1, 15, true), draw(2650, 1, 18, true))
    const frozen = water.every((mesh) => mesh.material.uniforms.clock.value === 0)
    course.clear()
    Pass.selectTrack(0)
    INK.selectTrack(0)
    buildPass(course)
    return {
      calls,
      water: water.length,
      flooded,
      motion,
      horn,
      launch,
      still,
      frozen,
      route: changes(yard, quay),
      lights: changes(tunnel, pier),
      cleared: !course.userData.harbor,
    }
  })
  assert.deepEqual(errors, [])
  assert.ok(result.water > 0)
  assert.equal(result.flooded, 0, 'water geometry crosses the drivable envelope')
  assert.ok(result.motion > 500)
  assert.ok(result.horn > 100)
  assert.ok(result.launch > 100)
  assert.ok(result.frozen)
  // Some antialiased edges vary slightly between otherwise identical frames.
  assert.ok(result.still < 50)
  assert.ok(result.route > 20000 && result.lights > 20000)
  assert.ok(result.cleared)
  assert.ok(result.calls < 220, 'Harbor props must stay batched')
})
