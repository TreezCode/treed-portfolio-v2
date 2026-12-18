# Midnight Motor Club · Rivals and builds

18 December 2026 · Local evaluation after the first family runs of The Underground and Club Legends.

## Release 26 follow-up

[Built, Not Bought](BUILT_NOT_BOUGHT.md) brings the four driving studies and the new Velt S4 into a local Career build. It includes the used lot, individual stages, certification, timed road comparisons, the alternate finale and the local save upgrade. The decision below records the earlier family evaluation.

## The next decision

Keep the current family preview as a comparison until the players try the new passing behavior. Ship the rival, sponsor and navigation changes together if the passes feel earned. The four study cars use isolated test roads. They need ownership, pricing and full-track balancing before they join the eleven-car garage.

## Race the same opponent twice

From the checkout root run `node experiences/midnight/playtest/underground.mjs --compare`. The comparison uses the original opponent code from the family preview commit `3ddca1b`. Both pages use the new menus and sponsor rules. Use a fresh local browser profile for a clean fixture. The launcher never replaces existing slots.

1. Open [A · previous rivals](http://127.0.0.1:4391/#underground) and [B · new rivals](http://127.0.0.1:4390/#underground). Both start the first time at Home Signal in a Tern with 80 REP. These sample garages are independent of each other and of both websites.
2. Race Astra on Sunbreak. Take the same fork both times. When about six metres clear after the 600 m mark, stay on the accelerator and skip drift for five seconds. Resume the left-right chain and try to catch Astra. Use Race again or select Home Signal on the invitation board if you advance.
3. Swap who goes first and repeat with no deliberate mistake. Record who got the lead back, where, whether the move looked clean and how the final gap felt. Winning a race can still include losing the lead.
4. Try [an empty Career](http://127.0.0.1:4393/) without prompting the other player. Watch where they go to start a career, continue one, find the next invitation and race a ghost.

## What changed

A rival sometimes spent seconds behind an equal-speed player. Its collision avoidance held it on a line that left too little steering angle to build boost. In a sustained tie the revised driver can take a short run-up while still more than a car length back. It drops that line when closing, uses shorter releases in pursuit and leaves room near a rail or narrowing merge. Advanced Quick Play and career opponents also pursue a nearby car. Underground has its own faster lines and release rhythm. Rivals still pass ordinary inputs through the same vehicle integrator. They cannot set their speed, move the player or award themselves boost. The steering and drift rewards for the player are unchanged.

Voltage now requires a 3× chain in Street. Its Underground stamps require 4×, 5× and 6× on three different victories, in that order. Earlier stamps, earned designs and payouts are retained. Opening and skipping an offer does not consume a stamp. The next target appears in the invitation and during the run. A single attempt can earn at most one new stamp.

The large Career action shows a next heat, promotion, upgrade or finale based on the current garage. Home retains Quick Play and Race Night. Club events groups the optional activities and is also in the Career race book. Drivers with a starter return from Legends to Career. Guests can still run a weekly loaner or race a friend. The existing deep links remain available.

## Measured results

Run `node experiences/midnight/playtest/duels.mjs --preview --all` and repeat without `--preview`. Both use the same 100 ms keyboard policy, 120 Hz simulation and three driving patterns. Each pattern covers eleven cars, ten invitations and two routes. The rematch remembers the chosen route except when the objective requires the other fork. The script uses a fixed release threshold. These runs measure behavior under controlled conditions, not a family win rate.

| Pattern | Previous rival retakes | Revised rival retakes | Previous player wins | Revised player wins |
| --- | ---: | ---: | ---: | ---: |
| Consistent drift policy | 8/220 | 122/220 | 217 | 196 |
| One five-second break from drifting | 40/220 | 151/220 | 202 | 173 |
| Four seconds drifting, three seconds off | 72/214 | 142/216 | 161 | 121 |

A retake counts when the player has at least a six-metre lead after 600 m and the rival then gets at least six metres ahead. The clock runs until the finish. The denominator excludes runs without that initial lead. Wins are out of all 220 starts in each set, including any extra objective. In the missed-drift set, the game resolved car contact in 132 races compared with 70 before. Average contact duration across those starts rose from 0.019 to 0.077 seconds. Player rail hits changed from one to zero. This is the main human review point. Monitor the merge and drivers leaning into a defensive line. Preserve opportunities to counterattack.

[Source of the sportsmanship question](https://ai.sony/blog/dont-cross-that-line-how-our-ai-agent-learned-sportsmanship) · [Reference for surfacing a current career objective](https://www.gran-turismo.com/us/gt7/manual/cafe/02)

## The Foundry

Run `node experiences/midnight/playtest/foundry/serve.mjs` and open [the workshop](http://127.0.0.1:4392/). The [test guide](playtest/foundry/README.md) describes the controls. Drag to rotate the body, then compare the same car stock and at Stage III. Results stay in the current session. These are original unbranded models with fictional performance values.

| Prototype | Handling identity | Harbor stock | Harbor III | Blackpine III |
| --- | --- | ---: | ---: | ---: |
| Strata G6 | Twin-turbo straight six, early boost | 18.05 s | 15.29 s | 23.96 s |
| Caldera X | Rounded fastback, long gears and top speed | 18.11 s | 14.93 s | 24.41 s |
| Pax Four | Understated turbo sedan, high tuning potential | 20.12 s | 14.73 s | 23.68 s |
| Kite R | Lightweight mid-engine V6, corner grip | 17.34 s | 15.78 s | 23.34 s |

The identical drift policy drove the first 1 km of Neon Harbor and 1.46 km of Blackpine. Repeat using `node experiences/midnight/playtest/foundry/benchmark.mjs`. The Pax changes from fourth to first at the Harbor while the Kite keeps the quickest hairpin time. The Caldera has the highest peak speed. Test longer roads before calling any of them the best buy.

## Career direction after Phase 3

1. **Make the first upgrade decision matter.** Give the starter a second life. Offer an early used sleeper alongside a quicker stock alternative, with a test drive before purchase. Show installed parts, the price gap, current and potential performance and a road-specific comparison. Keep an affordable path to the next event with any starter.
2. **Fund a build through racing.** Use existing cups and sponsors to open Stage II. Let a model's Signature Run open a Stage III build and a matching graphic. Spending should force a choice between another car and a major build without forcing repeated wins. Preserve all existing cars, fitted parts, wraps and progress. Do not charge retroactively.
3. **Make car identity survive upgrades.** Compare acceleration, sustained boost, braking and lateral grip across all five roads. Tune matched-budget builds rather than imposing one universal tier ranking. Add a boxy European turbo sedan and a distinct second-generation coupe only after the first four have different reasons to own them. Keep Balanced available to normalize power for family races.
4. **Put the next challenge where a player finishes.** Offer the next career appointment first. Put a ghost rematch beside it when a compatible recording exists. Track personal rivalries inside existing Race Night results before considering a separate destination. Hold public rankings until runs can be verified.
5. **Prototype drift scoring in the existing Drift activity.** Score angle, speed, proximity and clean transitions together. Bank points on clean exits and break the multiplier on a collision or spin. Verify readability and farming resistance in single player before using shared scoring in a private drift battle.

Before bringing new cars into Career, test old driver files in both directions, revised sponsor progress across devices, replay versioning, multiplayer catalog compatibility and both players' vehicle appearance through reconnects. Keep experimental cars and test profiles out of the public game until those checks pass.
