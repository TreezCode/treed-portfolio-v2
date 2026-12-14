import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

test('Moving Up opens four bays, keeps earned cups and restores the same shot on replay', async (t) => {
  // Pin rasterization for the exact pixel comparison. Hardware runs can
  // differ at antialiased edges between identical frames on this machine.
  const browser = await chromium.launch({
    channel: 'chrome',
    args: process.env.MIDNIGHT_NATIVE_GPU === '1' ? [] : ['--use-angle=swiftshader'],
  })
  t.after(() => browser.close())
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  const [three, ...code] = await Promise.all([
    readFile('node_modules/three/build/three.cjs', 'utf8'),
    ...['drive', 'club', 'textures', 'workshop'].map((part) =>
      readFile(new URL('./' + part + '.js', import.meta.url), 'utf8')
    ),
  ])
  await page.addScriptTag({
    content: 'const THREE={};(function(exports){' + three + '})(THREE);' + code.join(';\n'),
  })
  const results = await page.evaluate(() => {
    Pass.selectTrack(0)
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    const scene = new THREE.Scene()
    scene.add(new THREE.HemisphereLight('#fff0ed', '#a676b0', 1.7))
    const shop = buildWorkshop(scene)
    const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.09, 950)
    camera.position.copy(shop.point(-2.6, 1.68, 6.95))
    camera.lookAt(shop.point(0.1, 1.24, -0.5))
    const w = 480,
      h = 270
    renderer.setSize(w, h)
    const gl = renderer.getContext()
    const door = shop.group.getObjectByName('Roller door')
    const capture = (reveal, calm = false) => {
      shop.frame({ reveal, calm })
      renderer.render(scene, camera)
      const pixels = new Uint8Array(w * h * 4)
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      return pixels
    }
    const count = () => {
      let cups = 0
      shop.group.traverseVisible((o) => {
        if (o.name.endsWith(' trophy')) cups++
      })
      return cups
    }
    const changed = (a, b) => a.reduce((n, x, i) => n + Number(Math.abs(x - b[i]) > 6), 0)
    const original = capture()
    const stages = []
    let previous = original
    for (let rank = 1; rank <= 4; rank++) {
      shop.set(rank, rank)
      const closed = capture(0)
      const start = door.position.y
      shop.frame({ reveal: 0.5 })
      const middle = door.position.y
      const final = capture(1)
      const end = door.position.y
      stages.push({
        opening: start < middle && middle < end && end - start > 3,
        moving: changed(closed, final),
        unique: changed(previous, final),
        calm: changed(final, capture(0, true)),
        cups: count(),
      })
      previous = final
    }
    shop.set(4, 5)
    const five = count()
    const champion = capture()
    const memory = { ...renderer.info.memory }
    shop.set(1, 1)
    capture(0.3)
    shop.set(0, 0)
    const rented = changed(original, capture())
    const none = count()
    shop.set(4, 5)
    const restored = changed(champion, capture())
    return { stages, five, none, rented, restored, memory, after: renderer.info.memory }
  })
  assert.deepEqual(errors, [])
  results.stages.forEach((stage, i) => {
    assert.ok(stage.opening)
    assert.ok(stage.moving > 5000)
    assert.ok(stage.unique > 5000)
    assert.equal(stage.calm, 0)
    assert.equal(stage.cups, i + 1)
  })
  assert.equal(results.five, 5)
  assert.equal(results.none, 0)
  assert.equal(results.rented, 0)
  assert.equal(results.restored, 0)
  assert.deepEqual(results.memory, results.after)
})
