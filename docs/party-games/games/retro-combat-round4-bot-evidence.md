# Retro Combat – Runde 4: Bot-Strategie, Nachweis

## Ziel, Grenzen und Umsetzung

Die bisherige kalibrierte Wurfstreuung (elf Profile, PPR-Orientierung) bleibt unverändert. Bot-Zielwahl ist vom tatsächlichen Wurf getrennt. Produktion verwendet denselben `sampleBotDart()` wie vorher, kein erzwungener Treffer und keine Gegner- oder Zufalls-Vorschau. Der echte Board-Controller wartet weiterhin auf nachweislich leere Spielfläche und Eigentümerschaft; der Simulations-Entry benutzt dieselbe Zielwahl. Zeit/Tempo unverändert.

Die Zielwahl bewertet die sechs gewerteten Ziele bei Single/Double/Triple. Aus 2.048 festen, unabhängigen Geometrie-Samples je Stufe/Ring, durch Reflexion symmetrisiert und auf alle 20 Winkel übertragen, entsteht eine lokale Erwartungsverteilung. Sie verwendet **keine Live-RNG-Aufrufe**. Ein gemeinsamer reiner Punkte-Preview speist sowohl den Bot als auch den unveränderten maßgeblichen Reducer. Seine tatsächliche Punktewertung berücksichtigt HP, Ringwert, Streak, taktische Wiederholung, Perfect Bonus, Fähigkeiten und Kampfdruck.

Begrenzte Planung über bis zu drei Darts: beste zwei unmittelbare Alternativen, gewichtete repräsentative Folgeeffekte und erneute Bewertung verbleibender Ziele. Die Perfect-Chance berücksichtigt erreichbare noch verschiedene Ziele; ein tatsächlicher Miss beendet die Combo-Priorisierung. Bei unmittelbar erreichbarem K.O. darf ein bereits getroffenes, sichereres Angriffsziel wieder zur Auswahl stehen. Heilung wird nur bei wirksamer Kapazität gewichtet; starke Bots behalten den konservativen, empirisch bewährten Heilungszugang. Das ist eine deterministische, beschränkte Heuristik, **kein** vollständiges stochastisches Minimax und keine behauptete perfekte Entscheidung.

Fair: Beide Bots planen ausschließlich auf ihrer Paarstart-Wertungsbasis plus den eigenen tatsächlich gewerteten Darts. Sichtbare vorläufige gegnerische Effekte verändern die Bot-Strategie nicht. Eigener Schaden über projiziertes K.O. hinaus wird begrenzt gewichtet, um mögliche spätere gegnerische Heilung zu berücksichtigen; deren tatsächliche Entscheidung ist unbekannt. Kein Regel-/Balance-/Fighter-Default geändert.

## Konkrete Regressionen

- Angriff [1,5,20], nach S20 + MISS: alte Wahl S1; neue Wahl S20 bei L3. Die unabhängige Audit-Stichprobe von 4.000 Würfen je Ziel ergab erwartete 6,40 statt 5,13 Schaden bei S20 (74,4 statt 59,7 % Angriffstreffer).
- L5, eigene 20 HP / Gegner 15 HP: T20 statt S20. In derselben Audit-Stichprobe unmittelbare K.O.-Chance 22,9 statt 4,1 %. Bei Gegner 7 HP und eigener voller Gesundheit ist S20 die sichere Wahl.
- Hard/Fair/Taktisch mit Kampfdruck +28, eigene 20 HP, Gegner 100: alte pauschale Heilentscheidung S8. Die neue Kandidatenwahl berücksichtigt den hohen Angriffseffekt über den echten Preview; Test fordert ein Angriffsziel (nicht willkürliche Ringvorgabe).
- Fair-Antwort ignoriert vorläufig erhaltene Angriffe/Heilung des Gegners; getestete identische Zielwahl bei geändertem Gegner-Zwischenstand. Auch projizierte Überdeckung von Gegner-HP wird nur aus den eigenen Rohschäden abgeleitet und führt nicht voreilig zu tatsächlichem Rundensieg.

## Vergleich mit R3: verworfene und gewählte Variante

