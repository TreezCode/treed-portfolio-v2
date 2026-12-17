# Release 22 · Second Keys

December 17, 2026. Second Keys is on the unlisted [Safe Keeping](SAFE_KEEPING.md) preview. The public game and Race Night are unchanged. Preview links, the optional test driver and the deployment record are in the private `build/midnight/second-keys/STAGING.md` file.

## Phone and PC playtest

Close older preview tabs once their latest backup is confirmed. Reopen the same preview on both devices. If you already have a linked garage, keep using it. For a fresh test, use **Drivers → Load from file** on the computer, choose an empty slot and import the optional TR33Z test file. Under **Treehouse account**, save the private garage key and back up the driver. On the other device choose **I have a garage key**. Review the driver and slot before confirming.

Open **Career → Second Keys** after the Rookie Cup. Finish Cold Start on one device, wait for the updated backup number, then select **Check for updates → Review backup** on the other. Confirm the first time and the selected setup. Switch back after buying the car and verify both cars, the original plate, the selected upgrade, all three times and exactly one $4,500 deduction. Compare both versions before choosing a save if you raced on both devices.

## Play

From the repository root, run `node experiences/midnight/playtest/second-keys.mjs`. The two local addresses have separate browser storage.

- [Go straight to Pip’s note](http://127.0.0.1:4364/#second-keys). On an empty preview origin only, the test harness creates a TR33Z driver with the Rookie Cup and an engine upgrade. The car, its FIRST plate and $7,400 wallet belong to that test driver. Reloads keep progress.
- [Start with an empty garage](http://127.0.0.1:4365/#first-night) or [load a copy of a driver file](http://127.0.0.1:4365/#drivers). Win the Rookie Cup and take the new keys, then read Pip’s note. Existing drivers at Street or higher can open Second Keys in Career. Neither the retail game bundle nor the offline build includes the preview fixture.
- Quick Play offers all eight stock cars. Cycle backwards from the TR33Z to try the Rookery S immediately. Track mastery includes its five time trials.

## The decision at the bench

The driver keeps the original car, its parts, plate, paint and appearance. The bench quotes a full tune from the remaining parts at the driver's sponsor prices. It also shows the cost of restoring the Rookery and buying the Comet. An engine-equipped Hammerhead already exceeds Street's 120 rating requirement. A driver can leave and continue the season at any point.

The three tests are free. Vale lends the fastback. The tests unlock a purchase, never an automatic debit. The only purchase costs $4,500 and includes either track brakes or sport tires. A driver may wait until a later return. The standard dealer cannot sell a second copy. Restoring the car keeps the 15 championship rounds, sponsor marks, cup standings, Pro seals, original starter and First Keys ending intact.

## Blackpine road tests

| Test | Goal | What to try |
| --- | --- | --- |
| Cold Start | Take at least one clean hairpin on the last 720 m to the timber bridge. | Swap between brakes and tires on the result screen. Compare brake distance and speed at the same Spillway exit. |
| The Other Line | Take Service on the right and reach the bridge before Vale. | Try the original starter against her Comet. A faster finish via the wrong fork fails. |
| Lights at the Mill | Win the full wet 4,200 m descent and clear at least three of four hairpins. | Both cars lose 5% grip. Carry the posted speed through the apex, stay clear of the rail and avoid sustained red tire load. Each clean corner lights another section of the span. |

The Rookery has a straight-six engine sound, distinct on-power rotation and countersteer, and four stages of bodywork. A moving inspection lamp reveals each repair. The key hooks show the actual colors and registrations. After purchase, **Garage print** captures the two cars, current driver name, plates and three best successful times. Saving the 1440 × 1200 PNG is local. Check the visible name and plates before sharing.

## Saves and compatibility

Project progress lives inside the chosen career profile under `second`. A portable backup uses version 3 once a project exists. Ordinary drivers still export version 2. Versions 1 and 2 remain readable. The local and preview services accept version 3. Keep a separate original file and use the newer game to open the new format.

Browser storage uses a separate version number. A project uses local version 2 so Release 21 treats it as read-only. The Worker also refuses an automatic downgrade of a version 3 backup, even if another tab shares the current revision. Only a confirmed restore or a deliberate choice to keep the device copy can replace it with an earlier file format. No schema changes were needed.

Race Night stays on the original seven-car roster until the new handling has been balanced in a live field. The account preview has no multiplayer connection. The local lobby can load all three driver file versions and offers eligible cars including the starter.

## Checks

- Run `node --test --test-concurrency=3 experiences/midnight/*.test.mjs experiences/midnight/*.test.cjs experiences/midnight/keeper-service/keeper.test.mjs`. Set `MIDNIGHT_CAPTURE_SECOND=1` with `node --test experiences/midnight/second-keys.test.mjs` to capture the chapter in Chrome.
- Run `node --experimental-strip-types --test tests/midnight-release.test.mjs tests/safe-keeping.test.mjs` for site configuration and separation.
- Coverage includes a scripted mixed-results $4,650 wallet, one charge leaving $150, an untouched Hammerhead, successful and failed routes, a fast but unclean finish, a slower clean loss, a dead heat, plate retention, file recovery and the personal print. All 243 game and service tests and seven site integration tests passed. Hosted checks transferred a synthetic Hammerhead and Rookery between isolated Chrome profiles, with touch emulation on one. Real phone comfort, human signup and race difficulty still need a playtest.
- Runtime animation uses the existing Three.js renderer, moving cloth mesh, complementary car geometry and reflected light. Reduced motion and skip preserve all progress. Existing player-controlled radio is unchanged. Product UI copy research was not needed. Prompts describe current controls, telemetry, purchase consequences and recovery.
