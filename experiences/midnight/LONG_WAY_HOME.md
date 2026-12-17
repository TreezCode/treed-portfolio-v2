# Release 23 · The Long Way Home

December 17, 2026. The unlisted Safe Keeping preview now includes this release. It keeps the same garage keys and database used by [Second Keys](SECOND_KEYS.md). The public game, Race Night and free plans remain unchanged. See the private staging receipt in `build/midnight/long-way/STAGING.md` for the address and test files.

For a family test, use separate garage keys and a separate driver slot per player. One driver can move between a phone and a PC. Wait for the numbered backup before switching, then use **Check for updates → Review backup** on the other device. Changed event times, discoveries and ownership now appear under **Compare saves**. Only confirm a replacement after checking the destination slot.

## Start here

Run `node experiences/midnight/playtest/long-way.mjs` at the repository root. Open [Lot 23](http://127.0.0.1:4366/#tern), [Platform 03](http://127.0.0.1:4366/#relay) or [the lighthouse](http://127.0.0.1:4366/#meridian). The first visit to one of those chapter links on an empty test origin sets up Pilot 23, a TR33Z with the FIRST plate, a restored Rookery S, four cups and $65,300. This is a synthetic playtest driver. Reloads keep the driver’s purchases and times.

Use the independent [fresh career](http://127.0.0.1:4367/#first-night) or [Drivers](http://127.0.0.1:4367/#drivers) to try the normal progression or import a copy of another file. Keep your original driver and garage key. Local saves and the hosted preview are separate. Use **Save to file** and **Load from file** to move a copy. The standalone offline HTML in `build/midnight/long-way` has no account service, race connections or test driver. All eleven cars can be driven stock in Quick Play.

## One season, four optional stops

Career retains its 15 championship races, Solstice finale, stock starter rematch, sponsor standings and existing unlocks. Each chapter stands alone and opens at a promotion. Road tests cost nothing and use a fixed loaner setup. A faster qualifying run replaces only that event's best time. A failed run never erases a better one. The purchase at each stop is optional and selects the new car without trading in the original.

| Promotion | Location and car | Driving test | Purchase |
| --- | --- | --- | --- |
| Street · 3 rounds | Blackpine · Rookery S | Braking, alternate route and a wet descent | $4,500 including brakes or tires |
| Club · 6 rounds | Neon Harbor · Tern | Three of four lit gates, a charged drift release in each of three Yard bays, then four of six gates while beating Rook to Aurora Pier | $7,800–$9,400 · LOT23 |
| Elite · 9 rounds | Glass District · Relay GT | Rolling race beside Lumen 03, two speed traps at 260 km/h on the left Skyway, then beat Iris and the train | $16,500 · LUMEN03 |
| Midnight · 12 rounds | Sunbreak · Meridian | Boost through the tunnel exit at 260 km/h, run the quay clean in under 28 seconds, then link four drifts and beat Astra | $28,500 · DAWN |

The container auction is a falling clock. Each call drops $200. Rook takes the lot at $7,600. Raising the paddle holds the displayed price for review. Only **Buy Tern** deducts money. Missing the call or leaving keeps all three passes. A fixed $9,400 option avoids timing, and reduced motion slows the clock and skips the moving reveal. The per-car sale shows the remaining balance before purchase. The normal season still needs a $35,000 Solstice.

The Road book opens each stop and exports a 1600 × 1520 PNG. Its cover uses a fresh render of the selected location. The driver name, number, starter, ownership marks and 12 best times are filled in locally. All time displays in the new chapter and print truncate to hundredths as on the race clock. The driver controls the existing Midnight Radio. Vehicle engines, latches and auction sounds follow game sound settings. In-app instructions use the actual controls and transaction consequences. No search campaign or keyword research was needed.

## Save and release notes

- Career records use `profile.journey` with stable car and event IDs. A restoration and a trip can coexist. Opening a new chapter writes browser envelope 3 so previous readers protect that slot. Imports continue to read earlier files. Portable format 4 stores chapter state and records for new cars. Ordinary untouched drivers retain their previous format.
- The local and hosted staging versions of Safe Keeping accept version 4 and block accidental downgrades in the same transaction as the revision check. A confirmed override can still restore an older revision. Older game builds cannot read the newer file. Close earlier tabs after confirming the backup. Keep original files and test copies separate.
- The Arcade shelf still recognizes the starter in local envelope 3. Public Race Night still uses seven models. The separate [Balanced playtest](RACE_BALANCE.md) adds the four project cars to home-network rooms.
- The local launcher is separate from the normal release entry. The media folder, captures, test driver, server and working copies do not belong in the public payload.

## Verification and next decisions

Run `node --test --test-concurrency=3 experiences/midnight/*.test.mjs experiences/midnight/*.test.cjs experiences/midnight/keeper-service/keeper.test.mjs` and `node --experimental-strip-types --test tests/midnight-release.test.mjs tests/safe-keeping.test.mjs`. The combined run passed 265 checks. Type checking and scoped lint passed. To record all nine runs, use `$env:MIDNIGHT_CAPTURE_WAY='1'` with `node --test experiences/midnight/long-play.test.mjs`. Captures are in `output/playwright/long-way/browser`.

- Physical simulation covered 30 new car, road and fork combinations with exact ghost playback, all 15 gold targets, and 80 regression drives against the previous eight cars. A controlled-clock keyboard pilot won all nine in Chrome, checked single charges and recovered each garage on reload. These are reproducible baselines, not player difficulty ratings.
- A separate touch-emulated session called $8,800 from $11,500 and recovered the $2,700 balance, Kestrel and Tern in a second browser via loopback. It used synthetic qualifying times. Full-slot import, future formats, a missed call, a last-call bid, an existing champion and locked chapters have separate tests.
- Test whether a person understands the first illuminated gate without help, can time all three Yard releases on touch, and finds the final duel rewarding after learning the course. Compare late-game wallets and the optional Meridian purchase before adjusting prices. The staged v4 upgrade and backup recovery passed in isolated browsers. Address any real-device problems and evaluate public release separately.
