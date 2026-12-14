import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

// Use the game's real standings, art, card exporter and native dialog. No
// origin, driver file, storage, race service or external asset is needed.
test('A five-road finish shows the final standings and prints only the local driver’s record', async (t) => {
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const p = await browser.newPage({ hasTouch: true, reducedMotion: 'reduce' })
  p.setDefaultTimeout(10000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const read = (file) => readFile(new URL('./' + file, import.meta.url), 'utf8')
  const [styles, scripts] = await Promise.all([
    Promise.all(['style.css', 'night-lobby.css', 'cup-podium.css'].map(read)),
    Promise.all(
      ['drive.js', 'club.js', 'crew-kit.js', 'invitational.js', 'ticket.js', 'cup-podium.js'].map(
        read
      )
    ),
  ])
  await p.setContent(
    '<style>' +
      styles.join('\n') +
      '</style><main id="stage"><button id="room">Room</button></main>'
  )
  await p.addScriptTag({ content: scripts.join(';\n') })
  const open = async (count, scenario = 'finish') => {
    await p.evaluate(
      ({ count, scenario }) => {
        const names = ['Jet', 'Nova', 'Luna', 'Volt']
        const drivers = names.slice(0, count).map((label, i) => ({
          ...CrewKit.driver(i, 'vesper', null, 'stock'),
          label,
          plate: 'PRIVATE',
        }))
        let cup = Invitational.create(count)
        Invitational.roads.forEach((raceTrack, i) => {
          const places = drivers.map((_, index) =>
            scenario === 'none' ? 0 : scenario === 'tie' ? 1 : index + 1
          )
          if (scenario === 'finish' && i === 4) places[1] = 0
          cup = Invitational.record(cup, {
            phase: 'result',
            round: i + 1,
            raceTrack,
            places,
            players: drivers.map((_, index) => ({ car: { time: 66.023 + index } })),
          })
        })
        CupPodium.open({ cup, drivers, seat: 1 })
      },
      { count, scenario }
    )
    await p.waitForSelector('#cupPodium[open]')
  }
  const close = () => p.evaluate(() => CupPodium.close())
  await p.focus('#room')
  await open(4)
  assert.equal(await p.textContent('#podiumTitle'), 'Jet')
  const numbers = () => p.locator('#cupPodium tbody td:last-child').allTextContents()
  assert.deepEqual(await numbers(), ['50', '24', '15', '5'])
  await p.getByRole('button', { name: 'Race 5 · Sunbreak' }).tap()
  assert.deepEqual(await numbers(), ['10', '3', '1', '0'])
  assert.match(await p.innerText('#cupPodium tbody tr:last-child'), /DNF/)
  await p.getByRole('button', { name: 'Final standings' }).tap()
  assert.deepEqual(await numbers(), ['50', '24', '15', '5'])
  await p.evaluate(() => {
    const paint = CanvasRenderingContext2D.prototype.fillText
    window.printed = []
    CanvasRenderingContext2D.prototype.fillText = function (...args) {
      window.printed.push(args[0])
      return paint.apply(this, args)
    }
  })
  const [dl] = await Promise.all([p.waitForEvent('download'), p.tap('#cupSave')])
  assert.equal(dl.suggestedFilename(), 'midnight-invitational.png')
  const png = await readFile(await dl.path())
  assert.equal(png.readUInt32BE(16), 1780)
  assert.equal(png.readUInt32BE(20), 1000)
  const words = await p.evaluate(() => window.printed.join(' '))
  assert.match(
    words,
    /NOVA.*24 PTS.*Glass District.*1:07.02.*Blackpine.*Neon Harbor.*Sable Pass.*Sunbreak.*DNF/
  )
  assert.doesNotMatch(words, /JET|LUNA|VOLT|PRIVATE/i)
  await p.keyboard.press('Escape')
  await p.locator('#cupPodium').waitFor({ state: 'detached' })
  assert.equal(await p.evaluate(() => document.activeElement.id), 'room')
  for (const [width, height, count] of [
    [320, 568, 4],
    [568, 320, 4],
    [390, 844, 3],
    [844, 390, 2],
    [1366, 768, 4],
  ]) {
    await p.setViewportSize({ width, height })
    await open(count)
    assert.equal(await p.locator('#cupPodium tbody tr').count(), count)
    assert.deepEqual(
      await p
        .locator('#cupPodium')
        .evaluate((d) => [d.scrollWidth - d.clientWidth, d.scrollHeight - d.clientHeight]),
      [0, 0]
    )
    await p.tap('#cupDone')
  }
  await open(2, 'tie')
  assert.equal(await p.textContent('#podiumTitle'), 'Shared title')
  await close()
  await open(3, 'none')
  assert.equal(await p.textContent('#podiumTitle'), 'No finish')
  assert.equal(await p.locator('.podiumLead').count(), 0)
  await close()
  await close()
  assert.deepEqual(errors, [])
})
