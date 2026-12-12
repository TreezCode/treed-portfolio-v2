import { useEffect, useRef, useState } from 'react'
import { Check, Copy, Download, RotateCcw } from 'lucide-react'
import { moth } from './art'
import { artUrl, type Point } from './flight'
import { challengePath, nightDate, type NightCourse, type NightMark } from './night'
import styles from './wickwing.module.css'

export type Receipt = NightMark & { course: NightCourse; route: Point[] }
const fmt = (v: number) => v.toLocaleString('en-US')

function drawCard(c: CanvasRenderingContext2D, receipt: Receipt, background?: HTMLImageElement) {
  const { course, route, lit, score } = receipt
  const gold = '#ffda8b',
    cream = '#fff8de',
    teal = '#99fff4'
  c.save()
  c.scale(1.5, 1.5)
  c.fillStyle = '#062639'
  c.fillRect(0, 0, 960, 600)
  if (background) {
    const k = Math.max(960 / background.naturalWidth, 600 / background.naturalHeight)
    const w = k * background.naturalWidth,
      h = k * background.naturalHeight
    c.drawImage(background, (960 - w) / 2, (600 - h) / 2, w, h)
  }
  const wash = c.createLinearGradient(0, 0, 865, 370)
  wash.addColorStop(0, '#031625fd')
  wash.addColorStop(0.5, '#032238d9')
  wash.addColorStop(1, '#04213454')
  c.fillStyle = wash
  c.fillRect(0, 0, 960, 600)
  const label = (s: string, x: number, y: number, font: string, color = cream, right = false) => {
    c.font = font
    c.fillStyle = color
    c.textAlign = right ? 'right' : 'left'
    c.fillText(s, x, y, right ? 550 : 282)
  }
  const star = (x: number, y: number, r: number, color: string) => {
    c.save()
    c.translate(x, y)
    c.beginPath()
    c.moveTo(0, -r)
    c.quadraticCurveTo(r * 0.1, -0.1 * r, r, 0)
    c.quadraticCurveTo(r * 0.1, 0.1 * r, 0, r)
    c.quadraticCurveTo(-r * 0.1, 0.1 * r, -r, 0)
    c.quadraticCurveTo(-r * 0.1, -0.1 * r, 0, -r)
    c.fillStyle = color
    c.fill()
    c.restore()
  }
  c.lineWidth = 1.5
  c.strokeStyle = '#ffdfac9c'
  c.strokeRect(18, 18, 924, 564)
  for (const x of [18, 942]) for (const y of [18, 582]) star(x, y, 11, gold)
  label('DAILY NIGHT FLIGHT', 54, 73, 'bold 17px monospace', gold)
  label(nightDate(course.key), 905, 73, 'bold 20px monospace', gold, true)
  label('Wickwing', 50, 165, 'italic bold 53px Georgia,serif')
  label(fmt(score), 51, 273, 'bold 78px Georgia,serif', gold)
  label('points', 54, 310, '23px system-ui', gold)
  label(lit + ' lantern' + (lit === 1 ? '' : 's') + ' lit', 54, 370, 'bold 23px system-ui')
  label('60 seconds', 54, 404, '21px system-ui')
  c.beginPath()
  c.moveTo(54, 486)
  c.lineTo(906, 486)
  c.stroke()
  label('TREEHOUSE ARCADE', 54, 542, 'bold 17px monospace', gold)
  label('buildwithtreez.com/play/wickwing', 905, 542, '17px monospace', cream, true)
  // Preserve the course's physical proportions and the actual flown path.
  c.save()
  c.translate(365, 119)
  c.scale(0.555, 0.555)
  c.beginPath()
  c.roundRect(0, 0, 960, 640, 30)
  c.fillStyle = '#011d30aa'
  c.fill()
  c.lineWidth = 2
  c.strokeStyle = '#ffc365a0'
  c.stroke()
  c.save()
  c.clip()
  c.strokeStyle = '#bfffe328'
  c.lineWidth = 1
  for (let i = 0; i <= 960; i += 80) {
    c.beginPath()
    c.moveTo(i, 0)
    c.lineTo(i, 640)
    c.stroke()
    c.beginPath()
    c.moveTo(0, i)
    c.lineTo(960, i)
    c.stroke()
  }
  for (let i = 0; i < 76; i++) star((i * 577) % 960, (i * 229) % 640, 2 + (i % 6), '#ffe6b385')
  for (let i = 1; i < route.length; i++) {
    const p = route[i - 1],
      q = route[i]
    c.beginPath()
    c.moveTo(p.x, p.y)
    c.lineTo(q.x, q.y)
    c.lineWidth = 4
    c.lineCap = 'round'
    c.strokeStyle = i < route.length / 2 ? '#62fff3a9' : '#ffdd8cd6'
    c.stroke()
    if (i % 12 === 0) star(q.x, q.y, 8, cream)
  }
  c.restore()
  for (const l of course.lamps) {
    c.beginPath()
    c.arc(l.x, l.y, 21, 0, Math.PI * 2)
    c.fillStyle = '#08354c'
    c.fill()
    c.strokeStyle = gold
    c.lineWidth = 3
    c.stroke()
    star(l.x, l.y, 17, gold)
  }
  const end = route[route.length - 1]
  star(end.x, end.y, 26, teal)
  // The star marks the finish even when the illustration shifts away from an edge.
  moth(
    c,
    Math.max(79, Math.min(881, end.x)),
    Math.max(62, Math.min(548, end.y)),
    0.63,
    1.6,
    -0.21,
    true
  )
  c.restore()
  c.restore()
}

