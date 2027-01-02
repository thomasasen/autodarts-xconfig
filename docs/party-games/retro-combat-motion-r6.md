# Retro Combat R6 – vollständige Bewegungsprüfung

**Status:** isolierter Review-Kandidat auf Basis 3.16.2, keine Veröffentlichung, keine Versions-/Tag-Änderung. R5 bleibt als eigener eingefrorener Kandidat erhalten. Physisches Board, Ton und reale Spielerabnahme sind weiterhin offen. Die unabhängigen Prüfer begutachten die tatsächlichen digitalen Evidenzen; das ist keine echte Spielerbefragung.

## Bestätigte und korrigierte Bewegungsfehler

1. R5 beseitigte die visuelle Wiederholung von drei generischen Kick-Posen. R6-Tidal-Kontrolle links/rechts: je drei echte S-Angriffsdarts, genau eine zusammenhängende Extension, 100→93→86→79 Gegner-HP. Der hohe Tritt verwendet jetzt tatsächlich eine angezogene Kniepose (`blockLow`) statt eines bereits ausgestreckten Sweeps (`lowkick`). Keine zusätzliche niedrige Attacke vor oder nach dem hohen Treffer.
2. Tempests Triple-Zyklon-Sprungkick ging vorher direkt aus der Luft in stehende Deckung. Nun Rückziehen im Sprung, kontinuierlicher Abstieg zum festen Landepunkt, Landepose und Rückzug. Exakte Kontaktreichweite; kein künstlicher Mindesthub kurz vor Kontakt.
3. Perfect Combo: einmaliger zusammenhängender Treffer-Rückstoß statt einer zusätzlichen zweiten Aufwärtsbewegung nach dem Bonus. Normale Grundtreffer und tatsächlich hinzugekommener Bonus bleiben zwei klar getrennte Ereignisse. Bonuszeitpunkt, Sound-Order, HP und Trefferwertung unverändert.
4. Erreicht schon der dritte Grundtreffer 0 HP, wird ein verdienter, auf 0 Effektivschaden gedeckelter Perfect Combo weiterhin angekündigt, aber kein neuer Angriff gegen den besiegten Körper gezeigt. In einer noch offenen Fair-Eröffnungsrunde bleibt die Rohwertungs-/provisorische Darstellung erhalten. Terminale Fair-Antwort mit 0 effektiven Bonus-HP zeigt keinen zweiten Schlag. Reduzierte Bewegung hält den Gegner am Boden, sofern kein Finisher offen ist. Der separate Finisher ist unverändert.
5. Normale Treffer nun kurzer, abgestufter Kontaktstopp statt scheinbarer Slow Motion. Drei Kontakt-Frames haben jeweils den passenden Core-/Burst-/Embers-Effekt, Größe/Schwere bleiben sichtbar. Kein zusätzliches Langhalten. Infernos gewöhnlicher Triple-Uppercut bleibt bei 72 ms; native rechte Faust, Originalposen und Kalibrierung unverändert. Nur der effektive 0-HP-Schlag erhält tatsächlich bewegte, kontinuierlich einge-/ausgeblendete Zusatzzeitlupe. Reduzierte Bewegung keine Zeitrampe.
6. Quake→Monolith: bei Faustkontakt berührten/überdeckten sich die breiten Vorderfüße. Nur in dieser Angreifer-/Empfänger-Konstellation wird Quakes vorhandene Standbreiten-Transformation bis auf 88% begrenzt. Schulter, Faust, Körpergröße, Position, Winkel und Bodenpunkt bleiben exakt. Unabhängige visuelle A/B-Bestätigung beider Seiten; der umgekehrte Angriff und alle anderen Matchups bleiben unangetastet. Alphaüberlappung unterhalb Y=.59 der Bühne: links 338→111 Pixel (−67%), rechts 325→100 (−69%) bei 640×360. Gesamte Silhouettenüberdeckung 974→735 und 945→708; Kontakt selbst bleibt erhalten. Keine Aussage über alle gepaarten Pose-Silhouetten, Rasterzählung nur für die exakt geprüften Frames.

| Kontaktstopp, nominell | Normal R5 | R6 | Echte Entscheidung (effektive HP→0) |
|---|---:|---:|---:|
| Block | 240 ms | 72 ms | nicht anwendbar |
| Single | 200 ms | 72 ms | 130 ms |
| Double | 250 ms | 88 ms | 145 ms |
| Triple | 300 ms | 104 ms | 160 ms |
| Inferno nativer Triple-Uppercut | 72 ms | 72 ms | 160 ms |

