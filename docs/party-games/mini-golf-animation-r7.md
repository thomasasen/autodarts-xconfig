# Mini Golf – Motion-Kandidat R1 (native)

## Entscheidung

- Drei kurze, einmalige Akzente: Treffer/Ziel (280 ms), bestätigtes Einlochen (520 ms), Turnierergebnis (620 ms). Keine neue Laufzeitbibliothek, kein Anime.js; native WAAPI über gemeinsamen Motion-Scope. Die vorhandene komplexe Canvas-Animation bleibt unangetastet.
- Zielnummer, Ring, Status, Scorecard und tatsächliche Platzierung erscheinen sofort; nur die dekorative, aria-hidden Unterstreichung bewegt sich. Rang 1 bekommt eine statische goldene Kontur, auch bei Gleichstand. Kein Aufblenden oder Warten auf Ergebnisdaten.
- Nur relevante Presenter-Zustandskanten starten Effekte; keine Wiederholung bei identischen RAF-Daten, weder Miss noch bloßer Schwung zählt als Loch. Pause, Korrektur/Undo, Lobby/Rematch und Dispose setzen ausschließlich den Presenter zurück. Keine Änderungen an Physik, Dart-Regeln, Board, Kamera, Rendering-Modus oder Spieltimern. Reduced Motion: CSS blendet Akzente aus; der Scope startet keine WAAPI-Animation.

## Prüfnachweise

- 12/12 fokussierte Node-Tests (Presenter/Ansicht); scoped Lint, Syntax, git diff --check bestanden.
- Tatsächlich gemountetes Spiel mit verifiziertem Art-Pack; lokale Browser-Fixture blockiert Fremdnetz. Standardkurs mit fünf Bahnen, deterministische Lösung 2+3+3+3+3 = 14 Schläge bei fünf eingelochten Bahnen. Keine Audio-/Board-Behauptung.
- 1024×600 Normal Motion: alle fünf Bahnen, einmalige Loch-/Resultat-Akzente, kein Text-/Scorecard-Delay, sichtbare Zielnummer, Pause und Undo geprüft. Frischer Screenshot bestätigt, dass Loch-Unterstrich unterhalb des Takeout-Hinweises liegt (zusätzlich DOM-Rechteck-Assertion). Testlauf endete erst nach vollständiger Scorecard-Prüfung beim optionalen Viewport-Resize, das Chromiums Vollbildmodus nicht erlaubt. Redundanter Resize aus Fixture entfernt; keine Produktänderung nach diesem Teilnachweis.
- 1920×1080 Reduced Motion: komplette fünf Bahnen, identische 14 Punkte/Schläge und Scorecard, keine dekorativen WAAPI-Starts und CSS-Akzent verborgen, Lobby/Neustart/Schließen geprüft. Zusätzlich 1920 Normal Motion Ziel-/Trefferansicht, Pause, Undo und Schließen inklusive nachweislicher Animation-Cancel. Separater Browserlauf 1/1 grün (9,76 s), ohne Seitenfehler/Fremdnetz.
- Frühere Fixture-Wartebedingung auf Canvas-Ready allein war zu früh, da das Statusfeld noch BALL ROLLT zeigen konnte; jetzt wird auch der autoritative Zielstatus abgewartet. Kein Produktfehler. Visuelle tatsächliche P2-Überlagerung des Loch-Hinweises korrigiert (Akzent um fünf Pixel in die bestehende Unterkante verschoben); frischer 1024-Nachweis bestätigt.

## Reproduzieren

`node --test --test-concurrency=1 e2e/mini-golf-presentation.node.mjs`

Optional in PowerShell `$env:GOLF_PRESENTATION_WIDTH='1920'` vor dem Aufruf (oder 1024). Screenshots: `test-results/mini-golf-presentation-r1/1024-{target,hole,result,scorecard}.png`, `1920-{target,result,scorecard}.png`, `1920-normal-target.png`.

Geltungsbereich: Software-Browserprüfung und visuelle Bildschirmprüfung. Keine reale Dartscheibe, keine MTK-/TV-spezifische Hardware- oder Fernsicht-Abnahme, keine gemessenen FPS-/RAM-Vorteile. Tier 1, isolierter Kandidat, kein Commit/Release.