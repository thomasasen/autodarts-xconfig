# Autodarts Arcade – Audit des Bot-Spielverständnisses

**31.12.2026 · unveröffentlichter R1–R3-Kandidat auf Basis 3.15.1 · Prüfung, keine Spielcodeänderung.**

## Ergebnis in einem Satz

Ja: Die Bots verwenden individuelle Spielstrategien und den jeweiligen tatsächlichen Spielzustand und akzeptieren dieselben Spielregeln wie Menschen. Sie sind jedoch deterministische Heuristiken mit zufälliger physischer Wurfstreuung, keine menschlich vorausschauende KI. Besonders bei entscheidenden Einzelwürfen wählen sie teilweise mathematisch machbare statt statistisch beste Ziele. In Vault Cracker kommt ein zeitbezogener Fairnessbefund hinzu.

## Gemeinsame Basis und Prüfmethode

Die elf lokalen Bot-Stufen (20+ bis 120+ PPR) verwenden den gemeinsamen geometrischen `sampleBotDart`, der auf eine Zielposition zielt und eine stufenabhängige Streuung auf dem Dartboard erzeugt. Echter Ring, Nachbarsegment, Bull, MISS und Punktwert werden danach ermittelt, nicht erfunden. Der Koordinator prüft Teilnehmer-, Aufnahme- und Generationsidentität; das jeweilige Spiel bleibt für Wertung, Korrektur, Entnahme und Ende zuständig. Bot-PPR bedeutet Kalibrierung auf T20, nicht HP, Golfschläge oder Erfolgswahrscheinlichkeit für jedes Spezialspiel. Die Strategie ist meist für mehrere Stufen ähnlich, nicht die Streuung.

Aktuell erneut belegt: `node --test tests/runtime/party-game-bots.test.js tests/domain/vault-cracker-rules.test.js` **20/20** bestanden, 1,64 s. Der vorhandene T20-Kalibrierungstest prüft 50.000 vollständige Drei-Dart-Aufnahmen pro Stufe (1,65 Mio. Einzelwürfe), strikt steigender PPR und jeweils höchstens ±3 Abweichung vom PPR-Kalibrierungsziel. Der Test „speeds do not affect scoring“ betrifft die Wurfgeometrie und nominale Verzögerung, nicht das separate Zeitwertungsspiel Vault Cracker.

Drei unabhängige Entwicklerprüfungen (Cannon, Retro, Golf) sowie die Vault-Prüfung verwendeten aktuelle produktive Zielfunktionen/Reducer mit deterministischen Seeds und bestehenden Regeldaten. Die folgenden Prozentwerte sind Botmodell-Rechnungen, **keine gemessenen menschlichen Trefferquoten**. Die alternativen Ziele wurden aus Kandidaten auf demselben Modell gewählt; eine Umsetzung muss mit unabhängigen, nicht zur Optimierung genutzten Seeds nachgeprüft werden.

| Spiel | Regelverständnis | Taktische Bewertung | Urteil |
|---|---|---|---|
| Cannon Clash | gut: Punkte, Taktik-Ziele und Bonusdeckel, Fair, Stechen durch Reducer | gut im Mittel; KO-/Endspiel noch nicht zustandsbezogen | 2 |
| Mini Golf | sehr gut: Ballposition, Winkel, Ringkraft, Hindernisse, Wasser, Einlochen | Ziel berechnet idealen statt erwarteten Wurf, kein systematischer Restschlag-Horizont | 2,3 (Prinzip 1,7 / Strategie 2,7) |
| Retro Combat | gut: Angriff, Heilung, Combo, Finisher, gleichberechtigte Fair-Basis | starre HP-/Ring-Heuristik, unvollständige Combo-/Trait-/Kampfdruck-Strategie | 2–3 |
| Vault Cracker | sehr gut: exakte Restpunkte, keine absichtlichen Überwürfe bei erreichbarem Ziel | mathematisch erreichbar ≠ hohe Trefferwahrscheinlichkeit; Tempo beeinflusst Zeitwertung | 3 (Regelverständnis gut, Fairnesspriorität hoch) |

Die Schulnoten sind qualitative Bewertungen dieser Heuristiken, keine gemessenen Nutzerbewertungen.

## Cannon Clash

