# Mini Golf — Nachbau-Doku

- **Typ:** New / Plus, Web-only (Stand der Erfassung)
- **Version:** 1.1.0 · **Spieler:** 1–8
- **Screenshots:** `../screenshots/mini-golf/` (`cover.jpg`, `1.jpg`–`4.jpg`),
  UI-Dialog: `../ui/mini-golf-detail.png`
- **Medien-URL:** `https://experiences.autodarts.com/public/mini-golf/d6de35b7e4051d04/media/`


<a id="spielererklaerung"></a>
**Statische Regelkarten und historische Prüfaufnahmen:** mit drei unabhängig wählbaren Zielhilfen, überarbeiteter Scorecard und neuen Varied-Bahnen.

[Volle Hilfe](../media/readme/mini-golf-round1-hard-full.jpg) · [Richtung](../media/readme/mini-golf-round1-hard-direction.jpg) · [Ohne Hilfe](../media/readme/mini-golf-round1-hard-off.jpg) · [Neue Bahn](../media/readme/mini-golf-round1-new-course.jpg) · [Pfeile entnehmen](../media/readme/mini-golf-round1-takeout.jpg) · [Scorecard](../media/readme/mini-golf-round1-scorecard.jpg).


## Spielerklärung (zwei Bildkarten)

Öffne eine Karte in voller Größe. Die unveränderten Regelkarten erklären ausschließlich das lokale xConfig-Spiel anhand echter Spielsimulationen; aktuelle Bewegungsabläufe zeigt die neue Demo. Maßgeblich sind die Regeln der lokalen Umsetzung; die weiter unten zitierte native Autodarts-API dient nur zur Dokumentation und kann abweichen.

<p><a href="../media/help/mini-golf-r5-01.png"><img src="../media/help/mini-golf-r5-01.png" width="450" alt="Mini Golf: Richtung und Kraft"></a> <a href="../media/help/mini-golf-round1-02.png"><img src="../media/help/mini-golf-round1-02.png" width="450" alt="Mini Golf: Schläge und Ergebnis"></a></p>

[Karte 1: Richtung und Kraft](../media/help/mini-golf-r5-01.png) · [Karte 2: Schläge und Ergebnis](../media/help/mini-golf-round1-02.png)

## Aktuelle Spielaufnahme – xConfig 3.16.1

[Gameplay-Demo aller vier Spiele (Full HD, stumm)](../media/arcade-animation-v3.16.1.mp4) · 0:52 Beginn dieses Spiels. Zielwechsel, Einlochen und Ergebnis erhalten kurze optische Akzente. Die Zahl und der Ring bleiben ununterbrochen lesbar; die Animation ändert weder Physik noch Wertung. Der Ausschnitt zeigt zwei echte simulierte D2 auf der ersten Bahn. Kein physischer Boardtest.

<p><a href="../media/readme/mini-golf-v3.16.1-target.jpg"><img src="../media/readme/mini-golf-v3.16.1-target.jpg" width="350" alt="Ziel D2 am ersten Abschlag"></a> <a href="../media/readme/mini-golf-v3.16.1-hole.jpg"><img src="../media/readme/mini-golf-v3.16.1-hole.jpg" width="350" alt="Loch geschafft nach zwei Schlägen"></a></p>


## Mini Golf (Lokal) – Stand xConfig 3.16.1

Eigenständige, originale lokale Variante: 1–8 Menschen/Bots, 5/10/15/20 Löcher (19 normale Layouts und drei Flipper-Finalen), vier exakte Kraftzonen oder ausdrücklich gewählter Drei-Kraft-Kompatibilitätsmodus. Die Zahl gibt die Wurfrichtung anhand der eingeblendeten festen Zahlenrose an (20 oben, 6 rechts, 3 unten, 11 links; alle zwanzig Segmente in echter Reihenfolge). Die Bahnansicht selbst kann von einer Bahn zur nächsten drehen, niemals die Zahlenrose. Bei vier Kraftzonen ist Single innen leicht, Triple mittel, Single außen kräftig, Double stark. Im Drei-Kraft-Kompatibilitätsmodus sind beide Singles leicht; Triple bleibt mittel, Double stark. SB ist ein kurzer, DB ein noch kürzerer physikalischer Putt zum Loch, ohne Einlochmagnet. MISS zählt einen Schlag ohne Ballbewegung (kurze Luftschlag-Animation). Jede Aufnahme umfasst drei gewertete Pfeile; nur Einlochen oder neun Bahnschläge beenden sie früher. Erst danach wechselt das bestätigte leere Board den Spieler. Eine frühere Entnahme behält den Spieler und die bereits gewerteten Schläge; die verbleibenden Pfeile werden weiter gezählt. Niedrigste Gesamtschlagzahl gewinnt; bei Gleichstand mehr eingelochte Bahnen, anschließend geteilter Platz.

