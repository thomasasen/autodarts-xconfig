# Retro Combat — Nachbau-Doku

- **Typ:** New / Plus, Web-only (Stand der Erfassung)
- **Version:** 0.1.0 · **Spieler:** genau 2 · **Darts pro Wurf:** 3
- **Screenshots:** `../screenshots/retro-combat/` (`cover.jpg`,
  `1.jpg`–`5.jpg`), UI-Dialog: `../ui/retro-combat-detail.png`
- **Medien-URL:** `https://experiences.autodarts.com/public/retro-combat/43f4987c2e59e004/media/`

**Historische Prüfbelege aus Optimierungsrunde 1** (die aktuelle Lobby besitzt eine Basis- und Erweitert-Auswahl): [Classic-Lobby](../media/readme/retro-combat-round1-classic-lobby.jpg) · [Fair-Lobby](../media/readme/retro-combat-round1-fair-lobby.jpg) · [Eröffnung](../media/readme/retro-combat-round1-fair-opening.jpg) · [Antwort](../media/readme/retro-combat-round1-fair-reply.jpg) · [Perfect Combo](../media/readme/retro-combat-round1-perfect-combo.jpg) · [Perfect Heal](../media/readme/retro-combat-round1-perfect-heal.jpg) · [Endergebnis](../media/readme/retro-combat-round1-final.jpg).

<a id="spielererklaerung"></a>

## Spielerklärung (zwei Bildkarten)

Öffne eine Karte in voller Größe. Die unveränderten Regelkarten erklären ausschließlich das lokale xConfig-Spiel anhand echter Spielsimulationen; aktuelle Bewegungsabläufe zeigt die neue Demo. Maßgeblich sind die Regeln der lokalen Umsetzung; die weiter unten zitierte native Autodarts-API dient nur zur Dokumentation und kann abweichen.

<p><a href="../media/help/retro-combat-round1-01.png"><img src="../media/help/retro-combat-round1-01.png" width="450" alt="Retro Combat: Angriff und Heilung"></a> <a href="../media/help/retro-combat-round1-02.png"><img src="../media/help/retro-combat-round1-02.png" width="450" alt="Retro Combat: Perfect Combo und Antwort"></a></p>

[Karte 1: Angriff und Heilung](../media/help/retro-combat-round1-01.png) · [Karte 2: Perfect Combo und Antwort](../media/help/retro-combat-round1-02.png)

## Verbesserte Kampfbewegungen (xConfig 3.16.3)

**Aktuelle Spielaufnahme:** [Full HD, 61,8 Sekunden, stumm](../media/retro-combat-motion-r6-review.mp4). Vier echte lokale Simulationssequenzen in Originalgeschwindigkeit: Tidal links und rechts, dann Tempest links und rechts mit entscheidendem Treffer und separatem Finisher. Kein physischer Board-, TV- oder Audiotest.

<p><a href="../media/readme/retro-combat-r6-tidal-high.jpg"><img src="../media/readme/retro-combat-r6-tidal-high.jpg" width="350" alt="Tidal: hoher Tritt"></a> <a href="../media/readme/retro-combat-r6-tidal-low.jpg"><img src="../media/readme/retro-combat-r6-tidal-low.jpg" width="350" alt="Tidal: tiefer Tritt"></a> <a href="../media/readme/retro-combat-r6-tidal-jump.jpg"><img src="../media/readme/retro-combat-r6-tidal-jump.jpg" width="350" alt="Tidal: Sprungtritt"></a></p>

<p><a href="../media/readme/retro-combat-r6-tempest-contact.jpg"><img src="../media/readme/retro-combat-r6-tempest-contact.jpg" width="350" alt="Tempest: Kontakt"></a> <a href="../media/readme/retro-combat-r6-finish-prompt.jpg"><img src="../media/readme/retro-combat-r6-finish-prompt.jpg" width="350" alt="Finisher: separate Zielanzeige"></a> <a href="../media/readme/retro-combat-r6-result.jpg"><img src="../media/readme/retro-combat-r6-result.jpg" width="350" alt="Endergebnis"></a></p>