`cannonClashBotTarget` erhält Stufe, aktuelles Taktikziel und gesammelten Bonus. Es bewertet Ziele über 256 deterministische Wurfsamples, bezieht Feldidentität/Bonus ein und wechselt bei ausgeschöpftem +30-Deckel zu T20. Der echte Reducer bestimmt KO, gleiche Team-Aufnahmen im Fair-Modus und Stechen. Testtrace: 50 XP im Classic durch T20=60 besiegt; Fair bei Bull-Ziel beide Teams D25/D25/T20 mit Bonus 15/30/30, danach drei gleiche T20-Stechen → echtes Unentschieden nach 24 Darts. Keine Sonderwertung für Bots.

Neue Gegenprobe (500 Aufnahmen je Stufe/Ziel/Strategie, zehn Ziele, sechs ausgewählte Stufen, 90.000 Darts pro Strategie): erwarteter mittlerer Schaden pro Aufnahme inklusive tatsächlichem Taktikbonus.

| Bot-Stufe | Aktuelle Taktik | Stumpf T20 |
|---:|---:|---:|
| 1 | 22,29 | 20,46 |
| 3 | 53,10 | 41,10 |
| 5 | 75,76 | 62,14 |
| 7 | 95,31 | 85,12 |
| 9 | 111,45 | 101,06 |
| 11 | 129,38 | 120,03 |

Aber: Der Zielwahl fehlen gegnerische Rest-XP, Anzahl verbleibender Darts, Fair-Antwortstand und Stechenscore. 4.000 deterministische Würfe pro geprüftem Ziel, 62 legale Zielpunkte: Bot 5, letzter Dart, Gegner 10 XP, T20 **68,825 %** KO vs S14 **87,55 %**; Bot 3 T20 52,625 % vs T11 70,90 %. Bot 1, Gegner 1 XP: T20 50,125 % vs Bullseye 62,875 %. Auch erwarteter normaler Dartwert kann bei Stufe 1 mit Bullseye höher sein (8,238 vs T20 6,5695). Gegenprobe begründet eine zustandsabhängige Zielsuche statt eines pauschalen Wechsels zu Bull oder niedrigen Singles. Endspiel-Priorität: Sieg-/Stechenchance maximieren, sonst erwarteten Schaden; bestehende Fairnessgrenzen nicht verändern.

## Mini Golf

`golfBotTarget`/`sampleGolfBotShot` verwenden aktuellen Ballstand, Kursorientierung (feststehende Dartboard-Zahlen, variable Bahnrichtung), physikalische Kraft in vier bzw. drei Zonen, Hindernisse, Wasser, Lochfangzone, Miss und beide Bulls. Physikalische Zielbewertung, bestrafte Wasser-/Out-Ergebnisse, begrenzter Sieben-Schläge-Solver bei fehlendem Fortschritt; keine Anzeigeabhängigkeit. Bot-Level 1–11 beeinflusst Streuung, nicht den strategischen Schätzer. Tatsächlicher Reducer-Trace Standard seed 42, Easy, Emerald Straight, Orientierung 6: Stufe 1 nach neun Schlägen nicht eingelocht, Stufe 11 nach fünf eingelocht, regelgerechte Aufnahmen/Entnahmen.

Konkreter real erreichbarer Ballstand nach D12/D9, Distanz 64,42 Einheiten. Aktuelle Zielwahl aller Stufen: Outer Bull (SB/S25), weil idealer Treffer einlocht. 2.000 modellierte Würfe je Ziel mit Seed 321:

| Stufe | Outer Bull (aktuell) | bessere Zielfläche |
|---|---:|---:|
| 1 | 3,50 % | S13 innen 3,90 % |
| 6 | 35,00 % | S13 innen 68,65 % |
| 11 | 54,15 % | S6 innen 90,50 % |

Die größere zielbezogene Single-Fläche kann unter der bestehenden Streuung wesentlich sicherer sein. Optimierung: Level-spezifische Erwartungswerte von Einlochen/Fortschritt/Wasserrisiko aus gecachten physikalischen Outcomes; nahe Loch breite sichere Felder bevorzugen, weiter entfernt effektive verbleibende Schlagzahl statt bloßer Luftlinie berücksichtigen. Keine automatische Magnetwirkung, keine Manipulation des physischen Ergebnisses.

## Retro Combat

Echter Simulations- und Board-Controller verwenden denselben Zielwähler pro Dart. Er priorisiert unterschiedliche Angriff-/Heilungsziele, nutzt breite Singles bis Stufe 7 und Triples ab Stufe 8, heilt bei niedriger Gesundheit in bestimmten Situationen, setzt begonnene Heilung fort, kennt den markierten Finisher und berücksichtigt Kampfdruck beim KO-Vergleich. Fair nutzt bewusst identische Startbasis für beide Spieler (vorläufig sichtbare HP ändern die Antwortstrategie nicht). Keine erfundene Wertung oder zukünftige Wurfkenntnis.

