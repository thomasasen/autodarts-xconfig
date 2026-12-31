# Vault Cracker: Bot-Strategie R5 — Qualitätsnachweis

## Regel und Freigabegrenze

Alle fünf Codes sind in der Spielanzeige sichtbar. Der Bot verwendet ausschließlich diese öffentliche Codefolge, seinen eigenen bestätigten Teilstand, verbleibende Darts, eigenes (Battle) bzw. gemeinsames Zeitbudget und seine unveränderte Stufenstreuung. Keine Gegnerzukunft, keine manipulierten Treffer, keine versteckten Daten, keine neue Zeitwertung.

R4 berechnet die beste Chance, den momentanen exakten Code in der aktuellen Aufnahme zu öffnen. R5 bewertet zusätzlich die erwarteten geöffneten Codes über die aktuelle und eine weitere volle Aufnahme: Überwerfen oder unvollständiges Abziehen setzt nur den aktuellen Teilstand auf null, der geöffnete Code bleibt erhalten; ein exakter Treffer öffnet den nächsten sichtbaren Code sofort und vorhandene Restdarts werden weitergenutzt. Eine begrenzte affine Policy-Iteration (maximal vier Iterationen je Code, vom letzten Code rückwärts) schätzt die benötigte Wertungszeit der gesamten verbleibenden Codefolge über beliebig viele Wiederholungsaufnahmen. Nur wenn diese Schätzung höchstens 80 % des verbleibenden Zeitbudgets beansprucht, dient sie der Zielauswahl. Sonst zählt der begrenzte Fortschrittsplan; eine zweite volle Aufnahme wird nur bei genügend Zeit angenommen. Kein Anspruch auf mathematisch optimalen Gesamtverlauf oder garantierten Sieg.

Alle 62 zulässigen S/D/T/Bull-Zielfelder werden gegen ihre unveränderten Streuverteilungen klassifiziert; **kein beabsichtigter Zielwert liegt über der Restzahl**. Miss und Bust entstehen weiterhin ausschließlich durch die vorhandene Streuung. Bei genau 8.000 ms oder weniger Restzeit kann kein weiterer Wurf zählen; bei 8.000,5 ms ist genau ein 8-s-Wurf möglich. Alle Fallbacks berücksichtigen die tatsächlich finanzierbare Dartzahl. Bot-Zeit bleibt wie R4 (8 s je gewertetem Wurf, 6 s Abziehen); Menschen behalten ihre monotone echte Zeit.

Aktiviert wird der neue Sequenz-/Zeitplan nur für **Leicht: Stufen 7–11; Mittel: Stufe 11** und nur im Battle, Solo-Coop oder bei einem geteilten Tresor, dessen Bot-Teilnehmer alle dieselbe Stufe haben. In gemischtem Coop, bei unterschiedlichen Bot-Stufen und in allen übrigen 27 Stufe/Schwierigkeit-Kombinationen bleibt die bewährte R4-Zielwahl mit Zeitgrenzen erhalten. Die zukünftige Wurfpräzision eines Menschen oder eines anderen Bots wird nicht unterstellt.

## Unabhängiger Vergleich

- Sichere Tuning-Fassung (keine absichtliche Zielwertüberschreitung): 33 × 120 gepaarte Spiele, Seedfamilie 0xabcdef02; 10 neue Codefolgen × 12 unabhängige Streuungs-Seeds je Zelle. Rohplan R4 10.974 geöffnete Codes / 1.669 vollständig → R5 10.978 / 1.669. Vor Holdout wurden acht potenzielle Zellen ausgewählt: Leicht 6–11 und Mittel 4,11.
- Unabhängiger Holdout: 33 × 224 = 7.392 Paare, neue Codefolgen/Seeds 0x9e3779ba, 14 ×16. Rohplan R4 20.523/3.128 → R5 20.522/3.128. Leicht 6 und Mittel 4 zeigten negative Öffnungs-/Vollständigkeitsdifferenzen und wurden verworfen. Die verbleibenden sechs Zellen hatten jeweils identische Öffnungs-/Abschlusszahlen und im Mittel 2,7–13,3 % kürzere Wertungszeiten (Mittel 11: 3,6 %). Keine neue Zelle anhand Holdout hinzugefügt.
- **Finale Produktion**: 33 ×224 = 7.392 Paare mit erneut anderer Seedfamilie 0x243f6a89, denselben 14 Codefolgen und 16 Streuungs-Seeds je Paar; echte Regelmaschine, reale Score-Streuung, 5-Minuten-Limit, identische R4/R5 Eingaben. Solo-Battle und Solo-Coop alternieren. Keine manipulierten Treffer, keine menschlichen Testergebnisse behauptet. R4 20.344 geöffnete Codes, 3.113 vollständige Tresore → Produktion 20.348 / 3.116. In keiner der 33 Zellen ist die Öffnungs- oder Vollständigkeitszahl gesunken.

