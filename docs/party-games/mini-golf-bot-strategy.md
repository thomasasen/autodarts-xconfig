# Mini Golf: Bot-Zielstrategie

Die Bot-Stufe 1–11 steuert weiterhin die vorhandene Streuung auf dem Dartboard; simulierte Treffer werden nicht nachträglich korrigiert. Der Bot entscheidet jetzt zusätzlich abhängig von seiner eigenen Zielgenauigkeit. Beispiel: Ein breiter innerer Single kann bei einem kurzen Putt häufiger einlochen als das ideale, aber schmale Outer Bull. Zielhilfe des Menschen, tatsächliche Spielrichtung, Physik, Regeln, neun Schläge pro Bahn und drei Darts pro Aufnahme bleiben unverändert.

## Entscheidung (R4-Grundstrategie)

- Aus der vorhandenen Gauß-Streuung werden pro Bot-Stufe und Ringmodell 384 deterministische, geschichtete Stichproben je zulässigem Ziel gebildet. Die Ergebnistabelle wird nach Bedarf gespeichert (maximal 22 Kombinationen). Sie liest keinen Zufallswert des kommenden echten Bot-Darts.
- Alle legalen Treffer einschließlich MISS, Bulls und Ringvarianten werden an der **tatsächlichen** Ballposition und Bahnorientierung einmal mit der normalen Kollisionsphysik bewertet. Pro Bahnkurs wird die letzte Position gespeichert; bei Ortswechsel wird neu berechnet.
- Die Auswahl bewertet erwartete Restschläge, Einlochen, Wasser/Aus, Wandkontakte, blockierte direkte Annäherungen und noch verfügbare Schläge. Bei einer Sackgasse kann der bestehende Routen-Solver einen Zwischenpunkt vorschlagen; beim letzten Schlag zählt vor allem die tatsächliche Einlochchance.
- Die Fortsetzungskosten sind eine begrenzte Heuristik und keine exakte globale Spieloptimierung. Abpraller können weiterhin hilfreich sein. Auch ein starker Bot darf verfehlen und ein schwacher Bot kann Glück haben; keine Auto-Einlochfunktion.

## Reproduzierbare lokale Prüfung

`node --test --test-concurrency=1 tests/domain/mini-golf-bot-strategy.test.js`

Der unabhängige Test nutzt sechs nicht zur Strategiewahl verwendete Seeds (79, 515, 991, 1091, 1733, 2879), drei ausgewählte Bahnen (Emerald Straight/leicht, Bay Lighthouse/schwer/kompatibel, Neon Orbit/mittel), drei Bot-Stufen und dieselben gaußverteilten Zufallszüge pro Vergleichsaufnahme. Beide Strategien laufen durch denselben Spiel-Reducer. Es sind **54 erste Bahnen je Strategie**, nicht 54 vollständige Mehrspieler-Runden. Ergebnis auf dem Entwicklungsrechner:

| Stufe | Schläge alt → neu | Eingelocht alt → neu | MISS alt → neu | Physisch Aus/Wasser alt → neu |
| --- | ---: | ---: | ---: | ---: |
| 1 | 160 → 160 | 1 → 1 | 106 → 102 | 0 → 1 |
| 6 | 116 → 90 | 15 → 17 | 40 → 15 | 0 → 0 |
| 11 | 82 → 75 | 18 → 18 | 19 → 7 | 0 → 0 |
| Gesamt | 358 → 325 | 34 → 36 | 165 → 124 | 0 → 1 |

Die Gesamtverbesserung beträgt in dieser Stichprobe 9,2 % weniger Schläge und 24,8 % weniger MISS. Die schwere kompatible Bay-Lighthouse-Bahn verbessert sich bei Stufe 6 in der Schlagzahl nicht (44/44; 5/5 eingelocht); bei Stufe 1 tritt ein zusätzlicher Wasser-/Aus-Treffer auf. Das sind keine garantierten Erfolgsquoten. Der getrennte Putt-Gegenversuch nutzt einen tatsächlich erreichbaren Ballpunkt und unabhängige 2.000 Zufallswürfe je Strategie und Stufe; die neue Zielfläche verbessert die Einlochchance im Test bei Stufe 6 und 11 jeweils um über 20 Prozentpunkte.

