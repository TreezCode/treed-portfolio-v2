import { PortfolioShell } from '@/components/portfolio/PortfolioShell'
import { AnalyticsPreferencesButton } from '@/components/analytics/PortfolioAnalytics'
import { createPageMetadata } from '@/lib/metadata'
import { clubhouse, keeperEnabled, openInvitations, raceNight } from '@/lib/midnight'

export const metadata = createPageMetadata({
  title: 'Privacy',
  description: 'How this portfolio handles contact messages, browser preferences and optional analytics.',
  path: '/privacy',
  image: { url: '/share/privacy', alt: 'Privacy and analytics preferences for Joey Kubalak’s portfolio' },
})

export default function PrivacyPage() {
  return (
    <PortfolioShell>
      <article className="folio-container privacy-content">
        <p className="folio-eyebrow">Last updated December {keeperEnabled ? '17' : clubhouse ? '13' : '12'}, 2026</p>
        <h1>Privacy, plainly.</h1>
        <p>This is Joey Kubalak’s personal portfolio. You can explore the projects, use Geometry Bench and play all {clubhouse ? 'four' : 'three'} games without allowing analytics.</p>
        <h2>Your analytics choice</h2>
        <p>If you allow analytics, Google Analytics helps me understand how people find the portfolio and which pages, projects and experiments they use. It can record page visits, public campaign labels, resume and demo clicks, successful contact submissions, and selected playground and game actions.</p>
        <p>Analytics uses cookies to understand visits. Advertising features and Google signals are disabled. Contact message contents, names, email addresses, recipe settings and full query strings are not included in the analytics events I send.</p>
        <p>The Google analytics tag loads only after you allow it. Choosing “No analytics” stops future analytics events and removes this site’s Google Analytics cookies. It does not delete information already sent to Google. You can change your choice here or in the footer.</p>
        <AnalyticsPreferencesButton />
        <h2>Contact messages</h2>
        <p>The contact form sends your name, email address and message to me through Resend so I can reply. These details are used for the conversation, not added to analytics. You can also email <a href="mailto:jkubalak.dev@gmail.com">jkubalak.dev@gmail.com</a> directly.</p>
        <h2>What stays in your browser</h2>
        <p>Your browser stores your theme, analytics preferences and arcade volume settings. It saves your room progress in The Portal Keeper, your last flight, pace and records in Wickwing, and your adventure, race times and replay paths in Rooftail. Treehouse Arcade reads these saves to display your keepsakes. Midnight Motor Club saves your fastest time and the path your car took so you can race your ghost. Clearing this site’s browser storage removes saved preferences and game progress.</p>
        <p>Geometry Bench recipe links include the sculpture settings. Wickwing challenge links include the course date and score. Your daily bests stay in this browser. Wickwing draws your flight path on a card here, just as Rooftail draws your postcard. You choose whether to save or share them.</p>
        {clubhouse && (
          <>
            <h2>Midnight Motor Club</h2>
            <p>This browser keeps your driver profiles, cars, upgrades, personal bests and radio settings. The arcade reads the active profile to show your keys and driver name. A different site or device has its own saves.</p>
            <p>To move your career, choose Save to file in Drivers and load that file in the other browser. The file includes your nickname, garage, records and first race memory. Keep it private. Other ghost recordings stay in the original browser. Clearing site storage also removes the local recovery copy.</p>
          </>
        )}
        {keeperEnabled && (
          <>
            <h2>Treehouse accounts</h2>
            <p>
              Safe Keeping is optional. If you connect a driver, this browser remembers the account.
              We send that driver’s nickname, license, garage, in-game balance, campaign progress and
              records to our Cloudflare save service. We keep the latest three versions. Ordinary
              ghost recordings stay on this device. We don’t ask for an email address.
            </p>
            <p>
              Cloudflare Turnstile checks for bots when you create an account. The service checks
              requests against usage limits and uses a hash of your private credential to find your
              saves. The site operator can read the backups. Anyone with your garage key can
              restore or delete them. Keep it private and sign out on shared devices.
            </p>
            <p>
              Choose Drivers, Treehouse account, then Delete account to remove the online versions.
              Local copies, downloaded files and temporary provider recovery copies may remain.
              Signing out stops automatic backups on this browser and keeps your local driver.
            </p>
          </>
        )}
        {raceNight && (
          <>
            <h2>Race Night</h2>
            {openInvitations && (
              <p>
                You can host or join a private race without an account. When you choose to host,{' '}
                <a
                  href="https://www.cloudflare.com/turnstile-privacy-policy/"
                  target="_blank"
                  rel="noreferrer"
                >
                  Cloudflare Turnstile
                </a>{' '}
                checks for bots using signals such as your IP address and browser information.
                Joining a friend’s room skips that check.
              </p>
            )}
            <p>Opening or joining a private room connects you to Cloudflare. The room receives your driving inputs and shares race positions, finish times and championship points with the other drivers. You start with a seat name. If you share a nickname or enter a career car, the other drivers can see those details. Race Night never receives your driver file or wallet.</p>
            <p>
              Anyone with a current invitation can try to join. Only share it with the people you
              want to race.{' '}
              {openInvitations ? 'Invitations expire after five minutes.' : 'Keep your host link private.'}{' '}
              This tab holds a temporary key so you can reconnect after a reload. Leave the room to
              clear that key.
            </p>
            {openInvitations && (
              <p>
                The race service keeps daily usage totals to manage capacity. These totals exclude
                driver names, invite links and driving histories.
              </p>
            )}
          </>
        )}
        <h2>Hosting and other websites</h2>
        <p>Hosting services process request information needed to deliver and protect the site. Project demos, social profiles and other external links open services with their own privacy practices. You can read <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">Google’s privacy policy</a> for details about its services.</p>
        <h2>Questions or requests</h2>
        <p>For a question about your information or a request relating to a contact message, email <a href="mailto:jkubalak.dev@gmail.com">jkubalak.dev@gmail.com</a>.</p>
      </article>
    </PortfolioShell>
  )
}
