# Cannon Clash — Nachbau-Doku

- **Typ:** New / Plus, Web-only (Stand der Erfassung)
- **Lokaler Board Manager:** [Verifizierter API-Vertrag und Testprotokoll](../../AUTODARTS-BOARD-API.md)
- **Ab xConfig 3.10.0:** [Native Spielerauswahl (experimentell)](../../AUTODARTS-PLAYER-API.md) und [lokale Bots](../../AUTODARTS-BOT-CONCEPT.md)
- **Version:** 1.0.0 · **Spieler:** 2–8 · **Darts pro Wurf:** 3
- **Screenshots:** `../screenshots/cannon-clash/` (`cover.jpg`,
  `1.jpg`–`4.jpg`), UI-Dialog: `../ui/cannon-clash-detail.png`
- **Medien-URL:** `https://experiences.autodarts.com/public/cannon-clash/3c77aa3fbefed209/media/`

**Historische Prüfbelege aus Optimierungsrunde 1** (aktuelle Lobby siehe Karte 1): [Classic-Lobby](../media/readme/cannon-clash-round1-01-classic-lobby.jpg) · [Taktik-Lobby](../media/readme/cannon-clash-round1-02-tactic-lobby.jpg) · [Fair-Antwort](../media/readme/cannon-clash-round1-03-fair-provisional.jpg) · [Stechen](../media/readme/cannon-clash-round1-05-equalization-tiebreak.jpg) · [Endgültiger Sieger](../media/readme/cannon-clash-round1-07-final-winner.jpg). Die Bilder zeigen die damalige Kandidaten-Simulation mit verkürztem Test-XP-Wert.
<a id="spielererklaerung"></a>

## Spielerklärung (zwei Bildkarten)

Öffne eine Karte in voller Größe. Die unveränderten Regelkarten erklären ausschließlich das lokale xConfig-Spiel anhand echter Spielsimulationen; aktuelle Bewegungsabläufe zeigt die neue Demo. Maßgeblich sind die Regeln der lokalen Umsetzung; die weiter unten zitierte native Autodarts-API dient nur zur Dokumentation und kann abweichen.

<p><a href="../media/help/cannon-clash-r5-01.png"><img src="../media/help/cannon-clash-r5-01.png" width="450" alt="Cannon Clash: In drei Schritten zum Spiel"></a> <a href="../media/help/cannon-clash-round1-02.png"><img src="../media/help/cannon-clash-round1-02.png" width="450" alt="Cannon Clash: Bonus und Fairness"></a></p>

[Karte 1: In drei Schritten zum Spiel](../media/help/cannon-clash-r5-01.png) · [Karte 2: Bonus und Fairness](../media/help/cannon-clash-round1-02.png)

## Aktuelle Spielaufnahme – xConfig 3.16.1

[Gameplay-Demo aller vier Spiele (Full HD, stumm)](../media/arcade-animation-v3.16.1.mp4) · 0:00 Beginn dieses Spiels. Die zerstörte Burg erscheint zuerst; anschließend wird der Sieger mit kurzer, klarer Einblendung und Konfetti sichtbar. Die Simulation nutzt eine kurze Testpartie. Die Wertung und Bedienung bleiben unverändert. Kein physischer Boardtest.

<p><a href="../media/readme/cannon-clash-v3.16.1-winner.jpg"><img src="../media/readme/cannon-clash-v3.16.1-winner.jpg" width="350" alt="Burgschaden und Siegerbanner"></a></p>


<a id="cannon-clash-demo-video-22-sekunden"></a>

## Cannon Clash: historische Gameplay-Vorschau (22 Sekunden)

**Burgen-Duell · 2–8 Spieler · Blau gegen Rot**

Zwei Teams kämpfen um ihre Burgen. Jeder gewertete Dartpunkt zieht dem gegnerischen Team XP ab; ein Fehlwurf verursacht keinen Schaden. Pro Aufnahme hast du bis zu drei Darts. Hohe Treffer lösen besondere Kanoneneffekte aus, die gegnerische Burg verliert sichtbar Mauern und Türme. In Classic gewinnt das Team, das die gegnerischen XP auf 0 senkt; ein exakter Abschluss ist nicht nötig. Die optionale Fair-Regel wartet auf die gleichwertige Gegenaufnahme. Siehe die lokalen Arcade-Optionen unten.

