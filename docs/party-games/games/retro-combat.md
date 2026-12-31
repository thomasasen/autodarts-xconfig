# Retro Combat — Nachbau-Doku

- **Typ:** New / Plus, Web-only (Stand der Erfassung)
- **Version:** 0.1.0 · **Spieler:** genau 2 · **Darts pro Wurf:** 3
- **Screenshots:** `../screenshots/retro-combat/` (`cover.jpg`,
  `1.jpg`–`5.jpg`), UI-Dialog: `../ui/retro-combat-detail.png`
- **Medien-URL:** `https://experiences.autodarts.com/public/retro-combat/43f4987c2e59e004/media/`

<a id="spielererklaerung"></a>

## Spielerklärung (zwei Bildkarten)

Öffne eine Karte in voller Größe. Die Bilder erklären ausschließlich das lokale xConfig-Spiel anhand echter Spielsimulationen. Maßgeblich sind die Regeln der lokalen Umsetzung; die weiter unten zitierte native Autodarts-API dient nur zur Dokumentation und kann abweichen.

<p><a href="../media/help/retro-combat-01.png"><img src="../media/help/retro-combat-01.png" width="450" alt="Retro Combat: Angriff und Heilung"></a> <a href="../media/help/retro-combat-02.png"><img src="../media/help/retro-combat-02.png" width="450" alt="Retro Combat: Starke Treffer und Sieg"></a></p>

[Karte 1: Angriff und Heilung](../media/help/retro-combat-01.png) · [Karte 2: Starke Treffer und Sieg](../media/help/retro-combat-02.png)

<a id="retro-combat-gameplay-demo-51-sekunden"></a>

<a id="retro-combat-gameplay-vorschau-25-sekunden"></a>

<a id="retro-combat-aktuelle-gameplay-demo-50-sekunden"></a>

<a id="retro-combat-aktuelle-gameplay-demo-70-sekunden"></a>

<a id="retro-combat-aktuelle-gameplay-demo-76-sekunden"></a>

## Retro Combat: Aktuelle Gameplay-Demo (55 Sekunden)

**Arcade-Duell · 2 Spieler · 8 Kämpfer**

Beide starten mit 100 HP. Triff mit bis zu drei Darts eine der drei Angriffszahlen für Schaden oder eine der drei Heilungszahlen für eigene HP. Single, Double und Triple zählen; falsche Zahlen werden blockiert. Triff alle drei verschiedenen Zahlen einer Gruppe in einer Aufnahme für **Perfect Combo** (bis zu 10 zusätzliche HP Schaden) oder **Perfect Heal** (bis zu 10 zusätzliche HP Heilung). Bei 0 HP gewinnt der Gegner; nur bei Restdart und Treffer der markierten Zahl gibt es einen rein visuellen Finisher. Spiele Best-of-1/3/5/7/9 in Foundry und Storm Temple.

<p><a href="../media/readme/retro-combat-v3.14.0-contact.jpg"><img src="../media/readme/retro-combat-v3.14.0-contact.jpg" width="350" alt="Faustkontakt"></a> <a href="../media/readme/retro-combat-v3.14.0-airborne.jpg"><img src="../media/readme/retro-combat-v3.14.0-airborne.jpg" width="350" alt="Rückwärtsflug"></a></p>

<p><a href="../media/readme/retro-combat-v3.14.0-prone.jpg"><img src="../media/readme/retro-combat-v3.14.0-prone.jpg" width="350" alt="Regungslos am Boden"></a> <a href="../media/readme/retro-combat-v3.14.0-rise.jpg"><img src="../media/readme/retro-combat-v3.14.0-rise.jpg" width="350" alt="Abgestütztes Aufstehen"></a></p>

<p><a href="../media/readme/retro-combat-v3.14.0-block.jpg"><img src="../media/readme/retro-combat-v3.14.0-block.jpg" width="350" alt="Aufrechter Block"></a> <a href="../media/readme/retro-combat-v3.14.0-victory.jpg"><img src="../media/readme/retro-combat-v3.14.0-victory.jpg" width="350" alt="Matchsieger"></a></p>

[Aktuelle Gameplay-Demo mit Ton ansehen oder herunterladen (Full HD, 54,6 s)](../media/retro-combat-demo-v3.14.0.mp4)