export function NightCard({
  receipt,
  best,
  target,
  again,
  leave,
}: {
  receipt: Receipt
  best: number
  target: number | null
  again: () => void
  leave: () => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const [copied, setCopied] = useState(false)
  const [manual, setManual] = useState('')
  const { course, lit, score } = receipt
  useEffect(() => {
    const c = canvas.current?.getContext('2d')
    heading.current?.focus({ preventScroll: true })
    if (!c) return
    drawCard(c, receipt)
    const image = new Image()
    image.onload = () => drawCard(c, receipt, image)
    image.src = artUrl(receipt.course.art)
    return () => {
      image.onload = null
    }
  }, [receipt])

  async function copy() {
    const url = location.origin + challengePath(course.key, score)
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setManual('')
    } catch {
      setManual(url)
    }
  }
  function save() {
    const a = document.createElement('a')
    a.href = canvas.current!.toDataURL('image/png')
    a.download = 'wickwing-' + course.key.slice(3) + '-' + score + 'pts.png'
    a.click()
  }
  const outcome =
    target === null
      ? score === best
        ? 'Personal best'
        : 'Night Flight'
      : target === score
        ? 'A tie'
        : score > target
          ? 'Challenge won'
          : 'Chase ' + fmt(target) + ' pts'
  return (
    <div className={styles.receipt}>
      <canvas
        ref={canvas}
        width={1440}
        height={900}
        role="img"
        aria-label={
          'Your flight path on ' +
          nightDate(course.key) +
          '. ' +
          score +
          ' points and ' +
          lit +
          ' lanterns lit.'
        }
      />
      <div>
        <span>
          {nightDate(course.key)} · {outcome}
        </span>
        <h2 tabIndex={-1} ref={heading}>
          {fmt(score)} pts
        </h2>
        <p>
          {lit} lantern{lit === 1 ? '' : 's'} lit · Best {fmt(best)} pts
        </p>
        <div className={styles.actions}>
          <button type="button" className={styles.gold} onClick={copy}>
            {copied ? <Check size={17} /> : <Copy size={17} />}
            {copied ? 'Link copied' : 'Copy challenge link'}
          </button>
          <button type="button" onClick={save}>
            <Download size={17} /> Save card
          </button>
        </div>
        {manual && (
          <input
            aria-label="Challenge link"
            readOnly
            value={manual}
            onFocus={(e) => e.currentTarget.select()}
          />
        )}
        <div className={styles.actions}>
          <button type="button" onClick={again}>
            <RotateCcw size={16} />
            Fly again
          </button>
          <button type="button" onClick={leave}>
            Choose flight
          </button>
        </div>
      </div>
    </div>
  )
}
