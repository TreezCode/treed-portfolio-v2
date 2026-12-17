# Midnight Motor Club · Afterburn

17 December 2026 · Local candidate based on Release 19 (`78c61e4`). The career, car roster, physics and race service stay on the published rules. The next three releases below are proposals.

## The first ten seconds

A tester used GAS once, then held DRIFT for the rest of the race. The game really did require gas at the line, then supplied power through the touch drift pedal. A held slide can keep dragging the tires once the steering straightens. A boost requires the slide to end.

Three simulated Glass District runs with the stock TR33Z on the Arcade branch, without traffic, show why the release needs to be visible. With the same late-braking setting (1.5), the grip controller clocked 1:20.01. Holding drift on that line clocked 1:25.25 with zero releases. The controller that weaves and times releases clocked 1:10.30. All three finished without a barrier impact. They are different driving strategies, not a prediction of a human player's time.

**Try it with a friend.** Let them start Crossfire without explaining how. Watch whether they lift on green, understand the next direction and see that the blue line is running out. On the second lap ask what made them faster. On Blackpine, compare both pedal modes at the same hairpin with the same car. Ask which they would keep. Check both a small phone and a phone with a bottom gesture bar. Test pausing and rotating with a thumb on the pedal.

## The reference study

- [Asphalt 9 on a phone](https://www.notebookcheck.org/Review-del-Smartphone-Huawei-P-Smart-Plus-2019.422348.0.html) separates touch actions into the corners and puts drift distance at the edge. [GSMArena's controls review](https://www.gsmarena.com/asphalt_9_legends_game_review_for_ios_and_android-news-32552.php) explains the cost of losing throttle control. Keep manual coasting available here.
- [Forza's skill guide](https://support.forza.net/hc/en-us/articles/360022456853-FH4-Forza-Horizon-Skills-A-How-to-Guide) distinguishes a near miss from a pass and recognizes combined skills. [Horizon 5's chain display](https://www.gamesradar.com/forza-horizon-5-car-mastery/) gives a single earned result a prominent home. Midnight already uses the skyline for the train, horn and brake warnings. The space under the car carries drift feedback, while measured near misses replace the traffic readout briefly.
- [Need for Speed Unbound](https://www.ea.com/en/games/need-for-speed/need-for-speed-unbound/features) ties driving effects to skill and burst acceleration. Here, the pedal and instrument turn green at the same simulation threshold. Motion is brief and respects reduced motion. Existing pass sounds and boost timing stay intact.

Product UI wording uses the tester’s vocabulary and actual input behavior. OpenSEO status is research not needed for these control labels.

## Release 20 · Afterburn

Each loaner has its own setup, paint, livery, plate and ghost. A win only sets a record when the objective was met in the same run. No career money is paid. Track times and Race Night stay comparable with Release 19.

| Event | Loaner | Win condition | Qualifying simulated run |
| --- | --- | --- | --- |
| Crossfire · Sable Pass | TR33Z, close ratios | 3× chain | 1:08.08 |
| Needlepoint · Glass District | Kestrel, engine and tires | 3 near misses in Rush traffic, four drivers | 1:22.68 |
| Redline · Sunbreak | Solstice, track brakes | 5× chain and 2 near misses against Astra | 1:07.09 |

These are feasibility runs through Chrome with scripted keyboard input and an accelerated clock. A faster 1:01.27 Redline win with only four links missed the target. A player who only wants the original race can still choose Quick Play → Race.

**Checks.** Run `node --test experiences/midnight/*.test.mjs experiences/midnight/*.test.cjs` from the repository root. The new cases cover clean clearance, contact, divided roads, live resampling, input handoff and legal wins. Visual checks included 568 × 320, 844 × 390, 390 × 844 and desktop. A two-browser local Race Night test covered touch launch, guest reload, matching finish times and stationary rematch. Real phone comfort remains for family testing. Traffic gaps in Race Night are sampled on the client. A missed sample can omit an alert, so these never award money or decide a network race.

## Why the wallet feels strange

Run `node experiences/midnight/playtest/promotion-budget.mjs`. Both Standard drivers buy the Hammerhead, an engine, every tier car and Vesper brakes. No pier bonuses. The clean driver wins every heat and every sponsorship. The mixed driver wins required heats, finishes second otherwise and replays the previous final when short. A full kit is a quote at purchase time, not an additional expense in these runs.

| Promotion | Clean cash | Car price | Cash after car | Full kit with earned discounts | Mixed cash before repeats | Extra second places |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Street | $6,900 | $6,500 | $400 | $3,025 | $4,650 | 3 |
| Club | $13,740 | $13,200 | $540 | $2,800 | $10,920 | 2 |
| Elite | $22,580 | $21,800 | $780 | $2,525 | $20,745 | 1 |
| Midnight | $38,960 | $35,000 | $3,960 | $2,400 | $34,840 | 1 |

One Elite second place pays $4,565. Even the undiscounted four-part kit is only $3,200. The clean driver can afford the Solstice and every upgrade at promotion. The mixed driver needs seven extra races to follow the same buying plan, then ends First Keys $445 richer from those replays. Players can already keep a sufficiently tuned earlier model for several divisions. Make that route obvious.

## 21 · Safe Keeping

The [local playtest and setup guide](SAFE_KEEPING.md) cover the new save format, account recovery, solo race finish and staging checks. The following was the original Release 20 proposal.

Start before asking players to invest a long season. Today, use Drivers → Save to file and restore into a spare slot with Load from file. The file includes progression, garage, identity, Night Shift and mastery times. Regular ghost recordings, Mill Run records, Glass route stamps, Afterburn records and device preferences are local. Clearing site data removes local recovery copies too.

1. Extend the versioned file with stable IDs for side events and records. Keep old imports working. Show a restore preview and the last successful backup. Handle three occupied slots without silently overwriting a driver. Test a round trip to an empty browser and recovery of a previous revision.
2. Keep guest play, offline play and manual export. Offer optional sign-in for recovery and cross-device sync. Save one revision per settled race, purchase or customization. Keep a short revision history and a durable offline queue. On conflicting revisions, show both garages and allow a choice or a spare-slot copy. Never sum two wallets.
3. Evaluate a dedicated Worker and [Cloudflare D1](https://developers.cloudflare.com/d1/platform/pricing/) with scoped authenticated access and usage limits. Keep private saves separate from temporary room seats. Stage two-device recovery, quota exhaustion and deletion before launch. Check actual account headroom and privacy disclosures first. A backup is insufficient proof for competitive rankings.

## Proposed 22 · Second Keys

At the first promotion, park an unfinished rear-drive **Rookery S** beside the Comet. The workbench shows three actual outcomes for your wallet. Keep the starter and fit parts, restore the coupe for a proposed $4,500 all-in, or buy the $6,500 Comet outright. A mixed driver with $4,650 can afford the restoration. A clean driver can spend the difference on a first upgrade.

- **Cold Start.** Borrow the coupe on the Blackpine descent before spending. Run the same approach with a choice of brakes or tires. Show braking distance, exit speed and what the build costs.
- **The Other Line.** Meet the rival on the opposite branch and race to the timber span. Let a well-driven starter qualify. Win the second component or choose a different setup.
- **Lights at the Mill.** Beat the rival on a full wet run with three clean hairpins. The workbench shows the recovered part and a signed door graphic. Leave the car available for a later return.

Keep current paints, plates and purchased builds. Try new permanent workshop sets around one optional event's pay, with free previews and free refitting. Earn the signature livery on the road. Price later performance builds by tier and road test them. Target one meaningful choice on promotion and two or three different events to finish a late build. Test after the first loss and after a perfect run. The next race must remain reachable without mandatory repeats.

## Release 23 · The Long Way Home

[Local implementation, driver setup and acceptance checks](LONG_WAY_HOME.md). The original design follows.

Build out four optional three-race chapters, including Second Keys. Give each a distinct silhouette, sound and handling test. Proposed additional models are a short-wheelbase **Tern** for Harbor dock sprints, the long **Relay GT** for a rolling start alongside the Glass train, and a lightweight **Meridian** exotic for a second Sunbreak encounter. Let players test every released model in Quick Play. Measure pace, grip, braking and ghost compatibility before adding a car to multiplayer.

Preserve the original 15 rounds, First Keys, existing unlocks and the engraved keys in Treehouse Arcade. Track new chapters by stable IDs alongside that season. The current career and treehouse readers both use 15 as the finale. Test a new driver, a mid-career save, an existing champion and a full three-slot import before making changes public.