**Schwierigkeit und Zielhilfe sind getrennte Einstellungen.** Die physische Schwierigkeit betrifft Fangradius und Fanggeschwindigkeit des Lochs sowie sichtbare Hindernisabmessungen: Leicht 23/135 und schmaler, Mittel 19/113 in Standardgröße, Schwer 16/98 und größer. Fünf neue, eigenständig gestaltete Herausforderungen der abwechslungsreichen Runde verwenden eine stärker abgestufte Hindernisgröße (72/100/128 %, bei der Zwillingslagune 122 % in Schwer). Das ändert dieselben sichtbaren physischen Konturen, nicht Dartnummern, Ballradius, Ring-Kraft oder Board-Bed. Die ursprünglichen Bahnen behalten ihre zertifizierten Profile (86/100/110 %).

**Zielhilfe Voll** (Standard) zeigt den empfohlenen exakten Dart groß im gelben Zielblock, in allen drei physischen Schwierigkeiten identisch konfigurierbar. Der vorausberechnete Ballweg kann unabhängig abgewählt werden. **Richtung** zeigt nur die grobe Acht-Wege-Richtung zum Loch und eine grobe Entfernung/Kraft (kurz, mittel, weit); Hindernisse können den direkten Weg blockieren. **Aus** zeigt die feste Rose und frei wählbare Würfe, aber keine exakte Empfehlung, Hervorhebung oder versteckten Zielpfad. Bots behalten ihren Solver unabhängig von der Spielerhilfe. Die Empfehlung ist kein garantierter optimaler Gesamtrundenweg; bei nicht sicherer Empfehlung, Boardfehler, Pause oder Pfeilentnahme wird kein falsches Ziel angezeigt. Ein akzeptierter Wurf erscheint in allen Hilfestufen als blau hinterlegter tatsächlicher Treffer und die Hilfe wird anhand der neuen Ballposition aktualisiert. Ring- und Bull-Hinweise sind optional aufklappbar, ohne den primären Zielblock zu verkleinern. Die Endauswertung zeigt Platz, Gesamtschläge, eingelochte Bahnen, Hole-in-Ones und beste Bahn; eine aufklappbare Scorecard listet die Schläge jeder Bahn. Bei identischen Gesamtschlägen und gleicher Anzahl eingelochter Bahnen teilen sich Spieler den Platz.

Fehlende oder widersprüchliche Single-Bed-Daten stoppen den strikten Board-Modus; die Alternative ist für die gesamte Partie vorab explizit wählbar. Manuelle Korrekturen rekonstruieren die aktuelle Aufnahme; im Board-Modus wird nur der physisch noch vorhandene, durch einen frischen eindeutigen Snapshot bestätigte Teil korrigiert, zuvor entfernte gewertete Pfeile bleiben erhalten. Während einer Bot-Aufnahme oder Bot-Übergabe stoppt unerwartete physische Board-Aktivität (auch ein erkanntes Abziehen ohne Pfeile) die Partie sicher; ein bereits geplanter virtueller Wurf darf dann nicht mehr gewertet werden. Die Übergabe erfolgt erst nach einer neu angeforderten, bestätigten leeren Board-Abfrage. Die frühere SVG-Ansicht wurde durch eine perspektivisch projizierte Canvas-Bahn mit originalen generierten Landschaften, Gras/Holz/Granit und vier transparenten Golfer-Posen ersetzt. Die aktive Spielerfarbe ist auf dem Hemd sichtbar; Clubkontakt und Ballpfad bleiben mit der Physik ausgerichtet. Die optionale Alpen-Kurvenbahn und die optionale Scenic-Runde mit fünf Welten (Alpen, Tropen, Canyon, Clockwork und Neon) haben echte segmentbasierte Kollisionen und die jeweils sichtbaren Hindernisse. Alle 22 Standardlayouts bleiben verfügbar; dieselbe präzisere Kontaktphysik gilt auch dort. Die fünf Scenic-Kurven sind in allen drei Schwierigkeitsgraden und beiden Kraftmodellen mit höchstens neun Schlägen ohne Triple oder Bull lösbar; 30 Kombinationen sind deterministisch getestet. Die bisherigen Rundengrößen bleiben erhalten. Hochwertige Grafiken liegen in einem lokal getesteten versionierten Ressourcenpaket ([Bildquellen und Prüfsummen](../mini-golf-art-sources.md)); bei fehlender oder fehlerhafter Ressource erscheint ausdrücklich die Offline-Grafik. Die öffentliche Version spielt ausschließlich eigene prozedurale Geräusche; es gibt standardmäßig keine Hintergrundmusik. Optional kann ein autorisiertes kompatibles lokales Audiopaket mit sieben Effekten und fünf Musikstücken im Startdialog ausgewählt werden, ohne Upload, Speicherung oder öffentliche Verteilung. Effekte und Musik sind getrennt steuerbar. [Audioquellen und Import](../mini-golf-audio-sources.md). Tatsächlicher Live-Board-Test und echte Amateurtests bleiben Praxisprüfungen.

