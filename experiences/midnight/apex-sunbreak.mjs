// Rebuild the bundled target from the project root with
// node experiences/midnight/apex-sunbreak.mjs --write
import { writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import './drive.js'
import './club.js'
import './ghost-tape.js'
import { digitalDriver } from './digital-driver.mjs'

// The driver picks a keyboard input every 100 ms. A later brake and a
// linked drift out of the service road put the Solstice under a minute.
export function sunbreakApex() {
  const previous = Pass.track
  try {
    Pass.selectTrack(4)
    const car = { ...Pass.spawn(), tune: Club.spec('solstice').tune }
    const control = digitalDriver(13.2, { route: 1 })
    const tape = GhostTape.record(Pass.track, 'solstice')
    while (!car.done && car.time < 60) {
      const input = control(car)
      tape.push(input)
      Pass.step(car, input)
      if (Math.abs(car.x) + 1.19 >= Pass.path(car.s, car.lane).w)
        throw Error('Sunbreak ghost touched a rail')
    }
    if (!car.done || car.lane !== 1 || car.impacts) throw Error('No clean Solstice line')
    return tape.finish()
  } finally {
    Pass.selectTrack(previous)
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const data = sunbreakApex()
  const replay = GhostTape.read(data)
  console.log('Sunbreak · Solstice · ' + Math.floor(replay.time * 100) / 100 + ' s')
  if (process.argv.includes('--write'))
    await writeFile(new URL('./apex-sunbreak.json', import.meta.url), JSON.stringify(data) + '\n')
}
