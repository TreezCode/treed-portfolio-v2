import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

test('Both Legends wraps keep the selected paint, number and plate on every shell without extra geometry or draws', async (t) => {
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const errors = []
  const page = await browser.newPage()
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(-600))
  })
  const [three, ...scripts] = await Promise.all(
    [
      'node_modules/three/build/three.cjs',
      ...['club', 'drive', 'textures', 'coupe'].map((f) => 'experiences/midnight/' + f + '.js'),
    ].map((f) => readFile(f, 'utf8'))
  )
  await page.addScriptTag({
    content:
      'const THREE={};(function(exports){\n' + three + '\n})(THREE);\n' + scripts.join(';\n'),
  })
  const result = await page.evaluate(() => {
    const renderer = new THREE.WebGLRenderer()
    renderer.setSize(320, 160, false)
    const scene = new THREE.Scene()
    scene.add(new THREE.HemisphereLight('#fff0ed', '#a676b0', 1.7))
    const lens = new THREE.PerspectiveCamera(35, 2, 0.1, 60)
    const car = buildCoupe(scene, 'parked')
    const gl = renderer.getContext()
    const pixels = new Uint8Array(320 * 160 * 4)
    function draw(side) {
      lens.position.set(side * 5.6, side ? 1.9 : 1.15, side ? 2.4 : 6.1)
      lens.lookAt(0, 0.59, 0)
      renderer.render(scene, lens)
      gl.readPixels(0, 0, 320, 160, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      let hash = 0
      for (const value of pixels) hash = Math.imul(hash ^ value, 16777619)
      return hash
    }
    for (const { id } of Club.cars) {
      function paint(livery, number = '07', color = '#134579', plate = 'JETTY') {
        car.configure(id, color, null, plate, { livery, number })
        return [draw(-1), draw(1)]
      }
      const numbered = paint(3)
      const { calls, triangles } = renderer.info.render
      const { textures } = renderer.info.memory
      let last = numbered
      for (const livery of [6, 7]) {
        const initial = paint(livery)
        const shell = car.group.children[0]
        const recolor = paint(livery, '07', '#ef3314')
        if (shell !== car.group.children[0]) throw Error(id + ' paint recreated the body')
        const next = paint(livery, '82')
        for (const side of [0, 1]) {
          if (
            new Set([numbered[side], last[side], initial[side], recolor[side], next[side]]).size !==
            (livery === 6 ? 4 : 5)
          ) {
            throw Error('Wrap, paint or race digits did not change on ' + id + ' side ' + side)
          }
        }
        if (
          renderer.info.render.calls !== calls ||
          renderer.info.render.triangles !== triangles ||
          renderer.info.memory.textures !== textures
        )
          throw Error(id + ' exceeded the standard race number budget')
        const rear = draw(0)
        car.configure(id, '#134579', null, 'SPARK', { livery, number: '82' })
        if (draw(0) === rear) throw Error(id + ' lost its plate')
        last = initial
      }
    }
    car.dispose()
    for (const map of [INK.glow, INK.shine, INK.shadow]) map.dispose()
    const remaining = renderer.info.memory.textures
    renderer.dispose()
    return { cars: Club.cars.length, remaining }
  })
  assert.deepEqual(errors, [])
  assert.ok(result.cars >= 11)
  assert.equal(result.remaining, 0)
})
