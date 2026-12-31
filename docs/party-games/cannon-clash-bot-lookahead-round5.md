# Cannon Clash – Mehr-Aufnahmen-Planung der Bots (R5)

**Stand:** unveröffentlichter lokaler Kandidat. R4 bleibt Basis aller Bots. R5 ist für **Bot-Stufe 2, Classic-Punktewertung, ohne Taktik-Zielbonus** freigegeben, weil nur dafür wiederholbare Vorteile auf Zustandsebene und keine Verschlechterung im gepaarten Partietest nachgewiesen wurden. Andere zehn Stufen, Fair, Taktik und Stechen verbleiben ausdrücklich bei R4. Der experimentelle breitere Ansatz ist nur für Forschung/Modellvergleich im Code enthalten; keine automatische Aktivierung.

## Planung und Sicherheit

Der R4-Bot optimiert die tatsächlich noch verfügbaren Darts einer Aufnahme. R5 bewertet zusätzlich die nächste eigene **Teamaufnahme** (nächster öffentlicher Spieler laut Roster) und die dazwischenliegende gegnerische Aufnahme. Für belegte Classic-Fälle nutzt er die tatsächliche R4-Abschlusswahrscheinlichkeit für kommende Teammitglieder und gegnerische Antworten, basierend auf gültigen Trefferfeldern, exaktem Rest-XP und der unveränderten Streuungsfunktion. Für den menschlichen Gegenspieler wird ausschließlich die vom Nutzer gewählte grobe PPR-Klasse genutzt. Kein verborgenes Matchwissen, keine Vorhersage des tatsächlichen Wurfs, kein Handicap oder absichtliches Verfehlen, kein verändertes Tempo.

Der Forschungszweig modelliert Fair mit gleicher Antwortaufnahme und neutraler Wertung von möglichem Stechen; unbekannte künftige Taktikziele werden über den öffentlichen Zielvorrat gemittelt, niemals aus dem verborgenen Seed gelesen. Nicht validierte Kombinationen bleiben R4. Der produktive R5-Zweig wertet zwei eigene Aufnahmen als endlichen Horizont, diskontiert die künftige Chance leicht (0,92), wechselt nur bei mindestens 3 Prozentpunkten geschätztem Vorteil und belässt die vorhandene Zielwahl ansonsten. Ein ausbleibender Sieg innerhalb des Horizonts bedeutet nicht automatisch eine Niederlage. Keine neue Spielregel.

## Reproduzierbare unabhängige Auswertung

`node scripts/simulate-cannon-clash-bot-lookahead.mjs`

Frischer, getrennter Seed; 1.600 gepaarte Versuche je erster Zielentscheidung; restliche Darts und Antworten in diesem isolierten Vergleich verwenden R4. Die R5-Entscheidung wird mit tatsächlichem Domain-Reducer über zwei eigene Teamaufnahmen ausgewertet. Separat werden vollständige Spiele mit wiederkehrendem R5 gegen R4 geprüft.

| Vergleich (erste Zielwahl, dann R4) | R4 | Produktives R5 |
|---|---:|---:|
| Level 2 Classic, eigene XP 220, gegnerische XP 60, zwei Würfe offen: T20 → Outer Bull | 39,19 % | 42,38 % |
| Level 2 Classic, eigene XP 60, gegnerische XP 30, letzter Wurf: T3 → Outer Bull | 74,63 % | 78,25 % |
| Gemeinsames Szenario, Level 2 gegen festen Level 5, eigene XP 220, gegnerische XP 60, drei Würfe offen | 57,38 % | 60,81 % |

Die Verbesserung ist die empirische Chance auf einen günstigen Ausgang **innerhalb des begrenzten Horizonts** (Sieg = 1, Gleichstand/Stechen = 0,5), keine statische Garantie des Gesamtspiels.