Gemessene Zielwahl-Laufzeiten nach Initialisierung der Tabellen in den vorherigen fokussierten Tests: Median 1,88 ms, P95 5,63 ms, beobachtetes Maximum 11,17 ms (vorher 2,19 / 5,40 / 7,68 ms). Das ist keine Worst-Case-Garantie für beliebige Bahnen oder Geräte. Der begrenzte bestehende Routen-Solver kann bei Sackgassen länger dauern. Ein Produktions-Tile-Browsertest mit simuliertem Board bestätigte die Bot-Ausführung und Übergabe erst nach einem neuen leeren Board-Snapshot. Ein physisches Dartboard und menschliche Live-Spieler wurden bei dieser Prüfung nicht eingesetzt.

## R5: konservative stochastische Zwei-Dart-Suche

Die bisherige R4-Strategie bleibt die sichere Rückfalloption (`golfBotTargetR4`). Die neue reale Zielwahl `golfBotTarget` erweitert sie um einen begrenzten stochastischen Expectimax-Baum: maximal vier plausible Zielwurzeln, höchstens sechs verschiedene physische Landepunkte als Chance-Knoten (zwei bei langen gekrümmten Begrenzungen), dann die beste zweite Zielwahl auf Basis der bestehenden Trefferwahrscheinlichkeiten und normalen Physik. Die Chance auf Einlochen beim ersten Dart wird höher gewichtet als beim zweiten (1 bzw. 0,8). Der Baum liest niemals die kommenden Zufallswürfe; er betrachtet nur die bestehende Verteilung. Keine Runden-, Punkte-, Physik- oder Streuungsänderung. Der Baum speichert pro aktueller Ballposition höchstens sechs Folgezustände; die 22 bestehenden Wahrscheinlichkeitsmodelle werden weiterverwendet.

Eine Änderung ist nur zugelassen, wenn die direkte Wasser-/Aus-Wahrscheinlichkeit nicht steigt und die **Untergrenze** des berechneten Zwei-Dart-Nutzens die **Obergrenze** der R4-Entscheidung um mehr als 0,025 schlägt. Nicht untersuchte Zweige zählen bei der Untergrenze null und bei der Obergrenze als maximal erfolgreich. Diese Grenzen gelten innerhalb des diskretisierten Streuungsmodells, nicht als Garantie für reale Treffer. Beim letzten Schlag, weit vom Loch (>460 Spielfeldeinheiten), bei einer gefundenen Ausweichroute und bei einer bereits sehr hohen Einlochchance bleibt R4 aktiv. Auch ohne einen Wechsel der Zielwahl kann die Suche Rechenzeit verbrauchen.

Eine zuerst erprobte ungesicherte Heuristik wurde **verworfen**, weil sie zwar weniger MISS/Aus, aber mehr Schläge und weniger eingelochte Bahnen als R4 erzeugte (132 Testbahnen pro Variante: 756→777 Schläge, 98→96 eingelocht). Die konservative Variante wurde danach mit neuen Seeds geprüft.

### R5-Ergebnis gegen R4: alle elf Stufen

Vier neue gehaltene Seeds 181, 727, 1297, 3407 je ausgewählter einfacher, schwerer kompatibler und mittlerer Pinball-Bahn; zusätzlich die gekrümmte Dogleg-Bahn mit Seed 5197 je Level. 13 erste Bahnen pro Level und Strategie = **143/143**. Identische Wurfzufallsfolgen für den Vergleich; die Strategie sieht die künftigen Zufallszahlen nicht. Prüftest: `node --test --test-concurrency=1 --test-name-pattern "bounded stochastic" tests/domain/mini-golf-bot-strategy.test.js`.