<p>
  <a href="../media/readme/cannon-clash-attack.jpg"><img src="../media/readme/cannon-clash-attack.jpg" width="350" alt="BIG HIT mit T20: 60 Punkte und Burgschaden" title="BIG HIT mit T20: 60 Punkte und Burgschaden"></a>
  <a href="../media/readme/cannon-clash-victory.jpg"><img src="../media/readme/cannon-clash-victory.jpg" width="350" alt="ON FIRE x3: gegnerische Burg bei 0 XP" title="ON FIRE x3: gegnerische Burg bei 0 XP"></a>
</p>

*BIG HIT mit T20: 60 Punkte und Burgschaden · ON FIRE x3: gegnerische Burg bei 0 XP.*

<details>
<summary>▶ Gameplay-Vorschau ansehen (22 s)</summary>

https://github.com/user-attachments/assets/0bbf811c-5c3e-41f0-b0dd-13d2bdef25fc

</details>

[Originalvideo mit Ton ansehen oder herunterladen (22 s)](https://raw.githubusercontent.com/thomasasen/autodarts-xconfig/main/docs/party-games/media/cannon-clash-demo-v3.10.3.mp4)

Screenshots: mit simulierten Würfen, nicht von einem echten Board. Historisches Video: xConfig 3.10.3 mit originalen Spielgeräuschen.

Die lokale Spieler-Konfiguration nutzt dieselben Namen-, Mensch-/Bot-Stufen- und Tempo-Felder wie Vault Cracker und Retro Combat. Die zwei Teams, 2–8 Spielerplätze und die Team-Mischen-Funktion bleiben unverändert.

## Offizielle Beschreibung (API, wörtlich)

> Two castles. Three darts. One explosive battle. Join your team and
> blast the enemy fortress.
>
> Command a blue or red castle overlooking a river canyon. 2–8 players
> are automatically divided into balanced blue and red teams, then
> take turns of three darts. Every dart fires a cannonball at once:
> the higher the dart scores, the bigger the ball, with six ammunition
> classes bringing blazing trails and larger explosions. Both castles
> start with total players × 180 XP. Damage tears away towers and
> battlements until the losing fortress collapses. Supports last-dart
> correction and remote autoscoring boards.

## Regeln (API-Feld `rules`, wörtlich)

> Players are automatically assigned to balanced blue and red teams in
> lobby order; an odd player count gives one side one extra player.
> Both teams start with the total number of players × 180 XP. Blue
> fires first. Teams alternate, rotating through their own players.
> Throw three darts: every dart fires a cannonball straight away and
> its score damages the opposing castle. The ball grows with the score,
> from 1 up to the spectacular 60-point shot. Take out your darts
> before the next player; an early takeout skips the darts not thrown.
> Zero points cause no damage. Reduce enemy XP to zero to win—no exact
> finish is needed.

## Nachbau-Notizen (aus Screenshots)

- **Keine Board-Grafik nötig:** Schaden = Dartwert direkt (Score
  1–60, z. B. 3×60 = „VISIT TOTAL 180"). HUD (`1.jpg`): voxel-3D-
  Burgen über einem Canyon, XP-Balken beider Teams („720 / 720 XP" =
  4 Spieler × 180), Wurf-Werte (60/60/60), „ROYAL DESTRUCTION · 60".
- **Team-System:** Automatische, balancierte Zuweisung in Lobby-Reihen-
  folge (ungerade Spielerzahl: eine Seite +1). Blau beginnt. Teams
  wechseln sich ab und rotieren durch ihre eigenen Spieler.
- **Sofort-Effekt:** Jeder Dart feuert sofort (kein Stapelungs-Wurf).
  Frühes Take-Out lässt die restlichen Darts des Wurfs ausfallen.
- **Gewinn:** Feindliche XP auf 0 senken; exaktes Finish nicht nötig.
  XP wird visuell in Türmen/Befestigungen abgetragen.

## Offen / nicht verifiziert

- Die sechs Munitions-Klassen und ihre Score-Schwellen
  (z. B. 20/40/60er-Treffer, „ROYAL DESTRUCTION").
- Zehn eigenständige lebende Burg-SVG-Stufen: 0–9 %, 10–19 %, …, 90–99 % XP-Verlust; bei 100 % Verlust erscheint die verkohlte Endruine. Die Mauer- und Turmoberkanten nehmen monoton ab; auf noch intakten Turmspitzen wehen kleine Teamflaggen (statisch bei reduzierter Bewegung).

## Soundeffekte (ab xConfig 3.10.2)

Kanonenschuss und ON FIRE verwenden die neuen lokal eingebetteten Effekte, der Sieg den bereitgestellten CC BY 4.0-Ton „Triumphant success“ von mokasza. Sieben Soundimage-Release-Musiktitel von Eric Matyas und vier CC0-Hintergrundmusik-Streams sind separat regelbar; bei Ausfall übernimmt der nächste Titel, zuletzt die bereits eingebettete Originalmusik Forge Circuit. „Credits“ ist direkt in Lobby und Spiel verfügbar. [Audioquellen und Lizenzen](../audio-sources.md).

Die eigenen, lokal eingebetteten Effekte folgen der Flug- und Trefferanimation
(inklusive Trefferstopp), Fehlwürfen, ON FIRE, Burgeinsturz, Spielerwechsel und
Sieg. Lautstärke und Stummschaltung sind in der Lobby und im Spiel verfügbar
und werden browserlokal gespeichert. Ohne Browser-Audiofreigabe läuft das Spiel
weiter; beim Rückgängigmachen oder Verlassen werden ausstehende Sounds gestoppt.

Auch ein Fehlwurf (0) fliegt sichtbar von der aktiven Kanone in den Fluss.
Der Wasserspritzer folgt erst beim Aufschlag; kein XP-Verlust und keine
Explosion am Schloss. T20, T19, T18 und Bullseye haben einen größeren
Ball, eine verstärkte Feuer- und Rauchspur und eine kurze BIG-HIT-Anzeige.
Die native Dartboard-Grafik bleibt nur während der geöffneten Cannon-Clash-Anzeige
ausgeblendet; physische Wertung und Korrekturmöglichkeiten bleiben erhalten.

Beim entscheidenden Treffer brechen die oberen Turm- und Zinnenbereiche
zeitlich versetzt in einzelne Mauerstücke. Staub und kleine Trümmer verdecken
kurz den Übergang zur bestehenden Ruinenstufe. Die Ruine bleibt unverändert
am gleichen Bodenanker stehen; keine gesamte Burg kippt oder verschwindet.
Sieg-Anzeige, Konfetti und Siegesfanfare folgen nach 900 ms. Bei reduzierter
Bewegung erscheint die Ruine sofort, ohne bewegten Zerfall und Staub. Nur die
endgültige Ruinenstufe erhält dunkle verkohlte Mauerflächen, Rußkanten und
kleine statische Glutreste; die Teamfarben bleiben erkennbar. Ausklingender
Rauch endet automatisch und entfällt bei reduzierter Bewegung.

## Lokale Spielerauswahl und Bots

Ab xConfig 3.10.4 verwendet die zusätzliche lokale Kachel das skalierbare
Arcade-Versus-Motiv mit zwei Kanonen und einem integrierten LOKAL-Hinweis.
Öffnung per Maus oder Tastatur und die native Kachel bleiben unverändert.

In der zusätzlichen Cannon-Clash-Kachel können 2–8 Menschen und Bots gewählt, benannt und über Shuffle auf zwei Teams verteilt werden. Pro Spielerplatz gibt es genau eine Auswahl: Mensch oder Bot Stufe 1–11 (20+ bis 120+ PPR). Mensch zeigt das Namensfeld; Bots werfen standardmäßig im realistischen Tempo. Dieselbe Bot-Stufe kann mehrfach gewählt werden. Im Standardmodus werden menschliche Würfe tatsächlich vom lokalen Board gelesen und Bots automatisch lokal gewertet. Eine explizit gewählte Simulation ist separat möglich. Native Spielteilnehmer können in einer eigenen Autodarts-Lobby über **Cannon Clash · Native Spieler übernehmen** importiert und manuell bestätigt werden. Danach die native Lobby verlassen; die lokale Partie startet kein natives Cloud-Match. Falls der experimentelle Import scheitert, die Teilnehmer lokal hinzufügen. Der vollständige Live-Import und gemischte Board-Partien sind noch nicht end-to-end verifiziert.

## Lokale Arcade-Optionen (Optimierungsrunde 1)

- **Classic** bleibt separat: Dartpunkte reduzieren die gegnerischen XP; Blau beginnt, Sofort-KO ohne exaktes Finish. Expert + 180 XP pro Spieler rekonstruiert den bisherigen Startwert. Die API-Zitate oberhalb beschreiben das native Original, nicht die neuen lokalen Optionen.
- **Fair (empfohlen)**: Eine Partie startet auf einer per Spielseed ermittelten Seite; bei unveränderten Teams wechselt der Start beim nächsten Match. Die beide Seiten betreffende Aufnahmerunde wird vollständig abgeschlossen: selbst bei 0 XP hat die Gegenseite noch ihre reguläre Antwortaufnahme. Teamfairness bedeutet gleiche Teamaufnahmen, nicht gleich viele persönliche Würfe bei ungleichen Teamgrößen; Mitglieder des kleineren Teams sind individuell häufiger dran. Frühes Abziehen verzichtet weiterhin ausdrücklich auf verbleibende Darts. Ein bestätigter Takeout schließt die Aufnahme, erst danach wird gewonnen. Bei 0 XP auf beiden Seiten entscheidet ein Stechen aus je bis zu drei Darts, ohne zusätzlichen Burgschaden oder Zielbonus. Bei gleichem Ergebnis tauscht die Startseite, maximal drei Stechrunden; danach unentschieden. Bis zum bestätigten Abziehen bleibt eine Korrektur des gesamten akzeptierten Aufnahmesatzes möglich.
- **Taktik (optional)**: Fair ist Voraussetzung. Ein wechselndes Bonusziel gilt für beide Teams derselben Aufnahmerunde. Ein bestätigtes Dartfeld mit passender Zahl (Single, Double oder Triple, bei Bull auch Outer Bull) erhält +15 XP zusätzlich zum echten Dartwert, je Aufnahme maximal +30. Alternativ normal auf hohe Werte zielen: Bei Bonusziel 7 ergibt T7 +15 = 36 XP, während T20 60 XP erreicht; bei Bonusziel 19 ergibt T19 +15 = 72 XP. Fortgeschrittene dürfen daher ein schwaches Ziel bewusst ignorieren. Nach +30 XP zeigt das HUD „BONUS VOLL“, weitere Treffer zählen nur ihren echten Dartwert. Keine Zusatzeingabe oder erfundene Feldannahme. Die genaue Feldbezeichnung und der aktuelle Bonus sind im HUD sichtbar. Der rohe Dartwert bleibt beim Aufnahmetotal unverändert; die effektiven XP können nicht unter null fallen. Im Taktikmodus braucht die manuelle Korrektur das exakte Feld, beispielsweise D10 oder S20 statt der bloßen 20.
- **Spielzeit**: Kurz (10–15 Min.), Normal (20–30 Min.) und Lang (40–50 Min.) schätzen die gemeinsame XP-Basis anhand des erwarteten menschlichen Average (20/54/90 PPR), Bot-Level und Bot-Tempo. Für die Schätzung werden standardmäßig 35 Sekunden pro menschlicher Aufnahme (inklusive Abziehen; optional 20/35/50/65/90/120 Sekunden anhand beobachteter Aufnahmezeit wählbar), 5/12 Sekunden pro automatischer Bot-Aufnahme, sowie im optionalen Taktikmodus pauschal +8 PPR eingesetzt. Die voraussichtlich stärkere Teamaufnahme bestimmt die benötigte Anzahl. Start-XP für beide Burgen bleiben gleich. Expert erhält die bisherige individuelle XP-Einstellung (Spieleranzahl × XP); lange Partien werden gekennzeichnet. Schätzung, keine Laufzeitgarantie; Außergewöhnliche Pausen und Stechen sind nicht eingerechnet; die gewählte Aufnahmezeit umfasst das Abziehen.
- **Bedienung**: P Pause/Fortsetzen, C letzte verfügbare Demo-Wurfkorrektur, Q sicherer Beenden-Dialog, H Hilfe. Bei echtem Board wird die Pause read-only überwacht; Fortsetzen erfordert einen neuen identischen, unveränderten Board-Snapshot, sonst sicherer Stopp statt falscher Wertung. Lokale Demo-Steuerung ist am Board nicht verfügbar. Der Browser versucht bei Spielstart Vollbild und Display-Wake-Lock; ein System-Standby kann nicht garantiert verhindert werden.

## Lokaler Board-Modus: konkrete Spielintegration

1. Cannon Clash in xConfig aktivieren, die zusätzliche Cannon-Clash-Kachel
   öffnen und Spieler, Spielzeit und Spielabschluss festlegen. Das native Autodarts-Spiel
   bleibt separat verfügbar.
2. Unter der Board-Adresse nur die private IPv4-Adresse (optional mit
   `:3180`) eintragen, dann „Am Dartboard starten“ wählen. Die
   geprüfte IP-Adresse wird ausschließlich im Browser gespeichert und beim
   nächsten Öffnen vorausgefüllt. Bei einem separaten Board-Rechner seine
   LAN-IPv4 verwenden; `localhost` und `127.0.0.1` werden nicht unterstützt. Eine gespeicherte Adresse bedeutet noch keine Verbindung. „Ohne Board ausprobieren“ startet die Simulation, „Probeturnus · 3 Darts“ eine Übung ohne Wertung.
3. Der lokale Client verwendet `GM_xmlhttpRequest` (anonym, feste GET-URL,
   kein Redirect, Timeout 3 s, Poll-Intervall 500 ms). Es kann eine
   Tampermonkey-Domainfreigabe für diese einzelne IP erforderlich sein.
   Im Tampermonkey-Dashboard das Script `autodarts-xconfig` öffnen; unter
   **Settings → XHR Security → User domain whitelist** nur die konkrete
   Board-IP eintragen und speichern, dann die Spielseite neu laden. Diese
   einzelne Freigabe wurde am 28.12.2026 in der installierten Browser-Version
   bestätigt. Niemals alle Domains freigeben oder Browser-Sicherheitsfunktionen
   deaktivieren. Siehe auch [Board-API-Zugriff](../../AUTODARTS-BOARD-API.md#zugriff-aus-dem-installierten-browser-userscript).
4. Erst starten, wenn der erste gültige Snapshot ein leeres Board zeigt
   (max. 60 s). Danach löst jeder neue physisch erkannte Dart eine Wertung
   aus. Nach bestätigtem Abziehen wechselt der Spieler. Demo-Eingaben (Darts,
   Next und Rückgängig) sind im Board-Modus gesperrt.
5. „Beenden“ stoppt das Polling. Bei Verbindungsausfall, unbekanntem Status,
   nicht sicher synchronisierbarer Wurfkorrektur oder nicht eindeutigem Abziehen stoppt der Modus; er rät
   keine Werte und fällt nicht auf simulierte Würfe zurück. Neustart der
   Partie ist notwendig; Im Fair-/Taktikmodus sind exakte Korrekturen bei unverändertem Aufnahmekontext unterstützt; Legacy-Classic hält im Zweifel weiterhin sicher an. Die neuen lokalen Board-Pfade sind mit synthetischen Snapshots getestet, der physische Board-Test steht aus.

Implementierung: [board-adapter.js](../../../src/features/cannon-clash/live/board-adapter.js)
und [index.js](../../../src/features/cannon-clash/index.js). Der native,
read-only Cloud-Match-Spiegel ist getrennt in `live/api-client.js` und
`live/live-adapter.js`; er ist für den lokalen Board-Modus nicht nötig.

### Spielbezogene Regression

Die realen Sequenzen sind bereits (ohne Anwender-IP/Anmeldedaten) in
[tests/runtime/cannon-clash-board.test.js](../../../tests/runtime/cannon-clash-board.test.js)
und im Lobby-/HUD-Integrationstest
[tests/runtime/cannon-clash.test.js](../../../tests/runtime/cannon-clash.test.js)
hinterlegt.

```bash
node --test tests/runtime/cannon-clash-board.test.js tests/runtime/cannon-clash-live.test.js tests/runtime/cannon-clash.test.js tests/domain/cannon-clash-rules.test.js
```

Erwartung: 34 XP Abzug auf Rot und 36 XP Abzug auf Blau ausgehend von je
360 XP (326 und 324 XP), ein Spielerwechsel nach jedem Takeout, kein
doppelter Treffer bei wiederholtem Poll. 124 fokussierte Tests und ESLint
waren am 28.12.2026 grün.

Nach dem Board-Manager-Update am 28.12.2026 wurde die aktuelle flache API am realen Board zusätzlich bestätigt: S20, S1, S4 (25 Punkte) und bestätigter Takeout. Der Pfad vom aktualisierten API-Snapshot zum lokalen Spielcontroller ist regressionstestet; die Verbindung der installierten Browser-Erweiterung wurde nach der gezielten IP-Freigabe bestätigt. Vollständige gemischte Mensch-Bot-Partien müssen noch am Board ausprobiert werden.

Im beendeten Spiel brennen drei kleine Feuerstellen nur auf der verkohlten
Verliererburg; bei reduzierter Bewegung bleiben sie statisch. Die Kanone der
besiegten Seite wird durch passende, am Boden liegende Trümmer ersetzt.
Undo/Neustart stellen die intakte Kanone wieder her; Punktelogik und Siegesaudio
bleiben unverändert.
