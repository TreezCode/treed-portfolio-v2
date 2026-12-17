// A personal print from the current 3D bay. No account details or share requests.
window.GaragePrint = function (profile, slot, capture) {
  const art = document.createElement('canvas')
  art.width = 1440
  art.height = 1200
  const ink = '#111a28',
    paper = '#f8eacf',
    rust = '#b43f19'
  const c = art.getContext('2d')
  function rect(x, y, w, h, color = ink) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function type(text, x, y, font, color = ink, align = 'left', width = 1336) {
    c.font = font + 'px Arial'
    c.textAlign = align
    c.fillStyle = color
    c.fillText(text, x, y, width)
  }
  rect(0, 0, 1440, 1200, paper)
  capture((road) => {
    const w = road.width,
      h = road.height
    c.drawImage(road, w * 0.402, h * 0.203, w * 0.59, h * 0.612, 45, 146, 1350, 788)
  })
  for (let i = 0; i < 3; i++) {
    c.save()
    c.transform(1, 0, -0.43, 1, 67 + i * 23, 51)
    rect(0, 0, 18, 47, rust)
    c.restore()
  }
  type('SECOND KEYS', 149, 109, 'italic 1000 85')
  type('BLACKPINE   /   MOTOR WORKS', 1394, 70, '900 26', ink, 'right')
  type('MIDNIGHT MOTOR CLUB      •      BAY 02', 1394, 110, 'bold 22', rust, 'right')
  const a = Club.getCar(profile.starter)
  const b = Club.getCar('rookery')
  const plate = (id) => Club.spec(id, profile.garage[id]).plate
  const d = profile.second
  const id = profile.identity?.number || String(slot + 1).padStart(2, '0')
  const caption = (x, name, plate, color) => {
    rect(x, 971, 10, 69, color)
    type(name.toUpperCase(), x + 28, 998, 'italic 900 34', ink, 'left', 353)
    type(plate, x + 28, 1035, 'bold 24', ink, 'left', 350)
  }
  caption(47, a.name, 'FIRST CAR   /   ' + plate(a.id), profile.garage[a.id].paint)
  caption(485, b.name, 'RESTORED   /   ' + plate(b.id), profile.garage[b.id].paint)
  type('BUILT BY    /    Nº ' + id, 1390, 990, 'bold 21', rust, 'right')
  type(Club.driverName(profile, slot).toUpperCase(), 1390, 1037, 'italic 900 42', ink, 'right', 454)
  rect(46, 1071, 1348, 3)
  const clock = (n) =>
    Math.floor(n / 60) + ':' + (Math.floor((n % 60) * 100) / 100).toFixed(2).padStart(5, '0')
  const row = (x, label, t) => {
    type(label, x, 1137, 'bold 22')
    type(clock(t), x + 370, 1141, 'italic 900 36', rust, 'right')
  }
  row(47, '01  COLD START', d.cold.time)
  row(485, '02  THE OTHER LINE', d.line.time)
  row(962, '03  MILL LIGHTS', d.mill.time)
  showClubPrint(
    art,
    'Blackpine-Second-Keys-' + id,
    'Your Second Keys garage print',
    Club.driverName(profile, slot) + ' · ' + a.name + ' and Rookery S · Blackpine road test times'
  )
}
function showClubPrint(art, file, title, alt) {
  const dlg = document.createElement('dialog')
  dlg.id = 'garagePrint'
  dlg.setAttribute('aria-label', title)
  if (art.height > art.width * 0.9) dlg.className = 'lwPrint'
  art.setAttribute('aria-label', alt)
  art.setAttribute('role', 'img')
  dlg.append(art)
  const close = document.createElement('button'),
    save = document.createElement('button')
  close.textContent = 'Back'
  save.textContent = 'Save PNG ↓'
  save.className = 'go'
  close.onclick = () => dlg.close()
  save.onclick = () => {
    const a = document.createElement('a')
    a.download = file + '.png'
    a.href = art.toDataURL('image/png')
    a.click()
  }
  dlg.append(close, save)
  dlg.onclose = () => dlg.remove()
  document.getElementById('stage').append(dlg)
  dlg.showModal()
}
