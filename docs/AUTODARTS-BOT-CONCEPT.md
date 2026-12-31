# Spielübergreifendes Bot-Konzept

> **Einordnung:** Die folgenden Abschnitte halten das ursprüngliche Konzept vom 28.12.2026 fest. Der unveröffentlichte Runde-4-Kandidat erweitert die spielbezogene Strategie bei unveränderter Wurfstreuung und trennt Vaults Wertungszeit von der Bot-Darstellung. Aktueller Stand und Abnahme: [Runde-4-Jurybericht](party-games/arcade-optimization-jury-round4.md). [Runde-5-Vorausplanung, Stufenprüfung und Jury](party-games/arcade-optimization-jury-round5.md).

Stand: 28.12.2026. Erster lokaler Inkrement implementiert und mit synthetischen Laufzeitdaten geprüft; noch kein Browser-/Board-End-to-End-Test mit Bots.
Ziel: dieselbe Bedienlogik und ähnliche Leistungsabstufung wie die
Autodarts-Bots, ohne den proprietären Algorithmus zu kopieren oder
ein natives Hintergrundmatch zu starten. Nach ersten Tests mit Cannon
Clash auch für andere eigene Spiele nutzbar.

## 1. Native Vorlage (beobachtet) und eigene Kalibrierung

Im nativen X01-Dialog wurden die folgenden elf Stufen und die Modi
"Realistisch"/"Schnell" am 28.12.2026 direkt gesehen. Die Zahlen sind
native Leistungslabels (Punkte pro drei Darts), keine von uns
gemessenen exakten Mittelwerte. Für den eigenen Bot dienen sie zunächst
als Kalibrierungsziele bei unbeschränktem Punktewerfen, nicht als
Zwangssumme pro Aufnahme.

| Level | Natives Label | Eigenes Ziel-PPR | Charakter (Vorschlag) |
|---:|---|---:|---|
| 1 | 20+ | 20 | grobe Streuung, häufig kleine Scores und Miss |
| 2 | 30+ | 30 | Anfänger, verstreute Singles |
| 3 | 40+ | 40 | viele Singles, gelegentliche gute Treffer |
| 4 | 50+ | 50 | stabilere Singles, einzelne Triples |
| 5 | 60+ | 60 | durchschnittlich ungefähr drei S20 |
| 6 | 70+ | 70 | häufiger Triple-/High-Single-Treffer |
| 7 | 80+ | 80 | zuverlässiges Scoring |
| 8 | 90+ | 90 | gute Triple-Quote |
| 9 | 100+ | 100 | sehr gutes Scoring |
| 10 | 110+ | 110 | enge Trefferstreuung |
| 11 | 120+ | 120 | sehr präzise, dennoch keine garantierten Treffer |

Die native exakte Trefferverteilung und deren serverseitige Zeitsteuerung
sind unbekannt. Keine Behauptung identischer Bot-Stärke. Vergleich mit
frei zugänglichen nativen Ergebnissen nur in bewusst gestarteten
regulären Testspielen, falls später tatsächlich erforderlich.

## 2. Simulationsmodell statt Zufalls-Punkteliste

- Ein Bot ist ein lokaler Teilnehmer mit Level, optionaler Geschwindigkeit
  und stabiler ID; mehrere Bots pro Team sind möglich.
- Ein Bot zielt nach einer vom Spiel gelieferten Strategie (Cannon Clash:
  hoher Score, meist T20; andere Spiele z. B. ein benötigtes Segment).
  Für alle Levels dieselbe Regelbasis; Schwierigkeitsgrad bestimmt
  die Genauigkeit, nicht geheime Vorteile.
- Wurf-Sampler erzeugt eine Zielabweichung in Board-Koordinaten
  (tangential/radial, Levelparameter); anschließende Quantisierung
  ergibt tatsächliches Segment, Ring, Score oder Miss. Nachbarfelder
  sind plausible Ergebnisse. Kein gleichverteilter Zufall über Scores
  und kein nachträgliches Anpassen eines bereits geworfenen Darts.
