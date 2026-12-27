/** All six tables share the same ray tracing, hint and scoring rules. */
export type Point = { x: number; y: number }
type Direction = 'up' | 'right' | 'down' | 'left'
export type Instrument = Point & {
  id: string
  kind: 'mirror' | 'splitter'
  links: string[]
  twoStops?: boolean
}
export type Chamber = {
  id: string
  name: string
  source: Point & { direction: Direction }
  targets: Point[]
  instruments: Instrument[]
  start: number[]
  solution: number[]
  par: number
  rule: string
  nudge: string
  clue: string
  ending: string
}
export type Trace = {
  segments: { from: Point; to: Point }[]
  lit: number[]
  solved: boolean
  paths: string[]
}

const mirror = (id: string, x: number, y: number, ...links: string[]): Instrument => ({
  id,
  x,
  y,
  links,
  kind: 'mirror',
})
const splitter = (id: string, x: number, y: number): Instrument => ({
  id,
  x,
  y,
  links: [],
  kind: 'splitter',
})

// 0 = rising diagonal, 1 = falling diagonal, 2 = open. The optical solution
// seeds the hint search only. A win always comes from tracing the actual rays.
export const chambers: Chamber[] = [
  {
    id: 'observatory',
    name: 'The Sleeping Observatory',
    source: { x: 0, y: 5, direction: 'right' },
    targets: [{ x: 5, y: 1 }],
    instruments: [
      { ...mirror('A', 2, 5), twoStops: true },
      { ...mirror('B', 2, 1), twoStops: true },
    ],
    start: [1, 1],
    solution: [0, 0],
    par: 2,
    rule: 'Tap a brass letter to turn its mirror. Guide the light from the lantern to the numbered socket.',
    nudge: 'Start at the lantern. Which mirror does the light hit first?',
    clue: 'Turn A to send the beam up to B. Turn B to send it across to the socket.',
    ending: 'A flower opens in the starlight. Beyond the arch, a glasshouse is stirring.',
  },
  {
    id: 'glasshouse',
    name: 'The Curious Glasshouse',
    source: { x: 0, y: 4, direction: 'right' },
    targets: [{ x: 2, y: 5 }],
    instruments: [
      mirror('A', 1, 1),
      mirror('B', 3, 1),
      mirror('C', 5, 1),
      mirror('D', 1, 4),
      mirror('E', 5, 5),
    ],
    start: [2, 0, 0, 2, 1],
    solution: [0, 2, 1, 0, 0],
    par: 7,
    rule: 'Tap a mirror to turn it. On the third stop the glass swings clear and light travels straight through.',
    nudge: 'Trace a path backward from the socket. Which mirror can send it light?',
    clue: 'Bring the beam up the left side, across the roof and down the right. Leave the middle of the roof open.',
    ending: 'A single leaf unfurls. Then the whole greenhouse leans toward the light.',
  },
  {
    id: 'tide',
    name: 'The Tidal Engine',
    source: { x: 0, y: 3, direction: 'right' },
    targets: [
      { x: 4, y: 0 },
      { x: 5, y: 2 },
    ],
    instruments: [
      mirror('A', 1, 1),
      mirror('B', 4, 1),
      splitter('C', 1, 3),
      mirror('D', 3, 3),
      mirror('E', 3, 5),
      mirror('F', 5, 5),
    ],
    start: [1, 2, 1, 2, 0, 1],
    solution: [0, 0, 0, 1, 1, 0],
    par: 9,
    rule: 'Violet splitters send one ray straight ahead and reflect a second. Light both sockets at once.',
    nudge: 'The glass at C feeds two paths. Watch what changes when it turns.',
    clue: 'One branch climbs toward A. Send the other down through D so it can reach F.',
    ending:
      'The two tides meet beneath the pier. An old wheel dips into the water and begins to turn.',
  },
  {
    id: 'kiln',
    name: 'The Ember Kiln',
    source: { x: 3, y: 6, direction: 'up' },
    targets: [
      { x: 0, y: 1 },
      { x: 3, y: 2 },
    ],
    instruments: [
      mirror('A', 1, 1),
      mirror('B', 3, 1, 'A'),
      mirror('C', 5, 1),
      splitter('D', 1, 3),
      mirror('E', 5, 3, 'G'),
      mirror('F', 1, 5, 'C'),
      mirror('G', 3, 5),
    ],
    start: [0, 1, 0, 1, 2, 2, 2],
    solution: [1, 0, 1, 0, 0, 1, 1],
    par: 11,
    rule: 'A cyan arrow joins two gears. Tap the tail to turn both mirrors. Tap the tip to turn just that mirror.',
    nudge: 'The socket above the lamp looks easy. You’ll need to let it go dark for a while.',
    clue: 'Route the beam left to F, then up to D. Set the tail of each arrow before fixing its tip.',
    ending: 'A tiny bell rings in the cooling glass. Inside it, a spark the color of sunset.',
  },
  {
    id: 'orrery',
    name: 'The Violet Orrery',
    source: { x: 6, y: 3, direction: 'left' },
    targets: [
      { x: 0, y: 1 },
      { x: 5, y: 0 },
      { x: 2, y: 4 },
    ],
    instruments: [
      mirror('A', 1, 1, 'H'),
      mirror('B', 3, 1, 'A'),
      mirror('C', 4, 1),
      mirror('D', 5, 1),
      mirror('E', 1, 3, 'C'),
      splitter('F', 3, 3),
      splitter('G', 5, 3),
      mirror('H', 2, 5, 'B'),
      mirror('I', 5, 5, 'E'),
    ],
    start: [1, 0, 2, 1, 2, 0, 1, 0, 2],
    solution: [1, 0, 2, 0, 1, 1, 0, 1, 0],
    par: 13,
    rule: 'Three gears form a loop. A tap turns just the mirror you touch and the next one along its arrow.',
    nudge:
      'Want to move just one mirror in the triangle? Think about what happens after three turns.',
    clue: 'For one step at A alone, tap A twice, H once and B twice. The other two mirrors each make a full turn.',
    ending:
      'The three wandering moons slip into step. For one long breath, all their shadows disappear.',
  },
  {
    id: 'garden',
    name: 'The Quiet Sky Garden',
    source: { x: 0, y: 3, direction: 'right' },
    targets: [
      { x: 3, y: 0 },
      { x: 4, y: 2 },
      { x: 1, y: 6 },
      { x: 6, y: 5 },
    ],
    instruments: [
      mirror('A', 1, 1, 'D'),
      splitter('B', 3, 1),
      mirror('C', 5, 1, 'G'),
      mirror('D', 5, 2, 'I'),
      splitter('E', 1, 3),
      splitter('F', 2, 3),
      mirror('G', 5, 3, 'H'),
      mirror('H', 2, 4, 'C'),
      mirror('I', 1, 5, 'A'),
      mirror('J', 2, 5, 'K'),
      mirror('K', 5, 5, 'I'),
    ],
    start: [2, 1, 0, 0, 1, 0, 0, 1, 1, 2, 1],
    solution: [0, 0, 1, 0, 0, 1, 1, 2, 0, 0, 1],
    par: 17,
    rule: 'Three splitters, four sockets. Bring every branch to life together. Each arrow turns only the next gear.',
    nudge: 'Start with the splitters. Each one has to reach a different corner of the garden.',
    clue: 'Send E upward, B upward and F down. One bottom route runs straight through H. The other leaves the table on the right.',
    ending:
      'Four stars open like flowers. From the garden you can see the lamp in the observatory, still burning.',
  },
]

