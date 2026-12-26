# Rooftail · Afterlight

A standalone adventure for Treehouse Arcade. Visit **/play/rooftail** or open **build/rooftail/Afterlight.html** after building the offline edition. The game, art and postcard printer work offline.

## Sound

Each visit starts silent. Select **Sound off** to turn on the sound. Use the sliders on the title screen or **Sound settings** in the pause menu to set levels. The speaker button mutes immediately. Volume settings are saved in this browser when storage is available. Play remains possible with audio off or unavailable.

The shared mixer in `../arcade/audio.js` controls the soundtrack, effects and ambience. The fox’s running animation drives the contact timing in `app.js`. The motion sounds in `foley.js` use procedurally varied noise. The website only requests music on opt-in. The standalone builder embeds the four cues for offline use.

The Sky Post is a Treehouse Arcade instrumental generated with Suno v6 and edited for Afterlight. The arrangement uses the [orchestral take](https://suno.com/song/9d5fd2a1-9bbe-4450-a4ac-834a46a246c6). The files in `public/portfolio/rooftail/` are the web edits. `score.js` maps these to the game. Three loops have a one-second pickup which plays once. The grotto filters Lantern Row’s theme without losing the musical position. The belfry and races share a faster passage. Morrow’s unlooped flight continues through a normal landing before returning to the town theme.

After building, run `npx playwright test --config tests/rooftail-audio.config.ts` in Chrome. Set ROOFTAIL_URL to test a served edition.

## Your first delivery

Choose **Play adventure**. Head right along Lantern Row to Tansy the owl. She has a letter for someone who has lost his way.

| Action | Keyboard |
| --- | --- |
| Run | A and D or the left and right arrows |
| Jump | Hold Space, W, Z or the up arrow. Release early for a shorter jump. |
| Climb | Jump at the wall, release the direction keys, then jump on each contact. |
| Dash | X or Shift. Blue rings refill a dash. |
| Talk or enter | E or Enter |
| Map, letters and scarves | M |
| Retry from a flag | R |
| Pause | Esc or P |
| Fullscreen | F where available |
| Steer in flight | Up to climb and down to dive. Release to level out. |

On a touchscreen, use the portrait control deck or turn sideways for a wider view. Hold the arrow buttons to move or jump. Tap » to dash. Tap the gold prompt near a neighbor or arch. The map button sits beside pause. During flight the controls change to climb, dive and dash.

Use the map to revisit any place you've reached. A missing letter in the map opens a clue and a shortcut to the start of the route once you've visited it. The villagers have something for you if you finish the main delivery and return all three stray letters. Your postcard is a 2160 × 1440 PNG you can save from the map.

## Your save

The adventure saves on this device at flags, gates, pickups, deliveries, lit lamps, scarf changes and flight results. Choose **Continue** on the same browser and address. Interrupted flights can be tried again from the map. To start over, pause and choose **New story**, then confirm. That clears only this adventure.

If browser storage is unavailable, your progress lasts for the session. Each localhost port and browser profile has its own storage. An offline file may also use separate storage. The earlier Rooftail preview keeps its own scores.

## Original Rooftail

**Time trials** opens the three original districts. **Race Astra** challenges the blue fox on each course. Beat the rival with all three sunstones to earn a crown. R restarts a race. The clock starts on your first move. Time trials and rival races use the original movement rules.

## Development

The Next.js Route Handler at `src/app/play/rooftail/route.ts` uses `bundle.mjs` at prerender time. Edit the source modules directly. The offline build uses the same template and redirects the arcade links to the site. Run these commands from the repository root.

```sh
node --test experiences/rooftail/*.test.mjs
node experiences/rooftail/build.mjs
```

The route tests contain spoilers. To regenerate the 1200 × 630 sharing image and artwork from the title screen, run `node scripts/prepare-rooftail-art.mjs` with the project dependencies and Chrome installed.

- game.js runs the 120 Hz movement simulation, original districts and rival recordings.
- journey.js defines the adventure, encounters and save format. flight.js runs the flight.
- post.js handles dialogue, letters, the map and local saves. app.js handles inputs, menus, camera and the game loop.
- draw.js, sky.js, lands.js, flyby.js, terrain.js, fox.js, village.js and whale.js draw the game in Canvas 2D.
- postcard.js prints a souvenir from the current scarf and best flight score.
- index.html and style.css contain the interface.
