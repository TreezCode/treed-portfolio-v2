import { createPageMetadata } from '@/lib/metadata'
import Link from 'next/link'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import PortalKeeper from '@/components/portal-keeper/PortalKeeper'
import { PortfolioShell } from '@/components/portfolio/PortfolioShell'
import '@/components/portal-keeper/portal-keeper.css'

export const metadata = createPageMetadata({
  title: 'The Portal Keeper | Six light puzzles',
  description:
    'Play six 3D light puzzles in your browser. Turn brass mirrors, split beams and master linked gears on the way from a sleeping observatory to a sky garden.',
  path: '/play/portal-keeper',
  image: {
    url: '/share/portal-keeper',
    alt: 'The Portal Keeper observatory, an original browser puzzle by Joey Kubalak',
  },
})

export default function PortalKeeperPage() {
  return (
    <PortfolioShell active="playground">
      <header className="keeper-intro folio-container">
        <div>
          <Link href="/arcade" className="keeper-back" prefetch={false}>
            <ArrowLeft size={15} />
            Back to the Arcade
          </Link>
          <h1>
            The Portal <span>Keeper.</span>
          </h1>
        </div>
        <div>
          <p>
            Six rooms lie between dusk and dawn. Begin with two mirrors and a lens, or pick a room
            below. The garden is the hardest to wake.
          </p>
        </div>
      </header>
      <div className="folio-container">
        <PortalKeeper />
      </div>
      <section className="keeper-making folio-container" aria-labelledby="keeper-making-title">
        <div>
          <h2 id="keeper-making-title">
            A small world.
            <br />
            Real things to figure out.
          </h2>
          <p>
            I wanted to make something you could spend a little time inside. Part optical toy, part
            impossible place, with a door worth opening.
          </p>
          <Link className="folio-text-link keeper-making-link" href="/work/portal-keeper">
            Inside the build <ArrowUpRight size={17} />
          </Link>
        </div>
        <div>
          <details>
            <summary>How the light finds its way</summary>
            <p>
              Each mirror changes the path of a calculated ray. The incoming angle determines the
              outgoing angle. In the observatory, the notch on the lens must also match the
              receiver. In the rooms beyond, a single beam can fork into four.
            </p>
          </details>
          <details>
            <summary>From the observatory to the garden</summary>
            <p>
              You can play all six rooms in 3D or switch to a flat view mid-puzzle. On the five
              tables beyond the observatory, drag sideways to look around. Tap a letter or tab to it
              and press Enter. Light all the numbered sockets at once.
            </p>
          </details>
          <details>
            <summary>A world that waits for you</summary>
            <p>
              Your progress saves in this browser. Undo includes a reset, so an accidental fresh
              start is reversible. Ambient motion rests when the room leaves view, and sound only
              starts when you turn it on.
            </p>
          </details>
        </div>
      </section>
    </PortfolioShell>
  )
}
