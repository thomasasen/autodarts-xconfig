# Vault Cracker – selektive Animationen (isolierter Kandidat)

## Entscheidung
Native Web Animations API über den lokalen Arcade-Motion-Scope. Keine neue Bibliothek, keine zusätzlichen externen Assets. Das Ergebnis, der Code, die Restpunkte und der Abziehhinweis bleiben autoritative Zustände; die Animation blockiert keinen menschlichen Dart. Die bestehende Sperrzeit für die Bot-Koordination nach Öffnen/Überwerfen bleibt exakt 650 ms. Sound-Aufrufe und Regel-/Board-Adapter werden nicht verändert.

- Punkte: kurze, dezente Ziffern- und Dartbestätigung; Trefferkarte sofort lesbar und 720 ms sichtbar, davon überwiegend ohne Bewegung. MISS hat neutrale blaue Rückmeldung statt Erfolgseffekt.
- Schloss offen: grüner Leitungsimpuls, gut sichtbares Drehen und Rückstellen des Rads, kurzes Goldsignal. Die bereits bestehenden CSS-Klammer-/Tür-/Schatzübergänge bleiben bestehen, weil sie tatsächliche Zustandsänderungen darstellen und keinen erzwungenen Layout-Neustart benötigen.
- Überwerfen: roter Leitungs-/Alarmimpuls und unveränderter dauerhafter Abziehhinweis. Zugehörige alte Bewegungen werden abgebrochen, keine magischen Punkte.
- Pause, Rückkehr, neue Runde, Schließen: ausstehende native Bewegungen werden abgebrochen, temporäre Karten entfernt. Reduzierte Bewegung: statische, vollständig lesbare Rückmeldungen. Kein Warten auf Animationsabschluss für Spielregeln.

## Nachweis
`node --test e2e/vault-animation.node.mjs`: 1/1 grün. Dieselbe lokale Spielfläche, Ausgangsquelle `408fe0c` (genau die drei alten Vault-Dateien im Bundle), Kandidat und Kandidat mit reduzierter Bewegung. Acht Darts einschließlich Treffer, geöffnetem Code, Überwerfen, MISS und fünf geöffneten Codes; alle acht vollständigen Zustands-Snapshots identisch, simulierte Wertungszeit 800 ms in allen Varianten. Keine reale Spielzeitmessung. Pause/Fortsetzen, Takeout, neue Runde, Lobby/Dispose geprüft.

Der Test zählt `getBoundingClientRect()` ausschließlich an den drei tatsächlichen Feedback-Knoten `.vc-vault`, `.vc-impact-tag` und `.vc-segments` während derselben Bedienfolge: **36 → 0** (reduziert ebenfalls 0). Dies belegt die Entfernung genau dieser erzwungenen Layout-Neustarts, keine globale FPS- oder Hardware-Beschleunigungsaussage. 29/29 fokussierte Node-Tests Regeln/Uhren/Anzeige und Dateilint/Syntax grün.

Rohdaten/Screenshots lokal: `test-results/arcade-animation-vault/evidence.json`, `before-*`, `after-*`, `reduced-*` (1024×600, zusätzlich Endzustände 1920×1080). Nach Sichtprüfung bleibt der Code groß, Status und Ergebnis vollständig sichtbar; die grüne Öffnung und der rote Überwurf sind eindeutig unterscheidbar. Baseline- und Kandidatenrender wurden nicht identisch zeitlich auf einzelne Bildschirm-Frames synchronisiert; keine Behauptung über visuelle Frame-Parität. Layoutmessungen in realer Browser-UI, allerdings offline mit gemockter Uhr, ohne tatsächliches Dartboard, echte Zuschauer, TV oder Wiedergabe externer Musik.
