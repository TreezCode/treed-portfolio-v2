# Build With Treez | Treehouse visit

December 26, 2026. Local design iteration. The audience, visitor decisions and interaction map live in [the brief](../../CLIENT_SITE_BRIEF.md) and [design record](../../DESIGN.md).

## Integrated phone preview

The review branch starts at `f0daf76` on main, including Street Proven. The Observatory is now the first of the six scored tables. Its two mirrors alternate between two diagonals. The Glasshouse adds the open position, the Tidal Engine introduces splitters and the Ember Kiln adds linked mirrors. The final two rooms combine those rules.

The Pattern lens challenge unlocks on restoring the Observatory. It reuses the original puzzle save. Players with an existing lens puzzle in progress can reopen it immediately. A previous win still earns the crystal. A par star requires a scored win on the new table.

For a Netlify draft, use the deploy-preview context with `NEXT_PUBLIC_MIDNIGHT_CLUBHOUSE=1`. The standard Next.js build directory works with the Netlify adapter in this context. Solo racing is available without connecting to live accounts, saved drivers or Race Night. The preview and production domains have separate browser storage.

## Running the local build

- An ordinary `npm run dev` uses the three-cabinet room. All three games have their own links.
- To preview the fourth cabinet and solo racing locally, set `$env:NEXT_PUBLIC_MIDNIGHT_CLUBHOUSE='1'` in the PowerShell process, leave the optional service variables unset, then run `npm run build` and `npm run start -- --hostname localhost --port 4345`. Keep the same flag and `$env:PORTFOLIO_URL='http://localhost:4345'` for the browser tests. The preview flag is independent of the production release settings.
- Use `npm run test:arcade`, `npm run test:playground` and `npx playwright test --config tests/work-collection.config.ts`. With a production build and WebKit use HTTPS. The existing production security header upgrades its asset requests, including on localhost in Windows WebKit.
- For the separate Race Night link and save checks use the project's local preview with loopback rooms and the local test sitekey. Both localhost and 127.0.0.1 must serve the preview for the cross-origin file transfer test. Run `node --experimental-strip-types --test tests/clubhouse-room.spec.ts`. The arcade reads existing saves. It never upgrades the driver's stored data.
- For any later authorized release, use a clean current main checkout, review the scoped changes against this workspace, retain the configured release gates and follow [DEPLOYMENT.md](../../DEPLOYMENT.md). The current development folder also contains unrelated, private and unfinished work.

## Review

### First visit on a phone

Start at the top of the portfolio in a clean tab. Tap **Gather fireflies**, then **Step inside**. Tap the cat and follow its light toward Wickwing, or choose a different cabinet. In The Portal Keeper, turn A right four times and B left twice, place the lens, turn it left and enter the portal. Follow the crystal link. Revisit the game and use browser Back to check that the crystal stays without repeating the celebration.

The arcade reads existing achievements. It places the entry path, scroll position, selected machine and previous reward in the current tab's session storage. The games still own their saves. A blocked store or missing painting must leave working game links.

The small complete views are WebP derivatives of the existing entry and interior art. The branch, stair post, ropes, moving lights and cat reactions are drawn in code. No new sound is added. The optional fourth cabinet uses the existing solo preview flag.

For the portfolio path, use **Explore my work**, **Reveal the idea**, then **Try the privacy demo**. Toggle **Gift plan**. Use Back once and repeat for the roof detail and all projects. Visit the lower Playground invitation and use the return arrow to check scroll restoration.

### One room, coming home

The current version removes the second game menu. Open the portfolio first to see the trip. A direct visit to `/arcade` lands in the room. The island, landing, hinges, light and window share one short animation clock. Lost frames advance by at most 64 ms each, with an independent deadline and immediate skip handlers. The entrance stays silent. The paintings are the ones documented below. The illustrated phone controls use details from the same room.

On a phone, swipe the room, tap a medallion or use the arrows. The view starts at the cat. Tap the selected machine or use Start to play. Rotate and return to portrait to keep the selected stop. The room reads existing game saves. The whale uses Rooftail’s drawing, the crystal uses the game’s chamber artwork, and the ignition and journal share one key illustration. The old still life supplies two small journal details. No game state is written by the room.

