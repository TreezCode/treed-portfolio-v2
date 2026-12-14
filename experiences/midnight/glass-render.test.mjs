import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { chromium } from 'playwright'

test('Glass District clears both decks, the Lumen train and the Meridian timing line', async (t) => {
  const b = await chromium.launch({ channel: 'chrome' })
  t.after(() => b.close())
  const page = await b.newPage({ viewport: { width: 844, height: 390 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  const [three, ...sources] = await Promise.all([
    readFile('node_modules/three/build/three.cjs', 'utf8'),
    ...['drive', 'club', 'textures', 'glass', 'pass'].map((name) =>
      readFile(new URL('./' + name + '.js', import.meta.url), 'utf8')
    ),
  ])
  await page.addScriptTag({
    content: 'const THREE={}; (function(exports){' + three + '})(THREE);' + sources.join(';\n'),
  })
  const result = await page.evaluate(() => {
    Pass.selectTrack(3)
    INK.selectTrack(3)
    const scene = new THREE.Scene()
    const course = new THREE.Group()
    scene.add(course)
    const sky = buildPass(course)
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setSize(844, 390)
    const gl = renderer.getContext()
    const cam = new THREE.PerspectiveCamera(62, 844 / 390, 0.09, 950)
    scene.fog = new THREE.FogExp2(INK.fog, 0.004)
    const orb = course.getObjectByName('Observatory')
    const frames = []
    function frame(s, lane, t, calm) {
      const p = Pass.path(s, lane),
        q = Pass.path(s + 12, lane)
      cam.position.set(p.x - Math.sin(p.a) * 8, p.y + 2.69 - p.pitch * 8, p.z + Math.cos(p.a) * 8)
      cam.lookAt(q.x, q.y + 0.44, q.z)
      sky.position.copy(cam.position)
      course.userData.glass(s, t, calm)
      renderer.render(scene, cam)
      const buffer = new Uint8Array(844 * 390 * 4)
      gl.readPixels(0, 0, 844, 390, gl.RGBA, gl.UNSIGNED_BYTE, buffer)
      let hash = 0
      for (let i = 0; i < buffer.length; i += 32) hash = (Math.imul(hash, 33) + buffer[i]) | 0
      frames.push([renderer.info.render.calls, hash])
      return orb.rotation.y
    }
    const turns = frame(4020, 0, 1, false) !== frame(4020, 0, 2, false)
    const still = frame(4020, 0, 1, true) === frame(4020, 0, 2, true)
    for (const [s, lane] of [
      [0, 0],
      [1050, 0],
      [1510, 1],
      [1788, 1],
      [1788, 0],
      [2780, 0],
      [4030, 0],
    ])
      frame(s, lane, 2, true)
    const rays = new THREE.Raycaster()
    const solid = course.children.filter((m) => m !== sky && m.isMesh && !m.material.transparent)
    const intrusions = []
    const vertical = new THREE.Vector3(0, 1, 0)
    function check(p, s, lane, side, height) {
      rays.far = height
      rays.set(new THREE.Vector3(p.x, p.y + 0.26, p.z), vertical)
      const hit = rays.intersectObjects(solid, false)[0]
      if (hit && intrusions.length < 18)
        intrusions.push([s, lane, side, hit.distance, hit.object.material.name])
    }
    for (let s = 0; s <= Pass.finish; s += 4) {
      for (const lane of Pass.divided(s) ? [0, 1] : [0]) {
        for (const side of [-1, 0, 1]) {
          if (s === Pass.rejoin && !side) continue
          const point = Pass.path(s, lane, side * (Pass.path(s, lane).w - 1.18))
          check(point, s, lane, side, 4.35)
        }
      }
      const r = Pass.rail(s)
      for (const side of [-1, 1])
        check(
          { ...r, x: r.x + Math.cos(r.a) * side * 1.98, z: r.z + Math.sin(r.a) * side * 1.98 },
          s,
          2,
          side,
          5.12
        )
    }
    const panels = course.children.filter((m) => m.material?.name === 'Glass District signs')
    const meridian = Pass.path(3000)
    rays.far = 12
    const forward = new THREE.Vector3(Math.sin(meridian.a), 0, -Math.cos(meridian.a))
    rays.set(new THREE.Vector3(meridian.x, meridian.y + 7.9, meridian.z).sub(forward), forward)
    const timingSign = rays.intersectObjects(panels, false)[0]
    course.clear()
    Pass.selectTrack(0)
    INK.selectTrack(0)
    buildPass(course)
    return {
      intrusions,
      turns,
      still,
      frames,
      meridian: Math.floor(8 * (1 - (timingSign?.uv.y ?? 1))),
      signDistance: timingSign?.distance,
      cleared: !course.userData.glass,
    }
  })
  assert.deepEqual(errors, [])
  assert.deepEqual(result.intrusions, [])
  assert.equal(result.meridian, 4)
  assert.ok(Math.abs(result.signDistance - 0.92) < 0.005)
  assert.ok(result.turns && result.still && result.cleared)
  assert.equal(new Set(result.frames.slice(4).map(([, h]) => h)).size, 7)
  assert.ok(result.frames.every(([calls]) => calls < 150))
})
