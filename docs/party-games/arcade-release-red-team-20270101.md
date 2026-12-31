# Autodarts Arcade – unabhängiges Freigabe-Red-Team R7

Stand 01.01.2027, Kandidat für v3.16.0. Vorprüfung der Freigabenote: **GO für technische Release-Prüfung**, noch keine Veröffentlichung. Die gleiche ursprüngliche Skala und sechs gleichgewichtete Perspektiven gelten (1,0–1,2 außergewöhnlich gut, 1,3–1,5 gut mit wesentlich offener nichtblockierender Lücke; P0/P1 blockieren unabhängig von Note). KI-Prüferrollen sind keine echten Spieler. Die drei von der Grafikänderung betroffenen Prüfbereiche wurden unabhängig nachbewertet; zusätzlich die Integration geprüft. Unveränderte Spielregeln und Spielspaß-/Cannon-/Vault-Belege behalten ihre vorherige gültige Abnahme, ohne neue Punktzahlen zu erfinden.

## Ergebnis

| Perspektive | R6 | R7 | Begründung |
|---|---:|---:|---|
| Erstbedienung, UX und Barrierefreiheit | 1,2 | 1,2 | Freiwilliger Grafikmodus ohne versteckte Umschaltung. In 1024×600 und FullHD sind Ziel, Rose, Ball, Wurf- und Ergebnisanzeige gleich gut erkennbar; verständliche Erklärung der weicheren Grafik, alle Startoptionen sichtbar. |
| Spielspaß, Bots, Fairness, Dauer und Turnier | 1,3 | 1,3 | Unverändert gültige R6-Abnahme, tatsächliche menschliche Gruppenzeit und Spielgefühl noch nicht praktisch bestätigt. |
| Cross-Review Cannon/Vault | 1,2 | 1,2 | R6-Board-Fix und Anfängerhinweise bereits unabhängig geprüft; Grafikmodus ändert diese zwei Spiele nicht. |
| Cross-Review Retro/Golf | 1,1 | 1,1 | Sieben Kernmodule (Regeln, Physik, Zielwahl, Navigation, Board, Bot, Animation) SHA-identisch; beide Modi im laufenden Spiel und tatsächlichen Board-Mock identische Ziel-/Wertungs-/Korrekturlogik. |
| Integration/Hilfe/Dokumentation/Audio | 1,2 | 1,2 | Grafikmodus semantisch und in beiden Auflösungen korrekt, acht Help-Packs und 16 Bilder unverändert; stabile v1-Pins unverändert, private Audioinhalte nicht veröffentlichen. |
| Performance/Cache/technische Reife | 1,3 | 1,2 | Der vorher ungelöste verified-art Renderengpass wird durch freiwillige Einstellung nachweisbar gemildert. Default pixelidentisch, keine Änderung der Regeln, kleinere gemessene statische Renderlast; Stress weiterhin langsam. |

**1,2 + 1,3 + 1,2 + 1,1 + 1,2 + 1,2 = 7,2 / 6 = 1,20 exakt.** Keine offenen nachgewiesenen P0/P1. Die digitale Bewertungsgrenze ≤1,20 ist erfüllt, technische Vollprüfung bleibt eigenständige Voraussetzung. Kein Rundungseffekt und keine nachträgliche Gewichtung.

## Leistungsmodus – Was, Warum, Wie

- Voreinstellung **Detailreich (Standard)**, kein automatisches Downgrade. Unter Erweitert kann der Spieler bewusst Leistungsmodus wählen. Auswahl bleibt in derselben Lobby/rematch erhalten; nach Schließen beginnt eine neue Lobby wieder detailreich. Fehlerhafte Werte fallen sicher auf Detailreich zurück.
- Lediglich der statische, kameragebundene Grafik-Hintergrund wird mit 960×540 statt 1600×900 intern gezeichnet und hochskaliert, kleine rein kosmetische Rasensprenkel reduziert. Front-Canvas bleibt 1600×900, damit Zielrose, Zahlen, Treffer, Ball, Weg und Effekte unverändert bleiben. Rechnerisch ein statischer RGBA-Buffer 2,074 statt 5,76 MB, keine pauschale RAM-Garantie.
- 70 kontrollierte Szenenzustände über fünf Themen, beide CPU-Raten und sieben Bewegungsphasen, mit lokal vorhandenem verifiziertem Grafikpaket. Detailreich stimmt mit eingefrorener vorheriger Grafik exakt überein (0 Pixelabweichung); in beiden Modi 0 Geometrieabweichung. Leistungsmodus Draw+Readback gesamt 1332,1→946,6 ms (−28,9 %) normal, 7353,6→5386,7 ms (−26,7 %) 4×. Absichtlich weichere Landschaft, mittlere RGBA-Kanalabweichung ca. 2,285/255. Keine Abwertung von Spielregeln oder Physik.
- Acht tatsächliche gemountete Spielbild-Profile: 1024×600/FullHD je Qualität/Leistung und 1×/4×. Ziel D2, tatsächlich geworfener Dart, Score, Ball-Welt-/Bildkoordinaten, Kamerastatus und Korrektur identisch. Bei normaler CPU rAF-Median 33,3→16,7 ms, P95 50,1→33,4 ms; 4× P95 233,3→150 bzw. 249,9→150 ms. Ursache/Beweis auf tatsächlichem Dell-Software-Chromium (SwiftShader, kein GPU-Hardwarebeweis). 4× bleibt langsam, kein 60-FPS-Versprechen und kein echter schwacher Rechner.
- 17/17 fokussierte Node-Regressionen, 1/1 Canvas-/Cache-/Modus-Lifecycle, 2/2 tatsächliche Board-Mock-Fälle einschließlich Korrektur, vorzeitiges Loch, Entnahme, sowie 1/1 kombinierter tatsächlicher Konfigurations-Browser-Test in beiden Größen (auch 44px, ungültiger Modus, frisches Board, keine Simulation-Fallback, Rematch/Reset, Tastatur). Acht Profile ebenfalls vollständig bestanden. Detailbericht mit reproduzierbaren Methoden: [Mini Golf – Grafikperformance](mini-golf-graphics-performance-r6.md).

## Restprüfungen und technische Freigabe

Das bekannte lokale physische Board beantwortete die lesende Erreichbarkeitsprüfung nicht binnen fünf Sekunden. Dieser Umstand belegt keinen Spielfehler. Tatsächlicher TV-/Geräte-Praxistest, reale Spieler aus 2–3 m, Sound-/Standby und gemessene Gruppenzeit bleiben offen. [Praxistestprotokoll](arcade-optimization-round2-practice.md). Digitale KI-Jury und Produktions-Board-Mock ersetzen diese Tests nicht.

Vor Veröffentlichung: exakter v3.16.0-Build aus geprüftem Quellstand, vollständige lokale Suite, ESLint, Versions-/Changelog-/Release-Vertrag inkl. Assetgröße, grüner Sonar Quality Gate, Tag-Workflow, unveränderte SHA-256-Assets, Draft-Verifikation und Veröffentlichung vor dem Fast-forward der Raw-kompatiblen main-Endpoints. Keine private Audioquelle und kein historisches Tag umschreiben. Der technische Release-Nachweis wird erst nach realer Verifikation berichtet.
