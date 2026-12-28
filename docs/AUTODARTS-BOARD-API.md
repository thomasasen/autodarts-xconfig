# Autodarts Board Manager - spielübergreifender lokaler API-Vertrag

Stand: 28.12.2026. **Mit einem echten Board verifiziert:** HTTP-Zugriff,
Wurf-Snapshots (drei Darts sowie zwei Darts mit gleichem Segment) und
vollständiges bzw. vorzeitiges Abziehen. Die Browser-/Tampermonkey-Freigabe
und ein vollständiges Spiel direkt im Browser sind noch nicht am echten
Board abgenommen; der Modus ist daher experimentell.

## 1. Verbindung und Voraussetzung

- Autodarts-Server/Board Manager muss auf dem Board-Rechner laufen; die
  Erkennung muss aktiv sein (die lokale API liefert `connected: true`,
  `running: true`). Die Erkennung wird weiterhin im Board Manager gesteuert.
- Der Client benötigt Zugriff im selben vertrauenswürdigen LAN auf TCP-Port
  3180. Die aktuelle Board-Adresse steht im Board Manager/Router. Keine IP,
  Kennwörter, Konten oder Tokens des Anwenders im öffentlichen Repo speichern.
- GET `http://<private-ip>:3180/api/state` liefert JSON. Für diesen lokalen
  Endpunkt wurde weder eine Anmeldung noch ein Bearer-Token benötigt.
  Der lesende lokale Board-Zugriff erfordert weder ein Cloud-Match
  noch ein Plus-Abonnement; native kostenpflichtige Spiele sind davon getrennt.
- Beispiel (die Platzhalter-IP durch die tatsächliche Board-IP ersetzen):

  ```powershell
  $boardIp = "192.168.1.50" # Beispiel, nicht die tatsächliche Anwender-IP
  Invoke-RestMethod "http://${boardIp}:3180/api/state" -TimeoutSec 5
  ```

  ```bash
  curl --fail --max-time 5 http://192.168.1.50:3180/api/state
  ```

  Erwartet bei leerem aktivem Board:

  ```json
  {"connected":true,"running":true,"status":"Throw","event":"Started","numThrows":0}
  ```

  Das Fehlen von `throws` ist bei `numThrows: 0` normal. Die Erkennung muss
  nicht durch den Client gestartet, beendet, neu kalibriert oder zurückgesetzt
  werden. Der Client ruft keine Schreibendpunkte auf.

## 2. Gemeinsame Schnittstelle für eigene Spiele

Die Board-API liefert ausschließlich physische Würfe und Board-Zustände.
Spieler, Teams, Punktestand, Trefferwirkung, Siegbedingungen und Darstellung
verwaltet das jeweilige Spiel. Ein API-Client liefert dafür normalisierte
Wurf- und Aufnahme-Ende-Ereignisse; er kennt keine Spielregeln.

- Für neue Spiele dieselbe Zustandsnormalisierung und dieselben
  Regressionstestdaten wiederverwenden. Der erste konkrete Adapter liegt
  derzeit in [board-adapter.js](../src/features/cannon-clash/live/board-adapter.js).
  Vor einer zweiten Integration den spielneutralen Anteil gezielt in ein
  gemeinsam genutztes Modul extrahieren, statt die Erkennungslogik zu kopieren.
  Das ist eine Architektur-Empfehlung, noch keine erfolgte Extraktion.
- Im Userscript nur explizit angegebene private IPv4-Adressen (optional
  Port 3180) akzeptieren. Anonymer GET per GM_xmlhttpRequest, ohne Redirect,
  3 s Timeout und 500 ms Poll-Intervall. Einzelne IP freigeben, niemals alle
  Domains. Browser- und Tampermonkey-Freigabe noch nicht live bestätigt.
- Erst nach einem gültigen leeren Board starten (max. 60 s). Jeden neuen
  Dart genau einmal ausgeben; Aufnahme-Ende erst nach eindeutig bestätigtem
  Takeout. Keine gleichzeitigen manuellen Demo-Eingaben.
- Bei widersprüchlichem Snapshot, unbekanntem Status, Verbindungsfehler
  oder Korrektur sicher stoppen statt Werte zu erfinden. Polling beim
  Beenden stoppen. Korrektur-Synchronisation ist noch offen.

Beispielintegration: [Cannon Clash](party-games/games/cannon-clash.md).
Der direkte Board-Manager-Zugriff ist von Cloud-Matches und deren
Authentifizierung getrennt.

## 3. Tatsächlicher Datenvertrag

Ein Wurf wird als kumulativer Snapshot geliefert:

```json
{
  "connected": true,
  "running": true,
  "status": "Throw",
  "event": "Throw detected",
  "numThrows": 1,
  "throws": [
    {
      "bouncer": false,
      "coords": {"x": -0.368672100739552, "y": -0.31659362240059824},
      "segment": {"bed": "SingleInner", "multiplier": 1, "name": "S16", "number": 16}
    }
  ]
}
```

