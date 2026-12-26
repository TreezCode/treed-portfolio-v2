'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { Aperture, ScanSearch, Sparkles, RotateCcw, EyeOff } from 'lucide-react'
import st from './previews.module.css'

const exhibits = {
  presentsphere: {
    title: 'PresentSphere',
    action: 'Reveal the idea',
    reset: 'Back to Maya',
    Icon: Sparkles,
    before: 'Maya’s gift profile lists pottery as an interest.',
    after: 'A pottery afternoon together. The gift idea stays private to you.',
  },
  'portal-keeper': {
    title: 'The Portal Keeper',
    action: 'Wake the room',
    reset: 'Reset the room',
    Icon: Aperture,
    before: 'Light from a lantern misses the second mirror.',
    after: 'Two mirrors catch the light and open a portal to the Glasshouse.',
  },
  'ascension-roofing': {
    title: 'Ascension Roofing',
    action: 'Inspect the roof',
    reset: 'Full roof',
    Icon: ScanSearch,
    before: 'A barn-red standing-seam roof under construction in Crestone, Colorado.',
    after: 'The exposed underlayment shows where the crew will fit the next metal panel.',
  },
}

export default function ProjectPreview({ id }: { id: keyof typeof exhibits }) {
  const [open, setOpen] = useState(false)
  const { title, action, reset, Icon, before, after } = exhibits[id]
  const state = open ? after : before
  return (
    <div className={st.frame} data-exhibit={id} data-open={open}>
      <Link
        className={st.scene}
        href={`/work/${id}`}
        aria-label={`Inside ${title}. ${state}`}
        prefetch={false}
      >
        {id === 'presentsphere' && (
          <>
            <Image
              className={st.profile}
              src="/portfolio/cases/presentsphere-person.webp"
              alt=""
              width={780}
              height={1688}
              sizes="(max-width:760px) 42vw, 245px"
            />
            <Image
              className={st.plan}
              src="/portfolio/cases/presentsphere-plan.webp"
              alt=""
              width={780}
              height={1688}
              sizes="(max-width:760px) 42vw, 245px"
            />
            <span className={st.sleeve}>
              <EyeOff size={21} /> Private idea
            </span>
            <span className={st.people}>Maya’s profile</span>
            <span className={st.lock}>
              <EyeOff size={17} /> Hidden from Maya
            </span>
          </>
        )}
        {id === 'portal-keeper' && (
          <>
            {['observatory', 'awake'].map((name) => (
              <Image
                key={name}
                className={name === 'awake' ? st.awake : undefined}
                src={`/portfolio/portal-keeper/${name}-starlight.webp`}
                fill
                alt=""
                sizes="(max-width:760px) 92vw, 440px"
              />
            ))}
            <span className={st.light} />
          </>
        )}
        {id === 'ascension-roofing' && (
          <>
            <Image
              className={st.roof}
              src="/portfolio/cases/ascension-project-detail.webp"
              width={1440}
              height={1229}
              sizes="(max-width:760px) 190vw, 960px"
              alt=""
            />
            <span className={st.town}>Crestone, Colorado</span>
            <span className={st.marker}>Underlayment</span>
          </>
        )}
      </Link>
      <button type="button" aria-controls={`preview-${id}`} onClick={() => setOpen(!open)}>
        {open ? <RotateCcw size={16} /> : <Icon size={16} />} {open ? reset : action}
      </button>
      <span className="sr-only" id={`preview-${id}`} role="status">
        {state}
      </span>
    </div>
  )
}
