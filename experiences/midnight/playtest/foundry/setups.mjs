// Fictional chassis and performance targets. Columns are cruise, drift ceiling,
// engine torque scale, compound grip, brake strength. All use the game's integrator.
export const courses = [
  { id: 2, name: 'Neon Harbor', length: 1000, title: 'Harbor sprint' },
  { id: 1, name: 'Blackpine', length: 1460, title: 'Twin hairpins' },
]
export const cars = [
  {
    name: 'Strata',
    mark: 'G6',
    label: 'Strata G6',
    engine: 'Straight six  /  Twin turbo',
    color: '#2d78ee',
    wheel: '#dfebfa',
    sound: 'relay',
    story: 'Early boost and a planted rear make fast exits easy.',
    stages: [
      'Short ratios keep the turbos awake.',
      'Tighter suspension steadies the car under braking.',
      'Twin-scroll turbos trade a little grip for lift on exit.',
    ],
    tunes: [
      [57, 68, 1.08, 1.08, 1.02],
      [61, 72, 1.11, 1.09, 1.06],
      [65, 78, 1.21, 1.23, 1.24],
      [70, 84, 1.38, 1.17, 1.25],
    ],
  },
  {
    name: 'Caldera',
    mark: 'X',
    label: 'Caldera X',
    engine: 'Straight six  /  Single turbo',
    color: '#ff8425',
    wheel: '#eff3fe',
    sound: 'specter',
    story: 'Long gears build speed. Leave room for the tail to step out.',
    stages: [
      'A lower final drive sharpens launch.',
      'Bigger brakes keep the rear in check.',
      'The large turbo pulls hard. Brake early for tight turns.',
    ],
    tunes: [
      [58, 72, 1, 0.96, 0.94],
      [62, 77, 1.1, 1, 1.02],
      [65, 80, 1.17, 1.08, 1.21],
      [78, 93, 1.42, 1.05, 1.18],
    ],
  },
  {
    name: 'Pax',
    mark: 'Four',
    label: 'Pax Four',
    engine: 'Flat four  /  Turbo',
    color: '#bfcde2',
    wheel: '#d19c42',
    sound: 'comet',
    story: 'A quiet four-door with the smallest engine in the shop.',
    stages: [
      'Short gears and a remap wake up the flat four.',
      'Forged internals unlock higher boost.',
      'The big turbo wins sprints. Brake sooner for hairpins.',
    ],
    tunes: [
      [49, 61, 0.85, 0.99, 0.97],
      [55, 67, 1.08, 1.05, 1.01],
      [63, 78, 1.24, 1.18, 1.2],
      [74, 87, 1.58, 1.135, 1.09],
    ],
  },
  {
    name: 'Kite',
    mark: 'R',
    label: 'Kite R',
    engine: 'Mid-engine V6  /  Naturally aspirated',
    color: '#ea3142',
    wheel: '#d5e5fc',
    sound: 'vesper',
    story: 'A light nose and a high rev limit reward a precise line.',
    stages: [
      'Brake pads bite earlier on corner entry.',
      'A quick steering rack catches slides sooner.',
      'Aero and soft tires give up top speed for cornering grip.',
    ],
    tunes: [
      [60, 71, 1.18, 1.21, 1.18],
      [61, 73, 1.22, 1.23, 1.32],
      [64, 75, 1.24, 1.32, 1.37],
      [66, 79, 1.27, 1.48, 1.47],
    ],
  },
]
export const stageNames = ['Stock', 'Stage I', 'Stage II', 'Stage III']
export function setup(id, stage) {
  const [cruise, top, power, grip, braking] = cars[id].tunes[stage]
  return {
    cruise,
    top,
    power,
    grip,
    braking,
    gears: id !== 3 && stage >= 1,
    trackPads: id === 3 ? stage >= 1 : stage >= 2,
    sportTires: stage >= 2,
    rookery: id === 1,
    relay: id === 1,
    tern: id === 3 && stage >= 2,
    meridian: id === 3 && stage >= 3,
  }
}
export function driver(id, stage) {
  return { ...Pass.spawn(), x: 0, tune: setup(id, stage) }
}
export function figures(id, stage) {
  // Both tests start on the same empty straight. No drift or turbo charge.
  const p = driver(id, stage)
  p.s = -120
  while (p.speed < 100 / 3.6 && p.time < 10) Pass.step(p, { throttle: true })
  const time = p.time
  const q = driver(id, stage)
  q.s = -120
  q.speed = 100 / 3.6
  while (q.speed > 0 && q.time < 10) Pass.step(q, { brake: true })
  return [time, Math.round(3.6 * p.tune.top), 120 + q.s]
}
