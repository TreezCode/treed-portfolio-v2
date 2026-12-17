# Race Night · Balanced

17 December 2026 · Local multiplayer playtest for [The Long Way Home](LONG_WAY_HOME.md). Public Race Night still serves seven cars. The unlisted Safe Keeping preview remains a separate account and career test.

## First race

1. From the repository root, run `npm run live:midnight` once. On the host PC, open [Race Night](http://127.0.0.1:4351/#live). Keep the server running. The other driver joins by scanning the room QR on the same home network. The host plays one of the seats. Closing the room retires that invitation.
2. Leave **Balanced** selected. Choose **Tern** and **Relay GT** from the loaner selectors. Neither driver needs an account or an unlock.
3. Vote for **Neon Harbor**, keep traffic off and both press **Ready**. Take the right fork through the Yard and chain short drifts. In the keyboard comparison the Tern averaged 69.325 s and the Relay GT 69.350 s. Those are averages over both starting sides. Switch cars for the rematch, keeping each person on the same device.
4. Try **Blackpine** with the Rookery S against the Tern. Watch for how early the Rookery needs countersteer. Then try **Sunbreak** with the Meridian against the Relay GT. Add Busy traffic after both drivers have a clean run. Note the fork, chains, collisions and which car felt easier to place.

To race a personal car, use **Drivers → Save to file** in the build with that garage. In the room, choose **My garage → Load driver file**, pick the model and review the plate, number and rating, then **Share with room**. This reads a copy for the race. The room receives only the selected car ID, name, number, paint, plate, style and part IDs. No profile replacement or cloud key is needed. A local save on the game’s own origin also appears in My garage.

## Host choices

| Rule | What each driver gets |
| --- | --- |
| Balanced | A fixed setup per model at rating 171. Garage and loaner performance match. Custom appearance stays on. |
| Stock | Each model at its original factory performance. |
| Matched | The host’s model at factory performance, with personal colors and plates. The room remembers each driver’s choice. |
| Tuned | Fitted personal parts count. Loaners keep factory performance. |

The Tern responds to short taps. The Rookery S still rotates under power, the Relay GT carries speed after boost, and Meridian gains grip at speed. Both the client and referee derive the setup in `CrewKit.car`. No adjustment depends on position, driver, rival, road or elapsed time. There are no catch-up boosts. Solo physics, garage prices, sprint records and ghost versions are unchanged.

## Measurements

Run `node experiences/midnight/playtest/race-balance.mjs`. Each rule has 880 finishes across 11 cars, five roads, two forks, four keyboard strategies and both two-player starting positions. The strategies use grip driving, short chains, late braking and longer slides. Traffic stays off. The driver makes decisions every 100 ms. All results count, including runs with impacts.

For each road, fork and strategy, average each model’s two displayed finish times. Measure the gap from the fastest model to the slowest. The table summarizes 40 such comparisons per rule.

| Rule | Median spread | Largest spread | Largest spread without averaging | Impacts |
| --- | ---: | ---: | ---: | ---: |
| Stock | 13.905 s | 19.615 s | 19.67 s | 4 |
| All parts fitted | 12.7025 s | 17.630 s | 17.66 s | 46 |
| Balanced | 0.4125 s | 0.755 s | 1.00 s | 0 |

All 11 models led at least one Balanced comparison. The difference between the fastest and slowest overall mean was 0.095 s. Human drivers and traffic can produce much larger gaps. Compare two drivers trading cars before adjusting the setups again. The local [matchup finder](../../build/midnight/race-night/Matchup.html) shows the paired averages for any two models.

## Verification and rollout

- `node --test experiences/midnight/race-balance.test.mjs experiences/midnight/bring-room.test.mjs` checks all 176 car and parts combinations, distinct handling, timing limits, mixed versions, a four-car Rush race, and a three-driver Invitational with Busy traffic.
- `node experiences/midnight/check-balanced.mjs --finish` runs local Chrome sessions with disposable garages, an imported v4 driver, phone emulation, real WebSockets, reconnect, results and rematches. The finish test holds the accelerator without steering to check agreement. Use the driving benchmark for pace.
- New seats advertise `byo: 1` and `grid: 2`. The ticket service accepts `X-Race-Grid: 2` for hosting, joining and recovering a seat. Reserved seats count during a disconnect. An older guest can join a fresh default lobby in Stock with seven choices. An incompatible driver cannot reclaim a newer build, race or finish sheet.
- For a future internet test, update the staging race Worker before the matching game client so the new header passes preflight. Verify an invited room, a reconnect, a championship and the usage controls on staging. Leave the account preview and production separate until approved.
