import * as T from './three.module.min.js'
import { cars, stageNames, driver, figures, courses } from './setups.mjs'
import { garage, circuit, studioMap } from './scenery.mjs'
import { vehicle } from './models.mjs'

const $ = (id) => document.getElementById(id)
const html = (id, s) => ($(id).innerHTML = s)
const label = (id, s) => ($(id).textContent = s)
const two = (n) => n.toFixed(2)
const time = (s) => {
  const cs = Math.round(100 * s)
  return Math.floor(cs / 6000) + ':' + two((cs % 6000) / 100).padStart(5, '0')
}
const input = new Set(),
  held = new Map(),
  best = new Map(),
  history = []
const renderer = new T.WebGLRenderer({
  canvas: $('world'),
  antialias: true,
  powerPreference: 'high-performance',
})
const camera = new T.PerspectiveCamera(39, 1, 0.045, 800)
const studio = garage(),
  map = studioMap()
const models = [],
  stages = []
let id = cars.findIndex((c) => c.model === 'velt'),
  stage = 0,
  course = 0,
  car,
  angle = -0.79,
  tilt = 0.178,
  drag,
  goal = angle,
  rear = false
let mode = 'shop',
  p,
  route,
  previous,
  count,
  peak,
  acc = 0,
  clock = performance.now(),
  view,
  prior,
  engine,
  audio,
  sound = false
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const on = (btn, action) => ($(btn).onclick = action)
const ready = (parent, n) =>
  [...$(parent).children].forEach((b, i) => b.setAttribute('aria-pressed', n === i))
