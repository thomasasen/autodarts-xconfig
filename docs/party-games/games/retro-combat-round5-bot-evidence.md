# Retro Combat – Runde 5: stochastischer Bot-Suchbaum

## Methode und Grenzen

Die bisherige R4-V2-Zielwahl ist weiterhin als `chooseRetroCombatBotTargetR4` verfügbar und bleibt der sichere Fallback. Tatsächlicher Dart, Spielpunkte, HP, Combo, Traits, Kampfdruck, drei Darts, Classic/Fair-Rundenlogik und elf kalibrierte Wurfstreuungsprofile unverändert. Keine Live-RNG- oder gegnerische Zukunftsdaten für die Suche.

R5-Kandidat (`chooseRetroCombatBotTargetR5`) ist ein begrenzter stochastischer Erwartungsbaum mit adaptiver Policy-Rollout-Fortsetzung, kein unbeschränktes MCTS und kein Minimax gegen eine bekannte menschliche Strategie. Er bewertet höchstens drei Startziele (immer inklusive R4), aktuelle effektive Dartverteilung aus R4-Modelltabelle, die exakten erwarteten Soforteffekte in jedem Knoten, maximal drei gewichtete Quantil-Repräsentanten bei Zwischenknoten und alle tatsächlich wertenden Zielsegmente/Ringausgänge plus aggregierten Nichttreffer im letzten Dart. Jeder hypothetische Ast bewertet seine tatsächlich verbleibende Combo/HP/Streak/Fähigkeiten neu; vorzeitiges tatsächliches Classic-K.O. beendet den Ast. Im Fair berücksichtigt eine separate hypothetische Dreierantwort mit drei stratifizierten Modellpfaden ausschließlich gemeinsame Paarstartinformationen, bekanntes Gegnerprofil (Mensch: neutrale Modellstufe5, kein behauptetes persönliches Können), dieselben Ziele und Kampfdruck. Keine Nutzung der tatsächlich vorläufigen Fremd-HP, kein Blick in die nächsten realen Darts oder nächste zufällige Zielgenerierung. Für Classic wird keine unbekannte Gegnerzielgruppe simuliert.

Feste Suchgrenzen: 3 Startaktionen, 3 Zwischenäste, höchstens 3 verbleibende Darts, 3 gegnerische Modellpfade à 3 Darts wenn Fair und eine HP-Seite ≤55; exakter letzter Dart. Der R4-Kandidat wird nur bei modelliertem Mehrwert >1,0 ersetzt. Geräteschutz: deterministische Arbeitsgrenzen statt zeitabhängiger Entscheidung; pro State-Objekt Cache, keine wachsende Ergebnis- oder Zufallsstream-Historie. Die 33 festen Profilverteilungen werden nur bei Bedarf aufgebaut und sind für R4/R5 gleich kalibriert.

## Screening und Auswahl

Erster Vergleich, alle 11 Stufen × drei Regelmodi × 8 Seedgruppen × 4 echte Spiele mit wechselnder Policy-Position und wechselndem Starter = 1.056 Spiele, 0 Timeouts. Bei L1 lediglich 2 von 14.112 Zielentscheidungen, L10 0/584, L11 6/569 geändert; zusätzliche Suchlast daher für L1/10/11 nicht gerechtfertigt, diese behalten R4. Mittlere Stufen ändern häufiger, besonders L5–8. Die beobachteten Einzelzellen dieser kleinen Stichprobe bestimmen keine Gewinnerbehauptung.

Screening Laufzeit Dell: 31.022 neue Entscheidungen, p50 0,725 ms, p95 2,609 ms, p99 3,799 ms, erster Kaltstart 48,720 ms einschließlich bedingter Tabelleninitialisierung/JIT; im tatsächlichen Spiel liegen Bot-Zeitabstände bei mindestens 250 ms, die CPU-Spitzen werden dennoch ausdrücklich gemessen. Keine behauptete Board- oder schwächere-Geräte-Latenz.

