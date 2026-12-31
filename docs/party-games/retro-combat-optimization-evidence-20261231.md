# Retro Combat – technische Optimierungsrunde 1

Status: implementierter isolierter Kandidat, kein Commit/Push/Release. Classic bleibt Default; Fair und Taktisch ausdrücklich genehmigte optionale Varianten. Fighter-Traits sind opt-in Testkandidat nach D4; Thomas bestätigte am 31.12.2026 13:01 CET die freiwillige Option, standardmäßig aus. Kein physischer Board-Test, keine menschliche Jury behauptet.

## R1 – Startervorteil und Gegenrunde

Fair + Taktisch: 3 Difficulty × 11 Botstufen × 5 Best-of = 165 Zellen. Pro Zelle 500 Startpositionspaare (1.000 Matches) plus 200 separat gesampelte Spiele. Insgesamt 165.000 gepaarte Spiele und 33.000 unabhängige Spiele, 0 Timeouts; Starteranteil je gepaarter Zelle 48,7–51,1 %. 81.312/82.500 Seedpaare liefern denselben Gewinner, 1.188 unterschiedliche. Pro Spieler unabhängiger Wurf-RNG; Zielseed und Fighter bleiben beim Startwechsel gleich. Die 78.434 Gleichstandsereignisse (Doppel-K.O.) werden als 15-HP-Stechen aufgelöst, nicht als Sieg gezählt. Nominale Wilson-Intervalle in JSON beziehen sich auf die angegebene Stichprobe; gepaarte Beobachtungen sind nicht unabhängig, daher keine naive Interpretation als exakte Konfidenz der Vorteilsschätzung.

Separat unabhängige 200er Stichproben: 8/165 nominale 95%-Intervalle schließen 50 % aus (erwartbare Größenordnung bei vielen Vergleichen); erweitert auf n=1.000 pro Ausreißer, 46,4–52,6 % starter wins, 0 Timeouts. Drei Intervalle knapp unter 50 %, aber alle innerhalb 45–55 %; keine absolute Fairness behauptet. Fair + Classic-Wertung: weitere 33 Zellen × 1.000 gepaarte + 200 unabhängige Spiele, nur Best-of-1; gepaart exakt 50 %, 0 Timeouts. Separate Option ist nicht mit der Legacy Classic-Variante zu verwechseln.

Im Fair-Modus wechseln Eröffner und Antwortspieler nach jedem Paar (der letzte Antwortspieler beginnt nach bestätigter Pfeilentnahme das neue Paar). Identische gepaarte Ziele und identische Start-HP-Heilbasis; sichtbare HP der bisherigen Treffer sind vorläufig. Der Antwortspieler kann die gegnerische Aktion beobachten und entsprechend reagieren; die strategische Informationslage realer Menschen wurde nicht gemessen. Der Bot entscheidet nach Start-HP-Basis, nicht nach projizierten gegnerischen Treffern. Korrektur rebuild, Restdart-Finisher, bestätigte Entnahme und Doppel-K.O. separat deterministisch geprüft.

Zeitgrenze: keine Regeländerung. Bei schwachen Bots und langen Hard-Serien p50 bis 1.278 Aufnahmen, p90 bis 1.632. Das ist für menschliche Anfänger unpraktisch; eine sichtbare nicht blockierende Warnung empfiehlt Easy Einzelrunde/Best-of-3. Kein Zeitlimit oder künstlicher Sieger.

## R2 – Zielverteilung

Classic-Beweis: SHA-256 der 3.000 Zielsets aus Legacy HEAD 1d11732584 und neuer Classic-Funktion identisch: 5e1e7f9c3bb617aa8a67f5b56eac1546c902230290fb19829d26179c2b9ded8c. Fair/Taktisch: jeweils 3 disjunkte Attack/Heal; Easy drei aufeinanderfolgende physische Segmente, Medium zufällig, Hard mindestens zwei freie Segmente. 3.000 Seeds/Stufen als deterministische Geometrieprüfung.

Fair/Taktisch Best of 1, n=1.000 pro Zelle:

| Level | Easy Treffer / Combo / p50–p90 | Medium | Hard |
|---|---|---|---|
| 3 | 68,90 % / 3,84 % / 10–18 | 48,06 % / 1,71 % / 20–30 | 43,72 % / 1,43 % / 24–44 |
| 7 | 96,94 % / 26,62 % / 6–10 | 92,76 % / 24,68 % / 8–12 | 92,02 % / 24,19 % / 8–14 |
| 11 | 99,40 % / 31,77 % / 4–6 | 98,07 % / 30,93 % / 4–4 | 98,08 % / 30,90 % / 4–6 |

Niveauunterschied bei Anfängern ausgeprägt, bei präzisen Spielern wegen Trefferquote nahe 100 % klein. Keine erfundene menschliche Trefferquote.

## R3 – Trefferwertung