const vectors: Record<Direction, Point> = {
  right: { x: 1, y: 0 },
  left: { x: -1, y: 0 },
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
}

export function traceChamber(room: Chamber, turns: number[]): Trace {
  const segments: Trace['segments'] = []
  const lit = new Set<number>()
  const paths: string[] = []
  const visited = new Set<string>()
  const rays = [{ from: room.source as Point, delta: vectors[room.source.direction], path: 'Lamp' }]
  // Split rays may reconverge or loop. Each instrument has at most four
  // outgoing directions, and an identical outgoing ray needs tracing once.
  while (rays.length) {
    const { from, delta, path } = rays.pop()!
    const key = [from.x, from.y, delta.x, delta.y].join(',')
    if (visited.has(key)) {
      paths.push(path + ' → returning ray')
      continue
    }
    visited.add(key)
    let x = from.x
    let y = from.y
    while (true) {
      x += delta.x
      y += delta.y
      if (x < 0 || y < 0 || x > 6 || y > 6) {
        segments.push({ from, to: { x: x - delta.x / 2, y: y - delta.y / 2 } })
        paths.push(path + ' → edge')
        break
      }
      const index = room.instruments.findIndex((piece) => piece.x === x && piece.y === y)
      const target = room.targets.findIndex((socket) => socket.x === x && socket.y === y)
      const lamp = x === room.source.x && y === room.source.y
      if (index < 0 && target < 0 && !lamp) continue
      const to = { x, y }
      segments.push({ from, to })
      if (target >= 0) {
        lit.add(target)
        paths.push(path + ' → socket ' + (target + 1))
      } else if (lamp) {
        paths.push(path + ' → lamp')
      } else {
        const piece = room.instruments[index]
        const outgoing = { from: to, path: path + ' → ' + piece.id }
        if (piece.kind === 'splitter' || turns[index] === 2) rays.push({ ...outgoing, delta })
        if (turns[index] !== 2) {
          const sign = turns[index] === 0 ? -1 : 1
          rays.push({ ...outgoing, delta: { x: delta.y * sign, y: delta.x * sign } })
        }
      }
      break
    }
  }
  return { segments, lit: [...lit].sort(), solved: lit.size === room.targets.length, paths }
}

