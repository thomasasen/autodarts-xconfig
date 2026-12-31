# Mini Golf: freiwilliger Grafik-Leistungsmodus (R6)

## Entscheidung

Standard bleibt die bisherige volle Grafik (`quality`). `performance` ist eine bewusste Auswahl in den erweiterten Lobby-Einstellungen und wird erst vor dem naechsten Match angewandt. Kein automatischer Wechsel nach Hardware, Bildrate oder Spielstand. Die rein visuelle Einstellung befindet sich ausschliesslich in View/Scene, nicht in der Spielregel oder Trefferberechnung. Nach Rueckkehr zur Lobby bleibt die Wahl fuer diese Lobby bestehen; neues Spiel durch Schliessen/Neuoeffnen startet mit Standard.

Die vordere Canvas bleibt in beiden Modi exakt 1600x900: Ball, Spieler, Zielrose, Zahlen, Linie, Ringlabel, Effekte, Trail, Kontaktanimationen sowie die nativen HTML-HUD-Anzeigen. Nur die kameraabhaengige Ground-/Backdrop-Canvas und gegebenenfalls die einzelne Fallback-Sky-Canvas verwenden im Leistungsmodus 960x540 Pixel (36 % der bisherigen Flaeche). Alle logischen Zeichenkoordinaten bleiben 1600x900; Canvas-CTM skaliert 0,6, Ausgabe und Kollisionsokklusion werden auf exakt dieselbe logische Flaeche zurueckskaliert. Beim Moduswechsel wird die alte Canvas-Transformation durch Resize zurueckgesetzt, Ground-/Sky-Cache invalidiert. Per 32-Bit-RGBA-Bodenpuffer sind das nominal 5,76 -> 2,074 MB (-3,686 MB) Rohdaten; ein eventuell aktiver Fallback-Sky-Puffer hat dieselbe Ersparnis. Browser-/GPU-Gesamtspeicher ist damit nicht direkt gemessen. 75 % der kleinen kosmetischen Rasenflecken werden im Leistungsmodus nicht gemalt; die RNG-Abfolge, Farbenverteilung der verbleibenden Punkte und nachfolgende Dekoration werden erhalten. Vollgrafik und sichere Richtungs-/Ringregeln sind unveraendert. Keine Verringerung der Hindernisgeometrie, visuellen Treffereffekte oder Spielphysik.

## Direkter Rendervergleich mit hashverifizierter Grafik

`node e2e/mini-golf-scene-profile.mjs --graphics-mode` prueft 70 deterministische Bildzustaende, fuenf echte Scenic-Kurse mit sieben Ready-/Bewegungs-/Folgezustaenden aus dem autoritativen Simulator, einmal 1x und einmal 4x CDP-CPU-Verlangsamung. Drei Varianten: eingefrorene Pre-Mode-Qualitaetsquelle, aktuelle Quality, aktuelle Performance. Wechselnde Reihenfolge; gemessen Draw-Zeit plus erzwungene Raster-Ausgabe `getImageData`. Kein externes Netzwerk, kein physisches Board. Vorher-SHA `342fd31cfd2c46aa77642e1bcd4821476e6ffbd043d39cd2a7031eb0050ce535`; aktuelle Scene `37bc65a68df1595cf91a7185d1332657fcc580bdeb9e3be650f87776972ee940`; View `4b54d8241b07bdbed6b066acc9acc0a47fd365a9ab2ab40b4beaa8db44ab563`.

- Alle **70/70** neuen Standard-Bilder gegen die eingefrorene Vorversion exakt pixelidentisch (0 abweichende RGBA-Kanaele).
- Alle 70/70 Zustandsvergleiche belegen exakt dieselbe Vordergrund-Canvas-Aufloesung, Zoom, Orientierung, Bearing, Pitch, Bewegungsphase, projizierte Ballkoordinaten und Trail-Art in beiden Modi.
- Performance reduziert bewusst nur Hintergrunddetail. Mittlere absolute Abweichung ueber alle RGBA-Kanaele und Bilder ca. 2,285 von 255; Maximalwert 144 an Texel-/Detailkanten, nicht pixelidentisch behauptet. Kein Verlust der Spielinformation.

| CPU | aktuelle Quality: Summe / Median / P95 ms | Performance: Summe / Median / P95 ms | Summe |
|---|---:|---:|---:|
| 1x | 1332,1 / 38,2 / 50,1 | 946,6 / 26,3 / 39,6 | -28,9 % |
| 4x | 7353,6 / 208,2 / 259,5 | 5386,7 / 155,4 / 187,8 | -26,7 % |