- Infernos Triple-Uppercut: Die anatomisch rechte Faust holt aus, bewegt sich aus einer tiefen Ladeposition nach vorn/oben, trifft das Gesicht und zieht sich zurück. Die linke Hand bleibt in Deckung. Vier eigenständig gezeichnete Ganzkörperposen je Blickrichtung ersetzen das Spiegeln des Schlagarms; der Körper bleibt proportional.
- Faustschläge haben gebeugte Arm-Zwischenphasen, Tritte zusätzliche Knie-/Rückzugsphasen; das Fallen besitzt eine geneigte Landung und einen zusätzlichen gestützten Übergang zum Aufstehen. Die bisherigen drei Impact-Frames bleiben erhalten.
- Ausschließlich der akzeptierte, tatsächlich schadende Treffer, bei dem gegnerische HP von positiv auf 0 fallen (auch überzählige Schadenspunkte), läuft am Kontakt kurz langsamer. Ein normaler Treffer, Block, Fehlschlag, die Finish-Him-Einblendung oder der separate Finisher erhalten keine zusätzliche Zeitlupe. Beim Perfect Combo zählt nur der tatsächlich entscheidende Teiltreffer.
- Regeln, HP, Dart-Annahme und Trefferfolge bleiben unverändert. Bei reduzierter Bewegung wird die zusätzliche Zeitlupe nicht angewendet.

- R4: Der normale Inferno-Uppercut läuft ohne Zusatzzeitlupe (kurzer Kontakt, schnelle Sturz-/Aufstehreaktion). R6 erweitert den kurzen Kontaktstopp auf normale Angriffe und Blocks; nur der tatsächlich entscheidende 0-HP-Schlag erhält die bewegte Zeitrampe. Kick-Sequenzen ziehen einmal zurück, Tempest landet sichtbar; Perfect Combo zeigt nur einen Rückstoß pro tatsächlich gewertetem Bonus. Finisher bleibt separat.

[Aktueller R6-Bewegungsnachweis](../retro-combat-motion-r6.md) · [R5 Einzeltritt-Prüfung](../retro-combat-motion-r5.md) · [Historischer R4-Techniknachweis](../retro-combat-motion-r4.md) · [Historischer R3-Review](../retro-combat-motion-r3.md).

## Historischer Uppercut – xConfig 3.16.2

Infernos Triple-Spezialangriff: tiefe Ausholbewegung, ansteigender Faustkontakt zum Gesicht, drei lesbare Impact-Frames, Aufwärtssprung und Landung. Der getroffene Kämpfer fällt wie zuvor und steht anschließend wieder auf. Der Trefferschaden und die Spielregeln bleiben unverändert.

[Full-HD-Gameplay-Ausschnitt (4,64 s, stumm)](../media/retro-combat-uppercut-v3.16.2.mp4) · [Prüfnachweis](../retro-combat-uppercut-r1.md).

<p><a href="../media/readme/retro-combat-v3.16.2-uppercut-contact.jpg"><img src="../media/readme/retro-combat-v3.16.2-uppercut-contact.jpg" width="350" alt="Uppercut-Kontakt"></a> <a href="../media/readme/retro-combat-v3.16.2-uppercut-rise.jpg"><img src="../media/readme/retro-combat-v3.16.2-uppercut-rise.jpg" width="350" alt="Aufwärtsbewegung aus Gegenrichtung"></a></p>

## Bisherige Spielaufnahme – xConfig 3.16.1

[Gameplay-Demo aller vier Spiele (Full HD, stumm)](../media/arcade-animation-v3.16.1.mp4) · 0:18 Beginn dieses Spiels. Zusätzliche kurze Kampfakzente machen Aufladung, Block, Perfect Combo und Finisher unterscheidbar. Normale Spielgeschwindigkeit, reale Eingaben in zeitlicher Folge; Regeln, Schaden und Trefferfolge bleiben unverändert. Kein physischer Boardtest.