Local recordings in `output/playwright/threshold/` include `Treehouse-Mobile.mp4` and `Treehouse-Desktop.mp4`. Both use an isolated test profile with all four keepsakes so the return sequence is visible. No real driver or visitor data is in the recordings. The copy and controls are in English. Browser recordings were inspected at sampled frames, including the approach, opening, settling, game selection, journal and return.

| Check | Local coverage |
| --- | --- |
| Flight and arrival | Compared the previous doorway and list layout with the new sequence at 390 × 844 and 1440 × 900. Checked cold Chrome startup and a software-rendered pass. A slow graphics startup can lengthen the trip. |
| Play and return | Chromium exercised the three- and four-cabinet rooms, touch input, switching stops, keyboard, skipping, pause preferences, game links, stored rewards, analytics notice and unavailable storage. Also checked the phone fallback without script or cabinet art, and 200% text on a 320px viewport. |
| Racing | Separate local Race Night configuration exercised driver import between origins, key paint and engraving, the Bay 01 spare, account visibility and direct race links. No external room was created. |
| Other browser | Windows WebKit in a phone viewport exercised the five stops and journal on the four-cabinet development build. No physical iPhone or Android qualification. No deployment. |

The normal build and the clubhouse dev server both use directories beneath `.next`. Stop the dev server before building the normal edition. Run the two Playwright builds sequentially or choose separate trace output directories.

### Prior entrance revision

The initial comparison used the December 26 working tree in Chrome at 1440 by 900 and 390 by 844. The former trip was a hard cut from the island into the workbench. The new recording shows the island filling the frame, the landing taking over, the door leaves opening onto the real room and the controls settling afterward. A separate portrait sequence was sampled through the doorway and window. Script-free home, Work and arcade routes retained their native links. Simulating missing arcade art still left the four links available. Manual checks included the private plan in the PresentSphere demo, the Roof Record anchor, the contact form route and resume response. No form submission.

Local evidence in `output/playwright/threshold/` includes `base-full.png`, `base-hall.png`, `newhero.jpg`, `newhall.jpg`, `three.jpg`, `fixedend.jpg`, portrait motion samples and the silent Chrome screen recording `Treehouse-Arcade.mp4`. Browser emulation and Windows WebKit do not establish physical device performance. No changes to analytics, hosted services or publication.

## Artwork

The original [island](../treehouse-2026-12-11/ARTWORK.md), desk, portfolio captures and Still Atlas prints remain in use. Five additional illustrations were generated with OpenAI ImageGen for this fictional setting. The three-game edition uses the four-game illustration as a source. Daybreak uses the existing island and new valley as references. The local source folder is `C:/Users/treez/.codex/generated_images/01a2b2e0-4678-7ed2-b639-d7b165902a79/`. Runtime files are in the repository. No external image service is required.

The WebP exports use Sharp at effort 6. Under `public/portfolio/arcade/`, entry uses quality 82 and hall and three use 90, each at 1672 and 900 pixels wide. Under `public/portfolio/`, valley uses quality 83 at 1859 and 960 pixels wide, and daybreak uses quality 90 at 2059 and 1050 pixels wide. The smaller versions use a `-small` suffix. The seam and hinges in `passage.module.css` and coordinates in `CabinetLights.tsx` and `hall.module.css` are specific to the original paintings. Keep the full compositions when re-encoding.

### Landing

Source `exec-de319589-0e6c-4ae7-9939-46a135579a1d.png`

