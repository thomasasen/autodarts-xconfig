# Retro Combat – Inferno Flammen-Uppercut: scoped animation review

## Design intent

The existing original character artwork and the Mortal Kombat–inspired arcade appearance are retained. The change is limited to Inferno's Triple signature uppercut. A low preparation, rising fist, visible contact, airborne follow-through and planted landing should read as one continuous action rather than a horizontally sliding raised arm. No fighting-game artwork, sound or animation frames were imported.

Reference research: Capcom's [Street Fighter II manual](https://captown.capcom.com/uploads/game/manual/23/SF2_en_G.be3a67c7-ad2f-47f6-9619-6ae47a163188.pdf#page=9) describes the airborne Dragon Punch (Ryu and Ken). [Ryu move reference](https://static.capcom.com/streetfighter/downloads/04P_sf_Ryu.pdf#page=6) was indexed as a rising punch; the embedded image could not be decoded. Official video guides [Ryu](https://www.youtube.com/watch?v=iAs1p3LVdAs) and [Ken](https://www.youtube.com/watch?v=1SX2m7sqbtA) were located; video frames were not accessible in the web reader. The actual existing Inferno poses and rendered game were inspected independently. This is general motion inspiration, not a reconstruction of Capcom animation.

## Before / after

- Baseline v3.16.1 actual simulated T6 hit: uppercut pose appeared approximately 209 ms before contact and slid horizontally; a polygon-cut arm produced a detached colored fragment. A large impact flash obscured the fist. The deterministic one-impact timestamp was 848 ms and full animation finished at 2672 ms.
- Candidate: load with original bodypunch and jump poses; the raised uppercut pose appears no more than 48 ms before contact, with an intact original fist. Exact defender face targeting uses precomputed torso/leg geometry once per strike. The existing three impact frames rise progressively (0, 1.35, 3.8 percentage points); smaller contact spark and rear flame keep the trajectory legible. Recovery rises farther, changes to original jump, lands, returns to guard. Existing defender hit, airhit, down, land, step and guard are retained.
- The accepted darts, damage/health calculation, scoring, visit handling, impact timing, knockdown duration, sound event and total animation scheduling are unchanged. Other fighters and moves remain untouched. As in the original game, perspective can cause close stance silhouettes to overlap at the feet; no clipped-arm fragment remains.

## Verified digital evidence

Focused runtime: 27/27 tests green (including a new mirrored at-exact-frame test). The latter checks all 3 rising contact frames, one impact and one impact sound, defender guard before contact, unchanged HP, 848 ms impact / 2672 ms completion, airborne peak and landing progression, and timer disposal.

Focused Chromium anatomical geometry: 48 cases (8 defenders × 2 orientations × 3 sizes), 1920×940 / 1366×640 / 1024×480 actual stage. All passed. Maximum measured face-coordinate errors approximately 0.1253 / 0.0854 / 0.0638 px, attacker opacity distance 0 px in all cases; defender opaque-pixel distance at most 2.202 / 1.498 / 1.122 px. One impact and correct z-order per case.

Actual mounted game in simulation, original assets, no board request, no page error: Full HD Inferno L vs Tidal R, accepted T6, health 100/80; 1024×600 Inferno R vs Tidal L, accepted T7, health 80/100. Both show exactly three impact-frame transitions (0/1/2), flight, fall and complete recovery. Right-side sequence begins with a real simulated MISS and confirmed takeout from Tidal, yielding Inferno's turn; no extra accepted Inferno dart. The second compact recording's post-idle tail assertion incorrectly assumed guard would never follow idle, whereas normal idle alternation does so; actual last video frame confirms both upright and the prior health/contact/viewport assertions passed. The stable-view videos suppress fullscreen request only in the proof fixture because the recorder otherwise crops on resize, not in product code. Gameplay assets and title unchanged. The actual fixed Full HD trace contains down → land → step → guard → idle. Compact fixed video visually contains the same complete recovery.

Actual gameplay demonstration is silent (no soundtrack embedded); no new audio. Physical board, TV viewing distance and human player testing remain separate, not claimed.

## Independent fictional jury (digital scope)

- Amateur player: 1.1; arcade designer: 1.2; independent visual red team: 1.2. Arithmetic mean 1.1667 (rounded 1.17), meets the user's 1.20 threshold. No P0/P1 identified; approval concerns this exact scoped digital motion candidate, not real-human playtesting, hardware or technical release gates.
- Non-blocking P2 opportunities: the prior BLOCKIERT title can remain briefly during the mirrored follow-up's preparation; the existing star cue could be more stylistically integrated. Neither changes current scoring. Leave outside this patch scope.
- [Actual silent demo](media/retro-combat-uppercut-v3.16.2.mp4), [contact](media/readme/retro-combat-v3.16.2-uppercut-contact.jpg), [opposite-side rise](media/readme/retro-combat-v3.16.2-uppercut-rise.jpg). The two images and 4.64-second 1920×1080 H.264 recording are documentation-only. No new runtime media.

## Release browser-parity gate maintenance (test only)

Hosted validation of candidate 4e5bc2f passed runtime/unit, domain coverage, mutation and the Chromium integration suite, but failed the existing additional xConfig compile-parity test at checkout-target-highlights: identical DOM SHA-256, different PNG SHA-256. No xConfig transformation or settings-rendering production files changed from v3.16.1. The original fixture passed locally. A controlled same-byte browser experiment reproduced differing overview PNG hashes with an identical DOM; diff was limited to a 12×272 px image-edge raster. Repeated same-page screenshots were stable but the first cold render and subsequent warmed rerender differed, including with GPU disabled.

The test now uses a fixed two-render protocol for both builds, awaits every viewport-visible image decode (including lazy), pauses animation clocks and captures both 0 ms and 300 ms for the real animated checkout preview. It retains exact cold/warm DOM equality, exact paired DOM hashes at both phases, exact full viewport PNG hashes, and the original full configuration roundtrip/network/error/bundle-size checks, without tolerances, masks, match-based retries or production changes. Local full 29-view parity passed; three repeated same-byte overview and checkout sequences also matched exactly. The checkout PNGs at 0/300 ms are genuinely different. A deliberately introduced 15% opacity change in the checkout preview is rejected by exact PNG hash with same-phase host DOM unchanged; removing it restores the exact original PNG.
