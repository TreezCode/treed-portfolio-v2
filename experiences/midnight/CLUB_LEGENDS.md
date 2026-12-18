# Release 25 · Club Legends

17 December 2026 · [Release plan](ROADMAP.md) · [First player](http://127.0.0.1:4370/#legends) · [Second player](http://127.0.0.1:4371/#legends)

The first driver through Aurora Pier sets the time to beat. They can leave a ghost for the next driver, then come back to see how the two runs differ through the same corner.

## Play on this PC

Run `node experiences/midnight/playtest/legends.mjs` in the project root. These local addresses use separate browser storage. Guest drivers can race immediately, before buying a car. Import a driver file through **Drivers** if you want to try an existing garage. Keep your original file. Each build reads the computer's UTC clock and needs no event server.

For a family challenge, choose the same week and stage in both browsers. Tap **Race Astra** to enable her ghost or run solo. After finishing, choose **Save ghost**. The other driver can choose **Load ghost** and pick that small JSON file. The game checks the model and road and replays the steering, throttle, brake and drift inputs. The other driver still has to meet the skill and time requirements. The ghost file carries no garage or account key. The input recorder supports up to four minutes.

## Midnight Circuit

Each Monday at 00:00 UTC a new stock car and three roads become the featured circuit. The arrows next to the car browse the current week and eleven previous weeks. Start in any order. Road signs and live prompts mark the section being judged. Each clear needs both the skill objective and at least Bronze pace on the same drive. Both drivers use identical stock performance on empty roads. A garage car can keep its appearance.

### Opening week · 14–20 December 2026

| Stage | Tern objective | Bronze | Astra |
| --- | --- | --- | --- |
| Pier Pressure · Neon Harbor | Cross Aurora Pier at 235 km/h or faster. | 1:21.00 | 1:07.46 |
| Mill Shift · Blackpine | Get from Mill Wheel through Spillway in 11 seconds without hitting the rails. | 1:22.00 | 1:09.51 |
| Dawn Patrol · Sunbreak | Hold at least 235 km/h for four continuous seconds after the tunnel. | 1:17.00 | 1:02.83 |

Beat **3:19.80** across the three roads to edge out Astra. The total adds the three displayed best qualifying times. A fast miss can earn a stock medal, but it never replaces a qualifying time on the circuit card. Clear all three to earn Spectrum for every car. Repeat an older week to finish a missed set. The rotation repeats after 110 weeks and covers 110 distinct car and objective pairings over 330 stage slots.

## Car mastery

Use **Car mastery** to choose a model. Complete its Signature Run at Silver pace or faster to earn Laureate for that model. You can earn it before buying the car. Collect Gold medals on all five roads with the same model to turn the signature print into the Gold Edition. Existing eligible stock Time Trial medals count. The road buttons double as practice selectors. Choosing the signature road returns to its skill challenge.

| Car | Signature | Driving test |
| --- | --- | --- |
| TR33Z | Double Take | Build two separate chains of at least three drifts. |
| Kestrel | Snap Turn | Exit each Blackpine hairpin at 170 km/h or faster. |
| Hammerhead | Heavy Freight | Take Quay and hit 235 km/h at Aurora Pier. |
| Comet | Four Corners | Drive all four hairpins in 16.5 seconds combined without touching a rail in the turns. |
| Rookery S | Tailwind | Cross both Mill Wheel and Spillway exits on boost. |
| Vesper | Blue Hour | Hold 245 km/h for eight seconds on the lower Arcade deck. |
| Specter | Flash Point | Hit 270 km/h at both Glass District speed traps. |
| Solstice | Two Suns | Reach 280 km/h at the tunnel exit and the finish. |
| Tern | Dock Rat | Take Yard and clear the fork in 19 seconds without rail hits. |
| Relay GT | Red Eye | Take Skyway and beat Lumen 03 to Meridian Bridge by a second. |
| Meridian | High Wire | Keep 225 km/h through the marked section of the Needle. |

Select the reward to preview its graphics on the car. Fitting an earned design changes the wrap, accent and rim color on that owned car. Wallet, performance parts and story progress stay intact. Use **Studio → Graphics** to change it later. **Save collector card** exports a local 1080 × 1350 PNG with a fresh 3D render, driver name, number and times. Review the name and plate before sharing.

## Release and verification

The design uses a weekly event alongside evergreen personal goals, informed by the way [Gran Turismo 7 groups recurring challenges and time trials](https://www.gran-turismo.com/us/gt7/manual/worldcircuit/01). All roads, tasks, car graphics and ghost controls come from Midnight Motor Club. There is no public ranking. Personal clocks and files are separate from a verified competition.

- Run `node --test experiences/midnight/legend*.test.mjs` for calendar boundaries, objectives, steering tapes, car rendering, recorded progress, account transfers and the browser tour. Set `MIDNIGHT_CAPTURE_LEGENDS=1` to capture the controlled run. The tour races the Tern, reimports a ghost, checks six drives, exports the three print variants and reloads all five Gold times.
- Run `node experiences/midnight/playtest/legend-pace.mjs` to verify generated controls. Regenerate with `--write` after a deliberate physics change. Every tape is a stock keyboard run. All 55 tapes reach Gold without a rail hit and meet the applicable objectives. Human difficulty needs separate playtesting.
- The local driver envelope advances to v5 and the portable file to v6 only after a Legends result is saved. The history keeps up to twelve recorded weeks, protecting a complete week so Spectrum remains available. Each of the eleven Signature records persists separately. Existing medal times travel with driver files. Local ghost recordings stay on the device unless explicitly exported.
- Keep the hosted mobile preview separate. Verify current free-plan capacity, update the save service for v6 before the client, and check the staging room service with both new styles before inviting drivers. Exercise two devices, a stale tab, restore to an earlier v5 file and back, and a private race reconnect. Keep separate backups. Confirm publication independently.