- Als robuste erste Implementierung alternativ empirische, zielbezogene
  Wahrscheinlichkeitsmatrix für Ziel-/Nachbarfelder, andere Felder und Miss.
  Jede Verteilung normalisieren und per reproduzierbarem Zufallsseed testen.
  Ring-/Segmentgeometrie des Repos und vorhandene Segmentfunktionen
  aus `src/shared/dartboard-geometry.js` und `src/domain/x01-rules.js`
  prüfen und nur spielneutrale Teile wiederverwenden.
- Unbeschränkte Scoring-Strategie offline pro Level kalibrieren. Mindestens
  50.000 vollständige Drei-Dart-Aufnahmen je Level mit festem Testseed;
  Zielabweichung im Mittel maximal 3 PPR, strikt ansteigende Mittelwerte,
  natürliche Varianz, realistische Miss- und Triple-Quoten, gültige
  Scores 0-60. Andere Zielstrategien haben andere tatsächliche PPR;
  nicht gewaltsam auf die Tabelle normieren.
- Zufallsgenerator injizierbar für Tests, produktiv zufällig. Kein
  Rubberbanding abhängig vom Ergebnis, keine erzwungenen 180er oder
  gezielten Niederlagen, kein Zurückrollen schlechter Würfe.

## 3. Architektur und Vertrag (Vorschlag)

Getrennte Verantwortlichkeiten, zunächst in einem gemeinsamen
`src/shared/party-games/`-Bereich; konkrete Dateinamen vor Umsetzung
mit bestehender Architektur abgleichen:

| Komponente | Aufgabe |
|---|---|
| player-roster | Lokale/übernommene Spieler, Reihenfolge, Typ und Level |
| bot-profiles | Elf Kalibrierungsprofile und Zeitvorgaben |
| bot-sampler | Ziel -> plausibles physisches Segment; kein Spielzustand |
| game-policy | Spiel liefert erlaubtes Ziel bzw. Prioritäten aus Zustand |
| turn-coordinator | Mensch/Bot exklusiv, Aufnahmen/Zeitgeber, Abbruch |
| board-adapter | Reale Darts und bestätigtes Takeout, keine Bot-Würfe |

Internes Ereignisbeispiel, NICHT ein Board-API-Payload:

```json
{"source":"bot","playerId":"bot-1","visitId":"visit-7","dartIndex":0,
 "target":"T20","segment":"S20","score":20}
```

Für beide Quellen denselben validierten Spieleingang verwenden (z. B.
Segment/Score plus Aufnahme-ID und Dartindex); der Spielreducer bleibt
einzige Wahrheit für Punkte, Treffer und Sieg. Der aktuelle Board-Adapter
liefert nur Score an den Controller; vor weiteren segmentabhängigen
Spielen gezielt ein gemeinsames normalisiertes Wurfereignis extrahieren.
Bot-Würfe nicht in die physische Board-API schreiben oder als Kameradaten
ausgeben. Bot-Aufnahme hat ein eigenes internes Ende, keinen
synthetischen physischen Takeout.

## 4. Spielerwechsel, Animation und Geschwindigkeiten

- "Schnell": Vorschlag 250-500 ms Abstand, aber nicht mehrere
  Würfe in dieselbe sichtbare Animation pressen. Nahtlos nacheinander
  rendern, ggf. auf visuelle Fertigmeldung warten.
- "Realistisch": Vorschlag 1-2,5 s zwischen einzelnen Darts sowie
  1-2 s Aufnahmewechsel; bewusst kleine zufällige Variation. Werte sind
  eigene UX-Vorschläge, nicht gemessene Autodarts-Intervalle.
- Menschlicher Besuch endet bei bestätigtem echten Takeout, Bot startet
  erst bei leerem Board. Während Bot-Besuch keine physischen Treffer
  werten. Bei unerwartetem Dart sicher pausieren/stoppen und ein leeres
  Board verlangen, niemals Treffer dem Bot oder nächsten Spieler zurechnen.
