# The Foundry

A local car and upgrade playtest. Run `node experiences/midnight/playtest/foundry/serve.mjs` from the release checkout, then open [the workshop](http://127.0.0.1:4392/). The server listens only on this computer. It serves the four original chassis studies and the Velt S4’s game model, two independent test scenes, existing Three.js, Midnight's `Pass` physics and opt-in engine effects. No music, player storage, Career edits, prices, invites or account requests.

## Test a choice

Drive the Velt S4 in stock trim, then try the same route at stage III. Select Pax Four and drive Neon Harbor stock. Repeat at stage III, then run a stage III Caldera X over the same kilometre. Change to Blackpine, compare the Pax with the Kite R and pay attention to when you first need to brake. Results compare your stock time on that road and show your previous two runs. Personal bests last until reload.

Acceleration is automatic. Steer with the arrows or A and D, hold Space while steering to drift, release for boost, and brake with Down or S. Escape pauses. Touch drivers get the same controls on screen. Drag the preview to see body changes.

The cars are unbadged designs with distinct profiles, cabins, arches, light clusters and axle placement. My references were the broad shapes of early Japanese twin-turbo coupes, a rounded six-cylinder fastback, a rally-bred four-door, a low mid-engine wedge and a compact twin-turbo sports sedan. The Foundry tests complete packages. For individual parts, purchases and progression, use the Career dealership.

## Reproduce the comparison

Run `node experiences/midnight/playtest/foundry/benchmark.mjs` for 80 deterministic runs. The script tries each car, stage and road with two digital driving styles. Each uses the same input policy for the complete field. It records rail hits. A scripted result does not predict a human finish time. Road lengths are the first 1,000 m of Neon Harbor and the first 1,460 m of Blackpine. The acceleration and braking figures come from the same Sable Pass dyno as the Career workshop, so switching test roads keeps a consistent baseline. The boost ceiling is a setup limit.

## Design note

Players wanted slower stock choices to become competitive through tuning. That informed the four-door package and stock timing comparison. Routine product UI uses existing game vocabulary. OpenSEO research was unnecessary for these local controls.