**Vollständige gespiegelte Partien:** 4 Seeds × Classic/Fair × zwei Seiten × 11 Stufen = 176 gepaarte Kandidatenspiele und entsprechende R4-Vergleiche. Beide Strategien erhalten 88/176 gewichtete Siegpunkte. 10 von 1.219 Entscheidungen änderten sich, ausschließlich bei Level 2 Classic. Damit ist eine allgemeine Vollspiel-Überlegenheit nicht nachgewiesen; die vielversprechenden konkreten Zielentscheidungen sind konservativ aktiv. Im breiten Forschungszweig hatte Level 3 trotz einzelner günstiger Zielentscheidungen einen Vollspiel-Sieg weniger (87 statt 88 im Aggregat), deshalb verbleibt diese Stufe bei R4.

## Alle elf Level im gleichen Szenario

Für jedes Level gleiche XP, drei offene Darts, Classic, fixer Gegner Level 5. PPR ist separat über 1.600 volle Aufnahmen bei 1.000 Burg-XP als markenunabhängiger Streuungs-/Stärkenvergleich gerechnet. Keine Behauptung realer Amateur-/Autodarts-Bot-Statistik.

| Level | Horizon-Wert R4 | Horizon-Wert produktiver Kandidat | Mittlere Punkte pro Aufnahme |
|---:|---:|---:|---:|
| 1 | 26,31 % | 26,31 % | 24,58 |
| 2 | 57,38 % | 60,81 % | 36,37 |
| 3 | 79,94 % | 79,94 % | 43,62 |
| 4 | 91,50 % | 91,50 % | 51,50 |
| 5 | 96,75 % | 96,75 % | 59,59 |
| 6 | 98,94 % | 98,94 % | 69,79 |
| 7 | 99,50 % | 99,50 % | 80,13 |
| 8 | 99,75 % | 99,75 % | 90,61 |
| 9 | 99,94 % | 99,94 % | 100,09 |
| 10 | 100 % | 100 % | 110,24 |
| 11 | 100 % | 100 % | 120,68 |

Stärke im gleichen Szenario monoton bis zur Sättigung; durchschnittliche Punkte in der unabhängigen Stichprobe strikt monoton. Die tatsächliche Streuung bleibt unverändert. Kein Level wird zielgenau erzwungen oder absichtlich schwach. Auswahl nur bei situationsabhängigem Vorteil, übrige Würfe R4.

## Leistung und QS

- Neuer, aktivierter Level-2-Classic-Zweig im frischen Node-Prozess: einmalig kalt 175 ms; warme gleiche Entscheidung p95 0,026 ms (100 Wiederholungen); 40 unterschiedliche gültige Rest-XP-/Wurfkontexte p95 17,57 ms, Maximum 25,33 ms. Kalter Start kann die erste Bot-Entscheidung geringfügig verzögern; keine Dauerberechnung pro Frame. Bestehende Bot-Dart-Verzögerungen von mindestens 250 ms bleiben unverändert.
- Gemischter Produktionslauf aller 11 Level: kalte p95 145 ms, warmer p95 0,007 ms, Matchentscheidungen p95 0,0066 ms (größtenteils unverändertes R4, ausdrücklich nicht nur aktive R5-Zeiten). Caches begrenzt, keine externen Abfragen.
- R5/R4-Tests 7/7 und gezielte reale Mount-/Scheduler-Regressionen 4/4 grün. Tatsächlicher Level-2-Bot startet im Menü gegen einen Menschen bei 60 XP; deterministisch nahezu zentrierter Wurf trifft Outer Bull 25 statt bisher T20 60; kein fehlerhafter Sofort-KO. Bestehende Bot-Übergabe, physische Board-Aktivität während Bot-Aufnahme, Fair und Stechen geschützt. Zusätzliche defensive Nicht-Taktik-Gate-Gegenprobe bestanden.
- Scoped ESLint ohne Befund. Keine physische Board-/menschliche Spielprüfung, kein Release, keine ganze Repositoriesuite. Rohberichte lokal: `test-results/cannon-clash-optimization/r5-lookahead-fresh.json` (breiter Forschungszweig) und `r5-lookahead-production.json` (freigegebener enger Kandidat).
