# Portfolio measurement

## Connected accounts, verified November 3, 2026

The owner authorized Google Analytics and Search Console setup through the existing Google account. The portfolio has its own property within TreezAnalytics; other properties were not changed.

| Setting | Verified value |
| --- | --- |
| GA4 account | TreezAnalytics, `256385215` |
| GA4 property | Build With Treez Portfolio, `562162593` |
| Web stream | Build With Treez production, `16264746038` |
| Measurement ID | `G-S67R6WEVXS` |
| Website | `https://buildwithtreez.com` |
| Reporting timezone / currency | New York / USD |
| Search Console | Domain property `sc-domain:buildwithtreez.com`, verified owner |
| OpenSEO | Project `f5dbaf72-a417-45bd-9ab7-338fc933e578`, both Google properties connected |

Google signals and user-provided data collection are off. Ads personalization is disabled in all 307 regions. Enhanced measurement is off at stream level; the disabled feature's individual defaults are inert. Event and user-data retention are both two months, with reset on new activity off. Those retention settings were saved and reopened to verify them. `generate_lead` is a key event, counted once per event, with no default monetary value. Google's creation flow initially persisted a $1 value despite the no-value choice; a follow-up edit removed it and the Admin API readback confirmed its absence.

Eight event-scoped custom dimensions are registered: `project_id`, `destination_domain`, `link_kind`, `experiment`, `format`, `game`, `room` and `hint_level`. Search Console is also linked directly to this GA4 web stream. OpenSEO's measurement health readback confirms the stream, measurement ID, key event and all eight definitions. Its enhanced-measurement/site-search warnings are intentional under this manual, privacy-limited event contract. Google's unused default key events do not have application senders.

Ownership uses a new TXT record in the existing Netlify DNS zone `69d72ffcb9f2aec13c35e618`, record ID `6aea1c9b2bf384f1a38b6b2d`. It was visible through Google's public DNS resolver before Search Console returned **Ownership verified**. Existing web and verification records were preserved. Keep this TXT record to retain ownership.

The public measurement ID is saved and read back on Netlify site `ec535d22-007f-4358-8674-153121e8ad99`, in the **production context only**. This account rejected restricted build scopes, so the non-secret ID uses the plan's default scopes. Runtime and context guards still prevent local or preview collection. No build/deployment was triggered by account setup.

The connected Search Console read returned zero rows for October 4–31, 2026. This establishes connection, not traffic or search visibility. After the authorized November 3 release, the public sitemap returned HTTP 200 with 29 URLs. Submission of `https://buildwithtreez.com/sitemap.xml` at 18:05 UTC returned **Sitemap submitted successfully**; its Search Console row immediately reported **Success**, last read November 3 and **29 discovered pages**. This confirms fetching and discovery, not that Google has indexed every page or assigned rankings. Evidence: `output/playwright/launch-accounts/search-console-sitemap-submitted.yml`.

Account evidence is retained locally in `output/playwright/launch-accounts/`. Predeployment browser verification is recorded in `output/playwright/launch-analytics/FINAL_REVIEW.md`; local metadata verification is in `output/playwright/social-preview/FINAL_REVIEW.md`. That candidate was build `ehUPGqfFr8uX0wCP-EwxD`, served locally on port 4340. Nine browser tests and seven policy tests passed, along with the production build, scoped ESLint and TypeScript. The local Google SDK test intercepted all collection calls and sent no QA events to the property. Current hosted verification is recorded in `DEPLOYMENT.md` and `output/playwright/social-preview/HOSTED_PRODUCTION_REVIEW.md`.

## Hosted release verification

Release `6173ee9356ac1c947e75871cdbdac69656d19811` is live on the production domain. Four hosted browser tests passed, covering public routes/PDF, the actual Google SDK with all collection intercepted, consent/revocation and clean payloads, mocked contact success/failure, and mobile Bench/game interaction and save restoration. This did not send real contact emails or conversion events. Evidence: `output/playwright/launch-live/`.

The bounded real receipt check used source `qa`, medium `debug`, campaign `portfolio_launch_verification_20261103`, and the canonical homepage. Its first harness required `_dbg=1`, while two intercepted diagnostics showed the current SDK emits `ep.debug_mode=true`; the gate blocked that representation. The first failed attempt did not persist transport counters, so it is recorded as unacknowledged and likely blocked rather than retrospectively claiming a proven zero attempts. The corrected, strictly bounded retry persisted its allowance before transport and received HTTP 204 for exactly one `page_view` at **18:10:39 UTC**. Consent was then revoked and the isolated context closed. Evidence: `initial-debug-attempt.json`, `debug-eligibility-intercepted.json` and `one-debug-pageview-result.json` in the hosted evidence folder.

A final separately authorized diagnostic used headed Chrome with a normal Chrome user agent, source `qa`, medium `debug` and campaign `portfolio_launch_browser_20261103`. It received HTTP 204 for one homepage view at **18:15:46 UTC**, then revoked consent and closed. Thus two bounded QA pageviews have confirmed transport acknowledgements; no conversion event or contact email was sent. Evidence: `one-headed-debug-pageview-result.json`. A collection-intercepted protocol audit found correct SDK protocol, measurement, canonical page, client/session field formats and granted analytics storage. The account's only data filter is the default Internal Traffic filter in **Testing**, with no active exclusion.

**Google receipt confirmed at 18:16–18:17 UTC.** The authenticated property's DebugView displayed one `page_view` and Google's accompanying `first_visit` and `session_start` at 1:15:49 PM New York time. Opening the actual pageview confirmed `campaign=portfolio_launch_browser_20261103`, `source=qa`, `medium=debug`, `debug_mode=1` and `page_location=https://buildwithtreez.com/`. This establishes live ingestion for the headed-browser check, beyond the HTTP acknowledgement. Evidence: `output/playwright/launch-accounts/analytics-debugview-received.yml` and `analytics-received-pageview-parameters.txt`. The earlier headless check's absence does not establish its cause; no production code or consent change was needed. These QA events are not visitor or business outcomes.

