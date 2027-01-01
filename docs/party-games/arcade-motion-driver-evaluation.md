# Arcade motion driver evaluation (animation R1)

**Candidate only, not a release.** Reference: xConfig 3.16.0, Git commit `408fe0c0274eb7935f77185abf7ed5c1c1e2bd8b`. All prototype work ran in an isolated checkout with its own locked dependencies. No real board, public asset request or audio was used.

## Decision and guardrails

The shared `createArcadeMotionScope` uses the browser Web Animations API (WAAPI) by default. It controls only decorative, short, cancellable effects. A new effect replaces the prior effect on the same element. Completion removes the active handle; cancel/reset removes it immediately and settles its promise. Unsupported native motion and reduced-motion preferences leave authoritative content already visible; no motion may define score, time, hit/contact, sound, physics, or board confirmation. No global setting, listener, external request or new dependency is needed. The scope reads the current reduced-motion preference when a new effect starts; an in-flight one-shot effect remains bounded. Component-specific lifecycle code must cancel on pause/reset/disposal as appropriate.

An optional injected backend exists for experiments. It is not a user-facing switch, and must not introduce a CDN or any network request during play. Use native for explicit keyframe offsets: Vault's wheel/impact and Golf's cues use deliberately uneven offsets that the simple Anime WAAPI indexed-values adapter does not preserve. An alternate backend must first reproduce those offsets, not flatten them to equal spacing.

## Anime.js dependency assessment

