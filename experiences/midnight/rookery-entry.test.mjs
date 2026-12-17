import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

test('The grid imports three driver file versions but only shares supported cars', async (t) => {
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(5000)
  const files = [
    'club',
    'drive',
    'ghost-tape',
    'pine-run',
    'afterburn',
    'crew-kit',
    'race-entry',
    'portable',
  ]
  const scripts = await Promise.all(
    files.map((name) => readFile(new URL('./' + name + '.js', import.meta.url), 'utf8'))
  )
  await page.setContent('<dialog id="nightEntry"></dialog>')
  await page.addScriptTag({ content: scripts.join(';\n') })
  const filesToLoad = await page.evaluate(() => {
    const profile = Club.defaultProfile()
    Club.purchase(profile, 'hammer')
    Club.install(profile, 'engine')
    profile.round = 3
    profile.money = 5500
    const standard = structuredClone(profile)
    Club.discover(profile)
    for (let second = 0; second < 3; second++)
      Club.recordProject(
        profile,
        { mode: 'second', second, part: 'brake', car: { id: 'rookery' } },
        { won: true, time: 30 }
      )
    if (!Club.takeKeys(profile, 'brake')) throw Error('Restoration failed')
    const editor = RaceEntry.editor({
      entries: () => [
        RaceEntry.source(Club.defaultProfile(), 1, true),
        RaceEntry.source(profile, 0),
      ],
      portrait: () => document.createElement('canvas'),
      choose: (item) => {
        window.sent = item
        return true
      },
    })
    editor.open({ byo: true, rule: 'tuned', cars: ['vesper'], kits: [null], picks: ['vesper'] }, 0)
    const basic = { game: 'Midnight Motor Club' }
    const modern = { ...basic, night: {}, mill: {}, mastery: {}, lumen: {}, afterburn: {} }
    return [
      { ...basic, version: 1, profile: standard },
      { ...modern, version: 2, profile: standard },
      { ...modern, version: 3, profile },
    ]
  })
  const models = () =>
    page.locator('#kitCar option').evaluateAll((list) => list.map((el) => el.value))
  assert.equal((await models()).length, 7)
  assert.ok(!(await models()).includes('rookery'))
  await page.selectOption('#kitSource', '1')
  assert.deepEqual(await models(), ['hammer'])
  const load = async (value) =>
    page.setInputFiles('#kitFile', {
      name: 'midnight-driver.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(value)),
    })
  for (const file of filesToLoad) {
    await page.selectOption('#kitSource', '0')
    await load(file)
    await page.waitForFunction(() => document.getElementById('kitSource').selectedIndex === 2)
    assert.deepEqual(await models(), ['hammer'])
    assert.equal(await page.inputValue('#kitCar'), 'hammer')
  }
  await load({ ...filesToLoad[2], version: 5 })
  await page.locator('#kitAlert').waitFor()
  await page.click('#kitApply')
  const { kit } = await page.evaluate(() => window.sent)
  assert.equal(kit.id, 'hammer')
  assert.deepEqual(kit.parts, ['engine'])
  assert.equal(kit.money, undefined)
  assert.deepEqual(errors, [])
})
