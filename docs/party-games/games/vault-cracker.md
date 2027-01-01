# Vault Cracker — Nachbau-Doku

- **Typ:** New / Plus, Web-only (Stand der Erfassung)
- **Version:** 1.0.1 · **Spieler:** 1–8 · **Darts pro Wurf:** 3
- **Screenshots:** `../screenshots/vault-cracker/` (`cover.jpg`,
  `1.jpg`–`5.jpg`), UI-Dialog: `../ui/vault-cracker-detail.png`
- **Medien-URL:** `https://experiences.autodarts.com/public/vault-cracker/b3e41bf1c93385db/media/`

Die gemeinsame [Arcade-Tastenhilfe und sichere Board-Pause](../README.md#einheitliche-bedienung-der-lokalen-arcade-spiele) gilt auch hier. Die Spielregeln und Zeitwertung bleiben unverändert. Beispiel: Code 21 bedeutet genau 21 Punkte, etwa T7 oder D10 + S1; es gibt kein nummeriertes Feld 21. [Historische Vollbild-Steuerung (Optimierungsrunde 1)](../media/readme/vault-cracker-round1-controls.jpg).

<a id="spielererklaerung"></a>

## Spielerklärung (zwei Bildkarten)

Öffne eine Karte in voller Größe. Die unveränderten Regelkarten erklären ausschließlich das lokale xConfig-Spiel anhand echter Spielsimulationen; aktuelle Bewegungsabläufe zeigt die neue Demo. Maßgeblich sind die Regeln der lokalen Umsetzung; die weiter unten zitierte native Autodarts-API dient nur zur Dokumentation und kann abweichen.

<p><a href="../media/help/vault-cracker-round1-01.png"><img src="../media/help/vault-cracker-round1-01.png" width="450" alt="Vault Cracker: Exakten Code treffen"></a> <a href="../media/help/vault-cracker-round1-02.png"><img src="../media/help/vault-cracker-round1-02.png" width="450" alt="Vault Cracker: Schlösser und Sieg"></a></p>

[Karte 1: Exakten Code treffen](../media/help/vault-cracker-round1-01.png) · [Karte 2: Schlösser und Sieg](../media/help/vault-cracker-round1-02.png)

## Aktuelle Spielaufnahme – xConfig 3.16.1

[Gameplay-Demo aller vier Spiele (Full HD, stumm)](../media/arcade-animation-v3.16.1.mp4) · 0:06 Beginn dieses Spiels. Ein Treffer bestätigt Punkte und Restcode, ein exakt geöffnetes Schloss leuchtet grün, Überwerfen rot mit dauerhaftem Abziehhinweis. Die fünf geöffneten Schlösser und der Schatz zeigen das Ergebnis; Punkte, Zeitwertung und Bedienung bleiben unverändert. Kein physischer Boardtest.

<p><a href="../media/readme/vault-cracker-v3.16.1-unlock.jpg"><img src="../media/readme/vault-cracker-v3.16.1-unlock.jpg" width="350" alt="Schloss geöffnet und neuer Restcode"></a> <a href="../media/readme/vault-cracker-v3.16.1-bust.jpg"><img src="../media/readme/vault-cracker-v3.16.1-bust.jpg" width="350" alt="Überworfen – Pfeile abziehen"></a> <a href="../media/readme/vault-cracker-v3.16.1-final.jpg"><img src="../media/readme/vault-cracker-v3.16.1-final.jpg" width="350" alt="Alle fünf Schlösser geöffnet"></a></p>


<a id="vault-cracker-demo-video-32-sekunden"></a>

## Vault Cracker: historische Gameplay-Vorschau v3.11.0 (25 Sekunden)

**Tresor knacken · 1–8 Spieler · Gemeinsam oder gegeneinander**

Fünf Codes, fünf Minuten: Erreiche den angezeigten Restcode mit bis zu drei Darts exakt. Übrige Darts zählen für den nächsten Code. Überwirfst du, endet die Aufnahme und die Teilpunkte des aktuellen Codes verfallen; offene Schlösser bleiben offen. Gemeinsam teilt ihr einen Tresor und eine Uhr; im Battle hat jeder Spieler seinen eigenen Tresor und seine eigene aktive Spielzeit. Der schnellste vollständige Tresor gewinnt, sonst die meisten geöffneten Codes. Steht ein eindeutiger Sieger fest, endet das Battle vorzeitig nach der Dartentnahme.

<p>
  <a href="../media/readme/vault-cracker-code.jpg"><img src="../media/readme/vault-cracker-code.jpg" width="350" alt="Exakt 1 Punkt fehlt zum nächsten Schloss" title="Exakt 1 Punkt fehlt zum nächsten Schloss"></a>
  <a href="../media/readme/vault-cracker-open.jpg"><img src="../media/readme/vault-cracker-open.jpg" width="350" alt="Vorzeitiger Sieger mit 1 von 5 Codes" title="Vorzeitiger Sieger mit 1 von 5 Codes"></a>
</p>

*Exakt 1 Punkt fehlt zum nächsten Schloss · Vorzeitiger Sieger mit 1 von 5 Codes*

<details>
<summary>▶ Gameplay-Vorschau ansehen (25 s)</summary>

https://github.com/user-attachments/assets/b7cc9383-b23b-409c-abee-a2885e3f36e5

</details>

[Originalvideo mit Ton ansehen oder herunterladen (32 s)](https://raw.githubusercontent.com/thomasasen/autodarts-xconfig/main/docs/party-games/media/vault-cracker-demo-v3.11.0.mp4)

Screenshots: mit simulierten Würfen, nicht von einem echten Board. Historisches Video: xConfig 3.11.0 mit dem leisen Originalsoundtrack Code Red. [Musiklizenz und vollständige Quelle (GPL-2.0-only)](../music/code-red/README.md).

## Offizielle Beschreibung (API, wörtlich)

> Five codes. Five minutes. Can you crack the vault before you get caught?
>
> Choose Easy, Medium or Hard before starting. Throw up to 3 darts per
> turn. To break a code, your darts need to add up to the number on
> screen exactly. If your scores add up to more than the code, your turn
> ends.
>
> In Battle mode, the fastest to crack the vault wins, or the most
> codes if nobody gets in.
> In Collab mode, team up to beat the clock and crack the vault together.
>
> Make sure you pull your darts from the board before the next player
> steps up. Get in, get the gold, get out!

## Regeln (API-Feld `rules`, wörtlich)

> 1–8 players, three darts per visit. Five codes lock the vault. A code
> opens when your visit adds up to it exactly, after one, two or three
> darts; after a code opens, the darts you have left count towards the
> next one. Go over the code and your visit ends. Easy 21–65, Medium
> 51–100, Hard 75–151. Collab: one vault, one five-minute clock that
> never stops. Battle: every player an own vault and an own five-minute
> clock that only runs during that player's turn; the fastest crack
> wins, and if nobody cracks it, the most codes.

## Nachbau-Notizen (aus Screenshots)

- **Keine Board-Grafik nötig:** Nur die Dartwerte zählen. HUD
  (`1.jpg`): fünf Code-Karten (z. B. 29/32/30/50/42), Restzeit 5:00,
  Code-Nr. („CODE 1 OF 5"), Dart-1/2/3-Werte, `TOTAL` und `NEED`
  (Restbetrag bis zum Code), Modus/Schwierigkeit („COLLAB · EASY").
- **Zustandsmaschine pro Wurf:** Akkumuliere Dartwerte; exakt auf den
  Code = Code offen, Restdarts zählen sofort zum nächsten Code;
  Überziehen = Wurf endet. Miss (0) ist nicht explizit beschrieben.
- **Modi:** Collab = ein Tresor, eine gemeinsame 5-Minuten-Uhr, läuft
  nie pausiert. Battle = pro Spieler eigener Tresor + eigene Uhr, die
  nur in dessen Wurf läuft; Sieg = schnellster Crack, sonst mehr Codes.

## Offen / nicht verifiziert

- Wie Codes generiert/angeordnet werden (Reihenfolge, Duplikate).
- Ob ein Dart mit 0 Punkten den Wurf beeinflusst.

## Eigene Umsetzung: Waves A–D (Implementierung und lokale Abnahme)

Die folgenden Festlegungen sind **eigene Designentscheidungen**, nicht als originale, verifizierte Autocade-Regeln zu verstehen:

- Fünf unterschiedliche, mit bis zu drei legalen Dartwerten erreichbare Codes innerhalb der gewählten Schwierigkeitsstufe. Battle verwendet für alle dieselbe Reihenfolge, Collab einen gemeinsamen Tresor.
- Ein Miss verbraucht einen Dart ohne Punkte. Nach einem Bust bleibt bereits geöffneter Code bestehen; weitere physische Darts werden erfasst, zählen jedoch nicht. Ein bestätigtes Abziehen beendet den Besuch und setzt nur die unvollständige Summe zurück.
- Bei Bot-Stufe 1–2 zeigt die Lobby einen kontextbezogenen Hinweis: Alle fünf Codes in fünf Minuten sind allein selbst auf Leicht unwahrscheinlich; empfohlen werden je nach Auswahl Leicht, eine höhere Bot-Stufe oder gemeinsames Spiel mit einem stärkeren Mitspieler. Der Hinweis ändert weder Trefferwahrscheinlichkeiten noch Zeitwertung.
- Battle misst die aktive Spielzeit je Teilnehmer, Collab eine gemeinsame monotone Zeit. Bei technischen Fehlern pausiert die Uhr; eine Fortsetzung setzt einen identischen akzeptierten Board-Snapshot voraus. Kein nachträgliches Raten von Darts. Zeitgleichheit ist ein gemeinsames Ergebnis, kein zufälliger Tie-Breaker. Solo-Battle: alle fünf Codes vor Zeitablauf öffnen; Timeout ist keine automatische Platz-eins-Wertung. In Battle mit mindestens zwei Teilnehmern endet die Partie früher, sobald der Gewinner mathematisch eindeutig feststeht: Ist nur noch ein ungeöffneter Tresor aktiv und hat dessen Spieler ohne bereits geöffnete Rivalen mehr Codes als alle ausgeschiedenen Gegner, steht sein Sieg fest. Ein allein schnellster vollständig geöffneter Tresor gewinnt auch vorzeitig, sobald die verstrichene aktive Zeit aller übrigen aktiven Spieler strikt größer ist; Zeitgleichheit bleibt offen. Der tatsächliche Code-Stand bzw. die Zeit werden eingefroren, weitere physische Restdarts nur erfasst. Erst bestätigte Entnahme bzw. neue sichere Leerbestätigung beendet die Partie. Collab und Solo bleiben unverändert.
- Bots der Stufen 1–11 nutzen gemeinsame Streuungsprofile und wählen unter legalen Zielen mit verbleibenden Darts erreichbare Summen. Realistisch/Schnell beeinflusst die Simulation, nicht die Zielgenauigkeit.
- Die interaktive, rein lokale Vorschau nutzt den tatsächlichen Reducer (`src/domain/vault-cracker-rules.js`) und Bot-Sampler (`src/shared/party-games/vault-cracker-bot.js`) mit `src/features/vault-cracker/index.js`. Die Vorschau enthält eine reproduzierbare Easy-Beispielfolge; sonst und bei neuer Runde werden erreichbare Codes generiert. Kein Zugriff auf das reale Board, keine Cloud-Anmeldung erforderlich, keine persistierten Board-Daten.
- Die gemeinsame Board-Infrastruktur ist extrahiert und mit synthetischen Snapshots geprüft; Cannon Clash behält seinen kompatiblen Adapter und das bestehende Fehlerverhalten.
- Produktionsfeature `Vault Cracker (Lokal)` wird separat neben der unveränderten nativen Kachel angeboten. Standard: explizite Verbindung mit privater Board-IPv4, mindestens ein Mensch; Simulation ist eine eigene Option. Native Teilnehmer können nur nach ausdrücklicher Auswahl importiert werden, niemals Remote-Teilnehmer. Private native Lobby und native Match-Route vor lokalem Start verlassen; bei Wechsel in eine native Match- oder Lobby-Route stoppt die lokale Partie ohne automatischen Neustart. Das Board wird ausschließlich lesend abgefragt; nach Bust zählen spätere Darts nicht, Abziehen/Übergabe muss bestätigt sein. Nach abgelaufener leerer Aufnahme werden nur zwei frische nach dem Timeout angefragte leere Snapshots als Übergabenachweis akzeptiert; verspätete Darts bleiben beim ursprünglichen Spieler ungewertet. Die Uhr des nächsten Spielers (auch die gemeinsame Uhr) startet erst bei bestätigter Bot-Übergabe. Ein gemischter realer Aufnahme-/Übergabedurchlauf wurde am 28.12.2026 bestätigt (siehe unten).
- Freigegebene, originäre 16:9 SVG-Tresorgrafik: unabhängige Tür, mechanische Bolzen, Gold, Warn- und Zähler-Ebenen; große segmentierte dynamische Zahl direkt im Tresor, fünf Statusanzeigen, Uhr, Spieler und physische Darts. Die Animation richtet sich nach tatsächlichen Reducer-Ereignissen; reduzierte Bewegung wird respektiert. Beim Treffer kurz Segmentziffern/Kabellicht/Dart-Slot betonen, bei exaktem Code Riegel zurückziehen und Schloss grün markieren, bei Bust nur lokale Warnung. Nach fünf Schlössern Tür unabhängig öffnen und perspektivische Regale mit eigenen Goldbarren sowie neutralen gebündelten Banknoten unter warmem Licht zeigen; dezenter Glanz, keine bewegten Inhalte bei Reduced Motion.
- Lokal eingebettete Ansagen und Effekte für Start, Treffer, Miss, Tresoröffnung, Zeitwarnung und Sieg; weitere vorhandene Effekte bleiben erhalten. Neun Soundimage-Release-Musiktitel von Eric Matyas, „Loop Percussion Music“ von CorentinGazon (CC BY 4.0) und zwei CC0-Musikstreams werden mit gemessener Lautheitsanpassung und automatischem Ausfallwechsel abgespielt; „Credits“ direkt in Lobby und Spiel; die Originalkomposition „Code Red“ bleibt als Offline-Fallback erhalten. Musik und Effekte sind unabhängig einstellbar. [Audioquellen und Lizenzen](../audio-sources.md) · [Code Red: vollständige entsprechende Quelle](../music/code-red/README.md).
- Lokale synthetische Tests und Browser-Simulation sind nicht mit tatsächlicher Board-Hardware gleichzusetzen. Wave E: gemischte Mensch/Bot-Partie am realen Board und Release-Prüfung nach ausdrücklicher Freigabe.

## xConfig 3.11.0: Aktivierung und verifizierte Board-Anbindung

Aktiviere **Vault Cracker (Lokal)** unter xConfig → Party-Spiele. Die eigene Kachel bleibt neben der offiziellen Kachel verfügbar. Wähle Modus, Schwierigkeit und Teilnehmer (1–8); pro Platz Mensch oder Bot Stufe 1–11. Für das echte Board mindestens einen Menschen auswählen und die private LAN-IPv4 des Board Managers eintragen (Port 3180). Falls Tampermonkey den lesenden Zugriff verweigert, nur diese IP in den XHR-Einstellungen freigeben. Native Lobby bzw. Match vor dem lokalen Start verlassen; die separate Simulation benötigt kein Board. Die [Board-API-Anleitung](../../AUTODARTS-BOARD-API.md) beschreibt den sicheren Zugriff.

### Reale Teilabnahme am 28.12.2026

- Ein menschlicher Spieler warf tatsächlich 12, 5 und 0 Punkte. Ziel 48 reduzierte sich auf Rest 31. Der dritte Dart beendete die Aufnahme; der Zustand `takeoutInProgress` / `takeoutStarted` und danach `throw` / `takeoutFinished` mit leerer Wurfliste bestätigte das Abziehen.
- Danach warf ein lokaler Bot Stufe 5 die simulierten Werte 8, 0, 0. Die Übergabe an einen Menschen erfolgte erst nach einem frisch abgefragten leeren Board. Eine vorherige ungültige, als manipuliert gekennzeichnete Wurfmeldung wurde sicher zurückgewiesen.
- Die Abnahme nutzte ausschließlich 134 anonyme GET-Abfragen an den festgelegten lokalen Zustandspfad; keine Schreibbefehle oder nativen Spielstarts, keine Fehler im bestätigten Durchlauf, kontrollierte Bereinigung.

Damit ist **ein gemischter Aufnahme-/Übergabedurchlauf** am echten Board belegt, nicht eine gesamte physische Partie. Vollständige Spiel-/Endzustände, Transportfehler, Timeout-/Abzieh-Zuordnung, Bot-Übergaben, native Route und Musikfehlerpfade wurden separat im isolierten Browser mit synthetischen Eingaben geprüft.

## xConfig 3.12.0: Übersichtliche Bedienung und frühzeitig eindeutiges Battle

Die Lobby nutzt große Modus- und Schwierigkeitsoptionen, pro Platz dieselbe Name-/Mensch-/Bot-Stufen- und Tempoauswahl wie die anderen Arcade-Spiele sowie eine ständig sichtbare goldene Starttaste für das echte Board. Board-Einstellungen liegen separat; die Simulation bleibt eine eigene, sekundäre Option. Die vollständige lokale Spielansicht zeigt Restpunkte, Zielcode, noch verfügbare Darts und eindeutige Entnahme-/Wartehinweise. Schriftgrößen berücksichtigen die tatsächliche Fensterhöhe; bei kurzen Landscape-Fenstern bleiben beide anfänglichen Spielerplätze und die Starttaste sichtbar. Die eigene Tresor-Menükachel und Spielgrafik sind vom nativen Dartboard-Renderer ausgeschlossen. Unvollständige Teilpunkte verfallen beim Abziehen, bereits geöffnete Schlösser bleiben offen. Nach Überwerfen sind zusätzliche Simulationswürfe gesperrt; erkannte physische Extras bleiben der alten Aufnahme zugeordnet und ohne Wertung.

**Eigene Battle-Ergänzung:** Sobald ein eindeutiger Sieger mathematisch nicht mehr eingeholt werden kann, wird sein Ergebnis eingefroren. Ein Gegner mit abgelaufener Zeit kann nicht mehr aufholen. Solange jemand den aktuell führenden vollständigen Tresor zeitlich noch schlagen oder bei nicht vollständig geöffneten Tresoren gleichziehen/überholen kann, läuft die Partie weiter. Bei gleichen Ergebnissen wird nicht willkürlich entschieden. Die endgültige Beendigung folgt der nachweislich leeren physischen Aufnahme bzw. bestätigtem Abziehen, damit verspätete Darts nicht dem nächsten Spieler gehören. Solo und gemeinsam bleiben unverändert. Die neue Regel ist anhand synthetischer Domain-/Board-/Browser-Fälle geprüft; keine neue vollständige physische Partie behauptet.


### Faire Bot-Wertungszeit

Das Fünf-Minuten-Limit bezeichnet gewertete Spielzeit, keine garantierte reale Gesamtdauer. Menschen behalten ihre tatsächliche monotone Spielzeit einschließlich Abziehen. Für Bots gelten in gemeinsamem und gegeneinander gespieltem Tresor dieselben **8 Sekunden Wertungszeit pro angenommenem Wurf** (auch MISS/Überwerfen) und **6 Sekunden fürs Abziehen**, solange der Tresor noch aktiv ist. Eine vollständige Bot-Aufnahme entspricht damit typischerweise 30 Sekunden, eine früh beendete Aufnahme entsprechend weniger. Das sind bewusst festgelegte Spielwerte, keine gemessenen menschlichen Durchschnittszeiten. Sobald ein Tresor geöffnet, die Zeit abgelaufen oder das Ergebnis mathematisch feststeht, läuft seine Uhr nicht weiter. Reicht die Restzeit für den nächsten Wurf nicht aus oder wird sie genau ausgeschöpft, wird dieser Wurf nicht mehr gewertet.

Die Bot-Stufe ändert ausschließlich die Wurfpräzision/Zielstrategie; **schnelles und realistisches Bot-Tempo** beeinflussen lediglich die sichtbaren Pausen und Animationen, nicht die Wertungszeit. Auch Browser-/Animationsverzögerungen oder pausierte Partien ändern die virtuelle Zeit nicht. Am echten Board läuft während der weiterhin verpflichtenden frischen Leerbestätigung nach einer Bot-Aufnahme keine nächste Spieler- oder gemeinsame Uhr. Ungültige/veraltete Callback-Ereignisse belasten keine Zeit. Die Regel ist in den tatsächlichen Scheduler-/Reducer- und Board-Controller-Flows mit synthetischen Inputs geprüft; kein neuer physischer Board-Durchlauf behauptet.


### Bot-Zielstrategie R5

In Leicht (Stufen 7–11) und Mittel (Stufe 11) berücksichtigt der Bot in Battle, Solo-Coop oder homogenem Bot-Coop neben der aktuellen Restzahl die öffentlich sichtbare übrige Codefolge, möglichen Fortschritt in zwei Aufnahmen und die geschätzte restliche Wertungszeit. Gemischter Coop und andere Kombinationen behalten die unabhängig geprüfte R4-Strategie. Keine absichtlichen Überwerf-Ziele, keine Änderung der Trefferstreuung, Spielregeln oder Zeitkosten. [Detaillierter Vergleich über alle 11 Bot-Stufen und drei Schwierigkeiten](../vault-bot-strategy-r5.md).