const score = (i = id, t = stage, c = course) => [i, t, c].join('-')
const stock = () => best.get(score(id, 0))
let dirty = true
function fmt(n, i, delta = false) {
  const value = i === 1 ? n.toFixed(1) : two(n)
  const unit = [' s', ' km/h', ' m'][i]
  return value + (delta ? '<span class="full">' + unit + '</span>' : unit)
}
const cameraAim = new T.Vector3()
function resize() {
  const region =
    mode === 'shop'
      ? $('bay').getBoundingClientRect()
      : { left: 0, top: 0, width: innerWidth, height: innerHeight }
  const w = region.width,
    h = region.height
  if (!w || !h) return
  const canvas = $('world')
  canvas.style.left = region.left + 'px'
  canvas.style.top = region.top + (mode === 'shop' ? scrollY : 0) + 'px'
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65, Math.sqrt(1950000 / (w * h))))
  renderer.setSize(w, h)
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  dirty = true
}
function pick() {
  const c = cars[id]
  if (car) car.g.removeFromParent()
  car = models[id] ??= vehicle(id, map)
  car.stage(stage)
  studio.add(car.g)
  car.g.position.set(0, 0, 0)
  car.g.rotation.set(0, 0, 0)
  car.roll(0, 0, false, 0)
  html('name', c.name + ' <em>' + c.mark + '</em>')
  label('index', 'BAY 0' + (id + 1) + '   /   ' + String(cars.length).padStart(2, '0'))
  label('engine', c.engine)
  label('description', stage ? c.stages[stage - 1] : c.story)
  label('badge', stageNames[stage].toUpperCase())
  const track = courses[course]
  label('length', (track.length / 1000).toFixed(2) + ' KM')
  label('drive', c.label)
  Pass.selectTrack(track.id)
  const baseline = figures(id, 0),
    stats = figures(id, stage)
  html(
    'numbers',
    stats
      .map((value, i) => {
        const base = baseline[i],
          positive = (i === 1 ? 1 : -1) * (value - base)
        const pct = (n) => (i === 0 ? 1.05 / n : i === 2 ? 9.3 / n : n / 365) * 100 + '%'
        const d =
          positive === 0 ? '' : (value > base ? '+' : '−') + fmt(Math.abs(value - base), i, true)
        return (
          '<div class="stat"><div><span>' +
          ['0–100 km/h', 'Boost<span class="full"> ceiling</span>', '100–0 km/h'][i] +
          '</span><strong>' +
          fmt(value, i) +
          '</strong><b title="Change from stock" class="' +
          (positive < 0 ? 'worse' : '') +
          '">' +
          d +
          '</b></div><i class="' +
          (positive < 0 ? 'loss' : '') +
          '" style="--total:' +
          pct(value) +
          ';--base-value:' +
          pct(base) +
          '"></i></div>'
        )
      })
      .join('')
  )
  for (const i of cars.keys()) {
    const t = best.get(score(i))
    $('roster').children[i].querySelector('small').textContent = t
      ? time(t) + '  /  ' + stageNames[stage]
      : ['Early boost', 'Top speed', 'Rally grip', 'Corner grip', 'Sleeper'][i]
  }
  ready('roster', id)
  ready('courses', course)
  ready('levels', stage)
  p = driver(id, stage)
  dirty = true
}
function setCamera(t) {
  const d = Math.max(6.37, Math.min(9.25, 9.84 / camera.aspect))
  const a = angle + (reduced ? 0 : 0.065 * Math.sin(t * 0.00045))
  camera.fov = 36
  camera.position.set(d * Math.sin(a), 0.67 + Math.min(4.1, d * Math.sin(tilt)), -d * Math.cos(a))
  camera.lookAt(0, 0.67 + d * 0.036, 0)
  camera.updateProjectionMatrix()
}
const padPress = (key) => input.has(key) || [...held.values()].includes(key)
const clear = () => {
  input.clear()
  held.clear()
  document.querySelectorAll('.active').forEach((b) => b.classList.remove('active'))
}
function drive() {
  clear()
  if ($('result').open) $('result').close()
  mode = 'grid'
  $('shop').hidden = true
  document.body.classList.add('running')
  $('driveUI').hidden = false
  const spec = courses[course]
  Pass.selectTrack(spec.id)
  route = stages[course] ??= circuit(spec)
  route.scene.add(car.g)
  p = driver(id, stage)
  peak = 0
  acc = 0
  count = 2.6
  previous = best.get(score())
  prior = stock()
  label('setup', cars[id].label + ' · ' + stageNames[stage])
  label('track', spec.name.toUpperCase())
  label('message', '3')
  label('boost', '')
  label('split', 'Auto throttle')
  window.scrollTo(0, 0)
  resize()
  racingView(0)
  clock = performance.now()
  if (sound) audio.resume()
}
function back() {
  clear()
  mode = 'shop'
  $('result').close()
  $('driveUI').hidden = true
  $('shop').hidden = false
  document.body.classList.remove('running')
  pick()
  resize()
  if (sound) audio.resume()
  $('start').focus({ preventScroll: true })
}
function end(done) {
  const result = $('result')
  clear()
  mode = done ? 'finish' : 'paused'
  result.classList.toggle('finished', done)
  label('runName', cars[id].label.toUpperCase() + '  /  ' + stageNames[stage].toUpperCase())
  label('headline', done ? time(p.time) : 'Paused')
  label(
    'verdict',
    done
      ? courses[course].name +
          ' · ' +
          (previous && p.time >= previous
            ? 'Best ' + time(previous)
            : 'Session best for this build')
      : courses[course].name +
          ' · ' +
          Math.max(0, Math.round(courses[course].length - p.s)) +
          ' m to go'
  )
  if (done) {
    best.set(score(), Math.min(previous || Infinity, p.time))
    history.unshift({ name: cars[id].label + ' · ' + stageNames[stage], course, t: p.time })
  }
  const times = history.filter((x) => x.course === course).slice(1, 3)
  const info = [
    ['Peak speed', Math.round(peak * 3.6) + ' km/h'],
    ['Rail hits', p.impacts],
    ['Best drift chain', p.bestLinks + '×'],
  ]
  if (done && stage && prior)
    info.unshift([
      'Compared with stock',
      (prior > p.time ? '−' : '+') + two(Math.abs(prior - p.time)) + ' s',
    ])
  if (done) for (const t of times) info.push([t.name, time(t.t)])
  html('breakdown', info.map(([n, t]) => '<div>' + n + '<strong>' + t + '</strong></div>').join(''))
  $('continue').hidden = done
  result.showModal()
  audio?.suspend()
}
function resume() {
  if (mode !== 'paused') return
  mode = count > 0 ? 'grid' : 'run'
  $('result').close()
  clock = performance.now()
  if (sound) audio.resume()
}
function pause() {
  if (mode === 'run' || mode === 'grid') end(false)
}
function racingView(dt) {
  const pos = Pass.path(p.s, 0, p.x)
  car.g.position.set(pos.x, pos.y + 0.036, pos.z)
  car.g.rotation.set(
    pos.pitch + p.tilt,
    -pos.a - p.steer * (0.04 + 0.22 * p.drift) - 0.016 * p.slide,
    pos.bank + p.sway,
    'YXZ'
  )
  car.roll(p.speed, p.steer, padPress('brake'), dt)
  const narrow = camera.aspect < 1
  const d = narrow ? 9.2 : 7.61
  const eye = Pass.path(p.s - d, 0, p.x * 0.84)
  const aim = Pass.path(p.s + 11, 0, p.x * 0.64)
  const height = narrow ? 3.86 : 2.69
  camera.position.set(eye.x, eye.y + height, eye.z)
  cameraAim.set(aim.x, aim.y + (narrow ? -0.35 : 0.24), aim.z)
  camera.lookAt(cameraAim)
  camera.fov = (narrow ? 76 : 56) + p.speed * 0.083 + Math.min(1, p.boost * 3) * 3
  camera.updateProjectionMatrix()
  route.dome.position.copy(camera.position)
  const length = courses[course].length
  $('progress').firstElementChild.style.width = (100 * p.s) / length + '%'
  label('kmh', Math.round(p.speed * 3.6))
  label('gear', 'G' + p.gear)
  label('clock', time(p.time))
  $('rev').style.setProperty('--v', Math.min(100, p.rpm / 65) + '%')
  if (mode === 'grid') label('message', Math.ceil(count))
  else {
    label('message', p.time < 0.65 ? 'GO' : '')
    label('split', Math.max(0, Math.round(length - p.s)) + ' m')
    label(
      'boost',
      p.boost > 0
        ? (p.links > 1 ? p.links + '× ' : '') + 'BOOST'
        : p.heat > 0.23
          ? 'RELEASE'
          : p.scrape > 0
            ? 'RAIL HIT'
            : p.tireLoad > 0.87 && p.speed > Pass.braking(p) + 2
              ? 'BRAKE'
              : ''
    )
  }
}
function tick(t) {
  const dt = Math.max(0, Math.min(0.12, (t - clock) / 1000))
  clock = t
  if (mode === 'shop') {
    angle += (goal - angle) * (1 - Math.exp(-10 * dt))
    if (
      dirty ||
      Math.abs(goal - angle) > 0.0001 ||
      (!reduced && !document.hidden && t - (view || 0) > 45)
    ) {
      setCamera(t)
      renderer.render(studio, camera)
      view = t
      dirty = false
    }
  } else if (mode === 'run' || mode === 'grid') {
    const courseLength = courses[course].length
    if (mode === 'grid' && (count -= dt) <= 0) mode = 'run'
    if (mode === 'run') {
      const commands = {
        throttle: true,
        steering: Number(padPress('right')) - Number(padPress('left')),
        drift: padPress('drift'),
        brake: padPress('brake'),
      }
      acc += dt
      while (acc >= Pass.dt && p.s < courseLength) {
        const z = p.s
        Pass.step(p, commands)
        peak = Math.max(peak, p.speed)
        if (p.s >= courseLength) p.time -= Pass.dt * ((p.s - courseLength) / (p.s - z))
        acc -= Pass.dt
      }
    }
    racingView(dt)
    renderer.render(route.scene, camera)
    if (p.s >= courseLength) end(true)
  }
  if (sound && mode !== 'paused' && mode !== 'finish')
    engine.update({
      mode: mode === 'run' ? 'driving' : mode === 'grid' ? 'countdown' : 'garage',
      player: p,
      rival: { s: -500, x: 0, lane: 0, speed: 0, done: true },
      throttle: mode === 'run',
      brake: padPress('brake'),
      gear: p.gear,
      rpm: p.rpm,
      tune: p.tune,
      carId: cars[id].model,
    })
  requestAnimationFrame(tick)
}
on('audio', async () => {
  if (!audio) {
    audio = new AudioContext()
    const gain = audio.createGain()
    gain.gain.value = 0.33
    gain.connect(audio.destination)
    engine = window.createMidnightEngine(audio, gain, gain)
  }
  sound = !sound
  if (sound) await audio.resume()
  else await audio.suspend()
  $('audio').setAttribute('aria-pressed', sound)
  label('audio', sound ? 'Sound on' : 'Sound off')
})
html(
  'roster',
  cars
    .map(
      (c) =>
        '<button><i style="--swatch:' +
        c.color +
        '"></i><strong>' +
        c.label +
        '</strong><small></small></button>'
    )
    .join('')
)
for (const group of ['roster', 'levels', 'courses'])
  [...$(group).children].forEach((button, i) => {
    if (group === 'levels') button.setAttribute('aria-label', stageNames[i])
    button.onclick = () => {
      if (group === 'roster') id = i
      else if (group === 'levels') stage = i
      else course = i
      pick()
    }
  })