## Runtime configuration

This launch uses one GA4 property for the portfolio. Public collection requires all three conditions: a valid `NEXT_PUBLIC_GA_MEASUREMENT_ID`, the `production` deployment context, and the exact `buildwithtreez.com` hostname. Local, branch and deploy-preview traffic cannot initialize the Google tag. Netlify's `CONTEXT` takes precedence over any explicitly supplied `NEXT_PUBLIC_ANALYTICS_CONTEXT`.

## Consent and payload boundary

`PortfolioAnalytics` mounts once in the root layout. Before consent it makes no Google request, creates no Google tag and queues no past pageviews or actions. The notice offers equal-size allow/decline actions; the footer and privacy page can reopen preferences. The choice stays in local storage, with an in-memory fallback when storage is unavailable. Changes synchronize between tabs.

Allowing analytics initializes the tag with analytics storage granted, advertising storage/user-data/personalization denied, and Google signals/personalization disabled. Declining sets Google's property-specific opt-out flag, stops the application event sender, clears this site's `_ga` cookies and empties pending commands. It does not delete data previously received by Google. Browsing, contact, local game saves and exports remain functional without consent.

Only known core routes (including `/articles`), approved project pages and published article pages may appear in `page_location`. The root layout supplies the approved project IDs and exact article paths from the public catalogs. Unknown article slugs remain excluded. Query strings and hashes are excluded. Referrers are reduced to origin. Subsequent internal navigation uses the previous clean route. Optional public campaign labels (`utm_source`, `utm_medium`, `utm_campaign`, `utm_content`) accept at most 64 alphanumeric/underscore/hyphen characters. Labels containing email syntax, whitespace or other punctuation are rejected. Use intentional public labels such as `linkedin`, `social`, `living_archive_launch` and `hero_carousel` in promotional URLs. Never place personal details in campaign tags.

Custom events pass a name-specific field allowlist. No form values, email addresses, full destination URLs, free-text searches, recipe hashes, pointer samples or render-frame measurements are sent. Session replay and advertising features are outside this setup.

## Event contract

| Event | Trigger and permitted dimensions |
| --- | --- |
| `page_view` | Consent plus a known route; one event per route change. No replay of routes visited before consent. |
| `generate_lead` | Contact API returns HTTP success and `{ success: true }`, with the honeypot empty. `method=contact_form`. This records a submitted inquiry, not a qualified opportunity. |
| `resume_click` | A visitor clicks the portfolio resume link. This is a click, not confirmation that a download completed. |
| `email_click` | A visitor clicks a mail link; no recipient or subject is included. |
| `project_link_click` | A marked project link is clicked. Approved `project_id`, destination domain and a fixed `link_kind` distinguish site, source, video, product, case study and archive links. |
| `bench_interaction` | First meaningful parameter, preset, view or export action in the mounted bench. |
| `bench_export` | SVG/PNG download is initiated. Only `format` and the fixed experiment name. |
| `bench_share` | Recipe link is successfully copied. No recipe or complete URL. |
| `game_start` | First instrument choice, move or hint in the mounted game. |
| `game_hint` | A hint is shown; fixed game/room names and hint level 1–3. |
| `game_complete` | A valid explicit move enters the solved portal. Completed-save restoration and repeated entry do not count as a new completion in that mount. |

## Google property settings

- Turn **all enhanced measurement off**. The application owns pageviews and relevant events, so history, form, outbound, download and site-search automation would duplicate actions or send unapproved parameters.
- Keep Google signals and advertising personalization off. No Ads link is required.
- Mark `generate_lead` as the primary key event. Resume, project and game events remain engagement indicators.
- Recommended event/user-data retention: two months, with retention reset on new activity off.
- Useful event-scoped custom dimensions: `project_id`, `destination_domain`, `link_kind`, `experiment`, `format`, `game`, `room`, `hint_level`.

The JavaScript sets `send_page_view: false` on initialization and each route configuration. It emits explicit clean pageviews and updates the route configuration so automatically collected engagement events use the same sanitized location. Advertising joins are disabled both in consent and configuration. CSP permits only the Google tag and Analytics transport hosts needed by this integration.

## Verification

Run `node --experimental-strip-types --test tests/analytics-policy.test.mjs`. The tests cover deployment exclusions, consent, no retroactive collection, deduplication/back navigation, published article paths, revocation, unknown routes, payload field restrictions, and sanitized campaign/referrer values. Scoped ESLint and TypeScript checks cover the component integration.

Browser checks must intercept Google requests before testing a simulated production origin. Do not send local QA events into the production property. Check zero requests before consent, one tag after acceptance, one pageview per actual route, successful-form-only conversion, decline/revoke and saved-choice reloads, no query/hash/form data, and no events from restored game completion. Also inspect the consent panel at 390px and 320px, keyboard focus, the footer preference control and blocked-storage behavior.

After an authorized deployment, verify the real production event flow and property settings with a clearly identified QA session. A local intercepted check verifies application behavior; it does not establish that GA4 received live events. Search Console ownership and sitemap submission are separate from analytics collection.

Official references consulted November 3, 2026: [manual pageviews](https://developers.google.com/analytics/devguides/collection/ga4/views), [privacy controls and opt-out flag](https://developers.google.com/tag-platform/security/guides/privacy), [Content Security Policy](https://developers.google.com/tag-platform/security/guides/csp).
