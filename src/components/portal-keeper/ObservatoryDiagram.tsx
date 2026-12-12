import { POSITIONS, traceLight, type Mechanism, type PuzzleState } from './puzzle'

// The last decimal of a reflected ray can differ between the server and WebKit.
// Round only the projected SVG coordinates so hydration sees identical attributes.
const map = ([x, z]: readonly number[]) => [
  Math.round((250 + x * 44) * 100) / 100,
  Math.round((195 + z * 43) * 100) / 100,
]
export function ObservatoryDiagram({
  state,
  selected,
  onSelect,
}: {
  state: PuzzleState
  selected: Mechanism
  onSelect: (value: Mechanism) => void
}) {
  const light = traceLight(state)
  const [rx, ry] = map(POSITIONS.receiver)
  const [lx, ly] = map(POSITIONS.lens)
  const [sx, sy] = map(POSITIONS.source)
  if (state.entered)
    return (
      <svg
        className="keeper-diagram keeper-garden-diagram"
        viewBox="0 0 500 360"
        aria-hidden="true"
      >
        <circle cx="250" cy="160" r="109" fill="none" stroke="#5f9a9c" />
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <ellipse
            key={angle}
            cx="250"
            cy="130"
            rx="31"
            ry="72"
            fill="none"
            stroke="#ffcf80"
            transform={`rotate(${angle} 250 160)`}
          />
        ))}
        <circle cx="250" cy="160" r="16" fill="#ffcf80" />
        <text x="250" y="320" textAnchor="middle" fill="#faf4e5" fontSize="13">
          A sleeping world, awake again.
        </text>
      </svg>
    )
  return (
    <svg className="keeper-diagram" viewBox="0 0 500 360" aria-hidden="true">
      <rect x="28" y="24" width="444" height="308" rx="130" fill="#0b222d" stroke="#5c8694" />
      <rect
        x="34"
        y="30"
        width="432"
        height="296"
        rx="124"
        fill="none"
        stroke="#39616c"
        strokeDasharray="2 6"
      />
      <circle cx="250" cy="185" r="132" fill="none" stroke="#2b525e" />
      <circle cx="250" cy="185" r="117" fill="none" stroke="#2b525e" />
      <path
        d={`M${rx - 30} ${ry - 25}v-40a30 30 0 0 1 60 0v40`}
        fill={light.solved ? '#285e58' : '#041219'}
        stroke={light.solved ? '#ffcf80' : '#cc955a'}
        strokeWidth="5"
      />
      <text x={rx} y={ry - 34} textAnchor="middle" fill="#fcddaa" fontSize="10">
        PORTAL
      </text>
      {light.segments.map((segment, i) => {
        const [x1, y1] = map(segment.from),
          [x2, y2] = map(segment.to)
        return (
          <g key={i} stroke="#ffe7a6">
            <line x1={x1} y1={y1} x2={x2} y2={y2} opacity=".12" strokeWidth="10" />
            <line x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth="3" />
          </g>
        )
      })}
      <circle cx={sx} cy={sy} r="20" fill="#ffcf80" opacity=".2" />
      <circle cx={sx} cy={sy} r="13" fill="#ffcf80" />
      <circle cx={sx} cy={sy} r="9" fill="#fff6d7" />
      <text x={sx} y={sy + 32} fill="#e3eff0" textAnchor="middle" fontSize="13">
        Lantern
      </text>
      {(['mirrorA', 'mirrorB'] as const).map((id) => {
        const [x, y] = map(POSITIONS[id])
        const angle = state[id] * 22.5
        return (
          <g key={id} onClick={() => onSelect(id)} style={{ cursor: 'pointer' }}>
            {selected === id && (
              <circle cx={x} cy={y} r="33" stroke="#ffcf80" fill="none" strokeDasharray="2 5" />
            )}
            <circle
              cx={x}
              cy={y}
              r="28"
              fill="#133448"
              stroke={selected === id ? '#ffcf80' : '#699399'}
              strokeWidth="2"
            />
            <line
              x1={x - 25}
              y1={y}
              x2={x + 25}
              y2={y}
              transform={`rotate(${angle} ${x} ${y})`}
              stroke="#fff4cf"
              strokeWidth="5"
            />
            <text x={x + 35} y={y - 18} fill="#faf4e5" fontSize="14">
              {id === 'mirrorA' ? 'A' : 'B'}
            </text>
          </g>
        )
      })}
      <g onClick={() => onSelect('lens')} style={{ cursor: 'pointer' }}>
        {selected === 'lens' && (
          <circle cx={lx} cy={ly} r="29" stroke="#ffcf80" fill="none" strokeDasharray="2 5" />
        )}
        <circle
          cx={lx}
          cy={ly}
          r="24"
          fill="#163543"
          stroke={selected === 'lens' ? '#ffcf80' : '#cc955a'}
          strokeWidth="2"
          strokeDasharray={state.lensPlaced ? undefined : '4 4'}
        />
        {state.lensPlaced && (
          <path
            d={`M${lx} ${ly - 24}v10M${lx - 8} ${ly}h16M${lx} ${ly - 8}v16`}
            transform={`rotate(${state.lensStep * 90} ${lx} ${ly})`}
            stroke="#faf4e5"
            fill="none"
            strokeWidth="3"
          />
        )}
        <text x={lx} y={ly + 42} textAnchor="middle" fill="#e3eff0" fontSize="13">
          Lens
        </text>
      </g>
      <circle
        cx={rx}
        cy={ry}
        r="16"
        fill={light.receiverLit ? '#ba7930' : '#1a4650'}
        stroke="#ffcf80"
        strokeWidth="2"
      />
      <path
        d={`M${rx - 16} ${ry}h8M${rx - 5} ${ry}h10M${rx} ${ry - 5}v10`}
        stroke="#faf4e5"
        strokeWidth="2"
      />
      <text x={rx} y={ry + 42} textAnchor="middle" fill="#e3eff0" fontSize="13">
        Receiver
        <tspan x={rx} dy="16">
          notch left
        </tspan>
      </text>
    </svg>
  )
}