```text
A spectacular, finished widescreen 16:9 environment illustration for an original fantasy adventure. First person point of view at the TOP OF THE STEPS outside a magical floating treehouse at NIGHT, looking straight at the inviting CLOSED DOUBLE WOODEN DOORS of a fantasy inventor's workshop. Warm jewel tones, exquisite ink and gouache storybook illustration with luminous rim light, clear art direction and fine detail.
Exact symmetry of the doors matters. The camera faces a single LARGE flat rectangular pair of vertical wooden doors with a straight central seam PRECISELY on the centerline of the painting. Doors are flush, seen perfectly straight on with NO angle, straight top and flat base, with sturdy ornate wrought brass strap hinges at their outer edges and two brass ring pulls. Carved dark honey oak planks, gorgeous fine gold inlay depicting the branching tree of life spanning BOTH doors with a luminous six-petalled gilded flower emblem at the center seam, like a secret waiting to open. A thin line of brilliant warm golden light is escaping through the crack between the two CLOSED doors. The double doorway fills the middle 32 percent of image WIDTH, 65 percent of image height. There is an intricate timber door frame immediately around it, a tiny gabled roof above with golden lit transom window. Nothing obscures the doors. A narrow wooden landing leads to these doors at the bottom center just above a pair of foreshortened stairs with rope handrails.
ASYMMETRIC details around this central door: A HUGE ancient gnarled TREE TRUNK twists up the entire left side merging into the cabin and the ceiling canopy, with ferns, emerald grapevines and moss, leafy jade and mint branches silhouetted high above, warm light pouring from a small leaded window. Heavy timber workshop wall, two large glowing hanging carriage lanterns on either side of doorway, little gold fireflies in the air. On far right the landing opens onto a balcony with a brass telescope pointed into the dark open sky. Beyond, glimpses of deep blue mountains floating above night clouds with faint stars. Very warm orange and amber light against deep midnight navy shadows, deep atmospheric perspective. Lived in and whimsical, grown organically from a mighty tree. Glorious hand-painted classic animated film background, subtle textured brushwork. No figures, no animals, no writing, no text, no interface, no border, no photorealism. Single uninterrupted wide image.
```

### Four cabinets

Source `exec-31c2925f-bac0-414c-8c3d-d76770c6a2e6.png`

```text
A single finished wide 16:9 illustration for an original interactive environment. A place the viewer longs to spend time in. Interior of an extraordinary old TREEHOUSE ARCADE at blue hour, eye level, wide cinematic symmetrical one point perspective, immersive, beautifully staged AAA fantasy adventure game environment. A magical secret attic reached by climbing an ancient tree. The room curves around a spectacular large circular window framed in brass in the center back wall with a view of luminous blue mountains, a winding river, pine forest, tiny lit village on hills below, tiny stars, a luminous small golden full moon. Open SPACE down the center aisle leads to a cushioned window seat and a single curled sleeping orange cat. Ribbed vaulting carved into massive twisting trunks of a living oak tree, huge wooden beams high overhead, ivy and verdant leaves creeping in, books and curios, a few hanging vintage amber lanterns, warm pools of light, a dark round patterned rug with gold compass inlay on polished wooden floor reflecting the bright lights of the games.
MAIN SUBJECT: EXACTLY FOUR magnificent individually crafted wooden ARCADE CABINETS, lined up across the picture, two to the left and two to the right of the central window, facing the viewer, slight angle towards the center aisle. The cabinets are the stars, large full-size, occupy the middle 58 percent of image HEIGHT and spread across the entire width, all four clearly separated, similar size and seen from marquee to base, left and right outermost cabinets NOT cropped. Each has a glowing graphic marquee at the top with a unique emblem instead of writing, a wide luminous 4:3 retro CRT display showing one illustrated video game scene, projecting shelf with arcade joystick and buttons and a coin slot below. Detailed and charming combinations of handcarved wood, brass, color enamel and illuminated glass. Four very different silhouettes designed by a master inventor in a storybook. Distinct designs with strong color separation, in THIS EXACT ORDER:
1. Far left cabinet RED with playful pointy fox ears and a cute orange fox mask emblem on the marquee, glowing orange sunset rooftops on the screen.
2. Inner left forest jade cabinet with an ornate luminous GOLDEN MOTH on top and a forest of glowing yellow fireflies on the screen.
3. Inner right dark purple cabinet with a round golden astronomical orrery and violet crystal on top, brilliant lilac luminous portal between cliffs on its screen.
4. Far right cabinet racing blue, with a metallic classic sports car hood with two round headlights and black and white checkered flags on top, cyan sports car taillights on a midnight road on its screen, steering wheel below.
The colors sing against one another. Sophisticated hand-painted gouache and finely inked detail, luminous hand-painted animation background, dramatic depth, deeply shadowed periphery, enchanting amber warmth against deep petrol teal and inky navy cooler shadows. Paint the WORLD edge to edge. No humans, no large creatures, no other cabinets, no text or letters anywhere, no numbers, no typography, no labels, no interface, no border or frame, no logos. No flat vector graphics, no 3d render, no photorealism.
```

### Three cabinets

Source `exec-47d6dd8b-ef54-4805-a210-3bdae916bb59.png`