function stops(piece: Instrument) {
  return piece.kind === 'splitter' || piece.twoStops ? 2 : 3
}

export function turnInstrument(room: Chamber, turns: number[], index: number): number[] {
  const piece = room.instruments[index]
  return turns.map((value, i) =>
    index === i || piece.links.includes(room.instruments[i].id)
      ? (value + 1) % stops(room.instruments[i])
      : value
  )
}

// Reverse breadth-first search, built only when a player asks for an exact turn.
// Store one byte per configuration. Packing the mixed two/three-stop dials keeps
// the largest table to 52,488 bytes and avoids allocating a graph of arrays.
const guides = new WeakMap<Chamber, Int8Array>()
function keyFor(room: Chamber, turns: number[]) {
  return turns.reduceRight((key, turn, i) => key * stops(room.instruments[i]) + turn, 0)
}

function guideFor(room: Chamber) {
  const cached = guides.get(room)
  if (cached) return cached
  let size = 1
  const places = room.instruments.map((piece) => {
    const stride = size
    const radix = stops(piece)
    size *= radix
    return { stride, radix }
  })
  const effects = room.instruments.map((piece, i) =>
    places.filter((_, j) => i === j || piece.links.includes(room.instruments[j].id))
  )
  // Reverse expansion in order of distance from the lamp makes a hint
  // prefer the first instrument along a winning path among equal choices.
  const order: number[] = []
  for (const { to } of traceChamber(room, room.solution).segments) {
    const index = room.instruments.findIndex((piece) => piece.x === to.x && piece.y === to.y)
    if (index >= 0 && !order.includes(index)) order.unshift(index)
  }
  const next = new Int8Array(size).fill(-1)
  const queue = new Uint32Array(size)
  let length = 1
  queue[0] = keyFor(room, room.solution)
  next[queue[0]] = -2
  for (let head = 0; head < length; head++) {
    const key = queue[head]
    for (const i of order) {
      let previous = key
      for (const { stride, radix } of effects[i]) {
        const digit = Math.floor(key / stride) % radix
        previous += digit === 0 ? stride * (radix - 1) : -stride
      }
      if (next[previous] !== -1) continue
      next[previous] = i
      queue[length++] = previous
    }
  }
  guides.set(room, next)
  return next
}

