// Each door frames a small scene from its room's ending.
const horizon: Record<string, string> = {
  observatory: '#59e2cd',
  glasshouse: '#58d5ac',
  tide: '#56cde7',
  kiln: '#ff683f',
  orrery: '#bd88ef',
  garden: '#ffa9b4',
}

const leaf = 'M0 0 C-54 -37 -17 -108 0 -116 C18 -92 44 -36 0 0Z'

function Garden({ prefix, finale }: { prefix: string; finale: boolean }) {
  const edge = horizon[finale ? 'garden' : 'glasshouse']
  return (
    <>
      {finale && (
        <g transform="translate(389 396)">
          <path
            d="M-30 -42L35 -126 49 -115 -9 -30"
            fill="#294459"
            stroke="#f6b574"
            strokeWidth="4"
          />
          <path d="M18 -111L38 -95M28 -124L48 -110" stroke="#ffdfae" strokeWidth="4" />
          <path d="M-65 85V0A65 65 0 0 1 65 0V85" fill="#142440" stroke="#f6b574" strokeWidth="4" />
          <path
            d="M-34 0 Q-35 -39 0 -65 Q35 -39 34 0 M-55 18V56M-37 18V56M37 18V56M55 18V56"
            fill="none"
            stroke="#c68368"
            strokeWidth="3"
          />
          <path
            d="M-70 0H70M-70 7H70 M-18 60V30A18 18 0 0 1 18 30V60"
            fill="#ffe7a1"
            stroke="#f6b574"
            strokeWidth="4"
          />
          <circle cy="44" r="70" fill={`url(#${prefix}glow)`} />
        </g>
      )}
      <path d="M145 548Q375 386 609 535V621H145Z" fill="#0d2631" stroke={edge} strokeWidth="4" />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => (
        <g
          key={i}
          transform={`translate(${177 + 37 * i} ${575 - 54 * Math.sin(i * 0.28)}) rotate(${i % 2 ? 31 : -33}) scale(${0.5 + Math.sin(i * 3.73) * 0.16})`}
        >
          <path d={leaf} fill="#235364" stroke={edge} strokeWidth="2" />
          <path d="M0 0 Q-39 -52 0 -116Z" fill="#061934" />
        </g>
      ))}
      {finale ? (
        [
          [249, 400],
          [306, 324],
          [478, 339],
          [505, 432],
        ].map(([x, y], i) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <path
              d={`M0 0 Q${i % 2 ? 31 : -31} 67 0 ${525 - y}`}
              stroke="#ffd890"
              fill="none"
              strokeWidth="3"
            />
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <path
                key={a}
                d={leaf}
                transform={`rotate(${a + i * 15}) scale(.45)`}
                fill="#e47087"
                stroke="#ffddae"
                strokeWidth="3"
              />
            ))}
            <circle r="63" fill={`url(#${prefix}glow)`} />
            <use href={'#' + prefix + 'star'} />
          </g>
        ))
      ) : (
        <>
          <path d="M386 519Q359 404 392 285" stroke="#95e7b7" strokeWidth="8" fill="none" />
          {[
            [387, 468, -59],
            [377, 430, 54],
            [376, 375, -39],
            [381, 337, 46],
            [388, 303, -9],
          ].map(([x, y, angle], i) => (
            <g
              key={y}
              transform={`translate(${x} ${y}) rotate(${angle}) scale(${1.15 - i * 0.09})`}
            >
              <path d={leaf} fill="#41dcab" stroke="#ddffb6" strokeWidth="2.5" />
              <path d="M0 0 C18 -20 43 -62 0 -116Z" fill="#0a7466" />
              <path
                d="M0 0V-108M0 -35L-22 -63M0 -57L-14 -79M0 -29L19 -58M0 -48L16 -77"
                stroke="#dcff97"
                fill="none"
                strokeWidth="1.3"
              />
              <circle cy="-114" r="22" fill={`url(#${prefix}glow)`} />
            </g>
          ))}
        </>
      )}
    </>
  )
}