| Stufe | Schläge R4 → R5 | Eingelocht R4 → R5 | MISS R4 → R5 | Wasser/Aus R4 → R5 | Von R4 abweichende R5-Ziele |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 117 → 117 | 0 → 0 | 70 → 70 | 0 → 0 | 0 |
| 2 | 113 → 113 | 2 → 2 | 34 → 34 | 1 → 1 | 0 |
| 3 | 101 → 101 | 10 → 10 | 9 → 9 | 1 → 1 | 0 |
| 4 | 85 → 84 | 10 → 10 | 4 → 4 | 1 → 1 | 1 |
| 5 | 80 → 79 | 11 → 12 | 4 → 4 | 0 → 0 | 4 |
| 6 | 68 → 68 | 12 → 12 | 4 → 4 | 0 → 0 | 0 |
| 7 | 70 → 68 | 12 → 13 | 4 → 4 | 0 → 0 | 1 |
| 8 | 62 → 62 | 12 → 12 | 7 → 7 | 0 → 0 | 1 |
| 9 | 57 → 56 | 13 → 13 | 3 → 3 | 0 → 0 | 1 |
| 10 | 54 → 54 | 13 → 13 | 3 → 3 | 0 → 0 | 0 |
| 11 | 52 → 50 | 13 → 13 | 2 → 2 | 0 → 0 | 4 |
| Gesamt | 859 → 852 | 108 → 110 | 144 → 144 | 3 → 3 | 12 |

Die Verbesserung ist bewusst selektiv: 12 von 852 tatsächlichen R5-Zielentscheidungen (1,4 %) änderten sich. Sie brachte sieben Schläge weniger und zwei zusätzlich eingelochte Bahnen bei gleicher MISS-/Aus-Zahl. Einzelne Bahnergebnisse können schlechter werden (Neon Orbit bei Stufe 5: 28→29 Schläge; Bay Lighthouse bei derselben Stufe: 34→32 und zwei→drei erfolgreiche Bahnen). Es gibt keine Garantie für jede Zufallsfolge. Die mittlere Zahl der Schläge pro Bahn über die drei bot-stärkenbezogenen Gruppen 1–3/4–8/9–11 fällt klar: 8,49 → 5,55 → 4,10. Eingelochte Bahnen steigen im gleichen Gruppenvergleich; einzelne Nachbarstufen dürfen statistisch umkehren (z. B. R4 Stufe 6/7; bei R5 liegen beide bei 68 Schlägen). Die Metriken sind keine Aussage zur Schwierigkeit vollständiger Mehrspieler-Partien.

### Rechenzeit und Entry-Test

Messung im gepaarten gehaltenen Bahntest (ms): R4 Median 4,49 / P95 16,53 / max 116,86; R5 Median 6,47 / P95 43,90 / max 138,66. Die höchsten Einzelwerte treten nicht notwendigerweise am selben Ballpunkt auf; die Differenz der Maxima ist daher kein gepaarter inkrementeller Messwert. Der vorhandene Ausweichsolver kann weiterhin Spitzen verursachen. Separater kalter/warmer Test am gleichen Nah-Loch-Punkt über 22 Level-/Boardkombinationen: Median 25,83 / P95 39,49 / max 83,94 ms kalt; wiederholter identischer Zustand Median 0,56 / P95 1,91 / max 3,83 ms, deterministische Zielwahl. Das ist keine Worst-Case-Latenzgarantie.

Der vorhandene Produktions-Tile-Test auf 1024×600 mit simuliertem Board bestätigte die tatsächliche Bot-Ausführung und dass die Übergabe an den menschlichen Spieler erst nach einem **neuen** leeren Board-Snapshot stattfindet. Human-Zielhilfe und Board-Erkennungslogik sind unverändert; die echten Wurfverteilungen blieben unverändert. Kein Test mit physischem Board oder realen Menschen.
Die anschliessende Freigabe-Nachpruefung optimiert ausschliesslich die bereits angenommene R5-Suche durch exakte Cache-Wiederverwendung und konservative mathematische Abkuerzung. [Gepaarter identischer Ziel-/Spielverlauf und aktuelle Performance-Messung](arcade-r5-performance-remediation.md).
