import styles from './next-word.module.css'

const total = 400
const mostCommon = 123
const france = 0
const other = total - mostCommon - france

// One circle per completion. The report gives a tally, not an ordered list.
// Two patterned areas keep the static page small and the groups distinct.
function Tally() {
  const columns = 40
  const full = Math.floor(mostCommon / columns) * 10
  const partial = (mostCommon % columns) * 10
  const height = (total / columns) * 10
  return (
    <svg className={styles.plot} viewBox={`0 0 400 ${height}`} aria-hidden="true">
      <defs>
        <pattern id="most" width="10" height="10" patternUnits="userSpaceOnUse">
          <circle cx="5" cy="5" r="3.1" fill="var(--accent)" />
        </pattern>
        <pattern id="rest" width="10" height="10" patternUnits="userSpaceOnUse">
          <circle cx="5" cy="5" r="2.5" fill="none" stroke="var(--glass)" strokeWidth="1.35" />
        </pattern>
      </defs>
      <path fill="url(#most)" d={`M0 0H400V${full}H${partial}v10H0Z`} />
      <path fill="url(#rest)" d={`M0 ${full + 10}H${partial}v-10H400V${height}H0Z`} />
    </svg>
  )
}

export function NextWord({ source }: { source: string }) {
  return (
    <figure className={styles.test} data-next-word="">
      <figcaption>Finish this sentence with the first word that comes to mind.</figcaption>
      <div className={styles.line}>
        Paris is the capital of{' '}
        <span className={styles.blank}>
          <span className={styles.sr}>blank</span>
          <span aria-hidden="true">the</span>
        </span>
      </div>
      <details>
        <summary>
          <span className={styles.show}>See what the AI wrote</span>
          <span className={styles.hide}>Hide the results</span>
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <path d="M3 6l6 6 6-6" stroke="currentColor" strokeWidth="2" fill="none" />
          </svg>
        </summary>
        <div className={styles.answer}>
          <strong>400 tries. “France” never came next.</strong>
          <div>The most common next word was “the.”</div>
          <Tally />
          <dl>
            <div>
              <dt>“the”</dt>
              <dd>{mostCommon}</dd>
            </div>
            <div>
              <dt>“France”</dt>
              <dd>{france}</dd>
            </div>
            <div>
              <dt>All other words</dt>
              <dd>{other}</dd>
            </div>
          </dl>
          <small>
            Each dot is one try from <a href={source}>Geby Jaff’s experiment</a>. I grouped them by
            the very next word. Subtract {mostCommon} from {total} and you get the other {other}.
          </small>
        </div>
      </details>
    </figure>
  )
}
