import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

test('First Night shows a physical arrival, both light pulses and a clean return to the garage', async (t) => {
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  const [three, ...code] = await Promise.all([
    readFile('node_modules/three/build/three.cjs', 'utf8'),
    ...['drive', 'club', 'textures', 'coupe', 'workshop'].map((part) =>
      readFile(new URL('./' + part + '.js', import.meta.url), 'utf8')
    ),
  ])
  await page.addScriptTag({
    content: 'const THREE={};(function(exports){' + three + '})(THREE);' + code.join(';\n'),
  })
  const result = await page.evaluate(() => {
    Pass.selectTrack(0)
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    const scene = new THREE.Scene()
    scene.add(new THREE.HemisphereLight('#fff0ed', '#a676b0', 1.7))
    const shop = buildWorkshop(scene)
    const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.09, 950)
    camera.position.copy(shop.point(1.6, 1.14, -1.6))
    camera.lookAt(shop.point(2.05, 0.75, -8.05))
    const gl = renderer.getContext(),
      w = 640,
      h = 360
    renderer.setSize(w, h)
    const door = shop.group.getObjectByName('Roller door')
    const car = () => shop.group.getObjectByName('Astra')
    function step(phase, seconds, calm = false, reply = 'rev') {
      shop.frame({ phase, seconds, time: seconds, calm, reply })
    }
    function capture(...args) {
      step(...args)
      renderer.render(scene, camera)
      const pixels = new Uint8Array(w * h * 4)
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      return pixels
    }
    function changed(a, b) {
      let total = 0
      for (let i = 0; i < a.length; i += 4)
        if (
          Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) >
          18
        )
          total++
      return total
    }
    step('keys', 0)
    const shut = door.position.y
    step('arrival', 1.26)
    const half = door.position.y
    step('arrival', 2.3)
    const approaching = car().position.x
    const stopped = capture('astra', 0)
    const open = door.position.y,
      here = car().position.x
    const rain = changed(stopped, capture('astra', 3.14))
    const waits = car().position.x === here && car().visible
    const pulses = [0.1, 0.38].map((s) =>
      changed(capture('gone', s), capture('gone', s, false, 'lights'))
    )
    const away = changed(stopped, capture('gone', 1.8))
    const gone = !car().visible && door.position.y === open
    const calm = changed(capture('arrival', 0.02, true), capture('astra', 7, true))
    capture('gone', 0.1, true, 'lights')
    const skips = !car().visible
    // Same bay re-used after a story replay, a repaint and a rank change.
    camera.position.copy(shop.point(-3.31, 1.63, 7.87))
    camera.lookAt(0, 0.62, 0)
    const spare = { id: 'comet', paint: '#ff173a', plate: 'PIP', style: { glow: 1, wheels: 2 } }
    shop.set(1, 1, [0], spare)
    const first = capture('garage', 0)
    const parked = shop.group.getObjectByName('Second car')
    shop.set(1, 1, [0], { ...spare, paint: '#06aefa' })
    const repainted = changed(first, capture('garage', 0))
    shop.set(1, 1, [0], null)
    const removed = !parked.visible
    step('astra', 0)
    step('keys', 0)
    const reset =
      shop.group.getObjectsByProperty('name', 'Astra').length === 1 &&
      !car().visible &&
      door.position.y === shut
    return {
      shut,
      half,
      open,
      approaching,
      here,
      rain,
      waits,
      pulses,
      away,
      gone,
      calm,
      skips,
      repainted,
      removed,
      reset,
    }
  })
  assert.deepEqual(errors, [])
  const { shut, half, open, approaching, here } = result
  assert.ok(shut < half && half < open && open - shut > 3)
  assert.ok(approaching > here + 1 && result.waits)
  assert.ok(result.rain > 100)
  assert.ok(result.pulses.every((n) => n > 1000))
  assert.ok(result.gone && result.away > 10000)
  assert.ok(result.calm < 50 && result.skips)
  assert.ok(result.repainted > 500 && result.removed && result.reset)
})
