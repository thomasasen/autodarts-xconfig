# Autodarts Board Manager - spielübergreifender lokaler API-Vertrag

Stand: 28.12.2026. **Mit einem echten Board verifiziert:** HTTP-Zugriff,
Wurf-Snapshots (drei Darts sowie zwei Darts mit gleichem Segment) und
vollständiges bzw. vorzeitiges Abziehen. Nach dem Update wurde die
Browser-Verbindung mit einzelner Tampermonkey-IP-Freigabe bestätigt.
Eine vollständige gemischte Mensch-Bot-Partie direkt im Browser ist noch
nicht abgenommen; der Modus bleibt daher experimentell.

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

### Gestoppte Wurferkennung

Wenn die lokale Antwort eindeutig `connected: true` und `running: false` meldet, wird in allen drei lokalen Arcade-Spielen ein hervorgehobener Board-Manager-Link angeboten. Er verwendet ausschließlich die vom Nutzer eingetragene validierte private IPv4-Adresse und den offiziellen Home-Pfad `http://<board-ip>:3180/`; keine eingebaute Anwender-IP, keine zusätzlichen Berechtigungen. Der Link öffnet bei einem Klick eine neue Registerkarte. Im Board Manager unter Controls die Erkennung manuell starten und zur Partie zurückkehren. Die lokale Erfassung bleibt nach dem Fehler sicher angehalten, bis eine neue Verbindung ausdrücklich gestartet wird. Kein automatischer Start, kein POST oder anderer Schreibzugriff; bei Netzfehlern, nicht verbundenem Board oder mehrdeutigen Antworten wird keine Start-Aufforderung abgeleitet. Siehe die offizielle [Autodarts Desktop/Board Manager-Anleitung](https://docs.autodarts.com/getting-started/detection/autodarts-desktop/).

### Zugriff aus dem installierten Browser-Userscript

Eine direkte erfolgreiche Antwort auf `http://<board-ip>:3180/api/state`
belegt die LAN-Verbindung des Browsers, aber noch nicht die Berechtigung
eines Userscripts für dessen separaten XHR-Transport. In Chrome/Chromium
wurde am 28.12.2026 der Zugriff mit einer einzelnen Tampermonkey-Freigabe
bestätigt:

1. Die private LAN-IPv4-Adresse des Board-Rechners verwenden, nicht
   `127.0.0.1` bzw. `localhost` eines anderen Browser-Geräts.
2. Tampermonkey-Dashboard öffnen, `autodarts-xconfig` auswählen und die
   Script-Einstellungen (**Settings / Einstellungen**) aufrufen.
3. Unter **XHR Security → User domain whitelist** ausschließlich die
   konkrete private Board-IP hinzufügen, beispielsweise `192.168.1.50`
   (nur die Adresse, kein Protokoll, Port oder Pfad), und speichern.
4. Spielseite vollständig neu laden; die Board-Verbindung mit der
   angegebenen privaten IP erneut starten.

Keine Wildcard und keine globale Freigabe. Der Client verwendet weiterhin
nur den festen anonymen GET auf Port 3180. Die lokale API benötigt keine
Cloud-Zugangsdaten; Browser-Mixed-Content- oder XHR-Sicherheit soll
nicht global abgeschaltet werden.

## 2. Gemeinsame Schnittstelle für eigene Spiele

Die Board-API liefert ausschließlich physische Würfe und Board-Zustände.
Spieler, Teams, Punktestand, Trefferwirkung, Siegbedingungen und Darstellung
verwaltet das jeweilige Spiel. Ein API-Client liefert dafür normalisierte
Wurf- und Aufnahme-Ende-Ereignisse; er kennt keine Spielregeln.

- Für alle eigenen Spiele denselben [gemeinsamen Adapter](../src/shared/party-games/board-adapter.js)
  für Transport, Snapshot-Cursor und Wurfnormalisierung verwenden. Cannon Clash
  verwendet einen kompatiblen Adapter; sein bisheriges Fail-stop-Verhalten
  bleibt unverändert. Für weitere Spiele ist ein begrenzter Reconnect nach
  identischem, akzeptiertem Snapshot optional; Abweichungen bleiben pausiert
  und erzeugen keine abgeleiteten Würfe.
- Der Dart-Callback liefert `onDart(score, entry)`. Das primäre
  numerische Argument ist abwärtskompatibel. Das normalisierte zweite
  Argument enthält `segment`, `score` und den unveränderten Identitätsschlüssel
  `key`. Für feldabhängige Spielregeln sind z. B. S18, D9 und T6 getrennt
  zu behandeln, obwohl alle 18 Punkte ergeben. Erkannte Bull- und Miss-Aliase
  werden eindeutig zu S25, D25 und MISS normalisiert; unbekannte oder
  widersprüchliche Angaben bleiben ungültig. Das Segment nie aus dem
  numerischen Score zurückrechnen.
- Im Userscript nur explizit angegebene private IPv4-Adressen (optional
  Port 3180) akzeptieren. Anonymer GET per GM_xmlhttpRequest, ohne Redirect,
  3 s Transport-Timeout (4 s zusätzlicher Watchdog) und 500 ms Poll-Intervall. Einzelne IP freigeben, niemals alle
  Domains. Die Browser-Verbindung wurde mit der unten beschriebenen
  einzelnen Tampermonkey-IP-Freigabe live bestätigt.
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

### Aktuelle flache Datenform (live nach Update am 28.12.2026)

Die nach Neustart beobachtete Antwort von `GET /api/state` lautet für einen
erkannten S20 strukturell:

```json
{
  "connected": true,
  "event": "throwDetected",
  "running": true,
  "status": "throw",
  "throws": [
    {
      "bed": "singleOuter",
      "bouncer": false,
      "cheated": false,
      "coordsX": -0.01364034077178828,
      "coordsY": 0.7326887964621375,
      "failed": false,
      "method": "Fused",
      "multiplier": 1,
      "points": 20,
      "segmentName": "S20",
      "segmentNumber": 20
    }
  ]
}
```

- Die Wurfdaten sind flach statt verschachtelt. `throws.length` beschreibt
  die Anzahl der erkannten Darts, falls `numThrows` fehlt. Für ein leeres
  Board muss eine leere Liste (oder im älteren Format ein expliziter
  Nullzähler) vorhanden sein; fehlende Wurfdaten sind nicht gleich null.
- `segmentName`, `segmentNumber`, `multiplier` und, soweit mitgeliefert,
  `points` müssen dieselbe physische Wertung ergeben. `coordsX` und
  `coordsY` dienen zusammen mit dem Segment der Identität im kumulativen
  Snapshot. `method` ist Erkennungsmetadatum, kein Spielwert.
- `cheated:true` oder widersprüchliche Punktangaben werden nicht als
  physischer Wurf übernommen. Ein explizit dokumentierter Miss/Bouncer
  bleibt ein gültiger Nullpunkt-Wurf, keine erfundene Feldwertung.
- Status/Ereignisse sind camelCase; die frühere Schreibweise mit Leerzeichen
  bleibt für ältere kompatible Board-Manager zulässig.

| Status | Event | Wurfliste | Bedeutung |
|---|---|---|---|
| `throw` | `started` | [] | Leeres, wurfbereites Board |
| `throw` | `throwDetected` | S20 | 20 Punkte |
| `throw` | `throwDetected` | S20, S1 | Zweiter Wurf: 1 Punkt |
| `takeout` | `throwDetected` | S20, S1, S4 | Dritter Wurf: 4 Punkte, Gesamt 25 |
| `takeoutInProgress` | `takeoutStarted` | S20, S1, S4 | Darts werden entfernt; keine neue Wertung |
| `throw` | `takeoutFinished` | [] | Aufnahme beendet; nächster Spieler |

Die Folge ist am realen Board bestätigt. Der lesende Client benötigt
ausschließlich die Board-LAN-IP und Port 3180; keine Login-Daten,
Cloud-Schnittstelle oder schreibenden Erkennungsbefehle. Wiederholte Polls
dürfen weder neue Dartwerte noch weitere Spielerwechsel auslösen.

### Zusätzlicher spielübergreifender Praxistest (28.12.2026)

Bei einem gemischten lokalen Spiel wurden physisch 12, 5, 0 Punkte erkannt, gefolgt von `takeoutInProgress` / `takeoutStarted` und `throw` / `takeoutFinished` mit leerer Wurfliste. Ein lokaler Bot warf anschließend simuliert 8, 0, 0; die Übergabe an den menschlichen Spieler erfolgte erst nach einem frisch abgefragten leeren Board. Eine vorherige ungültige als manipuliert markierte Meldung wurde nicht gewertet. Im bestätigten Durchlauf wurden 134 anonyme GET-Abfragen ohne Schreibzugriff protokolliert. Das belegt einen realen gemischten Aufnahme-/Übergabedurchlauf, nicht die Vollständigkeit sämtlicher realer Spielvarianten. Weitere synthetische Regressionen prüfen die Fehler- und Zeitpfade.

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
- Die Verbindung der installierten Browser-Oberfläche mit exakter einzelner
  Domainfreigabe ist bestätigt. Noch offen ist eine vollständige gemischte
  Mensch-Bot-Partie am echten Board; der Modus bleibt experimentell.
- Live-Test nur dann wiederholen, wenn API-Vertrag, Board-Version, Client-
  Transport oder ein konkreter relevanter Fehler sich ändert. Die bereits
  erfassten echten Snapshots genügen für die Regression der Wertung.

## 6. Ergänzende gemeinsame Schnittstellen

- [Native Spielerauswahl und Lobby-API](AUTODARTS-PLAYER-API.md) (Cloud, getrennt vom lokalen Board).
- [Lokales Bot-Konzept](AUTODARTS-BOT-CONCEPT.md) (lokal implementiert, kein externer Bot-Dienst).

Spielclients können die private Board-IP lokal im Browser speichern. Die Adresse des Board-Rechners ist nicht zwingend die des Browser-Geräts (localhost). Bei Verbindungsfehlern niemals automatisch auf simulierte Würfe umschalten.


### Kompatibilität zusätzlicher Board-Manager-Formate

Die offizielle [Headless-Anleitung](https://docs.autodarts.com/getting-started/detection/headless-installation/)
beschreibt weiterhin die lokale Board-Webseite auf Port 3180, aber keinen
stabilen öffentlichen Wurf-API-Vertrag. Der Status-only-Eintrag älterer
Community-Integrationen ist deshalb nicht als generelle Aussage für alle
neuen Versionen geeignet. Die [aufgezeichneten Board-Manager-2.1.0-Würfe](https://github.com/Dennis-Otto/homedarts-for-autodarts/blob/main/tests/fixtures/board_manager_2.1.0_frames.jsonl)
und [Fehlwürfe](https://github.com/Dennis-Otto/homedarts-for-autodarts/blob/main/tests/fixtures/board_manager_2.1.0_misses.jsonl)
von HomeDarts zeigen lokale Wurflisten ohne `numThrows`, flache Segmente
(`segmentName`, `segmentNumber`, `multiplier`, `coordsX`, `coordsY`)
sowie camelCase-Status/Ereignisse. Diese dokumentierte Variante wird zusätzlich
zum bisher getesteten verschachtelten Format normalisiert. Der alte
Takeout-Endzustand kann beim ersten Dart einer neuen Aufnahme kurz weiter
gemeldet werden; nur die beobachtete flache Variante mit vollständigen
Wurfdaten wird dann akzeptiert. Ein eindeutig als Miss gemeldeter Bouncer
oder ein ausdrücklich mit Multiplikator 0 ausgewiesenes M-Feld zählt 0,
während unbekannte oder widersprüchliche Daten stoppen.

Die [2.0.2-Aufzeichnung im gestoppten Zustand](https://github.com/Dennis-Otto/homedarts-for-autodarts/blob/main/tests/fixtures/board_manager/2.0.2/state.json)
darf kein Spiel freigeben. Die zusätzlichen Formate sind synthetisch und anhand veröffentlichter
Zustände regressionstestet. Nach Update und Neustart wurde am echten lokalen
Board am 28.12.2026 die neue flache API live bestätigt: S20, S1, S4
(25 Punkte), Takeout mit drei verbleibenden Darts und abschließendem
leeren Board. Diese Sequenz wird einschließlich wiederholter Polls
getestet; der jeweilige Dart und der Spielerwechsel werden genau einmal
verarbeitet. Zusätzliche explizite Punktwerte müssen zum Segment passen;
als unsicher markierte Würfe werden nicht gewertet. Die Verbindung der installierten Browser-Erweiterung wurde nach
gezielter IP-Freigabe bestätigt. Eine vollständige Partie mit Bots bleibt
noch live zu verifizieren.

### Eindeutige Single-Beds für Spiele mit Kraftzonen

Eine reine Segmentbezeichnung `S<n>` identifiziert bei manchen Board-Versionen nur Single, nicht inneres oder äußeres Single-Bed. Die gemeinsame Normalisierung bewahrt ausdrücklich gemeldete Bed-/Ringinformationen für Spiele, die diese unterscheiden; die bestehenden Segment-/Deduplizierungsregeln bleiben unverändert. Fehlt bei einem Spiel mit vier Kraftzonen ein eindeutiges Bed oder widersprechen sich Ringdaten, muss die Wertung sicher stoppen. Ein ausdrücklich zu Rundenbeginn gewählter Drei-Kraftzonen-Kompatibilitätsmodus darf gewöhnliche Single-Treffer verwenden. Fehlwurf, Bulls, Double und Triple bleiben eindeutig. Manuelle Korrekturen bleiben an den aktuell verifizierten Besuch und einen frischen, abgeglichenen Snapshot gebunden; keine Schreibzugriffe.
