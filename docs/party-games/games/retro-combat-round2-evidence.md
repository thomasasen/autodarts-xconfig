# Retro Combat – Runde 2: technischer Nachweis

Status: isolierter Kandidat im Arcade-Optimierungsworktree, nicht veröffentlicht. Classic, Standard-Fair und Traits-aus bleiben der bisherige Pfad. Kampfdruck ist nur Fair + Schwer und standardmäßig aus. Dieser Nachweis enthält Bot-Simulationen und Softwaretests, keine reale menschliche Spielstudie.

## Problem und Entscheidung

Runde 1: Bei schwachen Bots und Hard/Best-of-9 lag der Median bei bis zu 1.278 Aufnahmen. Quake, Thorn und Wraith aktivierten ihre Fähigkeit im Level-11-Test nur 0/60/36 Mal. Das faire Matchup-Ergebnis allein belegte keine nützliche unterschiedliche Charakterwirkung.

### Tempo

Kampfdruck ist separat wählbar: Ab dem siebten Paar derselben Runde zählen **tatsächlich getroffene Angriffsziele** zusätzlich +7 HP, alle vier Paare weitere +7 bis höchstens +28. Beide Spieler erhalten dieselbe Stufe in einem Paar. Kein Zusatzschaden bei Miss, Entnahme oder Zeitablauf, keine Änderung der 100 Start-HP, Heilung, drei realen Darts oder K.O./Restdart-Regeln. Die Stufe ist schon vor dem Wurf sichtbar und wird im Trefferfeedback erwähnt. Neue Runde/Rematch beginnt wieder ohne Druck; die gewählte Option bleibt konfiguriert. Bot-Auswahl berücksichtigt den tatsächlichen zusätzlichen Angriffsschaden.

Finale Vergleichsmessung: 5 repräsentative Botstufen (1/2/3/7/11) × 5 Serienlängen × Hard, jeweils 500 Seedpaare mit vertauschtem Starter (1.000 Partien), zusätzlich 200 unabhängig gesampelte Spiele. Summe: **25.000 gepaarte + 5.000 unabhängige Partien**, 0 Timeouts. Gepaarte Starter-Siegquote je Zelle 49,2–51,0 %, unabhängige Stichproben 43,5–54,0 % (n=200 je Zelle, statistisch weniger präzise). Keine Garantie menschlicher Informationssymmetrie.

Vergleich mit unveränderten R1-Rechenregeln aus denselben 500 Seedpaaren:

| Bot | Best-of | Standard p50 → Druck p50 | Standard p90 → Druck p90 |
|---:|---:|---:|---:|
|1|1|156 → 42|256 → 58|
|1|3|396 → 104|598 → 140|
|1|5|674 → 172|982 → 226|
|1|7|960 → 252|1276 → 314|
|1|9|1278 → 324|1632 → 394|
|2|1|72 → 30|118 → 38|
|2|3|186 → 76|266 → 100|
|2|5|314 → 126|426 → 156|
|2|7|456 → 178|594 → 222|
|2|9|570 → 230|734 → 282|
|3|1|24 → 18|44 → 24|
|3|3|64 → 44|94 → 60|
|3|5|108 → 76|154 → 98|
|3|7|154 → 110|208 → 132|
|3|9|206 → 140|260 → 170|
|7|1|8 → 8|14 → 14|
|7|3|24 → 24|34 → 32|
|7|5|40 → 38|54 → 50|
|7|7|56 → 54|72 → 68|
|7|9|74 → 72|94 → 88|
|11|1|4 → 4|6 → 6|
|11|3|12 → 12|16 → 16|
|11|5|20 → 20|26 → 26|
|11|7|28 → 28|36 → 36|
|11|9|36 → 36|46 → 46|

Einheit: tatsächlich gewertete Aufnahmen im Simulator, nicht Minuten. Bei L1 Hard/Best-of-9 rund 75 % weniger Median-Aufnahmen, aber 324 sind weiterhin für reale Anfänger unpraktisch. Warnung für lange Serie und Empfehlung Einzelrunde/Best-of-3 bleibt; kein garantierter Zeitrahmen. Hohe Präzision bleibt fast unverändert.

