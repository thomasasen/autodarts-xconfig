# Autodarts - native Spielerauswahl und Lobby-API

Stand: 28.12.2026. Spielübergreifende Ergänzung zum
[lokalen Board-API-Vertrag](AUTODARTS-BOARD-API.md).
Die Cloud-Lobby ist eine separate, authentifizierte Schnittstelle. Eigene
Spiele bleiben unabhängig vom Cloud-Match und vom Plus-Spielangebot.

## Evidenz und Grenzen

- **Live im Browser verifiziert:** In der normalen X01-Lobby gibt es eine
  native Spielersuche/-anlage, Spielerreihenfolge, Shuffle, Board-Auswahl,
  Bot-Auswahl mit elf Levels und Geschwindigkeitswahl. Die Testlobby zeigte
  eine Kapazität von sechs Spielern. Sie wurde ohne Spielstart verlassen;
  die Löschung der Lobby wurde in der Oberfläche bestätigt.
- **Bereits dokumentierte API-Pfade** stammen aus dem eigenen
  [Turnierprojekt, API-Capabilities](https://github.com/thomasasen/autodarts_local_tournament/blob/main/docs/autodarts-api-capabilities.md).
  Die dortigen Vertrauensstufen A/B/C unterscheiden produktiv genutzte,
  beobachtete und nur aus Community-Code bekannte Aufrufe.
- **Noch nicht live bestätigt:** vollständige JSON-Antwort der heutigen
  Lobby, exakte Player-Feldnamen, Live-Suche-Endpunkt, Behandlung von
  Gästen, acht Teilnehmern und Remote-Spielern. Es gibt keine bestätigte
  offizielle öffentliche OpenAPI-Spezifikation für die Cloud-Schnittstelle.
  Keine Endpunkte oder Antwortfelder erraten, keine im Browser
  sichtbare Option als Beleg für eine unabhängige Bot-API interpretieren.

## Dokumentierte Cloud-Endpunkte

Basis: https://api.autodarts.com. Authentifizierung über die reguläre,
bereits autorisierte Autodarts-Sitzung (Bearer); kein Export, kein Loggen,
kein Speichern oder Weitergeben von Zugriffstokens.

| Methode und Pfad | Zweck | Nachweis |
|---|---|---|
| GET /gs/v0/lobbies/{lobbyId} | Bestehende Lobby lesen | B |
| POST /gs/v0/lobbies | Native Lobby erstellen | A |
| POST /gs/v0/lobbies/{lobbyId}/players | Native Spieler hinzufügen | A |
| DELETE /gs/v0/lobbies/{lobbyId}/players/by-index/{playerIndex} | Spieler entfernen | C |
| GET /as/v0/friends | Freundesliste | B; nicht als vollständige lokale Spielerliste bestätigt |
| DELETE /gs/v0/lobbies/{lobbyId} | Ungestartete Lobby aufräumen | A |
| POST /gs/v0/lobbies/{lobbyId}/start | Startet ein echtes Cloud-Match | A; NICHT für eigene lokale Spiele verwenden |

Die Lade-/Suchfunktion des nativen Spielerdialogs soll bevorzugt über die
bereits bestehende Oberfläche verwendet werden. Die oben genannten
Schreiboperationen sind als Referenz dokumentiert; der Importadapter
selbst ist read-only und darf sie nicht eigenständig ausführen.
Die native Benutzeraktion kann die Lobby wie gewohnt konfigurieren.

Beobachtete Request-Felder für das Hinzufügen über die bisherige API:

```json
{"name":"Gast","boardId":"<board-id>"}
```

Zusätzlich sind `userId` für Konten und `cpuPPR` für Bots aus
Community-Implementierungen bekannt. Beispiel eines Bot-Profils:
`{"name":"Bot Level 5","cpuPPR":60}`. Das ist ein beobachteter
**Request**, kein bestätigtes Response-Schema und kein separater Bot-Service.

## Vorgeschlagener Importablauf

1. Im eigenen Spiel "Native Spieler übernehmen" auswählen. Benutzer
   öffnet/konfiguriert eine normale, private Lobby in der nativen
   Oberfläche, ohne deren Spiel zu starten. Nutzer benötigt keine
   zusätzliche Anmeldung, falls Autodarts bereits verbunden ist.
2. Nach bestätigter Auswahl liest der Adapter ausschließlich den
   autorisierten Lobby-Stand via GET und validiert die Teilnehmer.
   Die Lobby-ID aus der aktuellen eigenen Lobby verwenden, niemals
   fremde IDs erraten. Nur die bewusst ausgewählten Teilnehmer übernehmen.
3. In das einheitliche **interne** Modell normalisieren; das folgende
   Beispiel ist ausdrücklich kein Autodarts-Rohpayload:

   ```json
   [
     {"id":"local-1","name":"Spieler A","kind":"human","source":"native"},
     {"id":"local-2","name":"Bot Level 5","kind":"bot","source":"native",
      "botLevel":5,"targetPpr":60,"speed":"fast"}
   ]
   ```

   IDs stabil pro lokaler Spielsitzung halten, gleichlautende Namen sind
   erlaubt. Bot-Marker/CPU-Leistung anhand verifizierter Felder erkennen,
   nicht nur am Anzeigenamen. Unbekannte Typen oder ungeklärte Bot-Stufen
   anzeigen und nicht als Mensch oder Bot erraten. Keine E-Mail-Adressen,
   Tokens oder unnötigen Profile übernehmen.
4. Teilnehmer, Reihenfolge, Level und Teams in eigener Vorschau bestätigen.
   Sechs native Plätze sind beobachtet; bei Spielen mit bis zu acht
   Plätzen ggf. zusätzliche lokale Gäste/Bots ausdrücklich anbieten.
   Nicht automatisch die native Start-/Teilnehmergrenze umgehen.
   Native entfernte Spieler nicht als lokal anwesend darstellen; echte
   Remote-Boards sind eine getrennte, noch nicht implementierte Funktion.
5. Native Lobby normal verlassen; keinen X01- oder anderen Cloud-Match
   starten. Eigenes Spiel nutzt lokale Board-Würfe und die interne
   Bot-Engine. Kein Ergebnis an Autodarts-Statistiken senden.

Fallback bei fehlender Anmeldung, Zugriff, unerwartetem Schema oder
anderer UI-Version: verständliche Meldung, manuelle lokale Auswahl.
Keine Demo-Teilnehmer stillschweigend hinzufügen, kein Login-Zwang
für lokale Spiele, keine Abonnementprüfung umgehen.

## Abnahme vor Implementierung/Freigabe

- Mindestens eine autorisierte private Lobby mit Gast, Account-Spieler
  und Bot konfigurieren; read-only JSON strukturell erfassen. Nur
  Feldnamen/Typen und synthetische Fixtures dokumentieren.
- Belegen, dass Import und Reihenfolge, gleiche Namen, Entfernen,
  Shuffle, Bot-Typ, Level und Geschwindigkeitswahl korrekt übertragen
  werden; fehlende oder unklare Daten müssen einen sicheren Fallback ergeben.
- Beim Import keine Matchstarts, Schreibzugriffe des Adapters,
  persistierten X01-Resultate, unberechtigten Profile oder Zugangsdaten.
- Wiederverwendbare Normalisierung außerhalb von Cannon Clash entwickeln.
  Lokale und native Teilnehmerdaten sind vom Wurftransport getrennt.

Die native Bot-Engine ist nicht als eigenständig aufrufbarer Dienst
bestätigt. Für eigene Spiele siehe [Bot-Konzept](AUTODARTS-BOT-CONCEPT.md).


## Implementierungsstand

Ein erster Importadapter liest ausschließlich per GET die eigene aktuelle
Route `https://play.autodarts.com/lobby/<uuid>` mit der vorhandenen
autorisierten Sitzung; keine Schreibendpunkte. Der Button **Cannon Clash ·
Native Spieler übernehmen** ist auf dieser Route sichtbar. Native Spieler
werden zuvor wie gewohnt in X01 gewählt. Jeder importierte Name muss in
einer Vorschau ausdrücklich als lokal anwesender Mensch oder lokaler Bot
bestätigt werden. Ein möglicher `cpuPPR`-Wert ist nur ein Levelvorschlag,
kein Beleg für Bot-Typ oder Antwortschema. Unklare Formate fallen auf die
eigene lokale Teilnehmerauswahl zurück. Native Lobby anschließend normal
verlassen, kein Cloud-Spiel starten; erst dann lokal spielen. Der
Laufzeit-Test deckt nur eine synthetische Antwort ab. Das echte aktuelle
Response-Schema steht noch zur Bestätigung aus.