Die eigentlichen Anlauf-, Kontaktmarker-, Fall-/Aufsteh- und Finisher-Zeitphasen bleiben erhalten; kürzere normale Kontaktstopps verkürzen entsprechend die Gesamtstrecke. Der entscheidende Treffer erhält weiterhin die separate bewegte Rampe mit bis zu 200 ms Zusatzzeit; keine künstliche Verlängerung gewöhnlicher Angriffe. Bei 16–24ms Bildtakt sind alle drei Kontaktstufen nachgewiesen; bei 33–40ms Bildtakt kann eine kosmetische Stufe ausgelassen werden, aber Treffer/Audio bleiben einmalig. Nicht alle Figuren haben eigenständig gezeichnete Seitenvarianten: Inferno-Uppercut hat echte rechte Faust in zwei Richtungen, übrige Legacy-Assets nutzen bewusste Arcade-Spiegelung und teilweise gemeinsame Pose-Bitmaps. Eine tatsächliche anatomische Handdominanz jeder anderen Pose ist damit nicht belegt.

## Technische Matrix und reale Spielaufnahmen

- 2,048 systematische Renderer-Fälle: 8 Angreifer × 8 Empfänger × 2 Seiten × (4 Grundbewegungen × Angriff/Block/KO + beide Signaturen × Angriff/KO). Alle Kontaktstufen, eindeutige Attack-Extension, korrekte HP am Kontakt, einmaliger Sound, Block ohne Sturz, normaler Sturz/Aufstehen bzw. dauerhafter KO, Timer-Cleanup; 384 Highkick-Fälle zusätzlich echte angezogene Kniepose, keine Lowkick-Pose.
- 16 Perfect-Combo-Reaktionsfälle, 64 Classic-Nullbonus-/positiver Bonus-KO-Fälle (echte Reducer-Entscheidungen inkl. Reduced Motion), 64 Fair-Fälle (Eröffnungs-/Antwortzug), 32 Sonderzustandsketten (Idle, Runde, Heilung, volle HP, Perfect Heal, Prompt, Miss, Finisher, Sieg, Reset), 9 gezielte Faust-Geometrieinvarianten. Weitere vorhandene Tests: Korrektur/Queue, Audio/Cue-Folge, alle D/T-Signaturen, native Uppercut-Folge, Reduced Motion, Board-/Reducer-Regeln. Matrix deckt **erreichbare** Animationen ab; Altzweige `chip`/generischer `miss` sind im aktuellen Dispatcher nicht erreichbar, echte MISS werden als Block bzw. FINISH MISS behandelt.
- 112/112 ausgewählte Retro-Regel-, Live-, Präsentations- und Bewegungs-Tests PASS, gezieltes ESLint und `git diff --check` PASS. Keine physische Board- oder Audiowiedergabemessung.
- Finaler visualisierter Renderer: `D:\Autodarts-CI\retro-motion-r6-evidence\gallery-frozen\` = 32 tatsächliche DOM/CSS-Bilder, 8 Figuren × links/rechts × 2 Gruppen, 14 erreichbare Bewegungs-/Sonderfälle pro Figur/Richtung × 3 Zeitpunkte = 672 Framebilder. Bei diagnostischen Kopien ist nur HUD-Text ausgeblendet, um die Geometrie zu beurteilen; keine Zeichnungen, keine simulierte Board-Aufnahme. `gallery-trace.json` enthält konkrete Posen/Quellassetlängen/Kontaktframe, keine Browser-/Netzfehler. Vorläufige Shell-only Galerien im Evidenzordner sind **ungültig**; nur `gallery-frozen` ist final.
- Produktionsmount bei tatsächlicher Spielzeit: `final-r6-tidal-0/1.webm` und zugehörige Traces prüfen sechs einzelne echte S-Darts in beiden Richtungen. `final-r6-tempest-0/1.webm` prüft normale T/D/T, HP 100→80→68→38, separate +10 Combo; im rechten Spiel danach weitere T-Treffer 38→18→0, tatsächlicher entscheidender T16 und S17-Finisher, Endzustand 0/100. Original normaler Tempest-T-Kontakt in R6-Vorversion 300ms, D250ms; finale gemessene normale T 83.3–116.7ms, D83.3–100ms, lethal T16 166.6ms plus sichtbar fortschreitender hit→bodyhit→back→daze2; keine Wiederholung einer Attacke. Full-HD Frame-gap p95 16.7–16.8ms, max33.4ms. Alle vier Gameplay-Captures ohne Browserfehler und ohne externe Requests; Ton bewusst aus.

## Film und exakter technischer Stand

[Stumme Full-HD-Aufnahme des exakten R6-Bewegungsstands (61,8 s)](media/retro-combat-motion-r6-review.mp4).

Die Aufnahme und die sechs zugehörigen R6-Spielbilder dokumentieren diesen historischen Bewegungsprüfstand. Die nachfolgenden SonarQube-Wartungsänderungen der 3.16.3-Release-Vorbereitung sind auf Verhaltensgleichheit ausgelegt; die bestehenden Medien sind keine Neuaufnahme des späteren Bundles und ersetzen dessen getrennte Freigabeprüfung nicht. Die physische Board-/TV-/Audio-Abnahme bleibt separat erforderlich.

`D:\Autodarts-CI\retro-motion-r6-evidence\RetroCombat_R6_Bewegungspruefung.mp4` – 61,80 s, 1920×1080, H.264, stumm, 25fps, 19.630.910 Bytes. Vier echte Spielsequenzen in Originalgeschwindigkeit verkettet; zuerst Tidal links/rechts, dann Tempest links/rechts. SHA-256 `5F209164BAE3D0CF23D1CA4587CE261741B1F1E5F6B0A400CC7AB41782B49278`.

Historischer R6-Prüfbau (Basisversion 3.16.2), in-memory mit originaler Build-Konfiguration `write:false`; nicht das später erzeugte 3.16.3-Release-Artefakt: 24.282.899 Bytes, Reserve unter 25 MiB 1.931.501 Bytes, SHA-256 `fcb786f9b3a66f856f454c7f60e8eb083bab4b980b029c1b823d9b83b38a9ad9`. Keine Dist-Datei geändert.

| Datei | SHA-256 (exakter eingefrorener Stand) |
|---|---|
| `animation.js` | `D04848CD87784CF96E8AC7A4EA3D8F7AF2021B454C8A953618BFB57FBA13DF96` |
| `contact-geometry.js` | `5780FA73AD5EC823B8F4EDD48656BBAB9850D999235871892255FD62C9634C9B` |
| Bewegungs-Test | `04A49629694CB2466006B5ADA8F10977E64EC8263B72982FF2ADCBDC8EA73AFC` |
| Directional-Test | `8B1FE2C0FA0C65F95E6100687BC6BD0CA630B98FBDA9802D6FBA1F3E5B152D6D` |

## Reproduzieren

Aus `D:\Autodarts-CI\retro-motion-r6`:

```powershell
node --test tests/runtime/retro-combat-animation.test.js tests/runtime/retro-combat-decisive-motion.test.js tests/runtime/retro-combat-directional-motion.test.js tests/runtime/retro-combat-presentation.test.js tests/runtime/retro-combat-live.test.js tests/domain/retro-combat-rules.test.js tests/domain/retro-combat-optimization.test.js
node node_modules/eslint/bin/eslint.js src/features/retro-combat/animation.js src/features/retro-combat/contact-geometry.js tests/runtime/retro-combat-animation.test.js tests/runtime/retro-combat-directional-motion.test.js
git diff --check
Get-Content D:\Autodarts-CI\retro-motion-r6-evidence\r6-gallery-frozen.mjs -Raw | node --input-type=module
Get-Content D:\Autodarts-CI\retro-motion-r6-evidence\tidal-r6-final.mjs -Raw | node --input-type=module
Get-Content D:\Autodarts-CI\retro-motion-r6-evidence\final-r6-tempest.mjs -Raw | node --input-type=module
```

Unabhängige technische Prüfung: **1,1**. Finale unabhängige visuelle Prüfung: **1,3** (Timing/Kicklogik 1,1; nativer Uppercut-Handeinsatz 1,0; Kontaktklarheit 1,3; allgemeine Ganzkörperkontinuität 1,5; Effekte/Lesbarkeit 1,3). Ungerundeter Mittelwert der beiden unabhängigen Gesamtnoten **1,20**. P0/P1 keine; verbleibende P2 sind einzelne optische Posenwechsel und Silhouettenüberlappungen, keine wiederholten Treffer. Technische und visuelle Digitalprüfung empfehlen Demo und bedingte Veröffentlichbarkeit nach den übrigen Freigabegates. Reale Board-/Audio-Abnahme sowie menschliche Spielertests und nicht-native Legacy-Handeinsatzgrenzen bleiben separat. Kein Release durch diesen Bericht.