<p><a href="../media/readme/retro-combat-v3.16.1-combo.jpg"><img src="../media/readme/retro-combat-v3.16.1-combo.jpg" width="350" alt="Perfect Combo"></a> <a href="../media/readme/retro-combat-v3.16.1-finish.jpg"><img src="../media/readme/retro-combat-v3.16.1-finish.jpg" width="350" alt="Finisher-Ziel mit einem Dart übrig"></a></p>


<a id="retro-combat-gameplay-demo-51-sekunden"></a>

<a id="retro-combat-gameplay-vorschau-25-sekunden"></a>

<a id="retro-combat-aktuelle-gameplay-demo-50-sekunden"></a>

<a id="retro-combat-aktuelle-gameplay-demo-70-sekunden"></a>

<a id="retro-combat-aktuelle-gameplay-demo-76-sekunden"></a>

## Retro Combat: Referenz-Gameplay (v3.14.0, 55 Sekunden)

**Arcade-Duell · 2 Spieler · 8 Kämpfer**

Im Standardmodus Classic starten beide mit 100 HP. Triff mit bis zu drei Darts eine der drei Angriffszahlen für Schaden oder eine der drei Heilungszahlen für eigene HP. Single, Double und Triple zählen; falsche Zahlen werden blockiert. Triff alle drei verschiedenen Zahlen einer Gruppe in einer Aufnahme für **Perfect Combo** (bis zu 10 zusätzliche HP Schaden) oder **Perfect Heal** (bis zu 10 zusätzliche HP Heilung). In Classic gewinnt bei 0 HP der Gegner; nur bei Restdart und Treffer der markierten Zahl gibt es einen rein visuellen Finisher. Spiele Best-of-1/3/5/7/9 in Foundry und Storm Temple.

<p><a href="../media/readme/retro-combat-v3.14.0-contact.jpg"><img src="../media/readme/retro-combat-v3.14.0-contact.jpg" width="350" alt="Faustkontakt"></a> <a href="../media/readme/retro-combat-v3.14.0-airborne.jpg"><img src="../media/readme/retro-combat-v3.14.0-airborne.jpg" width="350" alt="Rückwärtsflug"></a></p>

<p><a href="../media/readme/retro-combat-v3.14.0-prone.jpg"><img src="../media/readme/retro-combat-v3.14.0-prone.jpg" width="350" alt="Regungslos am Boden"></a> <a href="../media/readme/retro-combat-v3.14.0-rise.jpg"><img src="../media/readme/retro-combat-v3.14.0-rise.jpg" width="350" alt="Abgestütztes Aufstehen"></a></p>

<p><a href="../media/readme/retro-combat-v3.14.0-block.jpg"><img src="../media/readme/retro-combat-v3.14.0-block.jpg" width="350" alt="Aufrechter Block"></a> <a href="../media/readme/retro-combat-v3.14.0-victory.jpg"><img src="../media/readme/retro-combat-v3.14.0-victory.jpg" width="350" alt="Matchsieger"></a></p>

[Historische Gameplay-Referenz v3.14.0 mit Ton (Full HD, 54,6 s)](../media/retro-combat-demo-v3.14.0.mp4)