export function nextInstrument(room: Chamber, turns: number[]): number {
  return guideFor(room)[keyFor(room, turns)]
}

export function chamberHint(room: Chamber, turns: number[], level: number): string {
  if (traceChamber(room, turns).solved) return 'Every socket is lit. Step through the portal.'
  if (level === 1) return room.nudge
  if (level === 2) return room.clue
  const i = nextInstrument(room, turns)
  const instrument = room.instruments[i]
  if (!instrument) return 'Reset this table to follow the guided route.'
  const link = instrument.links.length
    ? ' This also turns ' + instrument.links.join(' and ') + '.'
    : ''
  return 'Tap ' + instrument.kind + ' ' + instrument.id + ' once.' + link
}

export type TableState = { turns: number[]; moves: number; entered: boolean }
export type RoomProgress = { state: TableState; best: number | null }
export type Journey = {
  active: string
  last?: string
  bonus?: boolean
  observatoryComplete: boolean
  rooms: Record<string, RoomProgress>
}

export const freshTable = (room: Chamber): TableState => ({
  turns: [...room.start],
  moves: 0,
  entered: false,
})
export function newJourney(): Journey {
  return {
    active: 'observatory',
    observatoryComplete: false,
    rooms: Object.fromEntries(
      chambers.map((room) => [room.id, { state: freshTable(room), best: null }])
    ),
  }
}

const validMoves = (n: unknown): n is number =>
  typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 && n < 1_000_000

// A malformed new save cannot overwrite the original observatory save.
export function parseJourney(raw: string | null): Journey | null {
  if (!raw || raw.length > 8192) return null
  try {
    const saved = JSON.parse(raw)
    if (
      saved?.version !== 1 ||
      typeof saved.observatoryComplete !== 'boolean' ||
      !chambers.some((room) => room.id === saved.active)
    )
      return null
    const clean = newJourney()
    clean.active = saved.active
    clean.observatoryComplete = saved.observatoryComplete
    if (saved.bonus === true && saved.active === 'observatory') clean.bonus = true
    for (const room of chambers) {
      // The original five-table save kept the Observatory in its own slot.
      // Preserve completion without inventing a score for that older puzzle.
      if (room.id === 'observatory' && saved.rooms?.observatory === undefined) continue
      const { state, best } = saved.rooms[room.id]
      const { turns, moves, entered } = state
      if (
        !Array.isArray(turns) ||
        turns.length !== room.instruments.length ||
        !turns.every(
          (turn, i) => Number.isInteger(turn) && turn >= 0 && turn < stops(room.instruments[i])
        ) ||
        !validMoves(moves) ||
        typeof entered !== 'boolean' ||
        (best !== null && (!validMoves(best) || best < room.par)) ||
        (moves < room.par && traceChamber(room, turns).solved) ||
        (entered && (best === null || best > moves || !traceChamber(room, turns).solved))
      )
        return null
      if (room.id === 'observatory' && best !== null) clean.observatoryComplete = true
      clean.rooms[room.id] = { state: { turns, moves, entered }, best }
    }
    if (
      (saved.last === 'observatory' && clean.observatoryComplete) ||
      (typeof saved.last === 'string' && clean.rooms[saved.last]?.best != null)
    )
      clean.last = saved.last
    return clean
  } catch {
    return null
  }
}
export function serializeJourney(journey: Journey) {
  return JSON.stringify({ version: 1, ...journey })
}
