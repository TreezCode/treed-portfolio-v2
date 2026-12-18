import '../../club.js'
import '../../dyno.js'

export const courses = [
  { id: 2, name: 'Neon Harbor', length: 1000, title: 'Harbor sprint' },
  { id: 1, name: 'Blackpine', length: 1460, title: 'Twin hairpins' },
]
// Bay order matches the four original chassis studies, then the Velt.
export const cars = [
  {
    model: 'strata',
    engine: 'Straight six  /  Twin turbo',
    wheel: '#dfebfa',
    story: 'Early boost and a planted rear make fast exits easy.',
    stages: [
      'Short ratios keep the turbos awake.',
      'Tighter suspension steadies the car under braking.',
      'Use the broad power band to pull out of bends early.',
    ],
  },
  {
    model: 'caldera',
    engine: 'Straight six  /  Single turbo',
    wheel: '#eff3fe',
    story: 'Long gears build speed. Leave room for the tail to step out.',
    stages: [
      'A lower final drive sharpens launch.',
      'Bigger brakes keep the rear in check.',
      'The large turbo pulls hard. Brake early for tight turns.',
    ],
  },
  {
    model: 'pax',
    engine: 'Flat four  /  Turbo',
    wheel: '#d19c42',
    story: 'A quiet four-door with the smallest engine in the shop.',
    stages: [
      'Short gears and a remap wake up the flat four.',
      'Forged internals unlock higher boost.',
      'The big turbo wins sprints. Brake sooner for hairpins.',
    ],
  },
  {
    model: 'kite',
    engine: 'Mid-engine V6  /  Naturally aspirated',
    wheel: '#d5e5fc',
    story: 'A light nose and a high rev limit reward a precise line.',
    stages: [
      'Brake pads bite earlier on corner entry.',
      'A quick steering rack catches slides sooner.',
      'Aero and soft tires give up top speed for cornering grip.',
    ],
  },
  {
    model: 'velt',
    engine: '2.7 L V6  /  Twin turbo',
    story: 'Four doors, silver mirrors and two turbos. Try a stock run first.',
    stages: [
      'Shorter gears bring the turbos in sooner.',
      'Sport tires and track pads let you brake deeper into the hairpins.',
      'With both turbos turned up, you can carry the boost all the way out.',
    ],
  },
].map((bay) => {
  const { name: label, paint: color } = Club.getCar(bay.model)
  const [name, mark] = label.split(' ')
  return { ...bay, name, mark, label, color }
})
export const stageNames = ['Stock', 'Stage I', 'Stage II', 'Stage III']
export function setup(id, stage) {
  return Club.projectSpec(cars[id].model, stage).tune
}
export function driver(id, stage) {
  return { ...Pass.spawn(), x: 0, tune: setup(id, stage) }
}
export function figures(id, stage) {
  const { launch, boost, stop } = Dyno.measure(Club.projectSpec(cars[id].model, stage))
  return [launch, boost, stop]
}