Drei präzise Gegenbeispiele:

- Nach S20 + MISS (Angriff 1/5/20) unmögliche Perfect Combo: Stufe 3 zielt weiter S1 statt S20. 4.000 Samples; Angriffserfolg 59,7 % und erwartete 5,13 HP vs S20 74,4 % und 6,40 HP. Nur noch auf fehlende Zahlen zielen, wenn Combo tatsächlich möglich ist.
- Stufe 5, eigene HP 20/Gegner 15: aktueller S20, KO-Chance **4,1 %**, T20 **22,9 %**. Alternativer Ring muss situativ bewertet werden. Ein pauschaler Triple-Wechsel ist nicht besser: 200 gepaarte Fair/Taktik-Spiele gegen aktuelle Wählerlogik (Stufe 5) Always-T 107:93 Leicht, 89:111 Schwer, kein Timeout.
- Fair/Hard/Taktik/Traits/Kampfdruck, Paar 19 (+28), legale Angriffsziele 4/5/19 und Heilziele 8/17/20, HP 20 vs 100: Bot 5 Quake wählt S8 (4,68 erwartete Heilung), S4 gäbe 26,06 erwartete Schadenspunkte. Kein Beweis, dass Angriff bei niedrigen HP stets optimal ist: zeigt fehlende Abwägung zwischen Heilung, Schaden, drohender gegnerischer Leistung und Druck. Individuelle Fighter-Traits werden beim Zielwähler bislang nicht aktiv berücksichtigt.

Empfehlung: endliche 3-Dart-Entscheidung mit tatsächlicher verbleibender Combo-Möglichkeit, HP, Ringwirkung, Druck und optionalen Traits; stufenabhängige Trefferverteilung. Fair-Scoring-Basis und Classic unverändert; jede Änderung muss die bereits verifizierten Fairness-/Pace-/Trait-Simulationen mit unabhängigen Seeds neu prüfen.

## Vault Cracker

Aktueller Bot kennt exakten Restwert und verbleibende Darts, wählt aus 62 legalen Zielen mit Score ≤ Rest, bevorzugt einen exakt erreichbaren Abschluss und anschließend den höchsten Score. Nach Codeöffnung wird das nächste Schloss tatsächlich bedient; Überwerfen und unvollständige Aufnahme folgen denselben Reducer-Regeln. Sowohl Simulation als auch physischer Bot-Controller verwenden denselben Wähler. Exhaustive deterministische Gegenprobe: 151 Restwerte × 1–3 Darts = 453 Zustände, davon 305 mit perfekt erreichbarem Ziel. **305/305** gewählte Ziele erhalten einen erreichbaren Rest, 0 absichtlich überzielte nominelle Punkte.

Allerdings unterscheidet der Wähler keine Botstufe, obwohl die tatsächliche Streuung stark variiert. Empirische Modellrechnung: je Stufe und Ziel 4.000 Samples der realen Samplerfunktion, über elf Stufen und 62 Ziele 2.728.000 Würfe. LCG-Seed je Ziel `(level*7919+targetIndex*104729+12345)>>>0`, Kandidaten S1–20, S25, D25, D1–20, T1–20. Aus der scorebezogenen Verteilung dynamische Programmierung der Wahrscheinlichkeit, Restwert in ≤N Darts exakt zu erreichen, Überwurf 0, Zielscore ≤ Rest. Vergleich aktuelle Wahl / beste in dieser Stichprobe ermittelte Wahl / immer T20; über alle erreichbaren Anfangscodes je Schwierigkeitsbereich mit drei Darts. Einzelcode-Wahrscheinlichkeit, keine Match-Siegquote.

| Stufe | Leicht aktuell / bessere Wahl / T20 | Mittel aktuell / besser | Schwer aktuell / besser |
|---:|---|---|---|
| 1 | 1,82 / 2,33 / 1,17 % | 0,30 / 0,41 % | 0,03 / 0,04 % |
| 3 | 20,23 / 24,35 / 2,96 % | 5,73 / 6,87 % | 1,16 / 1,43 % |
| 5 | 53,31 / 63,31 / 3,19 % | 25,21 / 30,70 % | 8,01 / 9,86 % |
| 7 | 72,67 / 85,64 / 2,87 % | 46,03 / 55,81 % | 18,47 / 22,93 % |
| 9 | 85,13 / 96,39 / 2,40 % | 65,42 / 76,85 % | 32,26 / 39,36 % |
| 11 | 92,54 / 99,68 / 1,97 % | 81,13 / 90,54 % | 49,40 / 57,78 % |