### Fighter-Eigenschaften: begründete Variantenwahl

- **V2 verworfen:** Ein positives +2 pro Aufnahme mit primärem Figurentrigger und drittem wirksamen Dart als Fallback. 54.000 gepaarte Spiele (500 je Zelle) zeigten asymmetrische Aktivierung L3 (Monolith 85,4 %, Volt 54,6 % je wirksamer Aufnahme). Einzelne Paarungen lagen 41,2–44,8 % gegen Monolith. Die kleineren, korrelierten Level-11-Stichproben alleine wären kein ausreichender Nachweis; die strukturelle Aktivierungsdifferenz rechtfertigte den Ausschluss.
- **V3 verworfen:** Universeller +1 auf den ersten wirksamen Treffer plus individueller +1 Trigger. 108.000 gepaarte Spiele: Basispunkt praktisch immer verfügbar, aber relevante Siegquoten 41,2–58,8 % insbesondere Level 7. Zusätzliche HP verändern gerade nahe K.O.-Grenzen den Ausgang; keine Freigabe.
- **V4 behalten:** Rückkehr zum R1-Prinzip einer **einzigen 2-Punkte-Umverteilung ohne Netto-Punktegewinn**. Primärtrigger verbreitert (z. B. Quake D/T, Volt zweiter unterschiedlicher Angriff, Misch-/Folgetreffer bei Wraith), gemeinsamer Rückfall am *dritten Wurf, falls er ein wirksamer Zieldart ist*. Die Figuren-Texte erklären die genaue Umverteilung, volle HP/fehlende Heilkapazität/Block bleiben neutral. Kein neuer Trait-Bonuspunkt, kein zusätzlicher Dart. Merkmale bleiben opt-in.

V4 Medium, taktische Wertung, Fair, Standardtempo, Einzelrunde: 28 unterschiedliche Paarungen + 8 Mirror × Stufen 3/7/11 × 1.000 gepaarte Partien = **108.000**, 0 Timeouts. Fighter0-Siegeranteil pro Zelle 47,2–51,8 %, keine Zelle außerhalb 45–55 %. L11 je wirksamer Aufnahme 52,7–53,3 % Aktivierung; Quake 10.298, Thorn 10.252, Wraith 10.200 tatsächliche Umverteilungen im vollständigen Paarungsraster (R1 0/60/36). Bei L3 weiterhin unterschiedliche Häufigkeit (Wraith 51,7 %, Monolith 79,3 %), jedoch kein entsprechender dominanter Siegeranteil. Volle HP bleiben absichtlich neutral. „Wirksame Aufnahme“ ist mindestens ein tatsächlich getroffenes Angriffs-/nicht volles Heilziel, nicht zwingend eine Situation mit möglicher Umverteilung. Keine Gleichsetzung von Aktivierung mit Spielerwert.

### Kombination

V4 + Kampfdruck, Fair/Hard/Taktisch, Einzelrunde: 36 Paarungen × Botstufe 1/3/11 × 1.000 gepaarte Partien = **108.000**, 0 Timeouts. Fighter0-Siegeranteil je Zelle 48,6–54,2 %, Starteranteil exakt 50 %. Die Kombination ist im getesteten Profil tragfähig, keine statistische Extrapolation auf alle Skillstufen, Serienlängen oder menschliche Entscheidungen.

## Technische Schutzprüfungen