- `segment.name` ist das Feld; z. B. S16 = 16, D16 = 32, T20 = 60,
  S25 = 25, D25 = 50. Miss wird als 0 behandelt, wenn ein entsprechendes
  bekanntes Segment vorliegt; unbekannte Namen nicht als Miss interpretieren.
  Beim physischen Test wurden Singles beobachtet, Doubles/Triples/Bull/Miss
  sind bislang nur durch die segmentierte Testdatenabbildung geprüft.
- `throws` ist eine geordnete Liste der Würfe des aktuellen Besuchs und
  wächst mit jeder Erkennung. `numThrows` muss zur Liste passen. Bereiche
  außerhalb des gültigen Vertrags werden nicht gewertet.
- Doppelte HTTP-Snapshots bleiben wirkungslos. Zwei Treffer im selben Feld
  sind **zwei** Würfe, wenn der Snapshot um einen Eintrag wächst. Die
  Positionsdaten gehören zur Identität der bereits akzeptierten Einträge.
- Wenn Liste/Koordinaten nach einer Korrektur unerwartet wechseln, nicht
  stillschweigend neu werten. Bei Abziehen können Einträge verschwinden;
  dabei niemals neue Darts aus einem nicht eindeutigen Snapshot ableiten.

### Tatsächliche Zustandsfolge am Board (12:01–12:04, 28.12.2026)

| Status | Event | numThrows | Gewertete Darts |
|---|---|---:|---|
| Throw | Started | 0 | – |
| Throw | Throw detected | 1 | S16 |
| Throw | Throw detected | 2 | S16, S13 |
| **Takeout** | **Throw detected** | **3** | **S16, S13, S5** |
| Takeout in progress | Takeout started | 3 | unveränderte Liste |
| Throw | Takeout finished | 0 | keine Liste, Aufnahme-Ende |
| Throw | Throw detected | 1 | S18 |
| Throw | Throw detected | 2 | S18, S18 |
| Takeout in progress | Takeout started | 2 | unveränderte Liste |
| Throw | Takeout finished | 0 | keine Liste, Aufnahme-Ende |

**Wichtig:** Bereits mit dem dritten Dart wechselt `status` zu
`Takeout`, während `event` noch `Throw detected` lautet. Der dritte Dart
muss in diesem Snapshot gewertet werden, nicht erst beim Abziehen und
nicht verworfen werden. Erst `Takeout finished` mit leerer Liste bestätigt
das Aufnahme-Ende; das jeweilige Spiel entscheidet, wer als Nächstes wirft. Der vorzeitige Takeout
nach zwei Darts funktioniert ebenfalls (hier 2 × S18 = 36).

## 4. Wiederholbare Regressionen ohne erneutes Werfen

Die zwei live beobachteten Sequenzen sind als technische Fixtures in
[tests/runtime/cannon-clash-board.test.js](../tests/runtime/cannon-clash-board.test.js)
hinterlegt. Sie gelten unabhängig vom Spiel: drei Darts ergeben 34 Punkte,
zwei gleichnamige Darts ergeben 36 Punkte; jeder einzelne Dart wird genau
einmal übernommen. Jedes bestätigte Abziehen beendet genau eine Aufnahme.
Die Wiederholung eines Snapshots darf keine neue Wertung auslösen.
Technische Tests und die getrennten jeweiligen Spielintegrationstests
sollten diese gemeinsamen Akzeptanzbedingungen sichern.

## 5. Grenzen / nächste Abnahme

- Nur lesender Zugriff und die beobachtete lokale API dieser Board-Manager-
  Installation sind bestätigt. Andere Versionen können sich unterscheiden.
  Bei einer Umstellung auf Autodarts Desktop oder neuer Board-Erkennung
  zuerst `/api/state` read-only prüfen; nicht auf das Vorhandensein der
  Dartliste schließen, wenn die API bei laufendem Spiel nur Zähler liefert.
- Kein Zugriff auf Kameras, Board-Konfiguration, Auth-Daten oder Cloud-Tokens
  für eigene lokale Spiele. Keine Portweiterleitung ins Internet.
- Native Cloud- und Plus-Spielmodi sind nicht Teil dieser Verbindung.
- Noch offen: physischer End-to-End-Test durch die installierte
  Userscript-/Browser-Oberfläche mit exakter einzelner Domainfreigabe und
  einem vollständigen Spiel. Der Board-Modus wird daher als experimentell gekennzeichnet.
- Live-Test nur dann wiederholen, wenn API-Vertrag, Board-Version, Client-
  Transport oder ein konkreter relevanter Fehler sich ändert. Die bereits
  erfassten echten Snapshots genügen für die Regression der Wertung.

## 6. Ergänzende gemeinsame Schnittstellen

- [Native Spielerauswahl und Lobby-API](AUTODARTS-PLAYER-API.md) (Cloud, getrennt vom lokalen Board).
- [Lokales Bot-Konzept](AUTODARTS-BOT-CONCEPT.md) (lokal implementiert, kein externer Bot-Dienst).