function GoldenFlower({ prefix }: { prefix: string }) {
  const gold = `url(#${prefix}gold)`
  return (
    <g>
      <path d="M170 500Q370 440 603 502V596H170Z" fill="#082933" stroke="#64f2c8" strokeWidth="3" />
      <path d="M380 533Q354 406 380 327" fill="none" stroke="#6cd8ae" strokeWidth="8" />
      {[
        [-66, 477],
        [58, 488],
        [-43, 445],
        [72, 550],
        [-74, 567],
      ].map(([a, y]) => (
        <path
          key={y}
          d={leaf}
          transform={`translate(373 ${y}) rotate(${a})`}
          fill="#1b956e"
          stroke="#96f9bf"
          strokeWidth="3"
        />
      ))}
      <g transform="translate(380 323)">
        <circle r="147" fill="none" stroke={gold} strokeWidth="3" />
        <circle r="155" fill="none" stroke="#ffe588" strokeWidth="7" strokeDasharray="1 12" />
        {Array.from({ length: 16 }, (_, i) => (
          <path
            key={i}
            d={leaf}
            transform={`rotate(${i * 22.5}) scale(${i % 2 ? 0.76 : 1.06})`}
            fill={i % 2 ? '#ffa033' : gold}
            stroke="#fff4ac"
            strokeWidth="2.3"
          />
        ))}
        <circle r="36" fill={gold} stroke="#ffe8a6" strokeWidth="4" />
        <circle r="103" fill={`url(#${prefix}glow)`} />
        <use href={'#' + prefix + 'star'} transform="scale(1.55)" />
      </g>
    </g>
  )
}

function Waterwheel({ prefix }: { prefix: string }) {
  return (
    <>
      <g transform="translate(380 356)" stroke={`url(#${prefix}gold)`} fill="none">
        <g className="chamber-wheel">
          <circle r="121" strokeWidth="10" />
          <circle r="103" strokeWidth="5" />
          {Array.from({ length: 12 }, (_, i) => (
            <g key={i} transform={`rotate(${30 * i})`}>
              <path d="M0 -12L0 -127" stroke="#dd9447" strokeWidth="7" />
              <path d="M-25 -115L-18 -139H23L12 -115Z" fill="#5e361e" strokeWidth="3" />
              <circle cy="-111" r="4" fill="#ffe994" />
            </g>
          ))}
        </g>
        <circle r="25" fill="#142229" strokeWidth="5" />
        <use href={'#' + prefix + 'star'} />
      </g>
      <path d="M159 424Q339 492 595 430V604H159Z" fill="#115375" stroke="#affaff" strokeWidth="3" />
      {Array.from({ length: 22 }, (_, i) => (
        <path
          key={i}
          d={`M179 ${444 + i * 7}q64 42 187 22t247 -11`}
          fill="none"
          opacity={i % 4 ? 0.55 : 0.9}
          stroke={i % 4 ? '#06213e' : '#84f8ff'}
          strokeWidth={i % 4 ? 2 : 4}
          strokeDasharray={`${16 + i} ${37 - i * 0.8}`}
          strokeDashoffset={i * 19}
        />
      ))}
    </>
  )
}

function Bell({ prefix }: { prefix: string }) {
  return (
    <g transform="translate(380 336)" stroke={`url(#${prefix}gold)`} strokeWidth="6">
      <path d="M0 -228V-115" stroke="#edb16b" strokeWidth="4" />
      <circle cy="-94" r="20" fill="#8b331c" />
      <path d="M-111 75C-47 35 -110 -73 0 -82C110 -73 47 35 111 75Z" fill="#a2312699" />
      <path
        d="M-52 53Q-38 20 -44 -2T-25 -62"
        stroke="#ffd894"
        strokeWidth="10"
        strokeLinecap="round"
        fill="none"
      />
      <ellipse cy="77" rx="114" ry="25" fill="#481a26" />
      <ellipse cy="77" rx="95" ry="16" fill="#210e19" strokeWidth="2" />
      <circle cy="91" r="21" fill={`url(#${prefix}gem)`} />
      <circle cy="95" r="113" stroke="none" fill={`url(#${prefix}glow)`} />
      <use href={'#' + prefix + 'star'} transform="translate(0 93) scale(2)" stroke="none" />
    </g>
  )
}

function Moons({ prefix }: { prefix: string }) {
  return (
    <g transform="translate(380 318) rotate(-28)">
      {[101, 143, 179].map((r) => (
        <ellipse
          key={r}
          rx={r}
          ry={r * 0.45}
          stroke="#ffefc0"
          strokeWidth="1"
          strokeOpacity=".7"
          fill="none"
        />
      ))}
      {[-116, 0, 116].map((x) => (
        <g key={x} transform={`translate(${x} 0) rotate(28) scale(${x === 0 ? 1 : 0.53})`}>
          <circle r="69" fill={`url(#${prefix}moon)`} stroke="#ffddaf" strokeWidth="2" />
          <path
            d="M-91 -6C-110 16 -37 34 43 24Q106 17 86 0Q109 19 68 28C-9 49 -129 28 -91 -6Z"
            fill="#ffcf8f"
          />
        </g>
      ))}
    </g>
  )
}