**Ball und Kontakt:** Der sichtbare Ball folgt dem physikalischen Radius von sieben Welt-Einheiten. Die Holz-/Metallbanden beginnen an derselben Innenkante wie die Physik und besitzen ihre sichtbare Stärke ausschließlich außerhalb der Bahn; Kreis- und Rechteckhindernisse verwenden ihre exakten Weltkonturen. Abpraller berücksichtigen tatsächlichen Kreisrand und abgerundete Kontaktgeometrie an Ecken. Wasser und offene Kanten lösen bereits beim ersten Berühren des Ballrands aus; Rücksetzen und Tunnelteleport werden nicht als künstliche geradlinige Bewegung gezeigt. Die flachen Schwung-, Spinner- und Tunnelzonen bleiben bewusst Mittelpunkt-Auslöser. Ein dezent gestrichelter Orientierungskreis im Stand ist keine Kollisionsfläche.

[Konzept und Abnahmeplan](mini-golf-project-plan.md)

## Kursvarianten und Kamera

**Abwechslungsreiche Runde** ist im Startdialog vorausgewählt: 27 normale, gestaltete Bahnen (19 Standard + 4 Scenic + 4 neue Herausforderungen), fünf mögliche Flipper-Finalen, jeweils nach einem Seed in ausgewogenen Themenpools ohne Wiederholung gewählt. Die gesamte Geometrie kann horizontal oder vertikal gespiegelt werden; bei neun ausgewählten Layouts wird jeweils ein begrenzter Hindernisversatz nur bei tatsächlicher Geometrie- und Lösungsprüfung verwendet, sonst bleibt die sichere gespiegelte Vorlage. Alle Spieler spielen dieselben Bahnen, eine Dartkorrektur erzeugt keine neue Runde. In allen vier Bahnauswahlen werden vor dem Start sichere Blickrichtungen deterministisch gewählt, um die erste empfohlene physische Zielzahl pro Bahn möglichst breit und verschieden über die Dartscheibe zu verteilen. Klassisch behält die ursprünglichen Bahnen; Alpen-Kurvenstart und Scenic bleiben unverändert. Neu ausschließlich in der abwechslungsreichen Runde sind Serpentinenpass, Zwillingslagunen, Felskreuzung, Abkürzung und Karussell-Finale. Jede neue Bahn nutzt ein eigenes Hindernisarrangement; Spiegel/Versatz werden nicht als neue Bahn gezählt. Kann ein zukünftiger Variantenkatalog keine qualifizierte Route liefern, wird eine ausdrücklich gekennzeichnete, solver-qualifizierte klassische Runde versucht. Wenn auch diese fehlschlägt, startet die Partie nicht. Die Kameraorientierung und kalibrierte Zielprojektion bleiben pro Bahn für alle Spieler gleich; Spielerwechsel, Fehlschläge, Korrektur, Pause, Wiederverbindung und Bildschirmgröße ändern die physikalische Wurfrichtung nicht. Version 3.15.1 nutzt eine projektive, tiefengestaffelte Navigation-Ansicht: nahe Objekte erscheinen größer, beim Zielen liegt der Ball im Vordergrund; beim Ausholen erweitert sich der Ausschnitt, der Ball wird auf seinem tatsächlichen Weg verfolgt, danach kehrt die Ansicht zur Zielperspektive zurück (bis 4,5-fache Nahansicht, soweit Ball, Loch und Weg sichtbar bleiben). Die Zahlenrose bleibt fest aufrecht; ihre Ziffern weichen nach Möglichkeit entlang ihrer exakten Strahlen sichtbaren Hindernissen, Loch und Fahne aus, ohne die Zuordnung zu verändern. Bei reduzierter Bewegung bleibt die Übersicht statisch. Gleich gute direkte Loch-Treffer bevorzugen den Weg näher zur Lochmitte, nicht die zufällige Reihenfolge der Segmente. Double zeigt die kräftigere Windspur, Triple eine kürzere Feuer-Optik; diese ändern weder Kraft noch Hindernisse.

