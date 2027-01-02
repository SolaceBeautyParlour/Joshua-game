JOSHUA - REALISTIC CHARACTERS UPDATE
Upload every file in this package and replace the old ones, including
chars.json (about 7 MB now). You can delete anime.js and faces.json.
After uploading, reload the page fully so the phone does not keep old files.

- New human characters: textured skin, real eyes, eyebrows, lashes, hair,
  beards and gowns.
- Moses holds his staff properly and raises it to strike the rock.
- The rock at Horeb is a crag; story cameras stay in front of scenery.
- The marker in Jericho now sits on Rahab.
- A boss can no longer be left hanging in the air.
- Two different ultimates. Thunder of Jericho: seven trumpet blasts, then the
  wall crashes down. Sun, Stand Still: stones fall from heaven and enemies
  stay frozen for 8 seconds.
- Smoother edges, less glare on armour, no sky seam, no black sheets on the
  ground, grass tufts in place of dark cones.

---------------------------------------------------------------------------

JOSHUA - ANIMATION UPDATE
Upload every file in this package together, including the new ones:
cloth.js, stage.js and spring.js. Replace the old files.

- Relaxed idle with breathing, blinking and weight shifts; new walk and run
  with arm swing. Legs follow the ground actually covered.
- Simulated capes, swinging robe hems, stirring banners.
- Story scenes: people walk in, turn to the speaker, lean in, step back
  and react.
- Moses walks to the rock, strikes it, and water pours out and fills a pool.
- Chapter 4 now shows Rahab and the two scouts, who were missing.
- Robe and tunic hems are now simulated cloth, mouths move in speech,
  and the Jericho army ranks turn and raise their arms in waves.

---------------------------------------------------------------------------

JOSHUA - REALISTIC GRAPHICS UPDATE
Upload every file in this package together, including the new one: realism.js.
Replace the old files. Gameplay is unchanged.

- Surface detail, normal, roughness, metalness and AO maps on ground, rock,
  wood, cloth, leather, metal and skin; soft shadows and ambient occlusion.
- Wet ground, puddles, rain, water reflections and caustics, moving fog,
  bloom, light through cloth and leaves, edge light, filmic colour.
- Realistic faces replace the anime faces (no blinking or mouth movement).
- Settings: Weather (Storm and rain / Clear sky) and Graphics. If the frame
  rate stays low the game lowers the graphics level by itself.

---------------------------------------------------------------------------

JOSHUA - BATTLES, FACES AND ANIMATION UPDATE
Upload every file in this package together, including the two new ones:
encounters.js and clips.js. Replace the old files.

- 17 skirmishes in chapters 2, 3, 4, 5, 8, 9, 13 and 14: ambushes, defending
  supplies, escorts, rescuing captives, stopping runners, holding ground and
  champion duels. These are invented for the game, not biblical events.
- Faces: reshaped features, fitted beards, age lines, cleaner necks and hoods.
- Animation: motion clips from KayKit Character Pack: Adventurers by Kay
  Lousberg (CC0), adapted to the game's characters.

---------------------------------------------------------------------------

JOSHUA – THE PROMISED LAND | Chapter 1: Rephidim

Story basis: Exodus 17:1–16; Deuteronomy 25:17–19 provides additional context.
Dialogue is an original paraphrase. The commander, combat waves, powers, geography and
visual staging are fictional adaptations, not claims made by the biblical text.

New Game starts Chapter 1. Eight mission checkpoints save in browser local storage.
The other chapters remain the existing prototypes. Internet is required for the
Three.js CDN. Keep index.html, humans.js and chars.json together and serve via
GitHub Pages or a local web server. Landscape recommended.

Chapter 1: timed dialogue and cinematic camera shots; arrival and complaint;
Horeb water sequence; Moses' charge; three combat waves with support cycle;
commander encounter; return and memorial. Procedural assets only.
No device playtest has been performed.

