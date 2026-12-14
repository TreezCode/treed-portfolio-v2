import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { chromium } from 'playwright'

test('Daybreak lights the actual road, both forks, Solstice and beacons on one replay clock', async (t) => {
  // Pin rasterization for the exact pixel comparison. Hardware runs can
  // differ at antialiased edges between identical frames on this machine.
  const browser = await chromium.launch({
    channel: 'chrome',
    args: process.env.MIDNIGHT_NATIVE_GPU === '1' ? [] : ['--use-angle=swiftshader'],
  })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 844, height: 390 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(-900))
  })
  const [three, ...files] = await Promise.all([
    readFile('node_modules/three/build/three.cjs', 'utf8'),
    ...['drive', 'club', 'textures', 'beacon', 'sunbreak', 'daybreak', 'pass', 'coupe'].map((n) =>
      readFile(new URL('./' + n + '.js', import.meta.url), 'utf8')
    ),
  ])
  await page.addScriptTag({
    content: 'const THREE={};(function(exports){' + three + '})(THREE);' + files.join(';\n'),
  })
  const result = await page.evaluate(() => {
    Pass.selectTrack(4)
    INK.selectTrack(4)
    const T = THREE,
      scene = new T.Scene(),
      course = new T.Group()
    scene.add(course)
    scene.fog = new T.FogExp2(INK.fog, 0.004)
    const lamp = (color, intensity, ...at) => {
      const light = new T.DirectionalLight(color, intensity)
      light.position.set(...at)
      scene.add(light)
      return light
    }
    const rig = {
      ambient: new T.HemisphereLight('#fff0ed', '#a676b0', 1.7),
      keyLight: lamp('#ffccb3', 2.17, -5, 8, 3),
      rim: lamp('#66d7ff', 3.4, 3, 1, -4),
      bounce: lamp('#ff304b', 1.05, -5, 1, 1),
      fog: scene.fog,
    }
    scene.add(rig.ambient)
    const rigState = () =>
      Object.values(rig).map((o) => [
        o.color.getHex(),
        o.intensity ?? o.density,
        o.position?.toArray(),
      ])
    const initial = rigState()
    const sky = buildPass(course),
      coast = course.userData.coast
    const renderer = new T.WebGLRenderer({ antialias: true })
    renderer.setSize(844, 390)
    const gl = renderer.getContext()
    const car = buildCoupe(scene, 'you')
    car.configure('solstice')
    const camera = new T.PerspectiveCamera(62, 844 / 390, 0.09, 950)
    const pixels = new Uint8Array(844 * 390 * 4)
    const frames = []
    const light = (name) => course.getObjectByName(name).getObjectByName('Fresnel beam')
    const keeper = light('Sunbreak lighthouse'),
      pilot = light('Pilot light')
    function frame(s, time, calm = false, lane = 0) {
      const p = Pass.path(s, lane),
        ahead = Pass.path(s + 12, lane)
      camera.position.set(
        p.x - 8 * Math.sin(p.a),
        p.y + 2.69 - p.pitch * 8,
        p.z + 8 * Math.cos(p.a)
      )
      camera.lookAt(ahead.x, ahead.y + 0.44, ahead.z)
      camera.rotateZ(-p.bank * 0.45)
      sky.position.copy(camera.position)
      car.set({ ...Pass.spawn(), s, lane, x: 0, speed: 60 }, time)
      coast.frame(s, time, calm, rig)
      renderer.render(scene, camera)
      gl.readPixels(0, 0, 844, 390, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      let hash = 0,
        luma = 0
      for (let i = 0; i < pixels.length; i += 32) {
        const rgb = (pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2]
        hash = Math.imul(hash ^ rgb, 16777619)
        luma += 0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2]
      }
      const snapshot = {
        s,
        hash,
        luma: Math.round((luma * 32) / pixels.length),
        calls: renderer.info.render.calls,
        fog: rig.fog.density,
        sky: sky.material.uniforms.air.value,
        sun: sky.material.uniforms.direction.value.y,
      }
      frames.push(snapshot)
      return snapshot
    }
    const pilotView = frame(620, 9)
    const angle = pilot.rotation.y
    frame(620, 10)
    const pilotTurns = pilot.rotation.y !== angle
    const tunnel = frame(1080, 16)
    const glow = frame(1294, 19)
    const exit = frame(1336, 20)
    const coastView = frame(1410, 21)
    const held = frame(1410, 21)
    const fork = [frame(2106, 30), frame(2106, 30, false, 1)]
    const lighthouse = frame(2776, 44)
    const turns = keeper.rotation.y
    frame(2776, 45)
    const keeperTurns = turns !== keeper.rotation.y
    const reduced = frame(2776, 44, true)
    const still = frame(2776, 45, true)
    const finish = frame(4130, 58)
    const replay = frame(1336, 20)
    const webglError = gl.getError()
    const solid = [],
      deck = [],
      signs = []
    course.traverse((o) => {
      if (!o.isMesh || o === sky || o.material.transparent) return
      solid.push(o)
      if (o.material.map === INK.road || o.material.map === INK.tunnel) deck.push(o)
      if (o.material.name === 'Sunbreak wayfinding') signs.push(o)
    })
    // Sample the center, both traffic corridors and both shoulders on every
    // survey segment, including both diverging branches at the split.
    const ray = new T.Raycaster()
    const up = new T.Vector3(0, 1, 0),
      down = new T.Vector3(0, -1, 0)
    ray.far = 4.35
    const intrusions = []
    let clearance = 0
    for (let s = 0; s <= Pass.finish; s += 4)
      for (const lane of Pass.divided(s) ? [0, 1] : [0]) {
        const edge = Pass.path(s, lane).w - 1.18
        for (const x of [-edge, -3, 0, 3, edge]) {
          if (!x && s === Pass.rejoin) continue
          const { x: X, y, z } = Pass.path(s, lane, x)
          ray.set(new T.Vector3(X, y + 0.24, z), up)
          const hit = ray.intersectObjects(solid, false)[0]
          clearance++
          if (hit && intrusions.length < 12)
            intrusions.push([s, lane, x, hit.distance, hit.object.material.name])
        }
      }
    // Find the lowest rendered tread vertex on each spinning wheel in car
    // space. Compare it to actual triangles, not an analytic height function.
    const tires = car.group.children[0].children.filter(
      (o) => o.isGroup && o.children[0]?.isGroup && o.position.y > 0
    )
    const wheelStats = { samples: 0, max: 0, missing: [] }
    const v = new T.Vector3(),
      contact = new T.Vector3()
    ray.far = 1
    for (let s = 0; s < Pass.finish; s += 4)
      for (const lane of Pass.divided(s) ? [0, 1] : [0])
        for (const x of [-2.8, 0, 2.8]) {
          car.set({ ...Pass.spawn(), s, lane, x, speed: 68, sway: 0.035, tilt: 0.01 }, s / 68)
          car.group.updateMatrixWorld(true)
          for (const wheel of tires) {
            const hub = wheel.children[0],
              rubber = hub.children[0]
            const points = rubber.geometry.attributes.position
            let lowest = Infinity
            for (let i = 0; i < points.count; i++) {
              v.fromBufferAttribute(points, i).applyMatrix4(hub.matrix)
              if (v.y < lowest) {
                lowest = v.y
                contact.copy(v)
              }
            }
            contact.applyMatrix4(wheel.matrixWorld)
            contact.y += 0.5
            ray.set(contact, down)
            const hit = ray.intersectObjects(deck, false)[0]
            if (!hit) wheelStats.missing.push([s, lane, x])
            else if (Math.abs(hit.distance - 0.5) > wheelStats.max) {
              wheelStats.max = Math.abs(hit.distance - 0.5)
              wheelStats.worst = { s, lane, x, delta: hit.distance - 0.5 }
            }
            wheelStats.samples++
          }
        }
    const navigation = []
    ray.far = 2
    for (const s of [44, 784, 1676, 1784, 2424, 3112, 4000, 4200]) {
      const p = Pass.path(s),
        forward = new T.Vector3(Math.sin(p.a), 0, -Math.cos(p.a))
      ray.set(new T.Vector3(p.x, p.y + 7.26, p.z).sub(forward), forward)
      const hit = ray.intersectObjects(signs, false)[0]
      navigation.push(hit ? Math.floor(8 * (1 - hit.uv.y)) : -1)
    }
    coast.reset()
    const reset = rigState()
    car.dispose()
    const materials = new Set()
    course.traverse((o) => {
      o.geometry?.dispose()
      if (o.material) materials.add(o.material)
    })
    for (const m of materials) {
      if (m.map && !Object.values(INK).includes(m.map)) m.map.dispose()
      m.dispose()
    }
    course.clear()
    for (const texture of new Set(Object.values(INK))) if (texture?.isTexture) texture.dispose()
    const memory = { ...renderer.info.memory }
    Pass.selectTrack(0)
    INK.selectTrack(0)
    buildPass(course)
    const cleared = !course.userData.coast
    renderer.dispose()
    return {
      initial,
      reset,
      memory,
      cleared,
      errors: webglError,
      intrusions,
      clearance,
      wheelStats,
      navigation,
      pilotTurns,
      keeperTurns,
      markers: [pilotView, tunnel, glow, exit, coastView, ...fork, lighthouse, finish],
      maxCalls: Math.max(...frames.map((f) => f.calls)),
      paused: held.hash === coastView.hash,
      calm: still.hash === reduced.hash,
      replay: replay.hash === exit.hash,
    }
  })
  t.diagnostic(
    JSON.stringify({
      stations: result.markers.map((f) => [f.s, f.luma, f.calls]),
      clearance: result.clearance,
      wheelStats: result.wheelStats,
      maxCalls: result.maxCalls,
    })
  )
  assert.deepEqual(errors, [])
  assert.equal(result.errors, 0)
  assert.deepEqual(result.intrusions, [])
  assert.equal(result.wheelStats.samples, 13980)
  assert.deepEqual(result.wheelStats.missing, [])
  assert.ok(result.wheelStats.max < 0.05)
  assert.deepEqual(result.navigation, [0, 1, 2, 2, 3, 5, 6, 7])
  const [, night, glow, exit, day] = result.markers
  assert.ok(night.fog > glow.fog && glow.fog > day.fog)
  assert.ok(night.sky < glow.sky && glow.sky < exit.sky && exit.sky <= day.sky)
  assert.ok(night.sun < 0 && day.sun > 0 && day.luma > night.luma)
  assert.equal(new Set(result.markers.map((f) => f.hash)).size, result.markers.length)
  assert.ok(result.pilotTurns && result.keeperTurns)
  assert.ok(result.paused, 'holding the clock should preserve the sunrise')
  assert.ok(result.calm, 'reduced motion should freeze the beam and the sky')
  assert.ok(result.replay, 'rewinding should reproduce the same portal')
  assert.ok(result.maxCalls < 160, 'Keep the course and Solstice batched for mobile')
  assert.deepEqual(result.reset, result.initial)
  assert.equal(result.cleared, true)
  assert.deepEqual(result.memory, { geometries: 0, textures: 0 })
})
