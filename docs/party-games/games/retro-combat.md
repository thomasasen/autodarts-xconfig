# Retro Combat — Nachbau-Doku

- **Typ:** New / Plus, Web-only (Stand der Erfassung)
- **Version:** 0.1.0 · **Spieler:** genau 2 · **Darts pro Wurf:** 3
- **Screenshots:** `../screenshots/retro-combat/` (`cover.jpg`,
  `1.jpg`–`5.jpg`), UI-Dialog: `../ui/retro-combat-detail.png`
- **Medien-URL:** `https://experiences.autodarts.com/public/retro-combat/43f4987c2e59e004/media/`

<a id="retro-combat-gameplay-demo-51-sekunden"></a>

## Retro Combat: Gameplay-Vorschau (25 Sekunden)

**Arcade-Duell · 2 Spieler · 8 Kämpfer**

Beide starten mit 100 HP. Triff mit bis zu drei Darts die angezeigten Angriffszahlen, um dem Gegner HP abzuziehen, oder die Heilungszahlen für eigene HP. Drei Angriffstreffer, die alle aktuellen Angriffsziele mindestens einmal treffen, ergeben eine Perfect Combo mit bis zu 10 zusätzlichen Schadenspunkten. Je nach Schwierigkeit gibt es drei, zwei oder eine Angriffszahl. Wer den Gegner auf 0 HP bringt, gewinnt die Runde; der Finisher ist rein visuell. Spiele Best-of-1/3/5/7/9 in Foundry und Storm Temple.

<p>
  <a href="../media/readme/retro-combat-combo.jpg"><img src="../media/readme/retro-combat-combo.jpg" width="350" alt="Perfect Combo mit 10 HP Bonus" title="Perfect Combo mit 10 HP Bonus"></a>
  <a href="../media/readme/retro-combat-finisher.jpg"><img src="../media/readme/retro-combat-finisher.jpg" width="350" alt="Phönix-Finisher nach dem K.O." title="Phönix-Finisher nach dem K.O."></a>
</p>

*Perfect Combo mit 10 HP Bonus · Phönix-Finisher nach dem K.O.*

<details>
<summary>▶ Gameplay-Vorschau ansehen (25 s)</summary>

https://github.com/user-attachments/assets/7f578093-c291-4992-8777-412da6fdb1b5

</details>