Historische Aufnahme und Screenshots: xConfig 3.14.0, tatsächliche Spielsimulation mit 14 Würfen, nicht von einem echten Board. Jeder Fighter besitzt eigene Double-/Triple-Spezialattacken. Faust, Fuß, Projektil und Trefferfunken treffen anatomisch definierte Kontaktpunkte. Nach einem nicht tödlichen Treffer: sichtbarer Bodentaumel, gerichteter Rückwärtsflug, regungsloses Liegen, abgestütztes Aufstehen und Rückkehr in die Kampfhaltung. Die Ausprägung steigt von Single zu Double und Triple. Blocks bleiben aufrecht; K.O. und Finisher bleiben terminal. Die Demo läuft in normaler Spielgeschwindigkeit, mit vorhandenen Spielgeräuschen, ohne Musik. [Audioquellen und Lizenzen](../audio-sources.md). [Foley- und Bildquellen](retro-combat-assets.md). Die [stumme Simulationsdemo der Optimierungsrunde 1](../media/arcade-optimization-round1-demo.mp4) zeigt zusätzlich die Gegenrunde und Combo.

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
2. Zuerst zwei Teilnehmer wählen (Mensch oder Bot Stufe 1–11), je einen der acht eigenen Fighter mit kleiner Vorschau, dann Schwierigkeit und Einzelrunde oder Best-of-3/5/7/9. Leicht, Einzelrunde und Classic sind die Standardauswahl. Fair, Taktisch, Fighter-Fähigkeiten und Kampfdruck sind unter „Erweiterte Regeln“ getrennt wählbar; die aktuelle Kombination steht am Start. Bot-Tempo Normal/Schnell beeinflusst nur das Timing, nicht seine Genauigkeit. Schwer mit Bot-Stufe 1–3 kann bereits als Einzelrunde viele Aufnahmen dauern, auch mit Kampfdruck; der Lobbyhinweis empfiehlt Leicht oder eine höhere Bot-Stufe (bei Serien zusätzlich Einzelrunde). Kein festes Zeitversprechen und keine automatische Regeländerung.
3. „Am Dartboard starten“ prüft den Board Manager über die eingetragene private LAN-IPv4; „Einrichten/Adresse ändern“ führt direkt zum editierbaren Feld. Eine gespeicherte Adresse bedeutet noch keine Verbindung. localhost/127.0.0.1 wird hier nicht unterstützt. Falls erforderlich ausschließlich diese IP in Tampermonkey für XHR zulassen. Native Lobby bzw. Match vor lokalem Start verlassen; mindestens ein Mensch muss teilnehmen. „Ohne Board ausprobieren“ startet ausdrücklich die separate Simulation mit virtuellen Segmenten (auch zwei Bots möglich), kein automatischer Wechsel bei Boardfehlern. Namen und Auswahl gelten nur für die aktuelle Lobby; gespeicherte Board-Adresse folgt dem bestehenden lokalen Board-Speicher.
4. Jede Aufnahme zeigt drei verschiedene Angriffs- und drei verschiedene Heilungszahlen (keine Überlappung). Classic behält seine Zielgeometrie: Leicht je zwei benachbart; Mittel zufällig; Schwer je keine benachbarten Zahlen. Fair oder Taktisch: Leicht je drei aufeinanderfolgende Board-Segmente; Mittel zufällig; Schwer je mindestens zwei freie Board-Segmente Abstand. Pro Aufnahme höchstens drei Darts, Zielzahlen akzeptieren Single/Double/Triple. Bestätigte Entnahme wechselt die Aufnahme. Der nächste physische Spieler beginnt erst nach sicherer Board-Zuordnung.

### Optionale Spielvarianten – Optimierungsrunde 1

Classic bleibt voreingestellt. Duellmodus und Trefferwertung sind unabhängig wählbar:

