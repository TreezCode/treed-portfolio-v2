# Release 21 · Safe Keeping

December 17, 2026 · Unlisted staging, following [Afterburn](AFTERBURN.md). The public game and Race Night keep their existing configuration. Hosted accounts are enabled only on a separate staging site.

Cloudflare reported Workers Free before and after deployment. Two isolated browser profiles transferred a synthetic tuned car through the hosted service, restored an earlier version and deleted the test account. A production driver file also imported successfully. The next checks are a human signup and a physical phone-to-PC handoff. See the private staging receipt in `build/midnight/safe-keeping/STAGING.md` for the test links.

## Two browsers, one garage

The same hosted preview includes [Second Keys](SECOND_KEYS.md) and [The Long Way Home](LONG_WAY_HOME.md). It reads existing drivers, including version 3 restorations, and accepts version 4 road books. Compare saves shows changed times and new cars. Keep the original garage key. See `build/midnight/long-way/STAGING.md` for the current test and deployment details.

Run `node experiences/midnight/keeper-service/preview.mjs` from the project root. Use [First Night](http://127.0.0.1:4361/#first-night) to buy a starter, or start at [Treehouse account](http://127.0.0.1:4361/#account) and make a license. The API listens on loopback port 4362. Its test database in `build/midnight/safe-keeping/test-only.sqlite` is private. Never publish the build directory or put that file in source control.

1. Open **Drivers → Treehouse account → Create account**. Keep the private garage key in a password manager. Anyone with this key can restore or delete the online save. There is no email reset.
2. Confirm that you saved the key. Choose **Back up driver** on a trusted device. Wait for the numbered backup. On another browser profile on this computer, open the same link, choose **I have a garage key**, enter the key and inspect the driver before restoring.
3. After a race or garage change, wait for the latest backup before closing. On the other browser, choose **Check for updates**. If both copies changed, compare them before choosing one. A wallet belongs to one complete save. The game never adds balances together.
4. Try an earlier version. Restoring it creates a new revision. The service keeps three in total. **Sign out** removes the link here. **Delete account** removes this key’s server copies. Both leave the local driver playable.

A key links one Midnight Motor Club driver. Other drivers and other Arcade games stay separate. Local play needs no account. A key for this test server will not work on a hosted service. A phone cannot reach this computer through a loopback link.

## What travels

A version 2 file or backup includes the license, campaign, wallet, owned vehicles and customization, first race memory, Night Shift, mastery, Mill Run, Glass route stamps and Afterburn records. The reader still accepts version 1 files. Ordinary ghost paths, sound and controls, room invitations and account credentials stay outside the portable save. A download request does not prove a file was saved to disk.

The restore preview prefers a spare slot. Replacing an occupied slot requires confirmation. Drivers can recover the previous local copy. Importing a different driver disconnects the previous link for that slot. Unsynced changes stay local through a lost connection. The client retries pending edits when online. A stale revision requires a decision. Keep a file as a separate recovery option, particularly before clearing browser storage.

## Crossing the line

Solo results lock the official time, placement, ghost and payout at the line. A separate car pose rolls out for 2.65 seconds. Skip takes you straight to results. Reduced motion opens the settled view immediately. The Mill Run report keeps its short entrance. Multiplayer retains its own spectator handoff.

The result shows the earned amount, payout sources and new balance where applicable. Opening highlights and returning to results cannot pay a second time. The garage confirms a purchase or installation with the actual cost and remaining balance. Changes to a plate or applied look are distinguished from an outstanding preview.

## Local acceptance

- `node --test --test-concurrency=3 experiences/midnight/*.test.mjs experiences/midnight/*.test.cjs` passed 225 game tests. A scripted career win included a return from highlights. Reviewed desktop, portrait and compact landscape game frames.
- `node --experimental-strip-types --test tests/midnight-release.test.mjs tests/safe-keeping.test.mjs experiences/midnight/keeper-service/keeper.test.mjs` passed 14 tests including local SQLite and D1 emulation. Hosted human verification was simulated.
- Against the flagged Next development site, set `PORTFOLIO_URL` to the local site origin and `TEST_KEEPER=1`. Run `node --experimental-strip-types --test tests/clubhouse-room.spec.ts` for the six Arcade checks. With the account feature off, omit TEST_KEEPER.
- With the local preview running, use `node experiences/midnight/keeper-service/check-devices.mjs` and `node experiences/midnight/keeper-service/check-finish.mjs`. These use isolated Chrome profiles, a simulated network interruption, a dropped signup reply, competing edits, version recovery, a paid race and account deletion. They do not access personal Chrome profiles.

## Hosting checks for each environment

Follow the [service checklist](keeper-service/README.md). Verify Workers Free, binding availability, D1 and shared account headroom before creating any resources. The December 17 CLI check showed no existing D1 databases. Subscription output alone did not positively identify the Workers tier. Do not change plans. Use a separate staging service and an exact unlisted preview origin. Enable the staging UI with the public `CLUBHOUSE_KEEPER_SITEKEY` on the preview only. The production switch is `MIDNIGHT_KEEPER_SITEKEY`. Neither key should appear in the other environment.

Verify a human signup, a physical phone and computer handoff, conflict choices, privacy disclosures and removal. Confirm actual requests and D1 rows per test in the account. Keep guest play and the previous production release available throughout.