[Originalvideo mit Ton ansehen oder herunterladen (Full HD, 51 s)](https://raw.githubusercontent.com/thomasasen/autodarts-xconfig/v3.12.0/docs/party-games/media/retro-combat-demo-v3.12.0.mp4)

Aktuelle Screenshots: unveröffentlichter lokaler Entwicklungsstand, mit simulierten Würfen, nicht von einem echten Board. Historisches Video: xConfig 3.12.0 mit originalen Spieleffekten und durchgehender Forge-Circuit-Musik. [Medienherkunft, GPL-2.0-only-Musikdaten und vollständige Quellen](retro-combat-assets.md).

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
4. Jede Aufnahme zeigt neue Angriffs- und Heilungsziele. Easy: drei Ziele je Typ, zwei benachbart; Medium: zwei; Hard: eins. Höchstens drei Darts. Die bestätigte Entnahme wechselt die Aufnahme. Der nächste physische Spieler beginnt erst nach sicherer Board-Zuordnung.

### Trefferwerte der lokalen Variante

| Aktion | Stufe 1 | Stufe 2 | Stufe 3 |
| --- | ---: | ---: | ---: |
| Angriff | −7 HP | −12 HP | −20 HP |
| Heilung | +4 HP | +7 HP | +11 HP |

Easy/Medium verwenden die höhere Stufe aus Ring und gleichartiger Trefferkette innerhalb der Aufnahme; Hard verwendet den Ring. Die beiden Effekte werden nicht addiert. Miss, Wechsel des Aktionstyps, Bull und Heilungsziel bei voller HP unterbrechen die Kette. Nicht-Ziel-Felder sind kleine Nebentreffer (Single/Double/Triple: 1/2/3 HP) mit einem kurzen Jab statt einer großen Attacke, Outer Bull heilt bis zu 4 HP, Bullseye verursacht bis zu 8 HP Schaden und heilt bis zu 4 HP. Schaden/Heilung werden am tatsächlichen HP-Bestand begrenzt.

**PERFECT COMBO:** Drei gewertete Angriffstreffer innerhalb derselben Aufnahme, dabei alle angezeigten Angriffsziele mindestens einmal treffen. Leicht: drei verschiedene Zahlen; Mittel: beide Zahlen und eine beliebige Wiederholung; Schwer: dreimal dieselbe Zahl. Single/Double/Triple sind beliebig. Der dritte Dart verursacht seinen normalen Schaden plus bis zu 10 zusätzliche HP und löst die charaktertypische Sonderattacke aus. Keine Zusatzwertung bei Heilung, Nebentreffer, Bull oder Miss; kein weiterer Schaden nach K.O. Die Trefferanzeige markiert erfüllte Zielzahlen, `PERFECT 0/3` bis `3/3` zeigt den Fortschritt. Die Chance verfällt nach einem unpassenden Wurf oder mathematisch unmöglichem vollständigem Zielset. Undo/Korrektur berechnet aus den tatsächlichen Darts neu; Bots bevorzugen fehlende Zielzahlen, wenn sie angreifen und Perfect noch möglich ist.

Ein K.O. entscheidet die Runde sofort. Bleibt ein Dart übrig, löst ein weiterer Dart einen rein visuellen Finisher ohne zusätzlichen Punkteschaden aus; bestätigte frühe Entnahme oder K.O. mit dem letzten Dart löst ihn automatisch aus. Die nächste Runde startet erst nach bestätigter Entnahme, der Matchsieger wird nach der benötigten Zahl Rundensiege ermittelt. Es gibt keinen Zeitdruck. Die Lebensanzeige folgt der Trefferanimation; die bestätigte Wurfwertung und Board-Entnahme bleiben unabhängig.

### Board, Prüfung und Medien

Name, Mensch/Bot Stufe 1–11 und Bot-Tempo werden in derselben Spieler-Konfiguration wie bei Cannon Clash und Vault Cracker gewählt; genau zwei Fighter bleiben wählbar. Im lokalen Spiel füllt die Arena den verfügbaren Browserbereich aus, ohne den nativen Spielzustand zu verändern. Native Overlays werden nur während der lokalen Partie verborgen und nach Schließen wiederhergestellt.

Der gemeinsame [Board-API-Vertrag](../../AUTODARTS-BOARD-API.md) beschreibt den ausschließlich lesenden lokalen Zugriff. Die lokale Variante nutzt das exakte Segment, nicht bloß den numerischen Score. Native Spieler können ausdrücklich aus einer geöffneten eigenen Lobby übernommen werden, ohne dort eine Partie zu starten. Verbindungsfehler pausieren bzw. stoppen die Erfassung kontrolliert; keine stillen Simulationswechsel. Letzten Dart in der Simulation korrigieren; bei unklarer Live-Zuordnung wird sicher pausiert, statt einen physischen Wurf zu erfinden.

Synthetische Board-Zustände, Native-Route-Isolation, Bot-Übergaben, echte Browser-Simulation, K.O./Finisher und Best-of-3-Runden-/Matchsieg sind geprüft. **Ein vollständiger physischer Retro-Combat-Board-Test steht noch aus.** Der [Mediennachweis](retro-combat-assets.md) beschreibt die eigenständige Grafik, Original-Audio, getrennte GPL-2.0-only-Musikdaten und vollständige entsprechende Quellen (Programmcode MIT).

## Aktuelle Spielmusik und Ansagen

Die Hintergrundmusik kommt aus drei Soundimage-Release-Musiktiteln von Eric Matyas und drei CC0-Streams mit gemessener Lautheitsanpassung. „Credits“ direkt in Lobby und Spiel nennt alle Urheber, Titel, Lizenzen und Änderungen. Bei einem Ausfall wird automatisch der nächste Titel versucht; zuletzt bleibt die Originalmusik der jeweiligen Arena verfügbar. Die lokal eingebetteten Ansagen begleiten Kampfbeginn, Perfect Combo, Heilung, Finisher und Matchende; bei 100 HP des Siegers wird zuerst Flawless Victory und anschließend Game Over abgespielt. Musiklautstärke und Effekte sind getrennt regelbar. [Quellen, Lizenz und Messwerte](../audio-sources.md).