## Unabhängiger Held-out-Vergleich und Entscheidung

Neuer Seed-Offset 71839, 25 Seedgruppen × vier echte Spiele × drei Modi × elf Stufen = **3.300 Partien**, **0 Timeouts**. Gleiche Spielbedingungen pro Vergleich; unabhängig erzeugte Wurfströme je Spieler, Policy-Position und Starter separat getauscht. Keine aus einem Gewinner abgeleiteten künstlichen Spiegelresultate. R5 (inkl. beschriebenem Extreme-Level-Fallback) gewinnt **1.667/3.300 = 50,52 %**, R4 1.633. Damit kein überzeugender allgemeiner Mehrwert.

| Stufe | R5/R4-Siege (je 300 Spiele) | geänderte R5-Ziele / Entscheidungen | Änderung |
|---|---:|---:|---:|
| 1 | 150/150 | 0/37.674 | 0,00 % |
| 2 | 151/149 | 208/20.140 | 1,03 % |
| 3 | 153/147 | 106/8.381 | 1,26 % |
| 4 | 152/148 | 86/5.196 | 1,66 % |
| 5 | 153/147 | 413/4.120 | 10,02 % |
| 6 | 152/148 | 468/3.470 | 13,49 % |
| 7 | 158/142 | 237/2.955 | 8,02 % |
| 8 | 148/152 | 51/2.275 | 2,24 % |
| 9 | 150/150 | 22/2.113 | 1,04 % |
| 10 | 150/150 | 0/1.896 | 0,00 % |
| 11 | 150/150 | 0/1.733 | 0,00 % |

Gesamt 1.591/89.953 geänderte Entscheidungen = 1,77 %. Easy Classic 553/547, Medium Fair/Taktisch/Traits 560/540, Hard Fair/Taktisch/Traits/Druck 554/546. L1/10/11 exakt R4 in dieser Kandidatenvariante. Laufzeit p50 0,209 ms, p95 2,022 ms, p99 3,491 ms, erster Kaltstart 16,633 ms; größter erster Stufenaufruf 16,792 ms (gemischte Challenger-/Fallback-Entscheidungen; bei Tabelleninitialisierung siehe Screening).

Einzige gezielte unabhängige Gegenprobe der zuvor interessanten zwei Zellen, ohne Retuning: Seed-Offset 103021, **200 Seedgruppen × vier Spiele je Zelle**, je 800 Partien. L3 Easy R5 414/386 (51,75 %), L7 Hard R5 386/414 (48,25 %, umgekehrte Richtung); zusammen genau 50 %. 0 Timeouts. R5 änderte 436/13.789 bzw. 1.246/10.051 Ziele, p95 2,424 ms. Auch die engere Aktivierung ist nicht überzeugend.

**Entscheidung: R4 bleibt unverändert die Produktionsstrategie für alle elf Stufen.** R5 als Benchmark-/Testmodul `retro-combat-bot-r5-experimental.js` physisch getrennt, kein Runtime-Toggle, kein stille CPU-Last; Produktions-Einstieg importiert ausschließlich R4, `chooseRetroCombatBotTarget === chooseRetroCombatBotTargetR4`. Ein gezielter esbuild-In-Memory-Produktionsbundle mit Metafile bestätigt vorhandenen R4-Input, fehlenden R5-Input und fehlenden R5-Funktionsnamen im minifizierten Output. Diese Recherche hat fortschrittlichere Suche gebaut und validiert, aber kein schlechteres oder unnötig teureres Verfahren erzwungen.

## Tatsächliche Stärkeabstufung R4 (beibehalten)

Frische Seedgruppen (Offset 92341) für zehn benachbarte Stufenpaare × Easy Classic/Hard Fair/Taktisch/Traits/Druck × 12 Seedgruppen × vier reale Spiele = **960 Partien**, kein Timeout. Der jeweils höhere Bot gewinnt in jeder Zelle häufiger. Kein Anspruch auf signifikante Unterschiede bei jedem einzelnen oberen Nachbarpaar (48 Spiele/Zelle). Keine Änderung am kalibrierten Scatter.