`simulate-retro-combat-bot-r4.mjs` enthält ausschließlich für den Vergleich den eingefrorenen R3-Algorithmus. Beide Spieler erhalten voneinander unabhängige RNG-Ströme; pro Seed vier tatsächliche Spiele mit wechselndem Starter und wechselnder Kandidatenposition. Kein Ergebnis wird synthetisch gespiegelt.

V1 war als allgemeine Verbesserung ungeeignet: 200 Spiele je Zelle, 2.400 insgesamt, gegenüber R3 bei Stufe 11 Easy72/128, Medium88/112, Hard82/118. Diagnose: zu großzügige Heilungsstrategie (Easy 4.738 vs 119 HP geheilt). V1 verworfen; Stufe ≥8 erhält defensiven Zugang entsprechend der bewährten R3-Schranke, Heilungsmarge abhängig von Stufe/HP, bei direktem K.O. zusätzlich flexible Zielwahl. Keine Änderung der Wurfstreuung.

**V2, neuer Seed-Offset 4001:** 50 Seedgruppen × vier nicht identische Spiele je Zelle; 2.400 Spiele, 0 Timeouts, tatsächliche Siegzahl 1.340 (55,8 %), R3 1.060. Keine Aussage über die beste aller möglichen Strategien oder Signifikanz jeder kleinen Zelle.

| Stufe | Easy Classic (V2/R3) | Medium Fair+Traits (V2/R3) | Hard Fair+Traits+Druck (V2/R3) |
|---|---:|---:|---:|
| 3 | 101/99 | 138/62 | 122/78 |
| 5 | 114/86 | 114/86 | 96/104 |
| 7 | 107/93 | 114/86 | 140/60 |
| 11 | 104/96 | 94/106 | 96/104 |

Alle Vergleichszellen taktische Wertung, Easy Classic-Rundenmodus ohne Traits, andere wie bezeichnet. Stufe 11 insgesamt vergleichbar, nicht systematisch stärker; bei je 200 Spielen 47–52 % beobachtet, keine Evidenz für einen großen Nachteil wie V1. V2 ist besonders für mittlere und schwächere Zielwahl besser. Eine vollständige statistische Gleichwertigkeit aller Kombinationen ist nicht bewiesen.

## Fresh Fair/Traits/Tempo-Screen

Medium/Fair/Taktisch/Traits: alle 36 Paarungen (28 verschieden + 8 Spiegel) × Stufen 3/7/11 × 100 Seedpaare = 21.600 Spiele, zusätzlich 2.700 independent unpaired. 0 Timeouts, Starter exakt 50 % in jeder gepaarten Zelle. Rohwert Spieler0 41–61 % enthält starkes Seed-/Stromgefälle auch bei Spiegel-Fightern. Je Stufe (Spiegel / Nichtspiegel): L3 54–61 / 52–61 %, L7 50–54 / 50–54 %, L11 41–42 / 41–42 %. Gegen Mittelwert der jeweils entsprechenden beiden Spiegelzellen (identische Seeds und Streams) liegen die Abweichungen zwischen unterschiedlichen Fightern nur L3 −4,5/+2,5 Prozentpunkte, L7 −1/+1, L11 −0,5/+0,5. Dies ist ein Screening, keine Äquivalenzanalyse und nicht die vollständige historische 1.000-Paare-Stichprobe aus Runde 2.

Hard/Fair/Taktisch/Traits/Kampfdruck: 36 Paarungen × Stufen 1/3/11 × 50 Seedpaare = 10.800 gepaarte Spiele, zusätzlich 1.080 separate unpaired Spiele. 0 Timeouts und exakt 50 % Starter in jeder gepaarten Zelle. Rohwert Spieler0 42–62 %, Spiegel/Nichtspiegel L1 44–52 / 42–52 %, L3 50–60 / 50–62 %, L11 52–54 / 52–54 %. Spiegel-relative Abweichung L1 −5/+2pp, L3 −6/+5pp, L11 −1/+1pp. Die auffälligen −6pp bei L3 Monolith/Inferno sind Anlass für genau eine höher aufgelöste Gegenprobe; kein automatischer Balance-Change. P90-Aufnahmen L1 50–54, L3 22–26, L11 6. Das optionale Tempo funktioniert für die beobachteten schwächsten Bots, ohne behauptete menschliche Dauer. Separater unpaired Gesamtsiegeranteil Starter 51,85 %, Spieler0 48,52 %; pro Stufe Starter 76,67 / 48,89 / 30 %. Wichtig: Die unpaired Seeds sind unabhängig vom gepaarten Durchlauf, jedoch innerhalb einer Stufe bewusst über die 36 Paarungen wiederverwendet (effektiv 10 Seedgruppen/Stufe), daher sind diese Extremwerte keine 360 unabhängigen Beobachtungen. Gleiches gilt im Medium-Screen mit 25 Seedgruppen/Stufe.