- **Classic:** bisherige sofortige K.O.-Regel und klassische Zielgeometrie, sofern auch die Trefferwertung Classic gewählt ist.
- **Fair:** beide Spieler erhalten dieselben drei Angriffs- und drei Heilungsziele und dieselbe Start-HP-Basis für jeweils bis zu drei reale Darts. Die angezeigten HP sind vorläufig, bis die Antwort entschieden ist. Selbst bei vorläufigen 0 HP antwortet der zweite Spieler. Nach jedem vollständig beendeten Paar wechselt der Eröffner; der letzte Antwortspieler bleibt daher nach bestätigter Pfeilentnahme für die neue Eröffnung am Zug. Der Modus gleicht Wurfgelegenheiten an, nicht die Information darüber, was der Gegner bereits geworfen hat. Die Leiste markiert HP als vorläufig und zeigt den Paarstart je Spieler; die Heilbox zeigt die tatsächliche Heilbasis, z. B. „VOLL · BASIS 100 HP“, selbst bei vorläufigen 28 HP. Bei langen Serien erscheint ein Hinweis für Einsteiger: Leicht, Einzelrunde oder Best of 3; kein Zeitlimit.
- **Fair-K.O.:** eine endgültige Entscheidung benötigt keinen weiteren gewerteten Wurf; nur bei einem definitiven K.O. durch die Antwort und tatsächlichem Restdart kann der kosmetische Finisher ausgelöst werden. Ein K.O. durch die Eröffnung nach erfolgter Antwort hat keinen Finisher, da keine weiteren Darts zulässig sind. Bei Doppel-K.O. gewinnt der Spieler mit den höheren rechnerischen Rest-HP, auch wenn beide Anzeigen 0 sind. Exakt gleiche Rest-HP führen zu einem Stechen bei 15 HP je Spieler, ohne Rundensieg. Bestätigtes vorzeitiges Abziehen beendet die jeweilige Aufnahme. Korrektur der noch aktuellen physischen Aufnahme rechnet das gesamte Paar bis dahin neu; kein Rundensieg wird doppelt vergeben.
- **Trefferwertung Taktisch:** Einzelringwerte unverändert (S/D/T für Angriff 7/12/20 HP und Heilung 4/7/11 HP); unterschiedliche Ziele steigern die gleichartige Trefferkette bis Stufe 3/2/1 (Leicht/Mittel/Schwer). Wiederholung erhält nur ihren Ringwert, steigert weder Kette noch Perfect-Deckung. Der charakteristische Perfect-Bonus beträgt +12 statt +10 HP, Notheilung bei eigenen 1–30 HP +2 je Heiltreffer, jeweils bis zur verfügbaren Heilkapazität. Im Fair-Modus zählt dafür dieselbe Paar-Startbasis, ergänzt um eigene bereits gewertete Heilung; gegnerischer Schaden im selben Paar eröffnet keine zusätzliche Heilkapazität.

Die optionalen Fighter-Fähigkeiten bleiben ausgeschaltet voreingestellt und sind nur in Fair anwählbar. Sie tauschen einmal pro Aufnahme zwei bereits vorhandene Basispunkte zwischen Angriff und Heilung (kein Netto-Punktgewinn). Die Figuren haben unterschiedliche Ring-/Trefferketten-Trigger; sofern der bevorzugte Trigger nicht ausgelöst wurde, kann der dritte Wurf die Umverteilung auslösen, sofern er ein wirksamer Zieldart ist. Voll-HP-Angriffe ohne Heilkapazität, Miss und unwirksame Heilung bleiben neutral. Die Auswahl erklärt jede Fähigkeit; reale menschliche Spieltiefe und Fairness sollen zusätzlich im [Spieltest-Protokoll](retro-combat-round2-playtest.md) geprüft werden.

**Optionaler Kampfdruck (nur Fair · Schwer):** Nach sechs vollständig entschiedenen Gegenrundenpaaren derselben Runde zählen tatsächliche Angriffstreffer ab Paar 7 mit +7 zusätzlichem Schaden. Ab Paar 11 +14, ab Paar 15 +21, ab Paar 19 höchstens +28. Beide Spieler erhalten in einem Paar exakt dieselbe sichtbare Stufe. Die Regel ändert weder drei physische Darts, 100 Start-HP, Heilung noch reguläre K.O./Finisher/Stechen. Kein automatischer Schaden bei Miss, Entnahme oder Zeitablauf. In einer neuen Runde beginnt der Druck wieder bei null. Classic und Fair ohne Kampfdruck behalten den bisherigen Ablauf. Auch mit Kampfdruck kann eine Partie bei häufigen Fehlwürfen lange dauern; keine garantierte Zeitgrenze. [Technischer Runde-2-Nachweis](retro-combat-round2-evidence.md); reale Menschen-/Board-Prüfung bleibt offen.