Aktuelle Aufnahme und Screenshots: xConfig 3.14.0, tatsächliche Spielsimulation mit 14 Würfen, nicht von einem echten Board. Jeder Fighter besitzt eigene Double-/Triple-Spezialattacken. Faust, Fuß, Projektil und Trefferfunken treffen anatomisch definierte Kontaktpunkte. Nach einem nicht tödlichen Treffer: sichtbarer Bodentaumel, gerichteter Rückwärtsflug, regungsloses Liegen, abgestütztes Aufstehen und Rückkehr in die Kampfhaltung. Die Ausprägung steigt von Single zu Double und Triple. Blocks bleiben aufrecht; K.O. und Finisher bleiben terminal. Die Demo läuft in normaler Spielgeschwindigkeit, mit vorhandenen Spielgeräuschen, ohne Musik. [Audioquellen und Lizenzen](../audio-sources.md). [Foley- und Bildquellen](retro-combat-assets.md).

[Historische Gameplay-Demo v3.13.0 (77 s)](https://raw.githubusercontent.com/thomasasen/autodarts-xconfig/v3.13.0/docs/party-games/media/retro-combat-demo-gameplay.mp4)

<details>

<summary>Historische Gameplay-Vorschau v3.12.0 (25 s)</summary>

https://github.com/user-attachments/assets/7f578093-c291-4992-8777-412da6fdb1b5

[Historisches vollständiges Video v3.12.0 (Full HD, 51 s)](https://raw.githubusercontent.com/thomasasen/autodarts-xconfig/v3.12.0/docs/party-games/media/retro-combat-demo-v3.12.0.mp4) · [Medienherkunft, GPL-2.0-only-Musikdaten und vollständige Quellen](retro-combat-assets.md).

</details>

## Offizielle Beschreibung (API, wörtlich)

> Choose your element. Hit your number. Finish the fight.
>
> A two-player fighting game in the style of an early-90s arcade
> cabinet, played on your dartboard. Choose Easy, Medium or Hard, pick
> one of eight fighters, each with their own element (water, earth,
> lightning, air, stone, fire, wood or spirit), and play a single round
> or a best of 3, 5, 7 or 9, on a different stage each round. Every
> visit gives you attack numbers and recovery numbers: three of each on
> Easy, with two side by side for a wide target, two on Medium and one
> on Hard. A hit is a punch or a kick; land two in a row and your
> fighter fires their element, three in a row and they unleash their
> special move. On Hard only a double or a triple does that. Take your
> rival's health to zero and your fighter ends the round with their own
> finishing move. Hit a recovery number to win health back. Supports
> physical take-out, board controls, last-dart correction, reload and
> Rematch with the same players.

## Regeln (API-Feld `rules`, wörtlich)

> Two players, three darts per visit. Both fighters start a round at
> 100% health. Each visit shows attack numbers and recovery numbers:
> 3 of each on Easy (two of them neighbours on the board), 2 on Medium,
> 1 on Hard. A hit on an attack number is a punch or kick; on Easy and
> Medium a second hit in a row in the same visit fires your element and
> a third is your special move, each taking more health. On Hard only
> a double or triple ring is stronger. Recovery numbers work the same
> way and give health back, up to 100%. Zero health ends the round with
> a finishing move. Choose the level, fighters and 1, 3, 5, 7 or 9
> rounds inside the game.

## Nachbau-Notizen (aus Screenshots)

- **Board-Zuordnung:** Pro Wurf werden Angriffs- und
  Heilungs-Zielzahlen angezeigt (`1.jpg`: „ATTACK 3, 19, 20" /
  „RECOVERY FULL 10, 15, 16" – bei voller Gesundheit steht „FULL").
  Ob nur die Zahl oder auch Ring (Single/Double/Triple) zählt, hängt
  vom Schwierigkeitsgrad ab: Hard verstärkt nur Double/Triple.
- **Kombi-System:** Treffer-Reihenfolge *innerhalb eines Wurfs* zählt:
  1. Treffer = Punch/Kick, 2. in Folge = Element-Angriff,
  3. in Folge = Spezial. Streaks setzen sich nicht über Würfe fort
  („in a row in the same visit").
- **HUD:** 90er-Pixel-Fighter, Health-Bars (100% / 81%), „DOUBLE HIT!",
  Schadensanzeige („−12%"), Element-Name („WATER JET"), Round-Nr.,
  Wurf-Anzeige (3 Symbole), Stages wechseln pro Runde.
- **Acht Kämpfer / Elemente:** Water, Earth, Lightning, Air, Stone,
  Fire, Wood, Spirit.
- **Serien:** 1 Runde oder Best of 3/5/7/9.

## Offen / nicht verifiziert

- Schadenswerte pro Treffer/Kombi (z. B. „−12%" im Screenshot).
- Healing-Menge pro Recovery-Treffer.
- Ob Treffer auf eine Zahl im Double-/Triple-Ring anders zählt als
  Single (außer Hard-Regel).

## xConfig 3.12.0: Eigene lokale Umsetzung

Die folgenden Festlegungen gehören zur **eigenen** lokalen Variante; sie sind keine verifizierten nativen Autodarts-Regeln.

### Spielen

1. In xConfig unter **Party-Spiele → Retro Combat (Lokal)** aktivieren und die zusätzliche lokale Arcade-Kachel öffnen. Die offizielle Kachel bleibt unverändert.
2. Zwei Teilnehmer wählen (Mensch oder Bot Stufe 1–11), je einen der acht eigenen Fighter, Schwierigkeit und Einzelrunde oder Best-of-3/5/7/9. Bot-Tempo Normal/Schnell beeinflusst nur das Timing, nicht seine Genauigkeit.
3. Am echten lokalen Board private LAN-IPv4 des Board Managers angeben; falls erforderlich ausschließlich diese IP in Tampermonkey für XHR zulassen. Native Lobby bzw. Match vor lokalem Start verlassen. Mindestens ein Mensch muss teilnehmen. In der separaten Simulation werden exakte Dartsegmente eingegeben.
4. Jede Aufnahme zeigt drei verschiedene Angriffs- und drei verschiedene Heilungszahlen (keine Überlappung). Leicht: je zwei benachbart; Mittel: zufällig; Schwer: je keine benachbarten Zahlen. Pro Aufnahme höchstens drei Darts, Zielzahlen akzeptieren Single/Double/Triple. Bestätigte Entnahme wechselt die Aufnahme. Der nächste physische Spieler beginnt erst nach sicherer Board-Zuordnung.

### Trefferwerte der lokalen Variante

| Aktion | Stufe 1 | Stufe 2 | Stufe 3 |
| --- | ---: | ---: | ---: |
| Angriff | −7 HP | −12 HP | −20 HP |
| Heilung | +4 HP | +7 HP | +11 HP |

Easy/Medium verwenden die höhere Stufe aus Ring und gleichartiger Trefferkette innerhalb der Aufnahme; Hard verwendet den Ring. Die beiden Effekte werden nicht addiert. Miss, Off-Target inkl. Bull und Wechsel des Aktionstyps unterbrechen die Kette. Falsche Zahlen führen zu einem sichtbaren abgeblockten Angriff ohne HP-Änderung. Wiederholung einer richtigen Zahl wertet den normalen Treffer, zählt aber nicht erneut zum Bonus. Schaden und Heilung bleiben auf den tatsächlichen HP-Bestand (0–100) begrenzt.

**PERFECT COMBO / PERFECT HEAL:** Drei verschiedene gewertete Treffer derselben Zielgruppe innerhalb einer Aufnahme, Reihenfolge und Single/Double/Triple beliebig. Der dritte Dart verursacht seinen normalen Schaden bzw. seine normale Heilung plus bis zu 10 zusätzliche HP, begrenzt auf 0–100 HP; ein charakteristischer Elementangriff bzw. Heilungseffekt und eigener Ton begleiten das Ergebnis. Bei voller Gesundheit wird ausdrücklich 0 HP angezeigt. Wiederholungen, gemischte Gruppen, falsche Zahlen und Miss verhindern den Bonus. Alle sechs Zahlen bleiben sichtbar, erfüllte Zielzahlen sind markiert, beide Fortschritte werden unabhängig angezeigt. Undo/Korrektur rekonstruiert deterministisch; Bots bevorzugen fehlende Zahlen der gewählten Gruppe.

Ein K.O. entscheidet die Runde sofort. Nur wenn noch ein Dart der Aufnahme übrig ist, erscheint FINISH HIM/HER und eine noch ungetroffene Angriffszahl wird farblich hervorgehoben. Nur der exakte Single-/Double-/Triple-Treffer dieser Zahl löst den kosmetischen Finisher aus, ohne den bereits feststehenden Sieg zu beeinflussen. Ein falscher Versuch verbraucht einen Dart; bei Restdart darf derselbe Zielwert erneut versucht werden. Letzter Dart-K.O., erschöpfte Versuche oder frühe bestätigte Entnahme führen lediglich zum regulären Sieg (kein automatischer Finisher). Die nächste Runde startet erst nach bestätigter Entnahme. Kein Zeitdruck; Lebensanzeige folgt der Trefferanimation, Board-Wertung und Entnahme bleiben unabhängig.

### Board, Prüfung und Medien

Name, Mensch/Bot Stufe 1–11 und Bot-Tempo werden in derselben Spieler-Konfiguration wie bei Cannon Clash und Vault Cracker gewählt; genau zwei Fighter bleiben wählbar. Im lokalen Spiel füllt die Arena den verfügbaren Browserbereich aus, ohne den nativen Spielzustand zu verändern. Native Overlays werden nur während der lokalen Partie verborgen und nach Schließen wiederhergestellt.

Der gemeinsame [Board-API-Vertrag](../../AUTODARTS-BOARD-API.md) beschreibt den ausschließlich lesenden lokalen Zugriff. Die lokale Variante nutzt das exakte Segment, nicht bloß den numerischen Score. Native Spieler können ausdrücklich aus einer geöffneten eigenen Lobby übernommen werden, ohne dort eine Partie zu starten. Verbindungsfehler pausieren bzw. stoppen die Erfassung kontrolliert; keine stillen Simulationswechsel. Mit **Dart korrigieren** einen bereits erkannten Dart der aktuellen Aufnahme auswählen, das genaue Segment (z. B. D16, T20, SB, DB, MISS) eingeben und bestätigen. In der Simulation wird die Aufnahme direkt neu berechnet. Am echten Board müssen die Pfeile noch stecken: Das Spiel gleicht die Korrektur mit einem frischen, eindeutig zugeordneten Board-Snapshot ab. Währenddessen bitte nicht werfen oder abziehen. Keine Board-Schreibzugriffe; nur lokale Spielwertung. Bei unklarer Zuordnung wird sicher pausiert. Alte Animationen/Ansagen werden abgebrochen, HP, Kombos und eventuell veränderte KO-/Finisher-Zustände deterministisch rekonstruiert. Bereits beendete Aufnahmen lassen sich nicht nachträglich umwerten.

Synthetische Board-Zustände, Native-Route-Isolation, Bot-Übergaben, echte Browser-Simulation, K.O./Finisher und Best-of-3-Runden-/Matchsieg sind geprüft. **Ein vollständiger physischer Retro-Combat-Board-Test steht noch aus.** Der [Mediennachweis](retro-combat-assets.md) beschreibt die eigenständige Grafik, Original-Audio, getrennte GPL-2.0-only-Musikdaten und vollständige entsprechende Quellen (Programmcode MIT).

## Aktuelle Spielmusik und Ansagen

Die Hintergrundmusik kommt aus drei Soundimage-Release-Musiktiteln von Eric Matyas und drei CC0-Streams mit gemessener Lautheitsanpassung. „Credits“ direkt in Lobby und Spiel nennt alle Urheber, Titel, Lizenzen und Änderungen. Bei einem Ausfall wird automatisch der nächste Titel versucht; zuletzt bleibt die Originalmusik der jeweiligen Arena verfügbar. Die lokal eingebetteten Ansagen begleiten Kampfbeginn, Perfect Combo, Heilung, Finisher und Matchende; bei 100 HP des Siegers wird zuerst Flawless Victory und anschließend Game Over abgespielt. Musiklautstärke und Effekte sind getrennt regelbar. [Quellen, Lizenz und Messwerte](../audio-sources.md).