Gezielte unabhängige Gegenprobe L3 Monolith/Inferno sowie beide Spiegelkontrollen, neuer Seed-Salt 193406: je 300 Seedpaare (600 Partien) und 100 unpaired, insgesamt 2.100 Spiele; 0 Timeouts. Monolith/Inferno Spieler0 50,33 %, Monolith/Monolith 52,33 %, Inferno/Inferno 52,33 %. Spiegel-relative Abweichung −2,00pp: der vorherige −6pp-Screen wiederholt sich nicht. Alle drei gepaarten Starteranteile exakt 50 %. Unpaired Spieler0 47 / 48 / 44 %, Starter 45 / 48 / 44 %; unpaired Seedgruppen geteilt, nicht 300 unabhängige Gruppen. Kein belastbares wiederkehrendes >5pp-Signal in dieser Gegenprobe. Aufgrund endlicher Stichprobe keine Behauptung vollständiger Äquivalenz sämtlicher Paarungen. Keine weiteren Balance-Änderungen aus Stichprobenrauschen. R4 abschließende Fresh-Screens und Gegenprobe: 38.280 Partien, jeweils 0 Timeouts, zuzüglich des eigenen Baseline-Vergleichs.

## Reproduzierbarkeit

```powershell
node --test tests/domain/retro-combat-rules.test.js tests/runtime/retro-combat-live.test.js tests/runtime/retro-combat-presentation.test.js tests/runtime/retro-combat-menu.test.js
node --test e2e/retro-combat-r4-bots.node.mjs
node_modules\.bin\eslint.cmd src/domain/retro-combat-rules.js src/shared/party-games/retro-combat-bot.js tests/domain/retro-combat-rules.test.js scripts/simulate-retro-combat-bot-r4.mjs
$env:NODE_OPTIONS='--max-old-space-size=512'
node scripts/simulate-retro-combat-bot-r4.mjs --pairs=50 --seed-offset=4001 --report=test-results/retro-optimization/retro-r4-baseline-v2-heldout.json
node scripts/simulate-retro-combat-optimization.mjs --suite=traits --levels=3,7,11 --difficulties=medium --best-of=1 --pairs=100 --unpaired=25 --report=test-results/retro-optimization/retro-r4-traits-v2.json
node scripts/simulate-retro-combat-optimization.mjs --suite=traits --levels=1,3,11 --difficulties=hard --best-of=1 --pairs=50 --unpaired=10 --pace-mode=accelerated --report=test-results/retro-optimization/retro-r4-pace-v2.json
node scripts/simulate-retro-combat-optimization.mjs --suite=traits --levels=3 --difficulties=hard --best-of=1 --pairs=300 --unpaired=100 --pace-mode=accelerated --fighter-pairs=monolith:inferno,monolith:monolith,inferno:inferno --seed-salt=193406 --report=test-results/retro-optimization/retro-r4-pace-l3-outlier.json
```

25/25 Regeltests einschließlich Preview-Kongruenz, Zielwahl und Fair-Projektion; davor 54/54 zusammen mit Live/Präsentations-/Menütests (ein anschließender zusätzlicher Regeltest); Root abschließend 102/102 Retro-Teiltests grün; ESLint und diff-check sauber. Produktions-Browsertest 1/1 in 2,54 s: zwei L11 Fast Bots, echtes lokales Entry, tatsächlicher Timer-Wurf und HP-Änderung, kein menschlicher Wurf zugelassen, Board deaktiviert, keine Board-/externen Audio-/Netz-Requests, saubere Rückkehr. Synthetische Board-Controller-Übergabe geprüft, kein physischer Board- oder echter Mensch-gegen-Bot-Test behauptet. Kein Release.