Am Spielfeld bleiben die drei Angriffs- und drei Heilungsziele getrennt sichtbar, einschließlich jeweiligem Perfect-Fortschritt; Treffertexte nennen den tatsächlichen Werfer auch dann, wenn inzwischen die Antwortaufnahme aktiv ist; im endgültigen Ergebnis verschwinden alte Wurfziele, der Sieger und Serienstand bleiben sichtbar und „Rematch“ bzw. „Zur Lobby“ sind verfügbar. Tastenhilfe: P pausiert/setzt fort, C korrigiert, Q fragt vor Beenden nach, H öffnet die Hilfe. Die echte Board-Partie zeigt keine Simulationstasten. Fortsetzen einer manuell pausierten Board-Partie erfordert einen frischen unveränderten Snapshot; geänderte physische Darts während Pause führen zum sicheren Stop.

### Trefferwerte der lokalen Variante

| Aktion | Stufe 1 | Stufe 2 | Stufe 3 |
| --- | ---: | ---: | ---: |
| Angriff | −7 HP | −12 HP | −20 HP |
| Heilung | +4 HP | +7 HP | +11 HP |

Easy/Medium verwenden die höhere Stufe aus Ring und gleichartiger Trefferkette innerhalb der Aufnahme; Hard verwendet den Ring. Die beiden Effekte werden nicht addiert. Miss, Off-Target inkl. Bull und Wechsel des Aktionstyps unterbrechen die Kette. Falsche Zahlen führen zu einem sichtbaren abgeblockten Angriff ohne HP-Änderung. Wiederholung einer richtigen Zahl wertet den normalen Treffer, zählt aber nicht erneut zum Bonus. Schaden und Heilung bleiben auf den tatsächlichen HP-Bestand (0–100) begrenzt.

**PERFECT COMBO / PERFECT HEAL (Classic):** Drei verschiedene gewertete Treffer derselben Zielgruppe innerhalb einer Aufnahme, Reihenfolge und Single/Double/Triple beliebig. Der dritte Dart verursacht seinen normalen Schaden bzw. seine normale Heilung plus bis zu 10 zusätzliche HP, begrenzt auf 0–100 HP; ein charakteristischer Elementangriff bzw. Heilungseffekt und eigener Ton begleiten das Ergebnis. Bei voller Gesundheit wird ausdrücklich 0 HP angezeigt. Wiederholungen, gemischte Gruppen, falsche Zahlen und Miss verhindern den Bonus. Alle sechs Zahlen bleiben sichtbar, erfüllte Zielzahlen sind markiert, beide Fortschritte werden unabhängig angezeigt. Undo/Korrektur rekonstruiert deterministisch; Bots planen die noch verfügbaren (maximal drei) Darts anhand der gewerteten Ziele, realistischen Ringwahrscheinlichkeiten und sichtbaren HP. Bei erreichbarem K.O. kann ein sichereres Angriffsziel Vorrang vor einer noch möglichen Combo bekommen; nach einer verfehlten Combo wird erneut bewertet. Fair verwendet für beide Bots dieselbe Paarstart-Wertungsbasis, keine vorläufigen Fremd-HP. Fähigkeiten und Kampfdruck fließen nur bei aktivierten Optionen über die tatsächliche Punktewertung ein. Die elf Wurfstreuungsprofile bleiben unverändert.