Official [npm package](https://www.npmjs.com/package/animejs), [WAAPI documentation](https://animejs.com/documentation/web-animation-api/) and npm registry metadata: version `5.1.0`, MIT, no dependencies; npm integrity `sha512-T/4rpAwK5rkdZ5qtmMThPm5nW1pkFvPRWN2iU3Inqp4LfJSwGdLCx+keG13hAxbiar9I6EdcIBe7lP5DdzrOsg==`. The installed `LICENSE.md` identifies Julian Garnier and requires retaining the license notice if distributed. The package was installed only in ignored `test-results/anime-experiment` using `npm install --prefix test-results/anime-experiment --no-save --package-lock=false --ignore-scripts --no-audit --no-fund --save-exact animejs@5.1.0`. Repository package manifest and lockfile remain unchanged.

| Isolated JS artifact | Minified bytes |
|---|---:|
| Native scope + prototype entry | 747 |
| Anime WAAPI module alone + minimal entry, legal comments retained | 11,924 |
| Anime JS `animate` module alone + minimal entry, legal comments retained | 37,078 |
| Prototype with both engines + adapter + scope | 43,969 (WAAPI) / 43,966 (JS) |

These are esbuild-generated isolated bundles (the module-alone measurement exposes its API via `window.motion`, `format:iife`, `platform:browser`, `minify:true`, `treeShaking:true`, `legalComments:inline`), not userscript release size deltas. The combined prototype imports both engines, so its byte count must not be attributed to either alone. No production dependency is justified by these data.

## Small exploratory prototype, same keyframes and cleanup contract

Headless Chrome on Dell, viewport 1024×600, CPU throttling 1×/4×, one initial opacity/transform pulse, then 12 rounds of 12 simultaneous finite linear two-keyframe 180 ms pulses. Every third round cancel all at 40 ms; all other effects finish. Captured rAF intervals, PerformanceObserver long-task durations, post-GC JS heap, node animations and inline styles after cancellation/finish. Native path uses `Element.animate`; Anime wrapper converts equal-spaced frames and calls its `revert` on finish/cancel to avoid retained styles. All six runs had zero final active animations and zero dirty inline transforms/opacity; zero observed long tasks. No network request or real game state was in this prototype.

| Driver | CPU | Start p95 (ms) | rAF gap p95 (ms) | Max gap (ms) | Post-GC heap delta (KiB) |
|---|---:|---:|---:|---:|---:|
| Native | 1× | 1.0 | 18.2 | 29.7 | +20.9 |
| Native | 4× | 2.5 | 18.1 | 18.4 | +43.6 |
| Anime WAAPI | 1× | 1.7 | 18.4 | 19.0 | −23.1 |
| Anime WAAPI | 4× | 4.5 | 18.1 | 18.5 | +168.5 |
| Anime JS | 1× | 2.4 | 18.3 | 456.5 | +130.3 |
| Anime JS | 4× | 10.1 | 18.0 | 488.1 | +322.3 |

**Exploratory only:** another headless CSS test may have overlapped the profiling window. The numbers are a single pass in fixed order; cannot establish isolated comparative speed, a memory leak, or causation for the long rAF gaps. The heap deltas include harness objects and GC variation (not game or device RAM). Large rAF gaps are not reported as long tasks. No hardware-accelerated TV or physical board claim. The actual-game A/B tests and independent visual jury, not this microbenchmark, determine whether presentation changes are acceptable.

Raw ignored local evidence: `test-results/anime-experiment/prototype.json` (SHA-256 `c20cb21946893c9784a700728dbcc717b7c6013de9c79bdf0ade37695c4c52ad`), `prototype.mjs`, `backend.js`, and final-clean screenshots. They are experimental, not distributable assets. Retain the checked-in scope regression tests, which prove per-element replacement, completion cleanup, cancellation, reduced-motion and unsupported browser fallback.

```sh
node --test tests/runtime/arcade-motion.test.js
npx --no-install eslint src/shared/party-games/arcade-motion.js tests/runtime/arcade-motion.test.js
```

5/5 focused scope tests and scoped lint passed (including independent review regression: a throwing injected cancellation settles its own handle and cannot block disposal of other handles). The prototype timings/bytes precede this defensive catch; legal native behavior is unchanged. Actual game entry points, lifecycle and presentation parity are separate targeted checks. Native remains the conservative default; the actual mounted comparison below supports retaining it rather than shipping an additional dependency.

## Actual mounted Retro Combat A/B/C

`e2e/retro-combat-motion-ab.node.mjs` ran four sequential contexts in one headless browser during its assigned browser slot. Unlike the exploratory prototype, this used the real production mount, committed reference game state and candidate sprite presentation, with seeded normal inputs: Triple attack sequence, Perfect Combo, takeout, MISS/block, further attacks, finisher and actual match result. “Off” disables only the new decorative accents on the same candidate, not the underlying sprite animations; “Anime” uses the pinned experimental WAAPI adapter with the **same** evenly spaced keyframes as Native. The normal contexts have 1024×600 viewport and no artificial CPU throttle; the fourth explicitly requests reduced motion. All requests except the synthetic fixture page were denied, browser audio muted. Native also captured a 1920×1080 replay charge. Native and Anime replay/pause/restart/quit tests removed active effects during an in-progress charge, then disposed tracks; all four contexts finished with zero remaining accents and no unexpected network or page errors.

| Backend | Preference | Accepted states | Accent starts | rAF samples | Gap p50 / p95 / p99 / max (ms) | Observed long tasks | Cleaned |
|---|---|---:|---:|---:|---|---:|---|
| Off | Normal | 11 | 0 | 1429 | 17.7 / 18.5 / 19.0 / 461.0 | 0 | Yes |
| Native | Normal | 11 | 40 | 1438 | 17.7 / 18.4 / 18.9 / 511.2 | 0 | Yes |
| Anime WAAPI | Normal | 11 | 40 | 1425 | 17.6 / 18.4 / 19.0 / 426.6 | 0 | Yes |
| Native | Reduced | 11 | 0 | 320 | 17.9 / 18.7 / 375.2 / 463.8 | 0 | Yes |

Independently compared the JSON accepted states: all four traces are byte-equivalent after canonical JSON serialization, with the same final `series-over` and health `[0,100]`. Normal modes have the same 15 observed phase payloads (including actual block, Combo, K.O., finisher and victory); wall-time sampling is not deterministic. Reduced mode deliberately takes a shorter presentation path, 14 observed phases, and no new motion starts. The frame monitor ran through screenshots and page interactions, so the occasional maximum gaps cannot be attributed specifically to a backend, and zero recorded long tasks is not a claim of continuous smoothness. This is one source-bound serial comparison, fixed order, not a population-wide performance guarantee; no actual game heap comparison or physical TV/board/audio test was performed here. The subsequent compact visual CSS tweak is presentation-only; the scored trace and this recorded profile relate to the exact measured pre-tweak candidate.

Ignored `test-results/retro-motion-ab/retro-motion-evidence.json`, SHA-256 `2badbd5e8c0958d05d8307359d12807d9d1033ffd67acfa218645ba266b69982`, contains all accepted states, phases and timing measurements. Screenshots of charge, block, Combo, finish and result exist for each normal path, plus native reduced and Full HD replay. Optional local repro after installing the precisely pinned ignored package and adapter described above:

```powershell
$env:AD_RC_MOTION_ANIME = '1'
$env:AD_RC_MOTION_EVIDENCE = 'test-results/retro-motion-ab'
node --test e2e/retro-combat-motion-ab.node.mjs
```

Without the optional environment switch, the checked-in test compares Off/Native and reduced motion without loading Anime.js. The measured normal Anime p95 is equal to Native; no meaningful improvement supports adding a package, extra adaptation of explicit offsets, or additional lifecycle risk. This decision does not claim that Anime.js is generally slower or unsuitable for other projects. Native retained per game; package and lockfile unchanged.