| höherer gegen niedrigeren Bot | Easy (höher/48) | Hard (höher/48) |
|---|---:|---:|
| 2 gegen 1 | 48 | 40 |
| 3 gegen 2 | 47 | 44 |
| 4 gegen 3 | 44 | 44 |
| 5 gegen 4 | 34 | 36 |
| 6 gegen 5 | 27 | 38 |
| 7 gegen 6 | 30 | 32 |
| 8 gegen 7 | 28 | 36 |
| 9 gegen 8 | 25 | 38 |
| 10 gegen 9 | 26 | 32 |
| 11 gegen 10 | 25 | 32 |

Aktueller R4-Entscheidungsaufwand auf demselben Gerät: 28.587 gemessene Entscheidungen, p50 0,078 ms, p95 0,354 ms, p99 0,612 ms; erster Kaltstart 30,843 ms (JIT/Modelltabelle eingeschlossen). Das zusätzliche R5-Modul hat folglich keine praktische Produktionslast.

## Fair-/Traits-Sicherheit und Abgrenzung

Held-out-Vergleich beinhaltet für jede Stufe sowohl Fair/Taktisch/Traits Medium als auch Fair/Taktisch/Traits/Kampfdruck Hard mit exakt gleichen Regeln und wechselnden Starts. R5-spezifische Tests prüfen gleiche Zielwahl bei manipulierten vorläufigen Fremd-HP und verbotener echter RNG-Nutzung. Da keine Challenger-Policy veröffentlicht bzw. in den Runtime-Entry übernommen wird, ist keine neue vollständige Balance-Simulation aller Fighter nötig: die 38.280 R4-Nachweise mit Fair/Traits/Tempo aus Runde 4 und deren gezielte Ausreißergegenprobe bleiben exakt für den unveränderten R4-Algorithmus gültig. Keine bloße Wiederholung unveränderter Nachweise. Der R5-Challenger kann ausschließlich in separaten, expliziten Research-Simulationen angesprochen werden.

## Reproduzierbarkeit

```powershell
node --test tests/domain/retro-combat-rules.test.js tests/runtime/retro-combat-live.test.js tests/runtime/retro-combat-presentation.test.js tests/runtime/retro-combat-menu.test.js
node_modules\.bin\eslint.cmd src/shared/party-games/retro-combat-bot.js src/shared/party-games/retro-combat-bot-r5-experimental.js tests/domain/retro-combat-rules.test.js scripts/simulate-retro-combat-bot-r5.mjs
$env:NODE_OPTIONS='--max-old-space-size=512'
node scripts/simulate-retro-combat-bot-r5.mjs --pairs=25 --seed-offset=71839 --report=test-results/retro-optimization/retro-r5-heldout.json
node scripts/simulate-retro-combat-bot-r5.mjs --pairs=200 --seed-offset=103021 --cells=3:easy,7:hard --report=test-results/retro-optimization/retro-r5-targeted.json
node scripts/simulate-retro-combat-bot-r5.mjs --suite=progression --policy=production --pairs=12 --seed-offset=92341 --modes=easy,hard --report=test-results/retro-optimization/retro-r5-progression-r4.json
```

28/28 Regeltests einschließlich 33 Legalitäts-/Determinismus-/Fair-Neutralitätsfälle (alle elf Stufen × drei Geometrien), Live-RNG wird in Tests bewusst auf Fehler gesetzt; FINISH, Nichtbot und Pausenzustände korrekt. Gesamte fokussierte Teilmenge abschließend 58/58, scoped ESLint grün. R4-Live-Controller-Ownership/Board-Guard weiter gültig. Keine physische Board-Prüfung, keine echte Mensch-gegen-Bot-Fairnessstudie, kein Netzwerk/Audioabruf, keine Veröffentlichung.
