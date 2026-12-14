import { clubPath } from '@/lib/midnight'
import type { ClubKeys } from './keepsakes'
import st from './room.module.css'

// The brasswork from the original clubhouse drawing. Only the paint,
// lettering and Bay 01 spare change when a driver returns.
export default function Keyring({ driver, starter }: ClubKeys) {
  const engraving = driver?.name || starter?.name
  const label = driver
    ? 'Driver’s license for ' + engraving + ', number ' + driver.number
    : 'Create driver’s license'
  return (
    <>
      <div className={st.peg} aria-hidden="true" data-spare={!!starter?.medal}>
        <div className={st.ring}>
          <svg aria-hidden="true" viewBox="0 0 300 410" fill="none">
            <defs>
              <linearGradient id="key-brass" x1=".16" y1=".13" x2=".84" y2=".74">
                <stop stopColor="#ffeca0" />
                <stop offset=".09" stopColor="#c77b34" />
                <stop offset=".19" stopColor="#ffac45" />
                <stop offset=".27" stopColor="#fff4c9" />
                <stop offset=".39" stopColor="#e9ab53" />
                <stop offset=".51" stopColor="#8a4a1b" />
                <stop offset=".61" stopColor="#ffd98d" />
                <stop offset=".79" stopColor="#ffc773" />
                <stop offset=".88" stopColor="#9c5326" />
                <stop offset="1" stopColor="#ffb647" />
              </linearGradient>
              <linearGradient id="key-blade">
                <stop stopColor="#ffe388" />
                <stop offset=".15" stopColor="#a04b19" />
                <stop offset=".19" stopColor="#ffc974" />
                <stop offset=".36" stopColor="#fff4bb" />
                <stop offset=".45" stopColor="#a2572a" />
                <stop offset=".56" stopColor="#eb9d3c" />
                <stop offset=".8" stopColor="#f4c052" />
                <stop offset="1" stopColor="#8d4311" />
              </linearGradient>
              <linearGradient id="key-blue" x1="0" y1="0" x2=".86" y2="1">
                <stop stopColor="#457885" />
                <stop offset=".3" stopColor="#14465a" />
                <stop offset=".5" stopColor="#113246" />
                <stop offset=".52" stopColor="#071828" />
                <stop offset="1" stopColor="#215968" />
              </linearGradient>
              <radialGradient id="key-rivet" cx=".3" cy=".2" r=".78">
                <stop stopColor="#fff5ab" />
                <stop offset=".2" stopColor="#ffbd58" />
                <stop offset=".57" stopColor="#bd6d29" />
                <stop offset=".84" stopColor="#72311b" />
                <stop offset="1" stopColor="#eca343" />
              </radialGradient>
              <radialGradient id="key-red" cx=".4" cy=".15" r=".94">
                <stop stopColor={starter?.paint || '#d56130'} />
                <stop offset=".5" stopColor={starter?.paint || '#8a271a'} />
                <stop offset="1" stopColor="#3b0e17" />
              </radialGradient>
              <radialGradient id="key-star">
                <stop stopColor="#fff5c7" stopOpacity=".9" />
                <stop offset=".22" stopColor="#ffad38" stopOpacity=".4" />
                <stop offset="1" stopColor="#f25d13" stopOpacity="0" />
              </radialGradient>
              <path
                id="key-glint"
                d="M0 -19 Q1 -2 16 0 Q1 1 0 19 Q-1 1 -16 0 Q-1 -1 0 -19Z"
                fill="#fff4c9"
              />
              <path
                id="key-fob"
                d="M0 107 Q7 107 13 115 L59 199 Q67 213 59 226 L12 311 Q0 327 -12 311 L-59 226 Q-67 213 -59 199 L-13 115 Q-7 107 0 107Z"
              />
              <filter id="key-grain">
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency=".6"
                  numOctaves="3"
                  stitchTiles="stitch"
                />
                <feColorMatrix type="saturate" values="0" />
                <feComposite in2="SourceGraphic" operator="in" />
                <feBlend in="SourceGraphic" mode="multiply" />
              </filter>
            </defs>
            <g filter="url(#key-grain)">
              <path
                d="M104 15 Q105 39 74 54 Q99 61 105 82 Q143 107 195 82 Q202 61 226 54 Q195 40 196 15 Q145 2 104 15Z"
                fill="#412017"
                stroke="#8d4b1e"
                strokeWidth="4"
              />
              <path
                d="M110 21 Q110 39 88 54 Q109 60 111 77 Q144 99 189 77 Q193 60 212 54 Q190 39 190 21 Q145 11 110 21Z"
                fill="none"
                stroke="url(#key-brass)"
                strokeWidth="1.7"
              />
              <g fill="url(#key-rivet)">
                <circle cx="111" cy="54" r="6" />
                <circle cx="189" cy="54" r="6" />
              </g>
              <circle cx="150" cy="93" r="57" stroke="#502416" strokeWidth="13" />
              <circle cx="150" cy="90" r="57" stroke="url(#key-brass)" strokeWidth="10" />
              <circle cx="150" cy="89" r="60" stroke="#ffeb94" strokeWidth="1.4" />
              <path d="M125 40H175L169 64H131Z" fill="url(#key-blade)" />
              <ellipse
                cx="150"
                cy="44"
                rx="25"
                ry="19"
                fill="url(#key-rivet)"
                stroke="url(#key-brass)"
                strokeWidth="3"
              />
              <path d="M140 39H160L165 49H136Z" fill="#5a2d15" />
              {starter?.medal && (
                <g data-key="spare" transform="translate(126 -6) rotate(40 0 118)">
                  <path
                    d="M-12 176H12V258H25V273H18V280H25V294H9V303H-12Z"
                    fill="url(#key-blade)"
                    stroke="#80401d"
                    strokeWidth="3"
                  />
                  <path
                    d="M-17 186C-72 171 -51 122 -18 121A18 18 0 0 1 18 121C51 122 72 171 17 186L16 202H-16Z"
                    fill="#103741"
                    stroke="url(#key-brass)"
                    strokeWidth="7"
                  />
                  <circle cy="120" r="6" stroke="url(#key-brass)" strokeWidth="3" />
                  <text
                    y="165"
                    x="-10"
                    textAnchor="middle"
                    fill="#ffda92"
                    fontFamily="Georgia,serif"
                    fontWeight="bold"
                    fontSize="26"
                  >
                    01
                  </text>
                  <path
                    d="M-18 206 H18M-15 214H15M-9 227V298M-14 119L-19 94"
                    stroke="url(#key-brass)"
                    strokeWidth="5"
                  />
                </g>
              )}
              <g transform="translate(166 0) rotate(22 0 129)">
                <path
                  d="M-18 217 H19V234H15V253L8 264L15 271L14 300L4 313L12 323V341L4 347L12 352L11 374L1 388L-13 376V253L-18 248Z"
                  fill="url(#key-blade)"
                  stroke="#7c401a"
                  strokeWidth="2"
                />
                <path d="M-10 248V376 M-3 270V383" stroke="#f9d47d" strokeWidth="3" />
                <path d="M-4 239V376" stroke="#7f401a" strokeWidth="3" />
                <path
                  d="M-51 130 Q-48 118 0 118 Q48 118 51 130 L42 210 L23 236 H-23L-42 210Z"
                  fill="#571f15"
                  stroke="#5a2314"
                  strokeWidth="8"
                />
                <path
                  d="M-51 126 Q-48 114 0 114 Q48 114 51 126 L42 206 L23 232 H-23L-42 206Z"
                  fill="url(#key-red)"
                  stroke="url(#key-brass)"
                  strokeWidth="4"
                />
                <path
                  d="M-43 130 Q-39 122 0 122 Q39 122 43 130 L35 204 L19 224 H-19L-35 204Z"
                  stroke="#f3a456"
                  strokeWidth="1.9"
                  strokeDasharray="4 4"
                />
                <rect
                  x="-22"
                  y="126"
                  width="44"
                  height="13"
                  rx="6"
                  fill="#351714"
                  stroke="url(#key-brass)"
                  strokeWidth="3"
                />
                <path
                  d="M-26 190L-8 154H3L-15 190ZM-11 190L7 154H18L0 190ZM4 190L22 154H33L15 190Z"
                  fill="url(#key-brass)"
                />
                <circle cy="207" r="5" fill="url(#key-rivet)" />
              </g>
              <g transform="translate(171 -3) rotate(-22 0 129)">
                <use
                  href="#key-fob"
                  transform="translate(2 5)"
                  fill="#452118"
                  stroke="#562e12"
                  strokeWidth="9"
                />
                <use
                  href="#key-fob"
                  fill="url(#key-blue)"
                  stroke="url(#key-brass)"
                  strokeWidth="6"
                />
                <use
                  href="#key-fob"
                  transform="translate(0 24) scale(.86 .89)"
                  stroke="#ffc573"
                  strokeWidth="1"
                />
                <g fill="#060f21" stroke="url(#key-brass)" strokeWidth="4">
                  <circle cy="130" r="8" />
                </g>
                <circle cy="198" r="24" fill="#ff9e4b" />
                <path
                  d="M-40 211L-14 189L-5 202L11 180L43 211Z"
                  fill="#143046"
                  stroke="#ffdb86"
                  strokeWidth="1.5"
                />
                <path d="M-39 216H39 M-32 222H32 M-20 228H20" stroke="#f6a357" strokeWidth="2.2" />
                <text
                  data-key="starter"
                  y="249"
                  textAnchor="middle"
                  fill="#ffda92"
                  fontFamily="Georgia,serif"
                  fontWeight="bold"
                  textLength={starter ? 58 : 38}
                  lengthAdjust="spacingAndGlyphs"
                  fontSize={starter ? 16 : 18}
                >
                  {starter?.engraving || 'M/C'}
                </text>
                <use href="#key-glint" transform="translate(0 156) scale(.55)" />
                <use href="#key-glint" transform="translate(0 272) scale(.6)" />
              </g>
              <path
                d="M125 135Q141 144 156 141M169 125L188 131"
                stroke="url(#key-brass)"
                strokeWidth="8"
                strokeLinecap="round"
              />
            </g>
            <g transform="translate(95 72)">
              <circle r="47" fill="url(#key-star)" />
              <use href="#key-glint" />
            </g>
            <g transform="translate(268 178)">
              <circle r="41" fill="url(#key-star)" />
              <use href="#key-glint" transform="scale(.63)" />
            </g>
            <g transform="translate(73 354)">
              <circle r="34" fill="url(#key-star)" />
              <use href="#key-glint" transform="scale(.6)" />
            </g>
          </svg>
        </div>
      </div>
      {engraving && (
        <a
          className={st.plaque}
          href={clubPath + '#license'}
          aria-label={label}
          title={label}
          data-personal={!!driver}
        >
          {driver && <span style={{ color: driver.color }}>#{driver.number}</span>}
          <svg viewBox="0 0 180 24" aria-hidden="true">
            <text
              fill="currentColor"
              y="18"
              x="90"
              textAnchor="middle"
              direction="ltr"
              unicodeBidi="plaintext"
              fontSize="18"
              textLength={engraving.toUpperCase().length > 8 ? 154 : undefined}
              lengthAdjust="spacingAndGlyphs"
            >
              {engraving}
            </text>
          </svg>
        </a>
      )}
    </>
  )
}
