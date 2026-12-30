import { useId } from 'react'
import s from './die.module.css'

export type Action = 'side' | 'top' | 'repeat' | 'look' | 'move'
type Point = [number, number]
const R = 85
const yaw = 0.505,
  tilt = 0.676
const cos = Math.cos,
  sin = Math.sin
const dots: Record<number, Point[]> = {
  1: [[0, 0]],
  6: [
    [-40, -41],
    [-40, 0],
    [-40, 41],
    [40, -41],
    [40, 0],
    [40, 41],
  ],
  4: [
    [-40, -40],
    [-40, 40],
    [40, -40],
    [40, 40],
  ],
  5: [
    [-40, -40],
    [-40, 40],
    [40, -40],
    [40, 40],
    [0, 0],
  ],
}
const line = (from: number, to: number, t: number) => from + (to - from) * t
function ramp(t: number, from: number, to: number) {
  const x = Math.min(1, Math.max(0, (t - from) / (to - from)))
  return x * x * (3 - 2 * x)
}

// Project the visible faces as the reel. The four pivots up around
// the bottom edge. Holding the five toward us keeps each pip trackable.
export function DieTable({
  action,
  time,
  moved,
  previous,
  onPress,
}: {
  action: Action | null
  time: number
  moved: boolean
  previous: Action | null
  onPress: (move: Action) => void
}) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const paint = (name: string) => 'url(#' + id + name + ')'
  const live = action === 'move' ? ramp(time, 0, 0.66) : Number(moved)
  const side = action === 'side',
    repeat = action === 'repeat',
    look = action === 'look'
  const turns = action === 'top' || look
  const returning = previous === 'side' ? 1 - ramp(time, 0, 0.22) : 0
  const slide = side ? ramp(time, 0.42, 0.77) : 0
  const turn = turns ? ramp(time, 0.46, 0.825) : 0
  const theta = (turn * Math.PI) / 2
  const dx = 322 - 112 * live + 76 * (slide + returning)
  const amber = moved || action === 'move'
  const mint = '#98f6df',
    gold = '#ffd78e'
  const main = amber ? gold : mint
  const space = (x: number, y: number, z: number): Point => [
    dx + x * cos(yaw) + z * sin(yaw),
    339 - y * cos(tilt) + (z * cos(yaw) - x * sin(yaw)) * sin(tilt),
  ]
  const project = (x: number, y: number, z: number): Point =>
    space(R + (x - R) * cos(theta) + y * sin(theta), (R - x) * sin(theta) + y * cos(theta), z)
  const face = (n: number, position: (x: number, y: number) => Point) => {
    const [a, b] = position(0, 0),
      [u, v] = position(1, 0),
      [i, j] = position(0, 1)
    if ((u - a) * (j - b) - (v - b) * (i - a) < 0.001) return null
    return (
      <g transform={`matrix(${u - a} ${v - b} ${i - a} ${j - b} ${a} ${b})`}>
        <rect
          x="-85"
          y="-85"
          width="170"
          height="170"
          rx="12"
          fill={paint('face' + (n === 6 ? 4 : n === 4 && turn > 0.57 ? 1 : n))}
          stroke={main}
          strokeWidth="3"
        />
        <rect
          x="-81"
          y="-81"
          width="162"
          height="162"
          rx="10"
          fill={paint(amber ? 'grain' : 'grid')}
          stroke={main}
          strokeOpacity=".42"
          strokeWidth="2"
        />
        {dots[n].map(([x, y]) => (
          <g key={x + ',' + y} transform={`translate(${x},${y})`}>
            <circle cy="2" r="17.5" fill={amber ? '#fff7bb' : mint} />
            <circle r="17.5" fill={amber ? '#99552b' : '#70c7bb'} />
            <circle
              r="14.8"
              fill={n === 4 && turn > 0.96 ? (amber ? '#20695e' : gold) : '#08202a'}
            />
            <ellipse cx="-4" cy="-6" rx="6" ry="3.7" fill="#c7fff8" opacity=".23" />
          </g>
        ))}
      </g>
    )
  }
  const top = project(49, 2 * R, 0)
  const left = project(-R, R, 0)
  const old: Point = [322 + 49 * cos(yaw), 339 - 2 * R * cos(tilt) - 49 * sin(yaw) * sin(tilt)]
  const target = repeat ? [old[0], 339] : side ? [left[0] - 12, left[1]] : top
  const reach =
    action && action !== 'move'
      ? ramp(time, look ? 0.19 : 0.04, 0.43) * (1 - ramp(time, turns ? 0.685 : 0.77, 0.99))
      : 0
  const gx = line(366 - 86 * turn, target[0], reach)
  const gy = line(99, target[1], reach)
  const hx = 500 + (gx - 288) * 0.2,
    hy = 66 + 55 * reach
  const floor = space(2 * R * sin(theta), 0, 0)
  const flash = look ? Math.sin(Math.PI * ramp(time, 0.025, 0.36)) : 0
  const beam = side ? left : repeat ? [old[0], 339] : top
  const colors = amber
    ? [
        ['#fff1ad', '#f59d28'],
        ['#ffbc50', '#ae4422'],
        ['#ffd462', '#e36723'],
      ]
    : [
        ['#50b6ab', '#176a70'],
        ['#167075', '#10424b'],
        ['#308886', '#0c4e58'],
      ]
  return (
    <svg
      className={s.table}
      aria-hidden="true"
      viewBox="0 0 600 436"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        {['face1', 'face4', 'face5', 'arm', 'plate'].map((name, index) => {
          const pair = [...colors, ['#fffce8', '#548190'], ['#fffceb', '#96b6b4']][index]
          return (
            <linearGradient
              key={name}
              id={id + name}
              x1="0"
              y1="0"
              x2={index < 3 ? '.45' : '.1'}
              y2="1"
            >
              <stop stopColor={pair[0]} />
              <stop offset="1" stopColor={pair[1]} />
            </linearGradient>
          )
        })}
        <pattern id={id + 'grid'} patternUnits="userSpaceOnUse" width="17" height="17">
          <path d="M17 0H0V17" stroke="#abfff3" strokeOpacity=".46" fill="none" />
        </pattern>
        <pattern id={id + 'grain'} patternUnits="userSpaceOnUse" width="14" height="17">
          <path d="M3 4h1M9 12h2" stroke="#fff4b6" strokeWidth="2" opacity=".42" />
        </pattern>
      </defs>
      <g stroke={main} strokeWidth="1.4" strokeOpacity=".27">
        <ellipse cx="300" cy="305" rx="310" ry="125" fill="#07222b" />
        <ellipse cx="300" cy="300" rx="310" ry="125" fill="#113942" />
        <ellipse cx="300" cy="300" rx="296" ry="116" fill="none" />
        <ellipse
          cx="300"
          cy="300"
          rx="290"
          ry="113"
          strokeWidth="5"
          strokeDasharray="1 12"
          fill="none"
        />
      </g>
      <g opacity={1 - live} transform="matrix(.85 -.19 .44 .5 300 300)">
        <rect
          x="-259"
          y="-162"
          width="518"
          height="324"
          rx="22"
          fill={paint('grid')}
          stroke={mint}
          strokeWidth="2.5"
        />
      </g>
      <g transform={`translate(${111 - 42 * live},${297 - 95 * live}) scale(${0.94 - 0.2 * live})`}>
        <ellipse cy="27" rx="76" ry="24" fill="#021620" />
        {[0, 1, 2, 3].map((n) => (
          <g key={n} transform={`translate(0 ${-23 * n})`}>
            <path
              d="M-75 0C-67 39 66 39 75 0Z"
              fill={paint('plate')}
              stroke="#0c2e36"
              strokeWidth="3"
            />
            <ellipse rx="74" ry="22" fill="#fff8dc" stroke="#e9b458" strokeWidth="3" />
            <ellipse rx="62" ry="17" fill={paint('plate')} stroke="#986941" strokeWidth="2" />
            <ellipse cy="3" rx="46" ry="12" fill="#fcf3d9" />
          </g>
        ))}
      </g>
      <ellipse cx={floor[0]} cy={floor[1]} rx="109" ry="54" fill="#001821" fillOpacity=".82" />
      {face(1, (x, y) => project(x, 2 * R, y))}
      {face(6, (x, y) => project(x, 0, -y))}
      {face(4, (x, y) => project(-R, R - y, x))}
      {face(5, (x, y) => project(x, R - y, R))}

      {moved && !turn && (
        <g stroke={gold} fill="none" strokeWidth="2" opacity=".88">
          <circle cx={old[0]} cy={old[1]} r="23" strokeDasharray="5 5" />
          <path d={`M${old[0] - 13} ${old[1]}h26m-13 -13v26`} />
          <text x={old[0] + 36} y={old[1] + 6} fill={gold} fontSize="21" stroke="none">
            Old spot
          </text>
        </g>
      )}
      {flash > 0 && (
        <path d={`M366 77L${dx - 115} 341H${dx + 115}Z`} opacity={0.34 * flash} fill={mint} />
      )}
      <g strokeLinejoin="round" strokeLinecap="round">
        <path
          d={`M642 44L${hx} ${hy}L${gx} ${gy - 60}`}
          stroke="#05232e"
          strokeWidth="48"
          fill="none"
        />
        <path
          d={`M642 44L${hx} ${hy}L${gx} ${gy - 60}`}
          stroke={paint('arm')}
          strokeWidth="40"
          fill="none"
        />
        <path
          d={`M642 44L${hx} ${hy}L${gx} ${gy - 60}`}
          stroke="#17414c"
          strokeWidth="11"
          fill="none"
        />
        <circle cx={hx} cy={hy} r="27" stroke="#fff1bd" fill="#15414b" strokeWidth="4" />
        <circle cx={hx} cy={hy} r="15" fill="#031e26" stroke={main} strokeWidth="3" />
        <g transform={`translate(${gx},${gy})`} stroke="#072834" strokeWidth="3">
          {[-1, 1].map((d) => (
            <g key={d} transform={`translate(${d * (18 + 16 * (1 - reach))},0)`}>
              <rect x="-8" y="-44" width="16" height="39" rx="5" fill={paint('arm')} />
              <rect
                x="-10"
                y="-17"
                width="20"
                height="17"
                rx="4"
                fill="#0c3039"
                stroke="#88c7b7"
                strokeWidth="2"
              />
            </g>
          ))}
          <rect x="-38" y="-89" width="76" height="41" rx="14" fill={paint('arm')} />
          <rect x="-56" y="-68" width="112" height="32" rx="9" fill={paint('arm')} />
          <rect x="-47" y="-58" width="94" height="12" rx="6" fill="#102d33" />
          <circle cy="-53" r="25" fill="#103440" stroke={gold} />
          <circle cy="-53" r="15" stroke={mint} fill="#16716c" />
          <circle cx="-5" cy="-58" r="5" stroke="none" fill="#efffed" />
        </g>
      </g>
      {reach > 0.865 && (
        <circle cx={beam[0]} cy={beam[1]} r="21" stroke={gold} strokeWidth="4" fill="#ffc55955" />
      )}
      {slide > 0.2 && (
        <path
          d="M210 380h53m-13 -12 13 12-13 12"
          fill="none"
          stroke={gold}
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {time === 1 && !turns && (
        <g className={s.hit}>
          <path
            d={
              'M' +
              [
                project(-R, 0, -R),
                project(-R, 2 * R, -R),
                project(-R, 2 * R, R),
                project(R, 2 * R, R),
                project(R, 0, R),
                project(-R, 0, R),
              ]
                .map((p) => p.join(','))
                .join('L') +
              'Z'
            }
            fill="transparent"
            onClick={() => onPress(moved ? 'look' : 'side')}
          />
          <path
            d={
              'M' +
              [
                project(-R, 2 * R, -R),
                project(R, 2 * R, -R),
                project(R, 2 * R, R),
                project(-R, 2 * R, R),
              ]
                .map((p) => p.join(','))
                .join('L') +
              'Z'
            }
            fill="transparent"
            onClick={() => onPress(moved ? 'look' : 'top')}
          />
          {moved && !turns && (
            <circle
              cx={old[0]}
              cy={old[1]}
              r="45"
              fill="transparent"
              onClick={() => onPress('repeat')}
            />
          )}
        </g>
      )}
    </svg>
  )
}
