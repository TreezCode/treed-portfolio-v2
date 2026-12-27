import ChamberVista from '@/components/portal-keeper/ChamberVista'
import type { Chamber, Keepsakes } from './keepsakes'
import Keyring from './Keyring'
import st from './heirlooms.module.css'

// The crystal sits on the brass axle at the center of each orrery. The
// inner facets clip a real ending from The Portal Keeper to the glass.
const lens = 'M60 17 94 34 104 65 93 100 60 119 27 100 16 65 26 34Z'
const rim = 'M60 3 104 25 116 65 103 108 60 133 17 108 4 65 16 25Z'

function Crystal({ room }: { room: Chamber }) {
  return (
    <svg viewBox="0 0 120 136" data-room={room} aria-hidden="true">
      <defs>
        <clipPath id="prism-lens">
          <path d={lens} />
        </clipPath>
        <linearGradient id="prism-gold" x2="0.7" y2="1">
          <stop stopColor="#ec8b47" />
          <stop offset=".25" stopColor="#ffffce" />
          <stop offset=".54" stopColor="#bb602b" />
          <stop offset=".82" stopColor="#fff0a3" />
          <stop offset="1" stopColor="#f48f3c" />
        </linearGradient>
        <linearGradient id="prism-cut" x2="0.53" y2="1">
          <stop stopColor="#fff4ff" />
          <stop offset=".4" stopColor="#bc76ff" />
          <stop offset=".65" stopColor="#58248b" />
          <stop offset="1" stopColor="#ffaee8" />
        </linearGradient>
        <radialGradient id="prism-glow">
          <stop stopColor="#fff7bd" />
          <stop offset="1" stopColor="#ff8b49" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="prism-gem" cx=".34" cy=".25" r=".8">
          <stop stopColor="#fff7d4" />
          <stop offset="1" stopColor="#ff583e" />
        </radialGradient>
        <path id="prism-star" d="M0-14 3-3 12 0 3 3 0 14 -3 3 -12 0 -3-3Z" fill="#fff6cd" />
      </defs>
      <g id="arcade-prism">
        <path d={rim} fill="url(#prism-cut)" stroke="#491737" strokeWidth="6" />
        <path
          d="M60 3 94 34 104 25ZM16 25 26 34 4 65ZM17 108 27 100 60 133ZM103 108 93 100 116 65Z"
          fill="#fff"
          opacity=".67"
        />
        <path
          d="M16 25 60 3 26 34ZM104 25 116 65 94 34ZM4 65 17 108 27 100ZM60 133 93 100 103 108Z"
          fill="#471664"
          opacity=".5"
        />
        <path d={rim} fill="none" stroke="url(#prism-gold)" strokeWidth="3.5" />
        <g clipPath="url(#prism-lens)">
          <path d={lens} fill="#0a1537" />
          <g transform="translate(60 68) scale(.245) translate(-380 -357)">
            {room === 'observatory' ? (
              <g transform="translate(380 357)">
                <circle r="138" fill="url(#prism-glow)" />
                <circle r="33" fill="#fff5b1" />
                {[0, 60, 120].map((angle) => (
                  <g key={angle} transform={'rotate(' + angle + ')'}>
                    <ellipse
                      rx="148"
                      ry="59"
                      fill="none"
                      stroke="url(#prism-gold)"
                      strokeWidth="6"
                    />
                    <circle
                      cx={angle === 60 ? -148 : 148}
                      r="22"
                      fill={angle ? '#9efefe' : '#ffa367'}
                    />
                  </g>
                ))}
              </g>
            ) : (
              <ChamberVista room={room} prefix="prism-" />
            )}
          </g>
          <path d="M10 87 65 12 111 26 84 29Q32 40 10 87Z" fill="#fff" opacity=".22" />
          <path d="M38 113Q79 106 111 75L91 115Z" fill="#eda5ff" opacity=".27" />
        </g>
        <path d={lens} fill="none" stroke="#ffeffd" strokeWidth="1.75" />
        <use href="#prism-star" transform="translate(24 33)" />
        <use href="#prism-star" transform="translate(95 98) scale(.7)" />
      </g>
    </svg>
  )
}

type Props = {
  shelf: Keepsakes
  clubhouse: boolean
  active: number | null
  still: boolean
}

export function Heirlooms({ shelf, clubhouse, active, still }: Props) {
  return (
    <>
      {shelf.vista && (
        <span
          className={st.crystal}
          style={{
            left: ((clubhouse ? 1179 : 1422) / 1672) * 100 + '%',
            top: ((clubhouse ? 245 : 226) / 941) * 100 + '%',
          }}
          data-lit={active === 2}
          data-still={still}
          aria-hidden="true"
        >
          <Crystal room={shelf.vista} />
        </span>
      )}
      {clubhouse && shelf.keys.starter && (
        <span className={st.keys} data-lit={active === 3} data-still={still} aria-hidden="true">
          <Keyring starter={shelf.keys.starter} />
        </span>
      )}
    </>
  )
}

// Both close-ups use the actual objects on the cabinets. Each driver's
// paint, engraving and optional second key update with the same save.
export function KeepsakeArt({ shelf, index }: { shelf: Keepsakes; index: number }) {
  if (index === 2 && shelf.vista) {
    return (
      <svg className={st.detail} viewBox="0 0 120 136" aria-hidden="true">
        <use href="#arcade-prism" />
      </svg>
    )
  }
  if (index === 3 && shelf.keys.starter) {
    return (
      <svg className={st.detail} viewBox="0 0 300 386" fill="none" aria-hidden="true">
        <use href="#arcade-ignition" />
      </svg>
    )
  }
  return null
}
