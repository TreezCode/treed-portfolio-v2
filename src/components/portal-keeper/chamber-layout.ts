import type { Instrument } from './chambers'

export const pos = (axis: number) => 80 + 100 * axis

// The cyan drive belts wind between the fixtures, clear of the straight rays.
// These cubic handles are in lattice units. The arrow follows the curve tangent.
const rails: Record<string, number[]> = {
  'kiln:BA': [2.7, 0.34, 1.3, 0.34],
  'kiln:EG': [4.95, 4.3, 4.1, 4.94],
  'kiln:FC': [2.6, 4.6, 4.1, 3.3, 0.59],
  'orrery:AH': [0.1, 2, 0.15, 5.28],
  'orrery:BA': [2.65, 0.28, 1.28, 0.3],
  'orrery:EC': [2, 2.4, 3.62, 2.45, 0.39],
  'orrery:HB': [4.6, 4.9, 4.1, 2.6, 0.72],
  'orrery:IE': [4.5, 3.5, 3.1, 3.6, 0.36],
  'garden:AD': [2.17, 2.35, 4.58, 0.65],
  'garden:CG': [6, 1.25, 5.94, 2.83, 0.34],
  'garden:DI': [4.62, 3.38, 3.6, 2.44, 0.59],
  'garden:GH': [4.49, 3.79, 4.23, 4.07],
  'garden:HC': [7.27, 5.32, 6.83, 0.24],
  'garden:IA': [0.26, 4.52, 0.37, 1.67, 0.38],
  'garden:JK': [3.52, 4.45, 4.57, 4.34],
  'garden:KI': [4.99, 6.52, 0.87, 6.54],
}

export function beltPath(room: string, from: Instrument, to: Instrument) {
  const [x1, y1, x2, y2, t = 0.5] = rails[room + ':' + from.id + to.id] ?? [
    from.x,
    from.y,
    to.x,
    to.y,
  ]
  const u = 1 - t
  function arrow(a: number, b: number, c: number, d: number) {
    const p = u * u * a + 2 * u * t * b + t * t * c
    const q = u * u * b + 2 * u * t * c + t * t * d
    return [pos(u * p + t * q), q - p]
  }
  // This long coupling passes between the two adjacent splitters.
  const alongSplitters = room === 'garden' && from.id === 'D' && to.id === 'I'
  const end = alongSplitters ? { x: 2.44, y: 2.37 } : to
  const [x, dx] = arrow(from.x, x1, x2, end.x)
  const [y, dy] = arrow(from.y, y1, y2, end.y)
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI
  const d =
    `M${pos(from.x)} ${pos(from.y)} C${pos(x1)} ${pos(y1)} ${pos(x2)} ${pos(y2)} ${pos(end.x)} ${pos(end.y)}` +
    (alongSplitters ? ' C262 306 230 332 230 380 C230 437 170 470 176 536 L180 580' : '')
  return { d, x, y, angle }
}