- Maximal drei Darts pro Aufnahme oder früherer vom Spiel bestätigter
  Abschluss. Bei Sieg sofort stoppen; kein vierter Dart. Bei Bot-Miss
  dieselbe Wasserspritzer-/Fehlwurfreaktion wie beim echten Dart.
- Bot-Zeitgeber bei Undo, Neustart, Verlassen, Fehler, Wechsel und
  Spielende vollständig verwerfen; generation/visit token verhindert
  verspätete Events. Kein doppeltes Scoring durch wiederholte Callbacks.
- Im ersten Inkrement keine automatische Korrektur eines unsicheren
  physischen Wurfs. Weitere Bot-Aufnahmen erst nach eindeutigem Zustand.
- Reduced Motion und kleinere Bildschirme unterstützen; Spielgeschwindigkeit
  darf die Wertung nicht beeinflussen.

## 5. Umsetzungsreihenfolge und Tests

1. Gemeinsames Datenmodell, Levelprofile und reinen Sampler implementieren;
   Unit-Tests für Randfälle, alle elf statistischen Ziele, gültige Segmente,
   monotone Mittelwerte, Wiederholbarkeit, verschiedene Zieltypen.
2. Native Auswahl-Import gemäß [Spieler-API](AUTODARTS-PLAYER-API.md)
   unabhängig davon umsetzen; Standalone-Lobby weiterhin nutzbar.
3. Cannon Clash integrieren: Mensch gegen Bot, Mensch+Bot gegen
   gemischtes Team, mehrere Bots, Bot gegen Bot im expliziten Demo-Modus;
   beobachtete physische Board-Fixtures weiterverwenden. Echter
   Board-Modus benötigt mindestens einen menschlichen Teilnehmer.
4. Integrationstests: exakt eine Wertung pro Dart, genau ein Wechsel pro
   bestätigtem menschlichen/Bot-Aufnahmeende, Sieg während Bot-Aufnahme,
   Neustart/Undo/Verlassen während Timer, Verbindungsfehler,
   unerwarteter physischer Dart während Bot-Turn, Responsive/Reduced Motion.
5. Erst nach QA Browser- und Board-End-to-End-Test; keine neuen
   Wurfaufzeichnungen nötig, solange sich der API-Vertrag nicht ändert.
   Keine Cloud-Matches, Bots eindeutig als lokal markieren, keine
   falschen Autodarts-Statistiken.

Akzeptanz: Bedienung vergleichbar mit der nativen Auswahl; realistisch
schwankende, statistisch überprüfbare Leistung; keine Abhängigkeit von
Plus oder X01-Hintergrundmatches. Für neue Spiele genügt eine passende
Zielstrategie und Einbindung des gemeinsamen Koordinators.


## Implementierungsstand

- Spielneutrale Hilfen: [Bot-Engine](../src/shared/party-games/bot-engine.js)
  und [Teilnehmermodell](../src/shared/party-games/player-roster.js).
- Elf feste, vorab kalibrierte Streuungsparameter; Board-Geometrie wird
  gemeinsam genutzt. Der Statistiktest prüft je Level 50.000 vollständige
  Drei-Dart-Aufnahmen mit festem Seed. Alle elf Mittelwerte erfüllen die
  Toleranz von ±3 PPR und steigen streng an.
- Cannon Clash unterstützt zwei bis acht lokale Teilnehmer, Human-/Bot-Teams,
  Levelwahl, Geschwindigkeit und Shuffle. Der Bot wertet nur über den
  lokalen Spielcontroller. Der Board-Manager bleibt rein lesend.
- Gemischter Board-Test mit synthetischen Snapshots: menschliche Aufnahme
  endet per bestätigtem Takeout, der Bot beginnt automatisch; ein
  unerwarteter physischer Dart stoppt die Partie ohne Wertung dieses Darts.
  Tampermonkey-Berechtigung, native Live-Lobby und echtes
  Mensch-Bot-Spiel sind noch separat zu prüfen.