Taktisch: S/D/T Angriff 7/12/20 HP, Heilung 4/7/11 HP; Wiederholung nur Ringwert ohne Kettenanstieg, unterschiedliche Treffer Kette 3/2/1 (Easy/Medium/Hard), Perfect +12 HP, Notheilung +2 bei 1–30 HP. Klassischer +10-Bonus weiterhin Default; exakt ein Perfect-Bonus als vierte visuelle Aktion nach drei realen Darts. Deterministische Vergleichsmatrix 3 Stufen × 3 Ringe × gleiches Wurfprofil: Distinct mindestens +12 mehr als Repeat; nur ein Perfect und Undo entfernt ihn. 8 HP-Bänder (1,15,28,30,31,60,99,100) und alle Ringe/Stufen kontrolliert, 100-Cap bleibt. Fair Taktisch vs Fair Classic, Level 3 Medium: Heal 11,91 vs 11,46 %; p50 20 vs16, d.h. geringe Erhöhung der simulierten Heilwahl bei dieser Stufe; stärkere bzw. schwächere Effekte anderer Stufen nicht pauschal als Verbesserung behauptet. Botstrategie nicht gleich menschlicher Motivation. D3 genehmigt als Kandidat, nicht als neue Standardwertung.

## R4 – optionaler Traits-Kandidat

Acht einmal pro Aufnahme auslösbare, im Lobby-Tooltip erklärte passive Umverteilungen vorhandener Basispunkte: maximal ±2 (kein Nettopunktgewinn). 28 unterschiedliche Paarungen + 8 Spiegel × Level 3/7/11 × 1.000 gepaarte Spiele in Medium: 108.000 Spiele, 0 Timeouts, Fighter0-Siegeranteil 46,6–53,2 %. Keine Zelle außerhalb 45–55 %. Aktivierungen nach Level 135.019 / 62.530 / 20.506. Achtung: Aktivierungshäufigkeit variiert deutlich; Quake bei Level 11 (Bot zielt Triple) 0 Aktivierungen, Thorn 60, Wraith 36 über alle Paarungen. Keine Behauptung identischer strategischer Attraktivität. Umverteilung kann situationsabhängig Vor- oder Nachteil sein, kein versteckter Zufall; menschliche Spieler wählen Traits bewusst. Thomas bestätigte den optionalen Testkandidaten nach der fiktiven Juryprüfung; Standardfiguren unverändert kosmetisch.

## R5/U1 – HUD und Bedienung

Echte Produktionskachel offline, 1920×1080 und 1024×600: Classic Default, Fair-Modus/Eröffnung/Antwort mit identischen 3+3 Zielen und bestätigtem Doppelzug nach Paarwechsel, normaler Perfect Combo/Heal, klare HP-Paarbasis im Antwortzug (28 angezeigte Gegnerwirkung bei Basis 100), vorläufige HP, alte Combo beim neuen Spielerzug mit eindeutiger Werferkennung, Ergebnis ohne alte Ziele/Simulation/Aktivrahmen, Rematch und Hilfe. Knie-/Trefferbewegungen nicht verändert. Keine externe Anfrage, keine physische Board-Anfrage, echte Simulation-Darts. Fokusierte Animation-/Regel-/Presentation-/Menu-Tests und ESLint bestanden. Root-eigene Tests für sichere manuelle Board-Pause und bestätigten Snapshot-Takeout einschl. erneut selbem aktivem Spieler separat gültig. Finaler physischen Board-Test ausstehend.

Reproduzieren:
- node --test tests/domain/retro-combat-rules.test.js tests/domain/retro-combat-optimization.test.js tests/runtime/retro-combat-presentation.test.js tests/runtime/retro-combat-animation.test.js tests/runtime/retro-combat-menu.test.js
- node --test e2e/retro-combat-optimization.node.mjs (AD_RC_SCREENSHOTS = Ausgabeverzeichnis; AD_RC_RECORD = Videoverzeichnis aktiviert Normalgeschwindigkeit, sonst Reduced Motion und 1024-Gegenprobe)
- node scripts/simulate-retro-combat-optimization.mjs --suite=fairness --pairs=500 --unpaired=200 --best-of=1,3,5,7,9 --levels=1,2,3,4,5,6,7,8,9,10,11 --report=test-results/retro-optimization/fairness.json
- node scripts/simulate-retro-combat-optimization.mjs --suite=fairness --pairs=500 --unpaired=200 --best-of=1 --balance-mode=classic --report=test-results/retro-optimization/fairness-classic-scoring.json
- node scripts/simulate-retro-combat-optimization.mjs --suite=traits --pairs=500 --unpaired=0 --best-of=1 --levels=3,7,11 --difficulties=medium --report=test-results/retro-optimization/traits-final.json
Actual reports: fairness-alternating.json (odd levels), fairness-alternating-even.json, fairness-classic-scoring.json, traits-final.json, eight unpaired-check-*.json. Generated reports and screenshot/video artifacts are under test-results/retro-optimization, not source assets or public release media.