```text
Create a very close alternate illustration of this SAME room for an edition featuring only the first THREE fantasy arcade cabinets. Keep this eye-level wide 16:9 composition, same beautiful illustrated colors and details of the cabinets and atelier interior including full moon, lanterns, cat and a round astronomical window at the back. Completely REMOVE the entire blue racing cabinet on the far right and both checkered flags. Move the purple observatory cabinet slightly right so it occupies the last quarter of the image in place of the racing cabinet. Redistribute the two left games to look a little more spacious too. Leave a little space for the moonlit window alcove and the beautiful sleeping orange cat between cabinets two and three. Exactly THREE full-size lit arcade cabinets in left-to-right order: red fox with a sunset village rooftop game, jade moth with nighttime firefly forest game, purple observatory with glowing lilac portal game. No race car game anywhere. No titles, letters or writing. Keep the beautiful polished wooden floor and blue gold round compass rug.
```

### Valley

Source `exec-231a2932-1a84-4bae-8ec0-8c37331a4979.png`

```text
An evocative wide panoramic hand painted fantasy background, 2.2:1 landscape. A moonless midnight wilderness. The art is for the distant environment behind an illustration that will be added separately. The TOP 68% OF THE IMAGE IS ESSENTIALLY EMPTY, almost uniform VERY DARK midnight blue black (#041219) open night sky with just a faint sprinkling of very tiny dim stars, ample uninterrupted negative space. Concentrate ALL forms at the very BOTTOM edge. A thread of pale turquoise light on the distant horizon at y 82% silhouettes misty layers of floating lost mountain peaks with little clusters of windswept pine trees perched precariously on them. A few scattered tiny warm amber house lights or golden lanterns twinkle far down in the valley. Delicate silky curling illuminated layers of evening sea fog fill the gaps between peaks. A suggestion of a lonely curved rope suspension footbridge linking two jagged cliffs far down at the bottom left lit by a few golden lanterns. Foreground silhouettes of deep inky almost black fir trees and leaves frame the extreme bottom corners. Moody, dramatically atmospheric, deep, immersive, rich midnight ink navy, dusty teal, almost no bright colors. Hand-crafted storybook gouache and meticulous fine pen illustration meets lavish painterly game concept art, naturalist foliage, delicate atmospheric perspective. Finished horizontal 2D fantasy matte painting with fine brush marks, quiet and subtle. No brightly lit foreground, NO MOON, no large stars, no hero object, no characters, no text, no interface, no logos. Dark blue-black sky, very low horizon.
```

### Daybreak

Source `exec-279b25a9-9184-4fb4-859c-beda38f60b3b.png`

```text
Paint an original ultrawide ending panorama, aspect ratio 2.7:1, a matching second view of this exact fantasy world, new point of view. The first supplied painting is the TREEHOUSE DESIGN reference, the second painting the BACKGROUND and composition reference. A cinematic, silent, wistful end to an illustrated story. The viewer has travelled to the OTHER side of the mountains and now looks back at the distant floating treehouse just before sunrise. Wide establishing shot. The upper 55% of the image and all of the top left is a clean, quiet nearly pitch black blue sky #041219 with a few tiny stars, lots of dark negative space. Very low horizon. Pale warm honey and pink light just beginning to emerge on the distant horizon below veils of deep indigo clouds, gently illuminating a breathtaking wide ocean of mist and distant mountains, peaks with dark green conifers. The lower right third contains the distinct emerald green oak TREEHOUSE FLOATING ISLAND, viewed from a distance in three-quarter silhouette, small, just 20% of the picture WIDTH, complete with tapering rocky roots, one little waterfall glowing pale turquoise tumbling down into mist. Its tiny wooden cabin lantern windows are lit with honey gold. Keep treehouse center x=76%, y=62%. A few tiny gold fireflies and drifting leaves. Curving rope suspension footbridge across the lower-left foreground with a few warm lanterns, disappearing into trees at left. Elegant restrained detail. Dark silhouettes of wild grasses, very dark pines and ferns and little wildflowers in the very bottom corners, close to the viewer. A feeling of serene and hopeful first light. Jewel colored, deeply atmospheric 2D painted storybook gouache and detailed pen, delicate brushwork and ink texture, mostly DARK ink-blue night with a burst of golden clouds along the low horizon. No text, no logo, no letters, no UI, no border. No humans, no sun or moon disks, no stars large enough to distract.
```