Chapter 2: The Twelve Spies (Numbers 13–14). Eight story stages with a
procedural Eshcol vineyard and limestone hills, fruit cluster, assembly,
paraphrased dialogue and checkpoint progression. Other chapters remain
prototypes except Chapter 1 and the existing Jericho sequence. The landscape
is a compact dramatized representation, not a geographic reconstruction.

Chapter 2 fixes: nine stages, moving patrols with detection and retry, fruit
pickup, carried cluster and return route, corrected dialogue indexing.
Chapter 3: Plains of Moab, nine story stages based on Deuteronomy 31–34 and
Joshua 1:1–9; original paraphrased dialogue, plateau and council camp.
Mountain and river views are compact dramatizations. All stages save at entry.
Other chapters remain prototypes. Syntax checked; browser playtesting pending.

Chapter 8: Mount Ebal and Gerizim (Joshua 8:30–35). Seven stages: assembly,
uncut stone collection, progressive altar construction, offerings, inscription,
assembly beside the ark, and reading the law. Procedural valley and two slopes,
assembly, altar and scroll. Dialogue is original paraphrase; geography and
interaction are dramatized. Offerings and reading are represented by timed
interactions and dialogue, not a full ritual simulation. Syntax checked; no
browser or device playtest performed. Earlier chapters retained.

GRAPHICS UPGRADE (26 Dec 2026)
New file graphics.js (sky, sand, mountains, pyramids, tents, palms, fires,
colour grade). Upload it together with index.html, humans.js and chars.json.
visual-detail.js is no longer used and can be deleted.
Pyramids: set PYRAMIDS=false at the top of graphics.js to remove them.
On a slow phone choose Settings > Quality > Medium.
Also fixed: chapter 5 and chapter 9 did not load; chapters 8 and 9 crashed on
their final stage and ran their build/inspect actions one stage early.
Checked in a desktop headless browser at phone size; not tested on a phone.

ART PASS (26 Dec 2026)
New files: citadel.js (Jericho towers, gate, citadel, armies), ui.js (HUD, minimap,
dialogue box, title screen), art.js (images cut from the supplied paintings).
Upload ALL files together: index.html, humans.js, graphics.js, citadel.js, ui.js,
art.js, chars.json.
On a slow phone choose Settings > Quality > Medium (fewer soldiers) or Low (none).
Checked in a desktop headless browser at phone size; not tested on a phone.


---- Living world update (December 2026) ----
New files: nav.js (collision and pathfinding), life.js (people's behaviour),
story.js and lines.js (camp at Gilgal, side stories, dialogue). Upload every file together.
- Solid collision and route finding for the player, companions, enemies and people.
- People walk, work, sit, talk, react and greet; a Talk button (or F) opens conversation.
- New menu entry: The camp at Gilgal, with a day cycle, side stories, choices, scrolls
  and a Journal. It changes as chapters are finished.
- PlayStation button layout restored; double-tap fullscreen can be turned off in Settings.
- Smoother skin, faces, eyes, hair and armour.
Tested in a desktop headless browser only. No phone playtest.


---- Anime, combat and story update (December 2026) ----
New files: anime.js, faces.json, combat.js, film.js, script.js. Upload every file together.
- Anime faces and hair on all characters, cel shading and ink outlines, blinking and speaking.
- Heavier hits, closer camera, chase, whirlwind, two cinematic ultimates.
- Shield bearers, archers, swordsmen with strings of blows, commanders who guard.
- A directed scene before and after every chapter, close-ups on speakers, tap or Skip.
  The new dialogue is invented dramatization; quotations with a reference are KJV.
Faces and hair are adapted from VRoid sample models listed as CC0 in their VRM data
(HairSample_Male, Vivi, Sakurada Fumiriya, Sendagaya Shino), via github.com/madjin/vrm-samples.
Bodies: MakeHuman (CC0).
Tested in a desktop headless browser only. No phone playtest.
