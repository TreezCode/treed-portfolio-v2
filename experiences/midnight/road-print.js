// Photograph the current stop with the active model, including custom paint.
// All ink, timing marks and ownership data come from the active local driver.
window.RoadPrint = function (p, slot, capture, model) {
  const art = document.createElement('canvas')
  art.width = 1600
  art.height = 1520
  const c = art.getContext('2d')
  const paper = '#f8e8ca',
    navy = '#0a1023',
    vermilion = '#bc4220'
  const text = (s, x, y, font, color = navy, align = 'left', limit = 1500) => {
    c.fillStyle = color
    c.textAlign = align
    c.font = font + 'px Arial'
    c.fillText(s, x, y, limit)
  }
  const rect = (x, y, w, h, color) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  const ids = ['rookery', 'tern', 'relay', 'meridian']
  const selected = ids.indexOf(model)
  const colors = ['#ffae56', '#64ffe1', '#c4b4ff', '#ffad6c']
  const spot = colors[selected]
  const no = p.identity?.number || '0' + (slot + 1)
  const driver = Club.driverName(p, slot).toUpperCase()
  const count = ids.reduce(
    (n, k) => n + (k === 'rookery' ? Club.buildStage(p) : Club.stops(p, k)),
    0
  )
  rect(0, 0, 1600, 1520, navy)
  capture((frame) => c.drawImage(frame, 0, 0, 1600, 900))
  const grad = c.createLinearGradient(0, 0, 890, 0)
  grad.addColorStop(0, '#060a1afa')
  grad.addColorStop(0.59, '#080e20c9')
  grad.addColorStop(1, '#080e2000')
  rect(0, 0, 1600, 900, grad)
  const shadow = c.createLinearGradient(0, 685, 0, 900)
  shadow.addColorStop(0, '#080c1d00')
  shadow.addColorStop(1, navy)
  rect(0, 685, 1600, 215, shadow)
  for (let i = 0; i < 3; i++) {
    c.save()
    c.transform(1, 0, -0.44, 1, 80 + 26 * i, 66)
    rect(0, 0, 20, 46, spot)
    c.restore()
  }
  text('MIDNIGHT MOTOR CLUB', 176, 103, 'italic 1000 36', paper)
  text('ROAD BOOK     /     Nº ' + no, 65, 218, '900 26', spot)
  text('THE LONG', 58, 322, 'italic 1000 112', paper, 'left', 675)
  text('WAY HOME', 58, 426, 'italic 1000 112', spot, 'left', 675)
  rect(68, 497, 74, 6, spot)
  text(driver, 65, 580, 'italic 1000 59', paper, 'left', 600)
  text(
    'FIRST KEYS     /     ' + Club.getCar(p.starter).name.toUpperCase(),
    69,
    633,
    '900 27',
    paper
  )
  text(Club.tracks[selected + 1].name.toUpperCase(), 65, 829, 'italic 1000 46', spot)
  text(
    count === 12 ? 'ALL FOUR STOPS     /     12 OF 12' : count + ' OF 12 RUNS',
    1535,
    831,
    '900 30',
    paper,
    'right'
  )
  rect(0, 892, 1600, 628, paper)
  for (let i = 0; i <= 1600; i += 30) {
    c.beginPath()
    c.arc(i, 892, 7, 0, Math.PI * 2)
    c.fillStyle = navy
    c.fill()
  }
  const time = (t) => {
    if (!t) return '– : – –'
    const ticks = Math.floor(t * 100)
    return (
      Math.floor(ticks / 6000) +
      ':' +
      String(Math.floor(ticks / 100) % 60).padStart(2, '0') +
      '.' +
      String(ticks % 100).padStart(2, '0')
    )
  }
  const alt = []
  ids.forEach((k, i) => {
    const name = Club.tracks[i + 1].name
    const row = 986 + i * 127
    const complete = (i === 0 ? Club.buildStage(p) : Club.stops(p, k)) === 3
    const model = Club.getCar(k)
    const col = complete ? vermilion : navy
    c.save()
    c.translate(107, row - 1)
    c.rotate((i % 2 === 0 ? -1 : 1) * 0.12)
    c.strokeStyle = col
    c.lineWidth = 4
    c.beginPath()
    c.arc(0, 0, 45, 0, Math.PI * 2)
    c.stroke()
    c.setLineDash([4, 5])
    c.lineWidth = 2
    c.beginPath()
    c.arc(0, 0, 37, 0, Math.PI * 2)
    c.stroke()
    text(['BP', 'NH', 'GD', 'SB'][i], 0, 11, 'italic 1000 31', col, 'center')
    c.restore()
    text(name.toUpperCase(), 182, row - 5, 'italic 1000 34')
    text(
      model.name.toUpperCase() + (p.garage[k] ? '    /    OWNED' : ''),
      183,
      row + 32,
      'bold 23',
      col
    )
    const events = i === 0 ? SecondRuns.events : LongRuns.events[k]
    const legs = i === 0 ? ['cold', 'line', 'mill'] : Club.trips[k]
    legs.forEach((key, j) => {
      const x = 615 + 318 * j
      const t = i === 0 ? p.second?.[key]?.time : p.journey?.[k]?.times[key]
      const label = events[j].title
      text(label.toUpperCase(), x, row - 10, '900 23', navy, 'left', 292)
      text(time(t), x, row + 39, 'italic 1000 39', t ? vermilion : '#726857')
      alt.push(label + ' ' + (t ? time(t) : 'open'))
    })
    if (i < 3) rect(65, row + 61, 1470, 2, '#b6a98f')
  })
  rect(0, 1454, 1600, 66, navy)
  text('TREEHOUSE ARCADE     /     MIDNIGHT MOTOR CLUB', 65, 1496, '900 23', paper)
  text(
    'BLACKPINE     •     NEON HARBOR     •     GLASS DISTRICT     •     SUNBREAK',
    1530,
    1496,
    'bold 20',
    spot,
    'right'
  )
  showClubPrint(
    art,
    'Long-Way-Home-' + model + '-' + no,
    'Your road book',
    driver + ' · ' + alt.join(' · ')
  )
}
