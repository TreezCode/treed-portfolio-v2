# Release 27 · Street Proven

[Built, Not Bought](BUILT_NOT_BOUGHT.md) cars and part stages now travel to Race Night. Each driver chooses one car and a setup for the room. Personal garage data stays on the device unless the driver uses the separate Safe Keeping service.

## A family race on Blackpine

1. Open Race Night, host a private race and share the room link or QR privately. Each driver opens **My garage**, selects a saved driver and their own Velt S4, then presses **Share with room**. The optional driver file picker reads a local backup. Never put a garage key in a race invitation.
2. Both vote for **Blackpine**. The host selects **Tuned** and **260**. Traffic off gives the cleanest comparison. A full Velt is rated 260. The six stage bars show the actual hardware the referee will use.
3. Run once with Stage III tires and brakes against Stage III turbo and brakes, all other parts at II. Then swap builds if both drivers own the hardware, or try **Balanced** to compare driving alone.
4. For a harder choice, set **210**. A warning identifies cars above the cap. In My garage select lower levels on individual parts, then share again. **Restore build** brings back the fitted levels. Changing the setup resets Ready. Returning to Career leaves all purchased hardware and money untouched. A factory car above the limit needs a different chassis.
5. For a local rehearsal run `node experiences/midnight/playtest/street-proven.mjs` from the repository root. Visit [the host](http://127.0.0.1:4351/#live) on this computer and use the room QR on another device on the home network. Each empty origin receives two sample drivers, Cobalt #27 and Ember #82, with opposite build priorities. The rehearsal does not replace existing garages or use hosted services. Its fixtures are excluded from the site.

## Race rules

| Rule | Effective setup |
| --- | --- |
| Balanced | Rating 171 with chassis-specific handling and no power benefit from parts |
| Stock | Factory performance for each chosen car |
| Matched | Host's car with factory performance for all drivers |
| Tuned | Shared levels up to the fitted setup. Loaners run stock. The host can choose Open, 160, 210 or 260. |

The same rating gate applies to a single heat, a rematch and the five-road Invitational. The client can reduce levels, but cannot raise them above the selected garage through the editor. The referee validates the selected configuration against the catalog, reconstructs performance and blocks over-limit starts. A local save is not proof of ownership for ranked competition.

## Compatibility

The existing grid header carries generation 3. A mixed room uses the capabilities of its oldest reserved seat. Original seven-car and later eleven-car clients keep their respective catalogs. Advanced entries, ratings and the five new cars require generation 3. An incompatible guest must refresh to enter an advanced grid. A reconnect keeps the driver's selected build. The existing ticket, room quotas, message rate, garage backup version and database schema remain in place.

## Reproducible checks

- Run `node --test experiences/midnight/street*.test.mjs` for both browser sessions and all 65,536 legal model and part combinations.
- Run `node --test experiences/midnight/race-balance.test.mjs` for both starting seats, two forks, four steering policies and five tracks. Across 1,280 Balanced finishes the largest gap after swapping seats was 0.815 s. The largest single-seat gap was 1.12 s. There were no barrier impacts.
- The scripted Blackpine run used real tickets, sockets, a controlled clock and a guest disconnect. Ember finished in 1:04.06 and Cobalt in 1:06.20 with the same finish order in both browsers. This checks synchronization and setup differences. It does not establish a human win rate.
- For hosted releases update the v7-compatible garage reader first, then the idle race service and finally the client. Keep both services compatible during a site rollback. Verify the public and staging hostnames separately. Never ship the local sample drivers, host credentials or operator controls in site files.
