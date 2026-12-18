# Release 26 · Built, Not Bought

[Street Proven](STREET_PROVEN.md) adds multiplayer support for these builds. The notes below describe the original local playtest in the [Rivals and builds](RIVALRY.md) line of development. The used lot is part of the Career dealership. The workshop takes over after the Rookie Cup. Keep the family preview and production on their current builds until this garage has had its own review.

## Get behind the wheel

Run `node experiences/midnight/playtest/built.mjs` from the checkout root. The launcher binds only to loopback and serves two independent browser saves.

- [Elite sample](http://127.0.0.1:4394/#used) opens on a Velt S4. The sample starts with a TR33Z, $48,000, nine wins and no discounts. It only seeds an empty origin when opened at `#used`. A new private browser session gives a clean sample. Reloading keeps the current garage.
- [First Night](http://127.0.0.1:4395/#first-night) starts without a fixture. Pick a starter, win the Rookie Cup and visit the Dealership. The first four parts and the original first-night lesson still work before that.
- [Foundry](playtest/foundry/README.md) is an optional turntable and driving study. Its setup numbers come from the same code as the game. The sample garage and the Foundry are local tools, outside the public navigation.

Try the Velt stock on Neon Harbor, then choose Stage III on the same road. Both test drives are free. The second run includes the previous ghost, three splits and the finish difference. A new car, track or driver has its own comparison. Reloading clears these comparisons. Performance loans, including a single preview part, do not change money, recorded results or fitted equipment. Buying always delivers a stock car.

## Used inventory

| Unlock | Car | Stock price | Why keep it |
| --- | --- | ---: | --- |
| Street | Velt S4 | $5,950 | Short gears, twin-turbo V6 and a strong exit. The high-boost kit asks more of the front tires. |
| Street | Pax Four | $3,950 | Needs a part to make Street's rating. The flat four has the biggest acceleration turnaround. Its last turbo costs grip and braking. |
| Club | Strata G6 | $11,300 | A responsive straight six and strong middle gears. The final turbo gives back a little grip. |
| Club | Caldera X | $12,250 | Long gears and a high boost ceiling reward an early exit onto a straight. Leave room to brake. |
| Elite | Kite R | $19,400 | Mid-engine turn-in, a quicker steering rack and a late aero advantage on mountain roads. |

The Velt is an original four-door inspired by the B5 S4. The service log points to the turbo, the workshop opens on it and the cooler fins, exhaust outlets and rear diffuser change as the car develops. Each of the five has its own shell, engine voice, paint, service history and four complete setups. The odometer is narrative detail. There is no random wear tax or rotating scarcity.

## Build rules

1. The factory garage, favorite car and first keys stay with the driver. The four existing Stage I parts retain their prices. At Street the shop adds turbo and suspension. Specter uses the electric equivalents. Pick a part to compare the next level and try it before buying. A completed part shows stock against the current car.
2. Each subsystem advances separately. Stage II opens at Club. Stage III needs Elite and proof in that particular car. Win the original chassis' Signature Run or pass a clean Works test in the owned car on either test road. The five used cars award their numbered Laureate wrap for certification. The Velt needs 16.7 s or less on the 1 km Neon Harbor run or 25.4 s or less over 1.46 km of Blackpine, with no barrier hits. A loan cannot earn the certificate.
3. Stage II costs 3.25 times the Stage I price. Stage III costs 9.5 times the Stage I price. Each individual invoice rounds to whole dollars. Existing sponsor discounts apply before stage pricing. With no discounts the parts total $5,500 through I, $23,376 through II and $75,626 through III. The lot quotes the remaining cost. There is no downgrade, trade-in or refund for a fitted part.
4. The Midnight final accepts a Solstice or a certified car with at least one Stage III system. Both need rating 211 or higher. Monarch accepts the same builds. Astra remembers the winning car at the overlook. First Keys still puts you in the original starter with factory performance.
5. Quick Play offers stock versions in regular races, Drift and Free Drive. The original eleven remain the stable roster for time trial ghosts, ranked targets, shared weekly rotations and Race Night. Underground uses its own balanced performance. Online Tuned rooms retain the four original parts up to Stage I. The five new cars and their advanced parts stay local to solo driving until a versioned racing catalog is ready.

## What the tests measure

From the repository root run `node experiences/midnight/playtest/build-balance.mjs` for the short tests. All 16 Stage II cars finish both tests cleanly inside their individual limits under the same keyboard policy. That policy misses all 32 stock targets. A faster driver can earn certification earlier.

Add `--full` for two driving styles on both routes at each of four setup levels across five roads and 16 models. The table reports the fastest of four scripted attempts per combination, in seconds. Player records are separate.

| Complete Stage III | Sable Pass | Blackpine | Neon Harbor | Glass District | Sunbreak |
| --- | ---: | ---: | ---: | ---: | ---: |
| Velt S4 | 53.88 | 60.95 | 58.86 | 55.02 | 55.75 |
| Pax Four | 53.66 | 62.99 | 58.22 | 54.80 | 57.48 |
| Strata G6 | 53.52 | 62.00 | 58.09 | 54.48 | 56.15 |
| Caldera X | 53.50 | 64.15 | 57.81 | 54.80 | 58.56 |
| Kite R | 54.78 | 59.36 | 59.14 | 55.33 | 55.08 |

Use `--budget` for the $48,000 comparison with no sponsor discounts. Two real purchase sequences fit a Velt through II. Adding III brakes and turbo spends $47,851 including the car. Brakes and tires spend $40,726. The turbo car wins at Neon Harbor by 0.58 s. Tires win Blackpine by 1.58 s. Both are valid finale entries. These figures compare two specific shopping lists.

A separate economy test assumes wins and sponsor objectives in the first twelve races, starting in a TR33Z and buying the Velt at Street. It reaches Midnight with a fully built car and $8,870 left. Buying a $35,000 Solstice at that point would require saving on parts. The test verifies affordability without repeat races. It does not predict a player's win rate.

## Verification and rollout

- Run `node --test experiences/midnight/built*.test.mjs` from the checkout root for core logic, browser purchases, loans, certification, workbench, restore, stale tabs and touch. Run `node --test --test-concurrency=3 experiences/midnight/*.test.mjs experiences/midnight/*.test.cjs experiences/midnight/keeper-service/keeper.test.mjs` for the larger suite.
- The new data is optional. Earlier garages keep the earlier save versions until they acquire a new subsystem, a higher stage, a certificate or a used car. The local envelope then becomes v6, portable and Safe Keeping backups v7. The keyring still displays the original starter. The [save service notes](keeper-service/README.md) cover write protection, compatibility and rollback. No new database table, binding or query is needed.
- Before a hosted playtest, update the isolated save service first, verify old and new backups, then enable the matching client. Keep the newer reader on a client rollback. A staging update and a public launch are separate decisions. This local release changes neither hosted service.
- In a family test, use two different build orders. Check whether the seller note tempts you to buy boost, whether the tires win you over on Blackpine, and whether you want to keep the sedan for Astra. Check the test controls, confirmation sheet and receipt in both phone orientations. Recheck the original Race Night roster with a restored garage before extending the network catalog.

The comparison pattern draws on the [GT7 Tuning Shop](https://eu.gran-turismo.com/us/gt7/manual/tuningshop/01) and [used car selection](https://www.gran-turismo.com/gb/gt7/manual/usedcar/02). Car designs, cases, numbers and tests here belong to Midnight Motor Club.
