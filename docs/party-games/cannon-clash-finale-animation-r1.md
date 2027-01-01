# Cannon Clash – sichtbarer Siegesmoment (Animationsrunde 1)

## Entscheidung

Die bisherige CSS-Komposition aus exakt fünf geclippten Mauerfragmenten, neun Blöcken und acht Staubwolken bleibt erhalten. Es gibt keinen neuen JS-Timer, keine Anime.js-Abhängigkeit, keine Veränderung an Trefferwertung, Spielablauf, Grafiken, Board-Übergabe, Sound oder Dauer des Einsturzes.

Der tatsächliche Browser-Fehler hatte zwei Ursachen: `.xc-cc-banner:not(:empty)` gewann die CSS-Spezifität gegen `.xc-cc-banner--win` (generisches 320-ms-Intro statt 650-ms-Siegesanimation). Zudem war die übergeordnete Siegesanzeige bis zum Ende des 900-ms-Einsturzes unsichtbar. Jetzt gewinnt der spezifische Siegesselektor und sein Pop startet exakt mit der existierenden 900-ms-Enthüllung. Reines CSS ist für diese feste Sequenz einfacher und passender als ein zusätzlicher JS-/Anime-Timeline-Lebenszyklus. Der normale Sieg ohne animierten Einsturz behält seine unmittelbare Darstellung; Bewegungsreduktion bleibt ohne dekorative Animation.

## Verifikation

- `node --test --test-concurrency=1 --test-name-pattern "castle collapse uses independent|renderOverlay win spawns|renderOverlay without a state|style text defines shake" tests/runtime/cannon-clash.test.js`
- `node --test --test-concurrency=1 e2e/cannon-clash-finale.node.mjs`
- Echte gemountete Kachel mit deterministischem Classic-Expert-Simulationswurf bis zum bestätigten Sieg; 3 Varianten in einem Browserlauf: ursprüngliche CSS-Kaskade als isolierte CSS-Rekonstruktion, Produktionskandidat, `prefers-reduced-motion`.
- Browser vor Korrektur belegte `xc-cc-banner-in` statt `xc-cc-banner-win`. Im direkten Paarvergleich bei 1.150 ms (exakte UI-Zeitposition per WAAPI-Seek bereits vorhandener CSS-Animationen): beide übergeordneten Anzeigen Opazität 1, alte Textskalierung 1, neue 1,22406 und −7,47 px Vertikalbewegung. Die tatsächliche Spielentscheidung ist unverändert. Kein natürlicher Video-Zeitnachweis: die CSS-Sample-Screenshots können separate, nicht geweitete Treffer-Effekte enthalten.
- Beide animierten Varianten: fünf intakte geclippte Fallfragmente, 28 Konfettiteile. Reduzierte Bewegung: keine Fallfragment-, Pop-, Enthüllungs- oder Konfetti-Animation, Siegertext trotzdem sichtbar. Rückkehr zur Lobby/Ende in allen drei Fällen ohne alte Siegeranzeige, Fragmente, Konfetti oder Delay-Klasse. Unmount entfernt Overlay.
- Gemounteter Test 1/1 grün (8,35 s Gesamtlauf), Artefakte `test-results/cannon-clash-finale/evidence.json`, `baseline-winner.png`, `candidate-winner.png`, `reduced-winner.png` (diagnostische Timeline-Samples, keine Performance-Messung, keine natürliche Gameplay-Aufnahme).

Kein physisches Board, keine reale TV-Abstandsprüfung, kein Release. Keine pauschale Behauptung über Anime.js oder Browser-FPS; für diese feste Folge ist CSS die risikoärmere Lösung.