Die Landschaftsobjekte wurden neu gestaltet: Wasser mit flacher Steineinfassung außerhalb der Gefahrenfläche, tiefem Wasser und animierten Wellen; massivere, geschichtete Wände; bündige Messing-Roller mit Richtungschevrons; metallische Bumper und Slingshots mit bestätigtem Kontaktlicht, drehende Spinner; wehende Zielflagge und dezente Vegetation außerhalb der Bahn. Animierte Oberflächen verändern keine physische Begrenzung oder Schussregel. Der Wandmasken-Aufbau verwendet dieselbe sichtbare Höhe wie die Wand. Bei reduzierter Bewegung bleiben die Dekorationen statisch. Keine neue Musik oder Audioquelle. Das vorhandene Rollgeräusch bleibt identisch und ist um rund 3 dB leiser.

### Optionale Grafikdarstellung für schwächere Geräte

Im Startdialog unter **Erweitert → Grafikdarstellung** ist **Detailreich (Standard)** voreingestellt. Auf einem Gerät mit stockender Darstellung kann der **Leistungsmodus** bewusst gewählt werden: Bahn und Hintergrund werden mit geringerer grafischer Auflösung und weniger kleinen dekorativen Rasendetails dargestellt, während Ball, Zielanzeige, Ringzuordnung, Hilfslinie, Regeln, Wertung und Physik unverändert bleiben. Die gewählte Darstellung ist in der Zusammenfassung sichtbar. Sie gilt für die folgende Partie und bleibt beim Zurückkehren in dieselbe Lobby für weitere Partien erhalten; beim Schließen und erneuten Öffnen der Lobby beginnt die Auswahl wieder mit Detailreich. Keine automatische Umschaltung und keine Speicherung eines globalen Geräteprofils. Der Leistungsmodus ist eine visuelle Qualitätsentscheidung, keine Schwierigkeitsstufe und kein garantierter FPS-Wert. [Technischer Vergleich und Prüfergebnisse](../mini-golf-graphics-performance-r6.md).
## Gameplay-Demo der veröffentlichten Basis (v3.15.1, historisch)

[Full-HD-Demo (54,76 s)](../media/mini-golf-demo-navigation.mp4) zeigt echte normal schnelle Ausschnitte einer vollständig gespielten Browser-Simulation: 37 gewertete Darts, Robin 17 und Alex 20 Schläge, beide jeweils fünf eingelochte Bahnen. MISS ohne Ballbewegung, SB und DB mit unterschiedlichen kurzen Putts, drei Darts und bestätigte Entnahme, D12-Windspur, T12-Feuerspur, sichere S5-Nahsicht und echtes Endergebnis. Keine nachträgliche Wurf- oder Kamerabeschleunigung; Originaleffekte, keine Musik oder externen Aufnahmen. SHA-256 `14af55909ebcc38f4d493d4eaef3a739dd2433f405584565b3b7d62d83574dfa`.

<p><a href="../media/readme/mini-golf-navigation-s5.jpg"><img src="../media/readme/mini-golf-navigation-s5.jpg" width="350" alt="Feste aufrechte Zahlenrose, präziser S5-Putt am Loch"></a> <a href="../media/readme/mini-golf-navigation-wind.jpg"><img src="../media/readme/mini-golf-navigation-wind.jpg" width="350" alt="Tatsächlicher Double-Treffer, cyanfarbene Windspur"></a></p>
<p><a href="../media/readme/mini-golf-navigation-fire.jpg"><img src="../media/readme/mini-golf-navigation-fire.jpg" width="350" alt="Tatsächlicher Triple-Treffer, kürzere Feuerspur"></a> <a href="../media/readme/mini-golf-navigation-miss.jpg"><img src="../media/readme/mini-golf-navigation-miss.jpg" width="350" alt="MISS: ein Schlag, der Ball bleibt liegen"></a></p>
<p><a href="../media/readme/mini-golf-navigation-bull.jpg"><img src="../media/readme/mini-golf-navigation-bull.jpg" width="350" alt="Kurzer Outer-Bull-Putt Richtung Loch"></a> <a href="../media/readme/mini-golf-navigation-result.jpg"><img src="../media/readme/mini-golf-navigation-result.jpg" width="350" alt="Tatsächliches Turnierergebnis zweier Spieler"></a></p>

Die Qualitätssicherung nutzte tatsächliche Browser- und gemockte lesende Board-Manager-Abläufe sowie unabhängige fiktive Anfänger-Perspektiven; ein echter physischer Boardtest und reale Betrachtung aus 2-3 m bleiben offen.

