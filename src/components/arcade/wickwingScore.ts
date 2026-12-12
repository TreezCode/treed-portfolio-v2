// Each loop has a one-second pickup printed at its tail. Skip that pickup on repeats.
const loop = (cue: string) => ({
  url: '/portfolio/wickwing/' + cue + '.mp3',
  loop: true,
  loopStart: 1,
})
export const score = {
  dusk: loop('dusk'),
  wood: loop('wood'),
  tide: loop('tide'),
  dawn: loop('dawn'),
  night: loop('night'),
  homeward: { url: '/portfolio/wickwing/homeward.mp3', loop: false },
}

export const scenes = {
  title: 'dusk',
  wood: 'wood',
  tide: 'tide',
  dawn: 'dawn',
  endless: 'night',
  night: 'night',
  complete: 'homeward',
  // Let the moth's final wingbeats decay into the air.
  lost: '',
} as const satisfies Record<string, keyof typeof score | ''>