### Alle 11 Level × 3 Schwierigkeiten — finale Produktion

Je Zelle 224 Partien, maximal 1.120 geöffnete Codes; vollständige Tresore maximal 224. Die Zeiten sind durchschnittliche **gewertete** Sekunden einschließlich Zeitlimit bei nicht geknackten Tresoren, keine echte Spiel-/Renderzeit.

| Stufe | Schwierigkeit | Codes R4 → R5 | Vollständig R4 → R5 | Ø s R4 → R5 | Regel |
|---:|---|---:|---:|---:|---|
| 1 | easy | 47 → 48 | 0 → 0 | 300.0 → 300.0 | R4 + Zeitgrenze |
| 1 | medium | 8 → 8 | 0 → 0 | 300.0 → 300.0 | R4 + Zeitgrenze |
| 1 | hard | 0 → 0 | 0 → 0 | 300.0 → 300.0 | R4 + Zeitgrenze |
| 2 | easy | 139 → 139 | 0 → 0 | 300.0 → 300.0 | R4 + Zeitgrenze |
| 2 | medium | 37 → 37 | 0 → 0 | 300.0 → 300.0 | R4 + Zeitgrenze |
| 2 | hard | 2 → 2 | 0 → 0 | 300.0 → 300.0 | R4 + Zeitgrenze |
| 3 | easy | 448 → 449 | 10 → 11 | 296.0 → 296.0 | R4 + Zeitgrenze |
| 3 | medium | 128 → 128 | 0 → 0 | 300.0 → 300.0 | R4 + Zeitgrenze |
| 3 | hard | 17 → 17 | 0 → 0 | 300.0 → 300.0 | R4 + Zeitgrenze |
| 4 | easy | 842 → 842 | 107 → 107 | 265.1 → 265.1 | R4 + Zeitgrenze |
| 4 | medium | 365 → 365 | 2 → 2 | 299.6 → 299.6 | R4 + Zeitgrenze |
| 4 | hard | 85 → 85 | 0 → 0 | 300.0 → 300.0 | R4 + Zeitgrenze |
| 5 | easy | 1046 → 1047 | 182 → 183 | 219.4 → 219.4 | R4 + Zeitgrenze |
| 5 | medium | 658 → 658 | 32 → 32 | 292.7 → 292.7 | R4 + Zeitgrenze |
| 5 | hard | 126 → 126 | 0 → 0 | 300.0 → 300.0 | R4 + Zeitgrenze |
| 6 | easy | 1103 → 1104 | 214 → 215 | 184.6 → 184.6 | R4 + Zeitgrenze |
| 6 | medium | 847 → 847 | 88 → 88 | 274.8 → 274.8 | R4 + Zeitgrenze |
| 6 | hard | 236 → 236 | 2 → 2 | 299.8 → 299.8 | R4 + Zeitgrenze |
| 7 | easy | 1120 → 1120 | 224 → 224 | 156.8 → 151.9 | Sequenz |
| 7 | medium | 1039 → 1039 | 167 → 167 | 241.7 → 241.7 | R4 + Zeitgrenze |
| 7 | hard | 341 → 341 | 7 → 7 | 297.5 → 297.5 | R4 + Zeitgrenze |
| 8 | easy | 1120 → 1120 | 224 → 224 | 143.2 → 133.1 | Sequenz |
| 8 | medium | 1092 → 1092 | 202 → 202 | 214.1 → 214.1 | R4 + Zeitgrenze |
| 8 | hard | 482 → 482 | 25 → 25 | 293.7 → 293.7 | R4 + Zeitgrenze |
| 9 | easy | 1120 → 1120 | 224 → 224 | 131.6 → 119.0 | Sequenz |
| 9 | medium | 1118 → 1118 | 222 → 222 | 185.3 → 185.3 | R4 + Zeitgrenze |
| 9 | hard | 591 → 591 | 43 → 43 | 288.4 → 288.4 | R4 + Zeitgrenze |
| 10 | easy | 1120 → 1120 | 224 → 224 | 128.4 → 113.5 | Sequenz |
| 10 | medium | 1119 → 1119 | 223 → 223 | 164.1 → 164.1 | R4 + Zeitgrenze |
| 10 | hard | 803 → 803 | 105 → 105 | 266.2 → 266.2 | R4 + Zeitgrenze |
| 11 | easy | 1120 → 1120 | 224 → 224 | 122.4 → 105.9 | Sequenz |
| 11 | medium | 1120 → 1120 | 224 → 224 | 159.9 → 152.7 | Sequenz |
| 11 | hard | 905 → 905 | 138 → 138 | 250.2 → 250.2 | R4 + Zeitgrenze |