Die vorherige Quality-Quelle dient der Pixelparitaet, nicht als kontrollierte Verbesserung gegen die neue Quality (gleicher Codepfad, JIT-/Ausfuehrungsreihenfolge). Rohbeleg `test-results/mini-golf-graphics-mode-scene.json`, SHA-256 `d1d7eed4856f066bf2e74adf767447b85920801dc9f1d4f27e200cf5c6198217`.

## Tatsaechlicher lokaler Spielstart: 1024x600 / 1920x1080

`node e2e/mini-golf-graphics-mode-profile.mjs` mountet die tatsaechliche Mini-Golf-Kachel mit exakt der hashgeprueften Originalgrafik. Acht getrennte Browserseiten je Modus/Viewport/CPU-Stufe, seed 0, eine Person, dieselbe Standardbahn Emerald Peaks, gleiche autoritative Empfehlung D2/Double und tatsaechlicher simulierter Dart, danach Korrektur zu Single innen (gleiche Zahl). Keinerlei Board-, Netzwerk- oder Audiozugriff. Alle vier gepaarten Vergleiche exakt gleich fuer Ziel, Guide, Status, Score, Dartzahl, Kamera, Ballposition in Spielwelt und auf Bildschirm sowie Korrektur. Keine geaenderte Bot-Wurfverteilung oder Spielregel; der Vergleich nutzt einen identischen menschlich simulierten Dart, nicht variierende Botentscheidungen.

| Viewport / CPU | Quality: rAF Intervalle, Median / P95 / Max ms | Performance: rAF Intervalle, Median / P95 / Max ms | P95 |
|---|---:|---:|---:|
| 1024x600 / 1x | 72, 33,3 / 50,1 / 66,7 | 110, 16,7 / 33,4 / 50,0 | -33,3 % |
| 1920x1080 / 1x | 82, 33,3 / 50,1 / 66,7 | 118, 16,7 / 33,4 / 50,0 | -33,3 % |
| 1024x600 / 4x | 14, 183,4 / 233,3 / 366,7 | 24, 116,6 / 150,0 / 250,0 | -35,7 % |
| 1920x1080 / 4x | 14, 200,0 / 249,9 / 366,6 | 22, 116,7 / 150,0 / 266,6 | -40,0 % |

Alle acht Profile erfolgreich. rAF-Intervalle erfassen den tatsaechlichen sich bewegenden Bildabschnitt von erstem beobachteten Aktionsframe bis Ready, nicht konstante FPS oder PerformanceObserver-Long-Tasks. Animationsdauer (inkl. Automationsstart) ca. 2,62-3,24 s; Stichprobe ein Dart je Kombination, kein allgemeines Worst-Case-Versprechen. Bei 4x ist die Bewegung weiterhin langsam, aber beide Aufloesungen zeigen einen messbaren Vorteil. Die 1x-Medianzahl bedeutet nicht durchgehend 60 FPS. Test lief auf dem realen Dell, **Headless Chromium mit SwiftShader-Software**, CDP: Renderer ANGLE Vulkan SwiftShader Device (Subzero), GPU-Compositing und Rasterisierung `disabled_software`, 2D-Canvas `unavailable_software`. Kein echter hardwarebeschleunigter TV-/GPU-/Dartboard-Test, kein geaenderter OS-/Browser-Setting des Nutzers. 4x synthetisch, kein Modell eines konkreten schwachen Geraets. Eine angemessene praktische TV-/Board-/Distanzleseprobe bleibt separat offen.

Rohbeleg `test-results/mini-golf-graphics-mode/evidence.json`, SHA-256 `88a37c0b2520aaeaaa755470292b809b5aab50e39f6c4a581a7c45127669224b`. Echte Ready-/After-Screenshots bei 1x, je 1024 und 1920, beide Modi: `test-results/mini-golf-graphics-mode/{1024,1920}-1x-{quality,performance}-{ready,after}.png`. Quality zeigt erkennbar feinere Rasen-/Holz-/Hintergrunddetails; Performance ist etwas weicher, Zielrose/Guide/D2-HUD und Vordergrundgroessen gleich.

Gezielte zusaetzliche Regression `e2e/mini-golf-scene-cache.node.mjs` 1/1 gruen: unveraenderter Projektionscache, Fokus/Winkelinvalidierung, begrenzte Fallback-Canvas, Ablehnung ungueltiger Modi, CTM 0,6 -> 1 und exakte Vordergrundauflosung, Dispose blockt Umschalten. Ein erster Test erwartete exakt JS 0,6; Chromium gibt den Float32-Wert 0,60000002384 zurueck, korrigierte reine Testtoleranz 1e-6. Scoped ESLint gruen. Live Mock-Board-/Lobby-Nachweis durch separaten UI-Verantwortlichen; kein Hardwaretest und keine Veroeffentlichung.