function viewpoint(n) {
  goal = n
  if (reduced) angle = n
  dirty = true
}
on('rotate', () => viewpoint(goal + Math.PI / 2))
on('rear', () => {
  rear = !rear
  viewpoint(rear ? -2.39 : -0.79)
  label('rear', rear ? 'Front view' : 'Rear view')
})
on('start', drive)
on('again', drive)
on('continue', resume)
on('exit', back)
on('pause', pause)
$('result').oncancel = (e) => {
  e.preventDefault()
  if (mode === 'paused') resume()
  else back()
}
const canvas = $('world')
canvas.onpointerdown = (e) => {
  if (mode !== 'shop') return
  canvas.setPointerCapture(e.pointerId)
  drag = [e.clientX, e.clientY, angle, tilt]
}
canvas.onpointermove = (e) => {
  if (!drag) return
  goal = angle = drag[2] - (e.clientX - drag[0]) * 0.012
  tilt = Math.max(0.023, Math.min(0.76, drag[3] + (e.clientY - drag[1]) * 0.003))
  dirty = true
}
canvas.onlostpointercapture = () => (drag = null)
const keys = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowDown: 'brake',
  KeyS: 'brake',
  Space: 'drift',
}
for (const btn of document.querySelectorAll('[data-press]')) {
  btn.onpointerdown = (e) => {
    e.preventDefault()
    btn.setPointerCapture(e.pointerId)
    held.set(e.pointerId, btn.dataset.press)
    btn.classList.add('active')
  }
  btn.onlostpointercapture = (e) => {
    held.delete(e.pointerId)
    btn.classList.remove('active')
  }
}
window.onkeydown = (e) => {
  if (mode !== 'grid' && mode !== 'run') return
  if (e.code === 'Escape') {
    e.preventDefault()
    pause()
  }
  if (keys[e.code]) {
    e.preventDefault()
    input.add(keys[e.code])
  }
}
window.onkeyup = (e) => input.delete(keys[e.code])
window.onblur = clear
document.onvisibilitychange = () => {
  if (document.hidden) {
    pause()
    audio?.suspend()
  } else if (mode === 'shop' && sound) audio?.resume()
}
window.onresize = resize
new ResizeObserver(resize).observe($('bay'))
pick()
resize()
tick(performance.now())
