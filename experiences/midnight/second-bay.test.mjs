import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { readFile, mkdir, writeFile } from 'node:fs/promises'

test('The second bay peels back the canvas, keeps both custom cars and leaves the regular camera intact', async (t) => {
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const p = await browser.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  const [three, ...scripts] = await Promise.all([
    readFile('node_modules/three/build/three.cjs', 'utf8'),
    ...['drive', 'club', 'textures', 'coupe', 'second-bay'].map((s) =>
      readFile(new URL('./' + s + '.js', import.meta.url), 'utf8')
    ),
  ])
  await p.addScriptTag({
    content: 'const THREE={};(function(exports){' + three + '})(THREE);' + scripts.join(';\n'),
  })
  const result = await p.evaluate((capture) => {
    Pass.selectTrack(1)
    const r = new THREE.WebGLRenderer({ antialias: true })
    const make = window.buildCoupe
    const cars = []
    window.buildCoupe = (...args) => {
      const car = make(...args)
      cars.push(car)
      return car
    }
    const bay = window.buildSecondBay()
    const starter = { id: 'tr33z', paint: '#ff5827', plate: 'FIRST', style: {} }
    const spec = (stage) => ({ id: 'rookery', paint: '#ed872e', style: { projectStage: stage } })
    const pics = {}
    let clean = true
    function shot(name, dt = 0, still = false, w = capture ? 1280 : 560, h = capture ? 720 : 315) {
      r.setSize(w, h)
      bay.frame(r, dt, still, w, h)
      clean &&= r.getRenderTarget() === null
      const url = r.domElement.toDataURL('image/jpeg', 0.93)
      if (capture) pics[name] = url
      return url
    }
    bay.set(spec(0), starter, 'covered')
    const one = shot('cover')
    const hidden = !cars[0].group.visible && cars[1].group.visible && cars[1].id === 'tr33z'
    bay.set(spec(0), starter, 'reveal')
    const mid = shot('tug', 0.88)
    if (capture) shot('peel', 0.44)
    const done = shot('revealed', 2)
    const uncovered = cars.every((car) => car.group.visible)
    bay.set(spec(3), { ...starter, id: 'hammer', paint: '#dc3850' }, 'handover')
    const cameraPose = () => {
      const gl = r.getContext()
      const data = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4)
      gl.readPixels(
        0,
        0,
        gl.drawingBufferWidth,
        gl.drawingBufferHeight,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        data
      )
      return data
    }
    shot('arrival', 0, true)
    const wide = cameraPose()
    shot('calm', 2.4, true)
    const settled = cameraPose()
    if (capture) {
      bay.set(spec(3), starter, 'handover')
      shot('start')
      shot('dolly', 1.5)
      shot('keys', 3)
      bay.set(spec(3), starter, 'handover')
      shot('startPhone', 0, false, 390, 844)
      shot('hand', 0.95, false, 390, 844)
      shot('phone', 2, false, 390, 844)
      shot('square', 0, false, 800, 730)
      shot('wide', 0, false, 844, 390)
    }
    bay.set(spec(0), starter, 'reveal')
    shot('skip', 0, true)
    const skip = cars[0].group.visible && cars[0].id === 'rookery'
    const visible = cars[1].group.visible && cars[1].id === 'tr33z'
    // Allow multisample resolve differences at subpixel edges.
    const calm = wide.filter((c, i) => Math.abs(c - settled[i]) > 10).length < wide.length * 0.0002
    return {
      hidden,
      clean,
      uncovered,
      visible,
      skip,
      travel: one !== mid && mid !== done,
      calm,
      pics,
    }
  }, !!process.env.MC_CAPTURE_ANNEX)
  const { pics, ...stats } = result
  if (Object.keys(pics).length) {
    const dir = 'output/playwright/second-keys/annex'
    await mkdir(dir, { recursive: true })
    await Promise.all(
      Object.entries(pics).map(([id, url]) =>
        writeFile(dir + '/' + id + '.jpg', Buffer.from(url.split(',')[1], 'base64'))
      )
    )
  }
  assert.deepEqual(errors, [])
  assert.deepEqual(stats, {
    hidden: true,
    clean: true,
    uncovered: true,
    visible: true,
    skip: true,
    travel: true,
    calm: true,
  })
})