### Fortschritt über die Stufen

Je Level 672 Partien über die drei Schwierigkeiten. Steigende Stufen bleiben im Ergebnisbild stärker; niedrige Stufen sind bei hohen Codes bewusst sehr herausfordernd.

| Stufe | R4 Codes → R5 | Vollständig R4 → R5 |
|---:|---:|---:|
| 1 | 55 → 56 | 0 → 0 |
| 2 | 178 → 178 | 0 → 0 |
| 3 | 593 → 594 | 10 → 11 |
| 4 | 1292 → 1292 | 109 → 109 |
| 5 | 1830 → 1831 | 214 → 215 |
| 6 | 2186 → 2187 | 304 → 305 |
| 7 | 2500 → 2500 | 398 → 398 |
| 8 | 2694 → 2694 | 451 → 451 |
| 9 | 2829 → 2829 | 489 → 489 |
| 10 | 3042 → 3042 | 552 → 552 |
| 11 | 3145 → 3145 | 586 → 586 |

### Aktivierte Zellen: identische Abschlusszahl, tatsächliche Zieländerung und Zeitverteilung

Instrumentierte Wiederholung derselben sechs finalen Zellen, keine weitere Auswahloptimierung. Alle sechs: jeweils R4 und R5 **224/224 vollständig**, 1.120/1.120 geöffnete Codes. Zieländerung ist das tatsächliche R5-Ziel gegenüber R4 am selben tatsächlich erreichten Spielzustand pro gewertetem Dart. P50/P95 in Wertungssekunden.

| Stufe/Schwierigkeit | Ø s | P50 s | P95 s | Geänderte Ziele / Darts | Busts R4 → R5 |
|---|---:|---:|---:|---:|---:|
| 7 easy | 156.8 → 151.9 | 144 → 144 | 226 → 218 | 684/3500 (19.5 %) | 48 → 62 |
| 8 easy | 143.2 → 133.1 | 144 → 136 | 196 → 196 | 679/3082 (22.0 %) | 18 → 33 |
| 9 easy | 131.6 → 119.0 | 136 → 114 | 166 → 158 | 725/2765 (26.2 %) | 9 → 20 |
| 10 easy | 128.4 → 113.5 | 136 → 114 | 166 → 144 | 823/2639 (31.2 %) | 5 → 19 |
| 11 easy | 122.4 → 105.9 | 114 → 106 | 144 → 144 | 922/2464 (37.4 %) | 2 → 8 |
| 11 medium | 159.9 → 152.7 | 144 → 144 | 204 → 204 | 371/3531 (10.5 %) | 1 → 0 |

Die höhere Zahl natürlicher Busts auf Leicht (z. B. Stufe 11: 2 → 8, Stufe 10: 5 → 19) ist der transparente Trade-off für gelegentlich direktere Ziele. Nie wurde absichtlich über die Restzahl gezielt. Vollständigkeit blieb in diesen Stichproben gleich, Mittel und meist auch P95 wurden kürzer; einzelne Ausreißer können trotzdem länger dauern. Dieser Gewinn ist kein Versprechen für jeden einzelnen Spieler oder Seed.