- Fair-Hard-only sowohl in State-Erzeugung als auch Bonus-Getter; Classic und Easy/Medium lehnen aktiven Kampfdruck ab. Kein Default-Wechsel.
- 6 abgeschlossene Paare aus echten bestätigten Darts/Takeouts, Paarindex 7 korrekt; Antwort hat dieselbe Stufe, Pause/Undo/Korrektur erhalten/rechnen die korrekte Paarbasis; 0 Miss-Schaden, Maximaldruck 28, Reset setzt Paarindex wieder auf 1.
- Alle 8 Traits mit repräsentativen primären Triggern, einmalige Umverteilung, dritter physischer Wurf als Fallback, Schadens-/Heilungssumme unverändert, Protect Perfect Heal und 100-HP-Cap, kein Trait bei Full-HP-Angriff/Block.
- 72/72 fokussierte Rules/Optimization/Presentation/Animation/Menu-Tests; scoped ESLint grün. R1-Legacy-Target-SHA und R1-Verhaltensregressionschecks bleiben Teil der Suite. Keine Fullsuite durch diesen Entwickler.
- Finaler Produktions-Browser-Retest 1024×600: 1/1 PASS, 25,9 Sekunden (Reduced Motion, Musik aus, kein externer Zugriff). Tatsächliche 36 physische Simulationsdarts in sechs Paaren ohne State-Injektion, Kampfdruck +7 im Handlungstext und als eigener hervorgehobener Ziel-Badge; Quake-Umverteilung nach echtem Double, klarer Treffertext. Danach Perfect Combo, endgültiges K.O., Ergebnis, optionales bestätigtes persönliches Highlight. Summary vollständig innerhalb Viewport und tatsächlich hit-testbar, echter Klick öffnet den Perfect-Combo-Eintrag, Rematch bleibt erreichbar und entfernt alte Highlights. Ergebnisfuß bei ≤700px ohne redundanten Hint; offene Karte visuell vollständig.
- Reale menschliche Absicherung steht offen: eigenes [Spieltest-Protokoll](retro-combat-round2-playtest.md), inkl. Crossover, Anfänger-Hard, Sichtdistanz, Fehlerzählung, freiwilligem Studienabbruch ohne Spielzeitlimit.

## Reproduktion (vorhandener Checkout)

Node-Abhängigkeiten wie im Projekt installiert, Ergebnisordner test-results/retro-optimization anlegen. Keine externen Daten/Assets nötig.

    node --test e2e/retro-combat-round2.node.mjs
    node --test tests/domain/retro-combat-rules.test.js tests/domain/retro-combat-optimization.test.js tests/runtime/retro-combat-presentation.test.js tests/runtime/retro-combat-animation.test.js tests/runtime/retro-combat-menu.test.js
    node scripts/simulate-retro-combat-optimization.mjs --suite=fairness --pairs=500 --unpaired=200 --best-of=1,3,5,7,9 --levels=1,2,3,7,11 --difficulties=hard --pace-mode=accelerated --report=test-results/retro-optimization/pace-round2-aware-final.json
    node scripts/simulate-retro-combat-optimization.mjs --suite=traits --pairs=500 --unpaired=0 --best-of=1 --levels=3,7,11 --difficulties=medium --report=test-results/retro-optimization/traits-round2-v4.json
    node scripts/simulate-retro-combat-optimization.mjs --suite=traits --pairs=500 --unpaired=0 --best-of=1 --levels=1,3,11 --difficulties=hard --pace-mode=accelerated --report=test-results/retro-optimization/traits-pace-round2-aware-final.json

R1-Historie (nicht überschrieben): fairness-alternating.json, fairness-alternating-even.json, fairness-classic-scoring.json, traits-final.json, R1-MD retro-combat-evidence.md unter test-results/retro-optimization. Explorationsdaten der verworfenen Implementierungen (historisch, nicht mit aktueller V4 ausführbar): traits-round2.json (V2), traits-round2-v3.json (V3). Vorläufiger Pace-Nachweis vor aktualisierter Botentscheidung pace-round2-final.json ist nicht der verbindliche Abschlussnachweis; verbindlich sind die Dateien mit aware-final und V4. JSON-Berichte enthalten je Zelle Einzelheiten zu gepaarten und unabhängigen Spielen, Timeouts und Druck-/Trait-Aktivierungen. Kein realer Board- oder menschlicher Test behauptet, keine Veröffentlichung.
Finale Screens: test-results/retro-optimization/retro-round2-lobby-1024.png, retro-round2-pressure-1024.png, retro-round2-trait-1024.png, retro-round2-result-1024.png; offene Karte unter test-results/arcade-highlights/retro-highlight-1024.png.
