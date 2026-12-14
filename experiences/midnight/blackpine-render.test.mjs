import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { chromium } from 'playwright'

test('Blackpine trail boards count down to the real apexes and scenery clears the racing surface', async (t) => {
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 844, height: 390 } })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  const [three, ...sources] = await Promise.all([
    readFile('node_modules/three/build/three.cjs', 'utf8'),
    ...['drive', 'club', 'textures', 'blackpine', 'pass'].map((name) =>
      readFile(new URL('./' + name + '.js', import.meta.url), 'utf8')
    ),
  ])
  await page.addScriptTag({
    content: 'const THREE={};(function(exports){' + three + '})(THREE);' + sources.join(';\n'),
  })
  const result = await page.evaluate(() => {
    const scene = new THREE.Scene(),
      course = new THREE.Group()
    scene.add(course)
    Pass.selectTrack(1)
    INK.selectTrack(1)
    scene.fog = new THREE.FogExp2(INK.fog, 0.0048)
    const sky = buildPass(course)
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setSize(844, 390)
    const camera = new THREE.PerspectiveCamera(62, 844 / 390, 0.09, 950)
    const gl = renderer.getContext()
    const beacon = course.getObjectByName('Lookout beacon')
    const frames = []
    function draw(s, t, calm) {
      const p = Pass.path(s),
        q = Pass.path(s + 15)
      camera.position.set(
        p.x - 8 * Math.sin(p.a),
        p.y + 2.69 - p.pitch * 8,
        p.z + 8 * Math.cos(p.a)
      )
      camera.lookAt(q.x, q.y + 0.44, q.z)
      sky.position.copy(camera.position)
      course.userData.blackpine(s, t, calm)
      renderer.render(scene, camera)
      const data = new Uint8Array(844 * 390 * 4)
      gl.readPixels(0, 0, 844, 390, gl.RGBA, gl.UNSIGNED_BYTE, data)
      let hash = 0
      for (let i = 0; i < data.length; i += 28) hash = (Math.imul(hash, 31) + data[i]) | 0
      frames.push({ hash, calls: renderer.info.render.calls })
      return beacon.rotation.y
    }
    const turns = draw(0, 0, false) !== draw(0, 1, false)
    const still = draw(0, 1, true) === draw(0, 3, true)
    for (const s of [0, 907, 2060, 2472, 2916, 3274, 3850]) draw(s, 2, true)
    // Use actual geometry for marker stations. Every marker is placed 21 cm
    // in front of its mount to avoid coincident surfaces.
    const markers = []
    for (const mesh of course.children.filter((o) => o.material.name === 'Blackpine trail signs')) {
      const { position, uv } = mesh.geometry.attributes
      for (let i = 0; i < position.count; i += 4) {
        const row = Math.round(((1 - uv.getY(i + 2)) * 2048) / 180)
        if (row < 8) continue
        markers.push({
          row,
          x: (position.getX(i) + position.getX(i + 1)) * 0.5,
          z: (position.getZ(i) + position.getZ(i + 1)) * 0.5,
        })
      }
    }
    const boards = Pass.pins.flatMap(({ apex, dir }) =>
      [150, 100, 50].map((d, j) => {
        const p = Pass.path(apex - d)
        const at = Pass.path(apex - d, 0, -dir * (p.w + 1.89))
        return markers.filter((m) => m.row === 8 + j && Math.hypot(at.x - m.x, at.z - m.z) < 0.23)
          .length
      })
    )
    const ray = new THREE.Raycaster()
    const deck = course.children.filter((o) => o.material.name === 'Blackpine timber deck')
    const wood = []
    for (const s of [3119, 3121, 3247, 3399, 3401]) {
      const q = Pass.path(s)
      ray.set(new THREE.Vector3(q.x, q.y + 1, q.z), new THREE.Vector3(0, -1, 0))
      wood.push(ray.intersectObjects(deck, false).length > 0)
    }
    const solid = course.children.filter((o) => o !== sky && !o.material.transparent)
    const intrusions = []
    // Check the centre and both wheel paths every four metres, including
    // both branches and the inside shoulder of all four switchbacks.
    ray.far = 4.2
    for (let s = 0; s <= Pass.finish; s += 4) {
      for (const lane of Pass.divided(s) ? [0, 1] : [0]) {
        const w = Pass.path(s, lane).w
        for (const side of [-1, 0, 1]) {
          if (!side && s === Pass.rejoin) continue
          const q = Pass.path(s, lane, side * (w - 1.18))
          ray.set(new THREE.Vector3(q.x, q.y + 0.24, q.z), new THREE.Vector3(0, 1, 0))
          const hit = ray.intersectObjects(solid, false)[0]
          if (hit && intrusions.length < 20)
            intrusions.push([
              s,
              lane,
              side,
              hit.object.material.name,
              hit.distance,
              hit.object.material.map?.image?.width,
            ])
        }
      }
    }
    course.clear()
    Pass.selectTrack(0)
    INK.selectTrack(0)
    buildPass(course)
    return { boards, wood, intrusions, turns, still, frames, cleared: !course.userData.blackpine }
  })
  assert.deepEqual(errors, [])
  assert.deepEqual(result.boards, Array(12).fill(1))
  assert.deepEqual(result.wood, [false, true, true, true, false])
  assert.deepEqual(result.intrusions, [])
  assert.ok(result.turns && result.still && result.cleared)
  assert.equal(new Set(result.frames.slice(4).map((f) => f.hash)).size, 7)
  assert.ok(
    result.frames.every((f) => f.calls < 180),
    'Keep the road and props batched'
  )
})
