import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

test('garage models keep their identity, render the entire roster, and release GPU assets', async (t) => {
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
      ...['club', 'drive', 'textures', 'coupe'].map((n) => 'experiences/midnight/' + n + '.js'),
    ].map((f) => readFile(f, 'utf8'))
  )
  await page.addScriptTag({
    content: 'const THREE={};(function(exports){\n' + three + '\n})(THREE);\n' + files.join(';\n'),
  })
  const result = await page.evaluate(() => {
    const scene = new THREE.Scene(),
      camera = new THREE.PerspectiveCamera(45, 2, 0.1, 120)
    const renderer = new THREE.WebGLRenderer()
    renderer.setSize(320, 160, false)
    scene.add(new THREE.HemisphereLight('#ffffff', '#e1edff', 1.6))
    const cars = ['you', 'rival', 'ghost'].map((role) => buildCoupe(scene, role))
    const sky = INK.sky
    const fog = []
    for (let i = 0; i < Club.tracks.length; i++) {
      INK.selectTrack(i)
      if (sky !== INK.sky) throw Error('Sky texture replaced during track selection')
      fog.push(INK.fog)
    }
    const shellSizes = []
    const faces = new Set()
    for (const model of Club.roster) {
      for (const [i, car] of cars.entries()) {
        car.configure(model.id, model.paint)
        const body = car.group.children[0]
        car.configure(model.id, '#13579f')
        if (body !== car.group.children[0]) throw Error('Changing paint recreated the shell')
        const p = {
          ...Pass.spawn(),
          s: 932,
          x: (i - 1) * 2.8,
          steer: 0.28,
          speed: 52,
          drift: 0.5,
          boost: 0.4,
        }
        car.set(p, 3.4)
        if (car.id !== model.id) throw Error('Model ID diverged from the selected car')
        const plume = car.group.getObjectByName('Exhaust')
        if (i === 2 || model.id === 'specter' ? !!plume : !plume?.visible)
          throw Error('Wrong exhaust for ' + model.id)
        if (i === 0) {
          const face = car.group.getObjectByName('Wheel face')
          const rim = face.children.find((c) => c.material.shininess === 45)
          // Count alone cannot distinguish two castings with the same
          // triangle budget. Compare spoke directions independent of radius.
          const points = rim.geometry.attributes.position
          const angles = new Set()
          for (let k = 0; k < points.count; k++) {
            angles.add(Math.atan2(points.getZ(k), points.getY(k)).toFixed(3))
          }
          faces.add([...angles].sort().join(','))
          car.set({ ...p, boost: 0 }, 3.4)
          if (plume?.visible) throw Error('Exhaust still active at cruise')
          car.set({ ...p, boost: 0, shift: 0.5 }, 3.4)
          if (plume && !plume.visible) throw Error('Missing shift flash')
          car.set(p, 3.4)
        }
        if (i === 1) {
          car.setLive(p, p, 3.4, true)
          car.group.visible = false
          car.follow(p, 3.4)
          if (!car.group.visible) throw Error('Spectated driver is hidden')
        }
        car.group.updateMatrixWorld(true)
        const colors = new Set()
        const bounds = new THREE.Box3()
        car.group.traverse((m) => {
          if (!m.isMesh) return
          if (i === 2 && !m.material.transparent) throw Error('Opaque ghost mesh')
          if (i === 2 || m.material.transparent) return
          colors.add(m.material.color.getHexString())
          m.geometry.computeBoundingBox()
          bounds.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld))
        })
        if (i === 0) {
          if (!colors.has('13579f')) throw Error('Missing selected paint')
          const size = bounds.getSize(new THREE.Vector3())
          if (!size.toArray().every(Number.isFinite)) throw Error('Invalid mesh bounds')
          shellSizes.push(
            size
              .toArray()
              .map((x) => x.toFixed(2))
              .join(' ')
          )
        }
        if (i === 1 && !colors.has('198bff')) throw Error('Rival lost its blue finish')
      }
      const at = cars[1].group.position
      camera.position.copy(at).add(new THREE.Vector3(-4, 2, 8))
      camera.lookAt(at)
      renderer.render(scene, camera)
    }
    // Three.js shares one billboard geometry among all headlamp sprites.
    // The common maps and this geometry outlive all cars until scene teardown.
    const billboard = cars[0].group.getObjectByProperty('isSprite', true).geometry
    for (const car of cars) car.dispose()
    // A parked shell must be complete before the first physics tick. Compare
    // pixels within a single context, independent of the driver's GPU/AA mode.
    const parked = buildCoupe(scene, 'parked')
    const gl = renderer.getContext()
    const pixels = new Uint8Array(320 * 160 * 4)
    camera.position.set(-3.82, 1.86, 4.28)
    camera.lookAt(0, 0.66, 0)
    function view(style, model = 'tr33z', paint = '#2656fa') {
      parked.configure(model, paint, null, 'GUEST', style)
      renderer.render(scene, camera)
      gl.readPixels(0, 0, 320, 160, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      return pixels.reduce((sum, v) => Math.imul(sum ^ v, 16777619), 2166136261)
    }
    const plain = view()
    const stages = [0, 1, 2, 3].map((projectStage) => view({ projectStage }, 'rookery', '#ed872e'))
    if (new Set(stages).size !== 4) throw Error('Each restoration needs a distinct appearance')
    if (stages[3] !== view({}, 'rookery', '#ed872e')) throw Error('Missing finished Rookery')
    const factory = view({}, 'rookery')
    const projects = ['velt', 'strata', 'pax', 'caldera', 'kite']
    for (const model of projects) {
      if (!Club.usedCars.some((car) => car.id === model)) throw Error('Missing project ' + model)
      const stock = view({}, model)
      const setups = [0, 1, 2, 3].map((stage) => view(Club.projectSpec(model, stage).style, model))
      if (new Set(setups).size !== 4) throw Error(model + ' build stages look identical')
      if (stock !== view({ stage: 4 }, model)) throw Error(model + ' accepted invalid stage')
    }
    for (const model of ['tern', 'relay', 'meridian', ...projects]) {
      const options = [0, 1, 2, 3].map((livery) => view({ livery }, model))
      if (new Set(options).size !== 4)
        throw Error(model + ' wraps must differ from the factory livery')
      if (options[0] === view({}, model, '#ffa922')) throw Error(model + ' cannot be repainted')
      if (options[0] !== view({}, model)) throw Error(model + ' lost its factory finish')
    }
    if (factory === view({ livery: 1 }, 'rookery'))
      throw Error('The Rookery did not accept custom vinyl')
    const counts = { finish: 3, livery: 4, wheels: 4, rim: 5, aero: 3, glow: 6, accent: 5 }
    for (const [key, count] of Object.entries(counts)) {
      const variations = new Set()
      for (let n = 0; n < count; n++) {
        variations.add(view({ [key]: n }))
      }
      if (variations.size !== count) throw Error('Visually identical ' + key + ' options')
    }
    const custom = { finish: 2, livery: 3, accent: 1, rim: 2, wheels: 2, aero: 2, glow: 1 }
    const number = view(custom)
    const shell = parked.group.children[0]
    const frame = { ...renderer.info.memory }
    const next = view({ ...custom, finish: 1, accent: 2, rim: 4, glow: 3 }, 'tr33z', '#f02348')
    if (number === next || shell !== parked.group.children[0])
      throw Error('Live finish update failed')
    for (const key in frame) {
      if (frame[key] !== renderer.info.memory[key]) throw Error('Live recolor allocated ' + key)
    }
    for (const { id } of Club.roster) view(custom, id)
    // Compile all panoramic roof shader variants beside the previous player.
    for (const livery of [1, 2, 3]) view({ ...custom, livery }, 'specter')
    if (
      view({
        ...custom,
        glow: 55,
        wheels: 0.5,
        livery: -1,
        aero: null,
        finish: null,
        accent: -2,
        rim: 'copper',
      }) !== plain
    )
      throw Error('Unknown styling options should use the factory defaults')
    if (view(custom) !== number) throw Error('Restoring a saved look changed its appearance')
    parked.dispose()
    billboard.dispose()
    for (const map of [INK.glow, INK.shine, INK.shadow]) map.dispose()
    const memory = { ...renderer.info.memory }
    renderer.dispose()
    return { shellSizes, fog, memory, factoryFaces: faces.size, count: Club.roster.length }
  })
  assert.deepEqual(errors, [])
  assert.equal(new Set(result.shellSizes).size, result.count)
  assert.equal(result.factoryFaces, result.count)
  assert.equal(new Set(result.fog).size, 5)
  assert.equal(result.memory.geometries, 0)
  assert.equal(result.memory.textures, 0)
})
