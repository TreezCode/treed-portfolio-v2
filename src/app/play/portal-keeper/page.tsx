import { createPageMetadata } from '@/lib/metadata'
import Link from 'next/link'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import PortalKeeper from '@/components/portal-keeper/PortalKeeper'
import { GameStage } from '@/components/arcade/GameStage'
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
    <GameStage>
      <header className="keeper-intro folio-container">
        <Link
          href="/arcade"
          aria-label="Back to the Arcade"
          className="keeper-back"
          prefetch={false}
        >
          <ArrowLeft size={16} /> Arcade
        </Link>
        <h1>
          The Portal <em>Keeper</em>
        </h1>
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
              outgoing angle. Two turns can wake the observatory. By the time you reach the sky
              garden, a single beam can fork into four.
            </p>
          </details>
          <details>
            <summary>From the observatory to the garden</summary>
            <p>
              Drag sideways to look around any of the six rooms, or switch to a flat view. Tap a
              letter or tab to it and press Enter. Light all the numbered sockets at once. Restore
              the observatory to unlock a bonus puzzle with a patterned lens.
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
    </GameStage>
  )
}