export default function ChamberVista({ room, prefix }: { room: string; prefix: string }) {
  const glow = horizon[room]
  const gold = `url(#${prefix}gold)`
  const door = 'M180 585V334A200 200 0 0 1 580 334V585Z'
  return (
    <g className="chamber-vista">
      <defs>
        <clipPath id={prefix + 'frame'}>
          <path d={door} />
        </clipPath>
        <linearGradient id={prefix + 'dawn'} x2="0" y2="1">
          <stop stopColor="#030d21" />
          <stop offset=".4" stopColor="#16385b" />
          <stop offset=".61" stopColor={glow} />
          <stop offset=".7" stopColor="#ffcb85" />
          <stop offset="1" stopColor="#052140" />
        </linearGradient>
        <radialGradient id={prefix + 'moon'} cx=".32" cy=".23" r=".86">
          <stop stopColor="#fff6d5" />
          <stop offset=".22" stopColor="#efb5fc" />
          <stop offset=".75" stopColor="#613688" />
          <stop offset="1" stopColor="#1a113c" />
        </radialGradient>
      </defs>
      <circle cx="380" cy="360" r="295" fill="none" stroke={gold} strokeWidth="2" />
      <circle
        cx="380"
        cy="360"
        r="287"
        fill="none"
        stroke={gold}
        strokeWidth="7"
        strokeDasharray="1.6 9"
      />
      <path d={door} stroke="#07121f" strokeWidth="62" transform="translate(0 6)" />
      <path d={door} stroke={gold} strokeWidth="54" fill={`url(#${prefix}dawn)`} />
      <path d={door} stroke="#1b2234" strokeWidth="37" fill={`url(#${prefix}dawn)`} />
      <path
        d={door}
        stroke={gold}
        strokeWidth="28"
        strokeDasharray="2 12"
        fill={`url(#${prefix}dawn)`}
      />
      <g clipPath={`url(#${prefix}frame)`}>
        {Array.from({ length: 112 }, (_, i) => (
          <circle
            key={i}
            cx={180 + ((i * 73) % 400)}
            cy={151 + ((i * i * 47) % 241)}
            r={i % 5 ? 1 : 2.1}
            fill="#fff2ce"
            opacity={i % 3 ? 0.65 : 1}
          />
        ))}
        <path
          d="M150 453L244 385L322 439L416 401L485 413L600 365V592H150Z"
          fill="#122344"
          opacity=".47"
        />
        <path
          d="M160 432L218 411L267 436L314 422L462 473L543 412L602 458V596H160Z"
          fill="#091531"
          opacity=".63"
        />
        <path d="M165 521L246 453L374 485L405 470L468 484L588 445V596H165Z" fill="#031628" />
        {room === 'observatory' ? (
          <GoldenFlower prefix={prefix} />
        ) : room === 'tide' ? (
          <Waterwheel prefix={prefix} />
        ) : room === 'kiln' ? (
          <Bell prefix={prefix} />
        ) : room === 'orrery' ? (
          <Moons prefix={prefix} />
        ) : (
          <Garden prefix={prefix} finale={room === 'garden'} />
        )}
      </g>
      <path d={door} fill="none" stroke={gold} strokeWidth="11" />
      <path d="M154 611H606L629 632H131Z" fill="#0a1822" stroke={gold} strokeWidth="5" />
      <path d="M179 587H581L606 609H154Z" fill="#293336" stroke={gold} strokeWidth="5" />
      {[
        [380, 107],
        [155, 330],
        [605, 330],
        [155, 554],
        [605, 554],
      ].map(([x, y]) => (
        <g key={x + '-' + y} transform={`translate(${x} ${y})`}>
          <path d="M0 -32L20 0 0 32 -20 0Z" stroke={gold} strokeWidth="3" fill="#08111a" />
          <circle r="54" fill={`url(#${prefix}glow)`} className="chamber-lit" />
          <use href={'#' + prefix + 'star'} />
        </g>
      ))}
    </g>
  )
}