## Gameplay-Demo (v3.15.0, historischer Stand)

[Historische Full-HD-Demo mit Originaleffekten (52,3 s)](../media/mini-golf-demo-v3.15.0.mp4). 18 tatsächliche simulierte Würfe, fünf eingelochte Bahnen, alle fünf Welten mit präziser Kontaktphysik und aktualisiertem Ziel-HUD. Keine Hintergrundmusik, keine externen Aufnahmen. SHA-256 `e4e314d3d928ae270cf787a2ca9d2a92efddfdaebfa6b22bea1d2c7d0dc4bb91`. Physischer Boardtest und reale Betrachtung aus 2–3 m noch offen.

<p><a href="../media/readme/mini-golf-v3.15.0-alpine.jpg"><img src="../media/readme/mini-golf-v3.15.0-alpine.jpg" width="350" alt="Alpenkurve und gelber D13-Zielblock"></a> <a href="../media/readme/mini-golf-v3.15.0-tropical.jpg"><img src="../media/readme/mini-golf-v3.15.0-tropical.jpg" width="350" alt="Tropische Lagunenbahn mit Wasserhindernis"></a></p>

<p><a href="../media/readme/mini-golf-v3.15.0-canyon.jpg"><img src="../media/readme/mini-golf-v3.15.0-canyon.jpg" width="350" alt="Canyon mit tatsächlicher Steinwand"></a> <a href="../media/readme/mini-golf-v3.15.0-clockwork.jpg"><img src="../media/readme/mini-golf-v3.15.0-clockwork.jpg" width="350" alt="Clockwork Gardens mit Schwungfeld"></a></p>

<p><a href="../media/readme/mini-golf-v3.15.0-neon.jpg"><img src="../media/readme/mini-golf-v3.15.0-neon.jpg" width="350" alt="Neon-Finale mit Bumpern und Flipper-Hindernissen"></a> <a href="../media/readme/mini-golf-v3.15.0-hit.jpg"><img src="../media/readme/mini-golf-v3.15.0-hit.jpg" width="350" alt="Blauer Block: tatsächlich erkannter Treffer"></a></p>

## Offizielle Beschreibung (API, wörtlich)

> Play floating island courses and finish with a pinball challenge.
>
> Choose 5, 10, 15 or 20 holes. Easy has wide, obstacle-free fairways
> and forgiving putts. On Medium, about half the holes can be finished
> in one throw. On Hard, only two can.
>
> Aim using the numbers around the ball. Throw near the bull for a soft
> putt or hit a double for a powerful drive. Watch your speed on the
> approach. A fast shot can skip over the hole.
>
> Every round ends with a Pinball Finale on one of three tables. Ride
> the belts, bank off slingshots and set off bumpers and spinners. Each
> table takes at least two darts.
>
> The lowest total score wins. Take your darts out before the next
> player throws.

## Regeln (API-Feld `rules`, wörtlich)

> 1–8 players · 5, 10, 15 or 20 holes including the Pinball Finale ·
> Easy, Medium or Hard · up to 9 strokes per hole. Each dart counts as
> a stroke. The farther from the bull, the harder the shot.

## Nachbau-Notizen (aus Screenshots)

- **Board-Zuordnung:** Das Dartboard ist als halbtransparantes
  Zahlenrad über die rechte Seite der Bahn gelegt (siehe `1.jpg`:
  „HOLE 02 / 05 – Emerald peaks", „AIM BY DIRECTION / DOUBLES HIT
  HARDEST"). Ziel ist nicht die Zahl selbst, sondern **Richtung +
  Ring**: nahe am Bull = weicher Putt, Double-Ring = härtester Schlag.
  Die Entfernung vom Bull bestimmt die Schussstärke.
- **Zustand pro Loch:** Ballposition, Lochposition, Hindernisse
  (z. B. Felsen), Lochname, Loch-Nr./Gesamt, Spielerkarte oben links
  („1 total", „YOUR TURN").
- **Schluss:** Pinball-Finale auf einer von drei Tischen (Belts,
  Slingshots, Bumpers, Spinners), mind. 2 Darts pro Tisch.
- **Gewinner:** niedrigste Gesamtzahl (Strokes).

## Offen / nicht verifiziert

- Exakte Physik (Abpraller, Geschwindigkeit aus Ring/Score abgeleitet)
  und Loch-Layouts pro Schwierigkeitsgrad.
- Wie ein Treffer auf ein Hindernis oder außerhalb der Bahn zählt.