## Laufzeit und Cache

- Streuverteilungen pro Level aus deterministischen 8.192 Stichproben je fünf Rotationsgrundzielen, exakt dieselbe physische Geometrie wie Live-Sampler, keine Live-RNG-Nutzung durch Planer. Maximal 11 Level-Caches, zusätzlich LRU maximal 12 Sequenz-/Leveltabellen; Werte/Entscheidungen in kompakten TypedArrays. Keine gespeicherte Spielerhistorie.
- Rohplan, unabhängiger Holdout: p95 pro neuem Codesatz 25,36 ms (R4-Verteilungen in Paardurchlauf bereits warm), max. 86,91 ms; warm p95 0,0014 ms. Finale Produktionspaarung über alle 33: p95 6,03 ms, maximal 105,01 ms, warm p95 0,0009 ms. Nur die sechs aktivierten Zellen (instrumentierte Wiederholung): neue Sequenz p95 12,98 ms, warm p95 0,0029 ms.
- Separat wirklich kalte Erstinitialisierung (sechs frische Node-Prozesse, jeweils auch kalte R4-Verteilung): 87,5–153,7 ms, empirisches P95 bei n=6 daher 153,7 ms; 1.000 nachfolgende Abfragen pro Prozess P95 0,0033–0,0063 ms. Einmalige Initialisierung unter gleichzeitiger Rechnerlast; keine Behauptung, dass kalte Erstinitialisierung unter 100 ms bleibt. Keine Bot-Wertungszeit davon abhängig.

## Reproduktion und tatsächliche Eingabewege

```powershell
node scripts/simulate-vault-cracker-bot-r5.mjs
node scripts/simulate-vault-cracker-bot-r5.mjs --holdout
node scripts/simulate-vault-cracker-bot-r5.mjs --production
node scripts/simulate-vault-cracker-bot-r5.mjs --production --detail
node --test tests/runtime/vault-cracker-bot-sequence.test.js tests/domain/vault-cracker-bot-clock.test.js tests/domain/vault-cracker-rules.test.js tests/runtime/vault-cracker-live.test.js tests/runtime/vault-cracker-presentation.test.js
node --test e2e/vault-bot-clock.node.mjs
```

Der mittlere Codebestand und zukünftige sichtbare Ziele beeinflussen nachweislich die reale Wahl: bei Stufe 7, Rest 21 und zwei Darts ändert die öffentliche Restfolge [42,21,24,25,26] gegenüber [42,61,60,59,58] das Ziel T7 → S7. Die 11 Level/alle zulässigen Teilstände, sichere Ziele, ungültige Kontexte, Grenzwerte, RNG-Verbrauch und LRU sind automatisiert geprüft. Battle und homogener Bot-Coop verwenden den Sequenzplan; gemischter Coop und unterschiedliche Bot-Level bleiben R4.

Tatsächlicher lokaler Vault-Mount mit 1024×600, Browserfixture und kontrollierter monotoner Uhr (keine echte Hardware). Level 11, identische sichtbare Codes: mixed Coop wählte R4 S3, geworfene Punkte [3,18,0], ein Code; Battle wählte R5 T7, Punkte [21,22,24], drei Codes. Schnell/realistisch ergaben innerhalb beider Modi identische Scores und 30 Sekunden Bot-Wertungszeit, unterschiedliche reale Darstellungslaufdauer. Der nachfolgende Mensch wurde exakt 250 ms gewertet. Produktspezifische Board-Controller-Tests erhalten die frische Leerbestätigung, Pause, Timeout, Freeze und physische Darts-Zuordnung. Kein neuer physischer Board-Durchlauf, kein echter menschlicher Test.

Lokale QA-Belege: `test-results/vault-bot-r5-safe-tune.jsonl`, `vault-bot-r5-safe-holdout.jsonl`, `vault-bot-r5-production.jsonl`, `vault-bot-r5-production-detail.jsonl`; tatsächlicher Browser-Mount `test-results/vault-bot-clock-r5/evidence.json` und 1024-Screenshots. Ignorierte QA-Artefakte, kein externer Upload.
