# Arcade-Optimierung Runde 5 – vorausschauende Bot-KI und Bot-Stufen

Stand: 31.12.2026 / unveröffentlichter Kandidat nach R1–R4.
[Abgenommene R4-Basis](arcade-optimization-jury-round4.md). Der Auftrag ist
die mathematisch stärkere Vorausplanung für alle vier Spiele, unabhängig
geprüfte Stufen 1–11 und realistische, faire Spielweise. Keine Veröffentlichung.

## Methoden und Abnahmekriterien

Für rundenbasierte Spiele mit bekannten Regeln und simulierten Wurfverteilungen
sind zustandsabhängige dynamische Planung und stochastische Baumsuche
geeignet. Beispielsweise untersucht [Haugh/Wang, Play Like the Pros?](https://arxiv.org/abs/2011.11031)
die Darts-Strategie als dynamisches Spiel mit gegnerischer Strategie und
individueller Streuung. [Baird, Optimising darts strategy](https://doi.org/10.1080/01605682.2019.1610341)
formuliert 501 als Markov-Entscheidungsprozess. Beide Studien betreffen
klassisches Darts, keine direkte empirische Bestätigung unserer Arcade-Bots.

Eigene Ziele:
- Vault und Cannon: über die aktuelle Aufnahme hinaus planen, mit legalen
  Zuständen und öffentlich bekanntem Score; R4 als sichere Referenz.
- Golf und Retro: begrenzte probabilistische Vorausschau und Rollouts statt
  rein idealer Folgeschläge; vorhandene tatsächliche Reducer/Physik nutzen.
  Keine vollständige globale Optimierung und kein neuronales Training behauptet.
- Alle 11 Stufen unverändert kalibrierte Streuung. Stärkere Stufen sollen
  im Aggregat bessere Resultate erzielen. Einzelne Zufallsverläufe dürfen
  selbstverständlich anders ausfallen.
- A/B-Vergleich gegen genaue R4-Basis mit frischen Seeds, nicht die
  Optimierungsstichprobe als unabhängigen Nachweis verwenden.
- Fairness, keine Kenntnis kommender realer Zufallswürfe, keine Änderung
  physischer Darts, Punktewertung, Board-Übergabe, menschlicher Zeit oder
  Vault-Bot-Wertungszeit. Begrenzte Rechen-/Cache-Kosten. Kein neuer externer Dienst.
- Fiktive unabhängige Jury bewertet tatsächliche Befunde; schwächere Varianten
  verwerfen oder sauber begrenzen, nicht allein wegen modernerer Technik übernehmen.

## Unabhängige Stufenprüfung: gemeinsame Wurfgenauigkeit

`node --test --test-concurrency=1 tests/runtime/arcade-bot-level-calibration-r5.test.js`
nutzt einen separaten Xorshift-Zufallsstrom, unabhängig vom früheren R4-LCG-Test.
Je Stufe 50.000 vollständige Drei-Dart-Aufnahmen mit Referenzziel T20,
insgesamt 1.650.000 Dartwurf-Samples. Zusätzlich 20.000 Würfe pro Level
und je T20/S20/D20/S25/D25 mit Paarung derselben Zufallswerte zwischen
gemeinsamem Standardmodell und Golf-Geometrie (1.100.000 Paarvergleiche,
2.200.000 einzelne Modellwürfe); die Golf-inner/outer Singles werden
zur klassischen Single-Wertung zusammengeführt. Beide Modellresultate
waren exakt identisch für diese fünf Ziele. Kein echtes Dartboard beteiligt.

| Bot | PPR-Ziel | Gemessen PPR | Standardabweichung 3 Darts | T20-Treffer | S20-Treffer | D20-Treffer | Outer Bull | Bullseye |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 |20|20,03|17,09|0,3 %|3,7 %|0,5 %|0,8 %|0,2 %|
| 2 |30|29,99|19,64|1,1 %|10,3 %|1,6 %|2,5 %|0,5 %|
| 3 |40|39,96|23,42|3,9 %|27,9 %|6,0 %|8,4 %|1,9 %|
| 4 |50|49,88|27,85|8,9 %|50,9 %|13,2 %|17,3 %|4,9 %|
| 5 |60|60,08|30,99|14,0 %|66,8 %|19,2 %|24,7 %|7,7 %|
| 6 |70|70,00|33,02|19,1 %|78,2 %|24,5 %|30,4 %|10,9 %|
| 7 |80|80,05|34,61|24,8 %|86,9 %|29,5 %|35,4 %|14,4 %|
| 8 |90|90,33|35,53|30,8 %|93,1 %|35,1 %|40,1 %|18,8 %|
| 9 |100|100,15|35,89|36,9 %|96,9 %|40,5 %|44,6 %|23,9 %|
|10 |110|110,03|35,87|43,7 %|98,8 %|46,0 %|49,2 %|30,3 %|
|11 |120|119,93|35,35|50,8 %|99,7 %|52,2 %|54,9 %|38,2 %|

Alle PPR-Ziele innerhalb ±0,33 Punkte dieser Stichprobe; alle fünf
Zieltrefferraten steigen in dieser Stichprobe. Drei-Dart-Summen schwanken
in allen Stufen (z.B. L1 0–133, L11 22–180); kein erzwungenes Ergebnis.
Beim T20-Referenzziel trifft Stufe 1 in ~49,17 % der Versuche gar nicht
aufs bewertete Board, Stufe 2 ~23,64 %, Stufe 3 ~3,76 % und Stufe 5
~0,01 %. Die sehr schwachen Stufen sind bewusst sehr schwach und nicht
die Voreinstellung für Anfänger. Ein starkes Niveau garantiert keinen
Treffer, auch wenn am T20-Ziel in dieser Stichprobe kein Miss auftrat.
PPR bedeutet Punkte pro Aufnahme bei Referenzziel T20, nicht Lebenspunkte,
Golf-Schläge oder einen exakten Wert für jede Spielstrategie.

Test 1/1 bestanden in 3,60 s, gezieltes ESLint grün; erst nach R5-Finalsource
erneut als Teil des Integrationslaufs und mit den spielbezogenen Vergleichen
bewerten.

## Abnahme
- [x] Unabhängige Kalibrierung aller 11 Referenz-Wurfstufen.
- [x] Cannon: Multi-Visit-Strategie und Spielprogression.
- [x] Vault: Multi-Visit-Strategie mit Zeitwertung und Codes.
- [x] Golf: stochastische Baumsuche und Spielprogression.
- [x] Retro: stochastische Baumsuche und Fighter-/Fair-Progression.
- [x] Integrierte Regression und Juryentscheidung (digital; physische Praxis offen).

## Spielerauswahl: alle elf Stufen tatsächlich auswählbar

Der gemeinsame Spielereditor erklärt PPR nun ausdrücklich als Referenzpunkte
pro drei Darts beim Zielen auf T20, nicht Punkte aus der gewählten Arcade-Partie.
Stufen 1–11, Werte, Namen, Tempo und Auswahlverhalten bleiben unverändert.
3/3 Spielereditor-Tests bestanden. Der reale source-gebündelte lokale
Produktionskachel-Browsertest (synthetische HTML/Mock-Daten, keine externen
Requests) prüfte die Kombination aus vier Spielen, elf Stufen und beiden
Bildschirmgrößen 1024×600/FullHD (88 Auswahlen, 1/1 Test in 10,76 s).
Klarer T20-Hinweis sichtbar, Namen bleiben erhalten, Touch/Keyboard/startfähige
44px-Schaltflächen und Sperre des physischen Boardstarts bei reinen Bots geprüft.
Screenshots: `test-results/arcade-r5-bot-levels/`.
## Mini Golf – konservative stochastische Zweischlag-Vorausschau

[Detailbericht inklusive jeder Stufe](mini-golf-bot-strategy.md#r5-konservative-stochastische-zwei-dart-suche).
Maximal vier Zielwurzeln, bis sechs physische Landepunkte (zwei bei langen
Kurvenbegrenzungen), danach tatsächliche optimale Einlochchance des zweiten
Schlags innerhalb des modellierten Chance-Baums. Kein Lesen von Live-RNG,
keine Änderung an menschlicher Zielhilfe oder Ballphysik. R4-Rückfalloption:
eine neue Entscheidung ist nur zulässig, wenn konservative Untergrenze des
Zweischlag-Nutzens die optimistische R4-Obergrenze um >0,025 schlägt
und die modellierte unmittelbare Wasser-/Aus-Chance nicht steigt.
Letzter Schlag, Stallroute, Entfernung >460 und fast sicherer Putt bleiben R4.

Erste ungesicherte Variante wegen Verschlechterung verworfen. Finaler
separater Vergleich: 143 erste Bahnen pro Strategie, 13 pro Level, vier
repräsentative Bahntypen, identische gepaarte Wurfzufallsfolgen. 859 → 852
Schläge, 108 → 110 eingelocht, Fehlwürfe 144 → 144, Wasser/Aus 3 → 3.
12 von 852 (1,4 %) tatsächlich ausgeführten Zielentscheidungen weichen von R4 ab,
die Verbesserung ist selektiv. Einzelne Bahnen können schlechter werden.

| Level | Schläge R4 → R5 | Eingelocht R5 von 13 |
|---:|---:|---:|
|1|117 → 117|0|
|2|113 → 113|2|
|3|101 → 101|10|
|4|85 → 84|10|
|5|80 → 79|12|
|6|68 → 68|12|
|7|70 → 68|13|
|8|62 → 62|12|
|9|57 → 56|13|
|10|54 → 54|13|
|11|52 → 50|13|

Die Schläge pro Bahn in drei Stärkebändern (1–3 / 4–8 / 9–11)
sinken 8,49 → 5,55 → 4,10. Kleinstichprobe, Level 7/8-Einlochrate
kann sich umkehren; kein künstlicher Eingriff. Vergleichslatenzen in ms:
Median 4,49 → 6,47; P95 16,53 → 43,90; Max 116,86 → 138,66 an nicht
notwendig gleichen Ballpositionen. Separater kalter Test 22 Profile/
Boardmodelle P95 39,49, wiederholt warmer Zustand P95 1,91. Wiederholung des gleichen gehaltenen Bahntests mit ergänzter Stärkeband-Assertion: gleiche Spielergebnisse; unter leichterer Systemlast P95 R4 11,64 / R5 33,78 ms.
7 gezielte Checks bestanden einschließlich tatsächlicher Kachel/Mock-Board
in 1024×600, frische Leerbestätigung weiterhin verpflichtend. Unabhängige Jury **PASS**, Stefan 1,3 / Sandra 1,3. Keine offenen P0–P2-Befunde im vereinbarten digitalen Scope.

## Retro Combat – tatsächliche Stärkenachbarschaft (R4-Referenz)

Frischer gepaarter Simulationslauf über alle zehn benachbarten Stufenpaare,
je 48 Matches in zwei Modi (Easy/Hard), beide Starter-/Spielerzuordnungen,
identische Spielregeln und unabhängige Zufallsströme. 960/960 beendet, kein Timeout.
Ergebnis jeweils Siege der höheren Stufe von 48:

| Stufen | Easy | Hard |
|---|---:|---:|
|1 → 2|48|40|
|2 → 3|47|44|
|3 → 4|44|44|
|4 → 5|34|36|
|5 → 6|27|38|
|6 → 7|30|32|
|7 → 8|28|36|
|8 → 9|25|38|
|9 → 10|26|32|
|10 → 11|25|32|

Alle 20 Stichprobenzellen begünstigen die stärkere Stufe; besonders hohe
Nachbarstufen liegen in Easy nachvollziehbar dicht zusammen. Nicht als
statistisch gesicherter Abstand in jeder einzelnen Zelle interpretieren.
### R5-Vorschlag: wissenschaftlich modernere Technik, aber keine Aktivierung

[Ausführlicher Nachweis](games/retro-combat-round5-bot-evidence.md).

Implementiert und geprüft wurde eine begrenzte stochastische Expectimax-/Rollout-
Strategie mit bis zu drei Wurzeln inklusive R4, drei gewichteten Ergebniszweigen
je Zwischenschritt, exakter Erwartung des letzten Darts und neutralen
Fair-Antwortszenarien aus öffentlichen Spielinformationen. Keine Kenntnis
zukünftiger Würfe oder vorläufiger tatsächlicher Gegnerergebnisse. Erste
Screening-Phase: 1.056 Matches, 0 Timeouts, tatsächliche Zieländerungen vor allem
bei mittleren Stufen. Die empirische Evaluierung berücksichtigte die echten
Reducer-Ergebnisse, nicht nur den eigenen Schätzwert.

Unabhängiger Held-out: 3.300 Spiele, 100 je Stufe/Modus; 1.667 Siege R5 gegen
R4 (50,52 %), 0 Timeouts. Nur 1.591/89.953 (1,77 %) R5-Ziele unterschieden sich.
L1/10/11 R4-Sicherheitsfallback; je Stufe R5-Siege von 300:
150, 151, 153, 152, 153, 152, 158, 148, 150, 150, 150.
Warm P95 R4 0,354 ms vs Challenger 2,022 ms. Kein überzeugender Gesamtvorteil.
Gezielte Bestätigung zweier vorab ausgewählter Grenzfälle mit erneut frischen
200 gepaarten Seedgruppen je Zelle (1.600 Matches), L3 Easy 414/800 (51,75 %),
L7 Hard 386/800 (48,25 %) – zusammen exakt 50 %. Kein Timeout.

**Entscheidung:** R4 bleibt aus Qualitäts- und Performancegründen produktive
Strategie. Neue R5-Suche ausschließlich als reproduzierbarer Forschungs-/Testkandidat
aufbewahren; nicht im Spiel aktivieren. Diese Vorwärtsprüfung ist ein bewusstes
Negativergebnis: modernere Technik allein ist kein Qualitätsnachweis. Die vorhandene
R4-Fighter-/Fairness-Prüfung bleibt gültig. Relevante Einschränkung: die einzelnen
Zellen sind Stichproben, keine Garantie jeder denkbaren Partie.
Der experimental-only Code wird nicht aus dem produktiven Spiel importiert.
Minifizierter, im Speicher erzeugter esbuild-Produktionspfad mit 41 Inputs:
R4 vorhanden, experimentelles Modul und R5-Funktionsname fehlen. Tatsächlich
identische produktive R4-Funktion (Alias), 58/58 Fokuschecks inkl. 28 Regeltests
und gezieltes ESLint. Keine neue massive Fighter-Simulation nach unverändertem
Produktionsalgorithmus nötig; 38.280 R4-Balance-Evidenzen bleiben gültig.
Unabhängige Jury **PASS**, Stefan 1,3 / Sandra 1,3 ausdrücklich für die
nachvollziehbare Qualitätsentscheidung und Stufenprüfung, nicht für behauptete
neue Gameplay-Vorteile. Keine offenen P0–P2-Befunde im digitalen Scope.
## Vault Cracker – über mehrere Aufnahmen und Codes planen

Neue begrenzte Planungsmodelle berücksichtigen alle offen angezeigten Codes,
exakte sofortige Schlosswechsel, verworfene Teilpunkte nach Aufnahmeende,
die verbleibenden Darts und die bereits eingeführte Wertungszeit 8 s/Wurf,
6 s/Abziehen. Erwarteter Fortschritt über eine/zwei Aufnahmen plus
begrenzte Policy-Iteration zur erwarteten restlichen Abschlusszeit. Kein
absichtlich über dem Restcode gewähltes Zielfeld; echte Streuung unverändert.
Nur für persönlichen Battle bzw. homogene reine Bot-Aufnahmen mit gleicher
Stärke wird die Mehrzugstrategie freigegeben; gemischte Coop verbleibt
bei R4 statt die Leistung des anderen Spielers zu erfinden. Wenn die
Restzeit nicht für weitere Darts reicht, wird auch beim R4-Fallback neu
mit der tatsächlich bezahlbaren Dartzahl geplant.

Ungefilterte Varianten wurden wegen Schwankungen nicht global aktiviert.
Tuningsample 3.960 Paare, separates Holdout 7.392 Paare, einzige
zugelassene Kombinationen Easy L7–11 / Medium L11; alle anderen R4.
Abschließend unabhängige dritte Seed-Familie 608135817, 33 Zellen je
14 Codefolgen × 16 Zufallsströme = 7.392 gepaarte vollständige Versuche
je Strategie durch den tatsächlichen Reducer. 20.344 → 20.348 geöffnete
Schlösser, 3.113 → 3.116 vollständig geöffnete Tresore, keine Zelle mit
niedrigerer Codeanzahl oder Öffnungszahl. Vier zusätzliche Codes durch
die tatsächlich bezahlbare letzte Dartzahl, daraus drei volle Öffnungen.
Je aktiver Kombination 224/224 vollständige Cracks für beide Strategien.

| Aktiviert | mittlere Abschlusszeit R4 → R5 (gewertet) | relative Abnahme |
|---|---:|---:|
|Easy 7|156,8 → 151,9 s|3,1 %|
|Easy 8|143,2 → 133,1 s|7,1 %|
|Easy 9|131,6 → 119,0 s|9,6 %|
|Easy 10|128,4 → 113,5 s|11,6 %|
|Easy 11|122,4 → 105,9 s|13,5 %|
|Medium 11|159,9 → 152,7 s|4,5 %|

622 schnellere/121 langsamere/601 gleiche Versuche in den sechs
Aktivierungszellen. Der risikoabwägende Planer kann reguläre Busts häufiger
verursachen (Easy L7 48→62, L8 18→33, L9 9→20, L10 5→19, L11 2→8;
je 224 Spiele), trotz legalem Ziel und unveränderter Streuung; in Medium L11
1→0. Der beobachtete Abschlusszeitgewinn resultiert nicht aus geänderter
Zeitwertung. Kalte erste Sequenzabschätzung P95 6,03 ms inkl. Fallbacks,
max beobachtet 105,01 ms; warm P95 <0,001 ms. Kein Worst-Case-Versprechen.

Alle Stufen bei gleicher Verteilung von Easy/Medium/Hard (je 224,
672 Spiele pro Stufe, 3.360 maximal mögliche Schlösser je Stufe):

| Stufe | Geöffnete Schlösser R4 → R5 | Vollständige Cracks R4 → R5 |
|---:|---:|---:|
|1|55 → 56|0 → 0|
|2|178 → 178|0 → 0|
|3|593 → 594|10 → 11|
|4|1.292 → 1.292|109 → 109|
|5|1.830 → 1.831|214 → 215|
|6|2.186 → 2.187|304 → 305|
|7|2.500 → 2.500|398 → 398|
|8|2.694 → 2.694|451 → 451|
|9|2.829 → 2.829|489 → 489|
|10|3.042 → 3.042|552 → 552|
|11|3.145 → 3.145|586 → 586|

Geöffnete Codes steigen strikt, vollständige Öffnungen nicht fallend.
Schwächste Stufen öffnen innerhalb der strikten fünf Minuten selten oder
gar nicht alle fünf Schlösser; das ist kein künstlicher Verlust, sondern
die sehr geringe Präzision und der hohe Anspruch des Spiels. Mensch im
Coop kann helfen. Keine Aussage über empirische menschliche Winrates.
Unabhängige Jury **PASS**, Julia 1,5 / Markus 1,3; keine pauschale Behauptung,
die neue Strategie sei auf jeder Stufe und Schwierigkeit überlegen.

## Cannon Clash – konservative Mehr-Aufnahmen-Vorausschau

Neue Modellvariante wertet bis zu zwei eigene Aufnahmen und dazwischen
mögliche gegnerische Reaktionen anhand öffentlicher HP, Aufnahmerest,
bekannter Teilnehmerstärke und realer Spielregeln aus. Kein zukünftiger
Spiel-Seed oder tatsächlicher Zufallswurf gelesen. Sichtbar auswählbare
menschliche PPR-Stärke ist lediglich ein grober Proxy. Für gewöhnliche
Punktewertung werden die R4-Wahrscheinlichkeiten für die nächste Aufnahme
direkt verwendet, statt die gegnerische oder nächste Zielwahl zu raten.
Kleine Schätzdifferenzen lassen R4 bestehen.

Die breitere Variante war im vollständigen Vergleich nicht überzeugend.
**Produktiver Gültigkeitsbereich: ausschließlich Bot-Stufe 2 im Classic-Modus
ohne separat auswählbaren Taktik-Bonus.** Alle anderen Stufen, Fair/Stechen
und Classic mit Bonus verbleiben bei R4. Die unabhängige Jury identifizierte
die separat wählbare Kombination Classic+Bonus als nicht durch den Classic-A/B
abgedeckten Randfall; die Aktivierung wurde entsprechend eingeschränkt.

Frische 1.600 gepaarte Seedversuche je geprüfter Spielsituation, bis zwei
eigene Aufnahmen (nur erste Entscheidung R4/R5 verschieden; danach R4).
Bei Level 2 Classic zwei wiederholte Vorteile: 60 Rest-XP und zwei Darts
39,19 → 42,38 % begrenzte Siegchance; gefährdete 30 XP und letzter Dart
74,63 → 78,25 %. Gemeinsamer Zustand gegen festen Level-5-Gegner,
eigene 220 XP, Gegner 60 XP, drei Darts, 57,38 → 60,81 %. Frischer
persistenter R4/R5-Vergleich (vier Seeds × Starter/Policyzuordnungen
und zwei Modi): 176 Paarfälle, beiden Strategien 88 gewichtete Siege.
10/1.219 tatsächliche R5-Entscheidungen weichen von R4 ab, ausschließlich
Level 2. Gleichstand in vollständigen Partien ist kein Nachweis globaler
Überlegenheit; die eng begrenzte Zielentscheidung verbessert wiederholt
bestimmte Zustände, das ist der Grund für die eingeschränkte Aktivierung.

| Stufe | Gemeinsamer Zustand: begrenzte Siegchance | Mittlere Punkte in ferner Situation |
|---:|---:|---:|
|1|26,31 %|24,58|
|2|60,81 %|36,37|
|3|79,94 %|43,62|
|4|91,50 %|51,50|
|5|96,75 %|59,59|
|6|98,94 %|69,79|
|7|99,50 %|80,13|
|8|99,75 %|90,61|
|9|99,94 %|100,09|
|10|100 %|110,24|
|11|100 %|120,68|

Die zweite Kennzahl ist erwarteter Spielschaden/PPR aus tatsächlicher
Normalspiel-Zielstrategie, nicht die T20-Referenzkalibrierung; Abweichung
bei schwachen Stufen plausibel durch Zielwahl. Erste Kennzahl steigt bis
zur Sättigung, keine garantierten realen Siege.
Aktivierter Level 2 in separatem frischem Prozess, beobachtet kalt
175,15 ms inklusive Modellaufbau, gleiche Zustände warm P95 0,026 ms,
40 veränderte gültige Rest-XP-/Dartzustände P95 17,57 ms, max 25,33 ms.
Keine fortlaufende Arbeit pro Renderframe. Einmaliger kalter Start kann
verzögern; keine Worst-Case-Garantie. Keine echte Board- oder Humanpartie.

## Finale unabhängige Jury und technische Integration

- **Vault:** [vollständiger Stufen-, Zeit- und Testnachweis](vault-bot-strategy-r5.md).
  In den sechs aktiven Kombinationen ändern sich tatsächlich 19,5 / 22,0 /
  26,2 / 31,2 / 37,4 % (Easy L7–11) und 10,5 % (Medium L11) der ausgeführten
  Zielwahlen. Kalte Erstinitialisierung auch bei noch nicht vorbereiteter
  R4-Verteilung in sechs frischen Prozessen 87,5–153,7 ms; aktivierte
  Sequenzen bei bereits warmer R4-Verteilung P95 12,98 ms, warm P95 0,0029 ms.
  Einmalige Initialisierung, kein fortwährender Renderaufwand. Tatsächlicher
  1024×600-Mount (1/1 Browser-Test) mit Level 11 und gleicher Codefolge:
  mixed Coop R4 [3,18,0] ein Code, persönlicher Battle R5 [21,22,24] drei
  Codes; je Modus unterschiedliche sichtbare Geschwindigkeit, aber identische
  Treffer und genau 30 Sekunden gewertete Bot-Aufnahme sowie exakt
  menschliche +250 ms. Die konkrete Fixture ist kein allgemeiner Gewinnbeweis.
- **Cannon:** [vollständiger Modell-/Stufennachweis](cannon-clash-bot-lookahead-round5.md).
  Die finale defensiv zusätzliche Schranke Classic ohne Taktik schließt auch
  hypothetische, von den heutigen Domain-Regeln normalerweise ausgeschlossene
  Classic+Taktik-Zustände aus. Der unabhängige Prüfer bestätigt den Fix,
  3/3 gezielte Lookahead- und 2/2 tatsächliche Mount-Rechecks nach Fix grün.
  Vorherige 176 gepaarte Spiele waren Classic ohne Bonus/Fair und bleiben
  als Nachweis gültig; kein neuer breit angelegter Lauf erforderlich.

| Spiel | Unabhängige fiktive Jury | Freigabe |
|---|---|---|
| Vault Cracker | Julia 1,5; Markus 1,3 | PASS – eng validierte Mehrzugplanung |
| Cannon Clash | Julia 1,5; Markus 1,3 | PASS – Classic ohne Bonus, Level 2 |
| Mini Golf | Stefan 1,3; Sandra 1,3 | PASS – konservative Zweischlag-Suche |
| Retro Combat | Stefan 1,3; Sandra 1,3 | PASS – Evidenzentscheidung, R4 bleibt |

Mittel der acht qualitativen Bewertungen 1,35. Die Noten sind
fachliche fiktive Bewertungen des digitalen Arbeitsstands, keine
empirische Spielerzufriedenheit. Kein offener kritischer Befund im
geprüften Scope. Der modernere Algorithmus wird nur übernommen,
wo er sich gegenüber R4 bewährt; es gibt bewusst keine pauschale
„State-of-the-Art“-Behauptung.

**Tier 2** nach AGENTS.md: 318/318 verschiedene ausgewählte integrierte
Node-Checks (100 gemeinsame Stufen-/Spielerwahl-/Turnier/Golf/Retro, 164 Cannon,
54 Vault), zusätzlich 5/5 gezielte Cannon-Rechecks nach defensiver Gate-Korrektur.
3 fokussierte echte source-gebündelte Browserfälle mit ausschließlich
synthetischen Eingaben: gemeinsame Spielerauswahl mit 88 Auswahlprüfungen,
Golf Mock-Board, Vault mixed Coop/Battle/Tempo. Cannon direkter tatsächlicher
Mount-/Scheduler- und Boardfixturetest; Retro produktiver R4 unverändert,
experimenteller Code nachweislich nicht im minifizierten Produktionspfad.
Gesonderte unabhängige Stufen-/Strategie-Simulationen wie oben, keine
Doppelzählung als Node-Fälle. Scoped ESLint, Diff- und Linkprüfung.

Keine Vollsuite, kein SonarQube, kein aktualisiertes Release-Paket oder Tag,
weil kein Release beauftragt. Getesteter Kandidat auf Grundlage v3.15.1
und Runden 1–4; keine Änderung am gemeinsamen Bot-Sampler.

**Offen/Empfehlung:** tatsächliche Tests am Dartboard mit menschlichen Spielern,
Fernseher und unverändertem Sound, reale Anfängerreaktionen auf sehr schwache
Bot-Stufen sowie längere gemischte Multiplayer-Partien. Bereits vorhandenes
[Praxistestprotokoll](arcade-optimization-round2-practice.md) verwenden.
Keine künstlich erhöhten Treffer oder erzwungene Rangfolge; kein Nachteil
für Menschen durch Bot-Tempo. Erst nach Freigabe gesonderter Release-Gate.

Commit-Entwurf: `feat(arcade): validate bot levels and gate stochastic lookahead by evidence`.