In Classic entscheidet ein K.O. die Runde sofort. Nur wenn noch ein Dart der Aufnahme übrig ist, erscheint FINISH HIM/HER und eine noch ungetroffene Angriffszahl wird farblich hervorgehoben. Nur der exakte Single-/Double-/Triple-Treffer dieser Zahl löst den kosmetischen Finisher aus, ohne den bereits feststehenden Sieg zu beeinflussen. Ein falscher Versuch verbraucht einen Dart; bei Restdart darf derselbe Zielwert erneut versucht werden. Letzter Dart-K.O., erschöpfte Versuche oder frühe bestätigte Entnahme führen lediglich zum regulären Sieg (kein automatischer Finisher). Die nächste Runde startet erst nach bestätigter Entnahme. Kein Zeitdruck; Lebensanzeige folgt der Trefferanimation, Board-Wertung und Entnahme bleiben unabhängig.

### Board, Prüfung und Medien

Name, Mensch/Bot Stufe 1–11 und Bot-Tempo werden in derselben Spieler-Konfiguration wie bei Cannon Clash und Vault Cracker gewählt; genau zwei Fighter bleiben wählbar. Im lokalen Spiel füllt die Arena den verfügbaren Browserbereich aus, ohne den nativen Spielzustand zu verändern. Native Overlays werden nur während der lokalen Partie verborgen und nach Schließen wiederhergestellt.

Der gemeinsame [Board-API-Vertrag](../../AUTODARTS-BOARD-API.md) beschreibt den ausschließlich lesenden lokalen Zugriff. Die lokale Variante nutzt das exakte Segment, nicht bloß den numerischen Score. Native Spieler können ausdrücklich aus einer geöffneten eigenen Lobby übernommen werden, ohne dort eine Partie zu starten. Verbindungsfehler pausieren bzw. stoppen die Erfassung kontrolliert; keine stillen Simulationswechsel. Mit **Dart korrigieren** einen bereits erkannten Dart der aktuellen Aufnahme auswählen, das genaue Segment (z. B. D16, T20, SB, DB, MISS) eingeben und bestätigen. In der Simulation wird die Aufnahme direkt neu berechnet. Am echten Board müssen die Pfeile noch stecken: Das Spiel gleicht die Korrektur mit einem frischen, eindeutig zugeordneten Board-Snapshot ab. Währenddessen bitte nicht werfen oder abziehen. Keine Board-Schreibzugriffe; nur lokale Spielwertung. Bei unklarer Zuordnung wird sicher pausiert. Alte Animationen/Ansagen werden abgebrochen, HP, Kombos und eventuell veränderte KO-/Finisher-Zustände deterministisch rekonstruiert. Bereits beendete Aufnahmen lassen sich nicht nachträglich umwerten.

Synthetische Board-Zustände, Native-Route-Isolation, Bot-Übergaben, echte Browser-Simulation, K.O./Finisher und Best-of-3-Runden-/Matchsieg sind geprüft. **Ein vollständiger physischer Retro-Combat-Board-Test steht noch aus.** Der [Mediennachweis](retro-combat-assets.md) beschreibt die eigenständige Grafik, Original-Audio, getrennte GPL-2.0-only-Musikdaten und vollständige entsprechende Quellen (Programmcode MIT).

## Aktuelle Spielmusik und Ansagen

Die Hintergrundmusik kommt aus drei Soundimage-Release-Musiktiteln von Eric Matyas und drei CC0-Streams mit gemessener Lautheitsanpassung. „Credits“ direkt in Lobby und Spiel nennt alle Urheber, Titel, Lizenzen und Änderungen. Bei einem Ausfall wird automatisch der nächste Titel versucht; zuletzt bleibt die Originalmusik der jeweiligen Arena verfügbar. Die lokal eingebetteten Ansagen begleiten Kampfbeginn, Perfect Combo, Heilung, Finisher und Matchende; bei 100 HP des Siegers wird zuerst Flawless Victory und anschließend Game Over abgespielt. Musiklautstärke und Effekte sind getrennt regelbar. [Quellen, Lizenz und Messwerte](../audio-sources.md).