Markantes Beispiel 39 Restpunkte, zwei Darts, Stufe 7: T13 aktuell 44,02 %, S19 als Ziel für den ersten Dart und dann adaptive Folgewahl 80,03 %. Stufe 11, 101 Rest mit drei Darts, T20 44,86 % statt D25 als erster Dart 72,78 %. Kein Erfolg garantiert; Verbesserung muss held-out nachgewiesen werden.

**Priorität P1: Tempo und Zeitwertung.** „Schnell“ ist nicht nur Animation, da der Vault-Reducer tatsächliche monotone Zeit wertet. Tatsächlicher `createBotTurnCoordinator` + realer Reducer, deterministisches Timing ohne Animation/Handoff-Hardware, gleicher Bot 11, gleiche fünf exakten Segmente T7/T14/T20/S25/D25 für Codes 21/42/60/25/50: Schnell **3,0 s**, Realistisch **14,5 s**. Beide lösen identische fünf Schlösser. In einer separaten Battle-Gegenprobe mit nom. mittleren Verzögerungen gewinnt Schnell mathematisch bereits nach 2,25 s eigener Zeit, der gleich genaue Realistisch-Proband wird nach drei Codes ausgeclinchst (6,75 s eigene Zeit). Damit kann allein die gewählte Darstellungs-/Bot-Geschwindigkeit den Battle-Sieg bestimmen; auch die gemeinsame Zeitgrenze wird beeinflusst. Das ist keine Garantie realer Zeiten mit Animationen, aber ein eindeutig reproduzierbarer Regel-/Fairness-Effekt. Empfehlung: normierte, plausible gewertete Bot-Aufnahmezeit unabhängig von Darstellungsbeschleunigung, oder Tempo in Zeitspielen ausdrücklich als Teil der Schwierigkeit behandeln/gleich festsetzen. Für gemischte Runden und echte Board-Übergabe gesondert testen; keine Änderung ohne klare Entscheidung zum gewünschten Zeitmodell.

## Priorisierte Empfehlungen für Runde 4 (noch nicht umgesetzt)

1. **Vault P1:** Zeitwertung und Bot-Darstellungsgeschwindigkeit trennen, unter identischen Wurfsequenzen muss die gewertete Bot-Spielzeit nachvollziehbar sein; reale Menschenzeit nicht künstlich manipulieren. Danach risikobasierte exakte Restwert-Strategie.
2. **Mini Golf P1:** physikalische Outcome-/Trefferwahrscheinlichkeit pro Ziel und Level vergleichen; breite sichere Singles vor schmalen Bulls, wenn realer erwarteter Erfolg höher; Restschlag-/Wasser-Risiko mit einbeziehen.
3. **Retro P2:** nur mögliche Combos verfolgen, situative S/D/T- und HP-Entscheidung, Finisher unverändert; optionalen Trait-/Druckmodus bewusst einbeziehen. Fairness-, Pace-, Classic-Regressionen mit separaten Seeds.
4. **Cannon P2:** KO-Wahrscheinlichkeit bei Rest-XP und letztem Dart, Fair-Gegenrunde/Stechen berücksichtigen, weiterhin erwarteter Schaden außerhalb Endspiel; Taktikbonusdeckel und keine ungleichen Chancen.
5. **Gemeinsam:** physische Genauigkeitsprofile unverändert lassen. Taktik nicht durch perfekte Wurfautomatik ersetzen; ggf. Anfänger einfachere Entscheidungen, hohe Stufe bessere Planung mit exakt gleichen Informationsrechten. Reproduzierbare unabhängige Seeds, reale Bot-Mensch-Partien und Leistung je Niveau prüfen, CPU-/RAM-Budget beachten. Keine externe KI und kein Autodarts-Hintergrundmatch erforderlich.

## Grenzen

Die Bot-Audits sind lokal, deterministisch reproduzierbar und nutzen die bestehende Spiellogik; keine gesamte reale Mensch-Bot-Partie oder Klang-/TV-Abnahme, keine neue vollständige Repository-Suite nötig (gezielte Prüfung vorhandener Funktionen, keine Produktionscodeänderung). Keine Veröffentlichung oder Änderung an installierter Version. Ergebnisse und Empfehlungen sind zur Entscheidung durch Thomas dokumentiert.
