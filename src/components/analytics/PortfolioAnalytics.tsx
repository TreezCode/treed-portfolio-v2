'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import {
  ANALYTICS_CONSENT_KEY,
  ANALYTICS_PREFERENCES_EVENT,
  initializeAnalytics,
  saveAnalyticsConsent,
  savedAnalyticsConsent,
  trackAnalytics,
  type AnalyticsConsent,
} from '@/lib/analytics'
import './analytics.css'

const CHOICE_EVENT = 'treez:analytics-choice'
const subscribeConsent = (callback: () => void) => {
  window.addEventListener(CHOICE_EVENT, callback)
  window.addEventListener('storage', callback)
  return () => {
    window.removeEventListener(CHOICE_EVENT, callback)
    window.removeEventListener('storage', callback)
  }
}
let currentTabChoice: AnalyticsConsent = null
const consentSnapshot = () => currentTabChoice ?? savedAnalyticsConsent()
const serverConsent = () => null

export function AnalyticsPreferencesButton() {
  return (
    <button
      className="analytics-preferences-button"
      type="button"
      onClick={(event) =>
        event.currentTarget.dispatchEvent(new Event(ANALYTICS_PREFERENCES_EVENT, { bubbles: true }))
      }
    >
      Analytics preferences
    </button>
  )
}

export function PortfolioAnalytics({
  projectIds,
  articlePaths,
}: {
  projectIds: string[]
  articlePaths: string[]
}) {
  const pathname = usePathname()
  const consent = useSyncExternalStore(subscribeConsent, consentSnapshot, serverConsent)
  const [preferencesOn, setPreferencesOn] = useState<string | null>(null)
  const preferencesOpen = preferencesOn === pathname
  const panel = useRef<HTMLElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const configured = /^G-[A-Z0-9]+$/.test(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? '')

  // Visiting another page ends the interaction, including on browser Back.
  if (preferencesOn !== null && !preferencesOpen) setPreferencesOn(null)

  const dismiss = useCallback(() => {
    setPreferencesOn(null)
    returnFocus.current?.focus()
    returnFocus.current = null
  }, [])

  useEffect(() => {
    if (!preferencesOpen) return
    panel.current?.focus()
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) dismiss()
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [preferencesOpen, dismiss])

  useEffect(() => {
    const analytics = initializeAnalytics(projectIds, articlePaths)
    analytics.consent(consent)
    analytics.visit(pathname, document.title)
  }, [pathname, projectIds, articlePaths, consent])

  useEffect(() => {
    const open = (event: Event) => {
      // Pointer activation does not focus buttons in every browser.
      returnFocus.current = event.target instanceof HTMLElement ? event.target : null
      setPreferencesOn(pathname)
    }
    const storage = (event: StorageEvent) => {
      if (event.key === ANALYTICS_CONSENT_KEY || event.key === null) {
        currentTabChoice = null
        initializeAnalytics(projectIds, articlePaths).consent(savedAnalyticsConsent())
        window.dispatchEvent(new Event(CHOICE_EVENT))
      }
    }
    window.addEventListener(ANALYTICS_PREFERENCES_EVENT, open)
    window.addEventListener('storage', storage)
    return () => {
      window.removeEventListener(ANALYTICS_PREFERENCES_EVENT, open)
      window.removeEventListener('storage', storage)
    }
  }, [pathname, projectIds, articlePaths])

  useEffect(() => {
    const click = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return
      const link = event.target.closest<HTMLAnchorElement>('a[href]')
      if (!link) return
      if (link.pathname === '/joey-kubalak-resume.pdf' && link.origin === location.origin)
        trackAnalytics('resume_click')
      else if (link.protocol === 'mailto:') trackAnalytics('email_click')
      else if (link.dataset.analyticsEvent === 'project_link_click') {
        trackAnalytics('project_link_click', {
          project_id: link.dataset.projectId ?? '',
          destination_domain: link.hostname,
          link_kind: link.dataset.linkKind ?? '',
        })
      }
    }
    document.addEventListener('click', click)
    return () => document.removeEventListener('click', click)
  }, [])

  function choose(value: 'accepted' | 'declined') {
    currentTabChoice = value
    saveAnalyticsConsent(value)
    window.dispatchEvent(new Event(CHOICE_EVENT))
    dismiss()
  }

  // First visits stay opt-in. Offer the choice in flow beyond the footer,
  // never on top of artwork, game controls, or a visitor’s first action.
  if (
    !preferencesOpen &&
    (consent !== null ||
      !configured ||
      pathname === '/arcade' ||
      pathname.startsWith('/play/') ||
      pathname.startsWith('/playground/'))
  )
    return null

  return (
    <section
      className="analytics-notice"
      data-inline={!preferencesOpen || undefined}
      aria-labelledby="analytics-notice-title"
      ref={panel}
      tabIndex={-1}
    >
      <div>
        <h2 className="sr-only" id="analytics-notice-title">
          Optional analytics
        </h2>
        <p>
          May I use analytics to see which projects people explore?{' '}
          <Link href="/privacy">Privacy details</Link>
        </p>
      </div>
      <div className="analytics-notice-actions">
        <button type="button" onClick={() => choose('declined')}>
          No analytics
        </button>
        <button type="button" onClick={() => choose('accepted')}>
          Allow analytics
        </button>
      </div>
      {preferencesOpen && (
        <button
          type="button"
          className="analytics-notice-close"
          aria-label="Close analytics preferences"
          onClick={dismiss}
        >
          <X size={18} aria-hidden="true" />
        </button>
      )}
    </section>
  )
}
