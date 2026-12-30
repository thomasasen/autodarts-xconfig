# Mini Golf — Nachbau-Doku

- **Typ:** New / Plus, Web-only (Stand der Erfassung)
- **Version:** 1.1.0 · **Spieler:** 1–8
- **Screenshots:** `../screenshots/mini-golf/` (`cover.jpg`, `1.jpg`–`4.jpg`),
  UI-Dialog: `../ui/mini-golf-detail.png`
- **Medien-URL:** `https://experiences.autodarts.com/public/mini-golf/d6de35b7e4051d04/media/`


## Mini Golf (Lokal) – ab xConfig 3.15.0

Eigenständige, originale lokale Variante: 1–8 Menschen/Bots, 5/10/15/20 Löcher (19 normale Layouts und drei Flipper-Finalen), vier exakte Kraftzonen oder ausdrücklich gewählter Drei-Kraft-Kompatibilitätsmodus. Die Zahl gibt die Richtung der echten Dartscheibe an (20 oben, 6 rechts, 3 unten, 11 links); Single innen ist leicht, Triple mittel, Single außen kräftig, Double stark. Bulls sind kurze, physikalische Putts zum Loch; MISS zählt ohne Bewegung. Jede Bahn endet beim Einlochen oder nach neun Schlägen. Erst das bestätigte leere Board wechselt den Spieler. Niedrigste Gesamtschlagzahl gewinnt; bei Gleichstand mehr eingelochte Bahnen, anschließend geteilter Platz.

Alle drei Schwierigkeiten zeigen den aktuell empfohlenen exakten Dart (z. B. D13 - DOUBLE, S13 innen/außen, T13, SB oder DB) groß im kontrastreichen gelben Zielblock. Leicht zeigt zusätzlich den tatsächlichen vorausberechneten Ballweg mit Zielmarke und ggf. Bandenhinweis; Mittel zeigt keine Linie, behält die Kraftzonenlegende. Schwer zeigt nur Zielblock und Richtungskompass. Die Empfehlung ist kein garantierter optimaler Gesamtrundenweg; bei nicht sicherer Empfehlung, Boardfehler, Pause oder Pfeilentnahme wird kein falsches Ziel angezeigt. Ein akzeptierter Wurf erscheint als blau hinterlegter tatsächlicher Treffer und die Empfehlung wird anhand der neuen Ballposition aktualisiert. Fehlende oder widersprüchliche Single-Bed-Daten stoppen den strikten Board-Modus; die Alternative ist für die gesamte Partie vorab explizit wählbar. Manuelle Korrekturen rekonstruieren den aktuellen Besuch. Die frühere SVG-Ansicht wurde durch eine perspektivisch projizierte Canvas-Bahn mit originalen generierten Landschaften, Gras/Holz/Granit und vier transparenten Golfer-Posen ersetzt. Die aktive Spielerfarbe ist auf dem Hemd sichtbar; Clubkontakt und Ballpfad bleiben mit der Physik ausgerichtet. Die optionale Alpen-Kurvenbahn und die optionale Scenic-Runde mit fünf Welten (Alpen, Tropen, Canyon, Clockwork und Neon) haben echte segmentbasierte Kollisionen und die jeweils sichtbaren Hindernisse. Alle 22 Standardlayouts bleiben verfügbar; dieselbe präzisere Kontaktphysik gilt auch dort. Die fünf Scenic-Kurven sind in allen drei Schwierigkeitsgraden und beiden Kraftmodellen mit höchstens neun Schlägen ohne Triple oder Bull lösbar; 30 Kombinationen sind deterministisch getestet. Die bisherigen Rundengrößen bleiben erhalten. Hochwertige Grafiken liegen in einem lokal getesteten versionierten Ressourcenpaket ([Bildquellen und Prüfsummen](../mini-golf-art-sources.md)); bei fehlender oder fehlerhafter Ressource erscheint ausdrücklich die Offline-Grafik. Die öffentliche Version spielt ausschließlich eigene prozedurale Geräusche; es gibt standardmäßig keine Hintergrundmusik. Optional kann ein autorisiertes kompatibles lokales Audiopaket mit sieben Effekten und fünf Musikstücken im Startdialog ausgewählt werden, ohne Upload, Speicherung oder öffentliche Verteilung. Effekte und Musik sind getrennt steuerbar. [Audioquellen und Import](../mini-golf-audio-sources.md). Tatsächlicher Live-Board-Test und echte Amateurtests bleiben Praxisprüfungen.

**Ball und Kontakt:** Der sichtbare Ball folgt dem physikalischen Radius von sieben Welt-Einheiten. Die Holz-/Metallbanden beginnen an derselben Innenkante wie die Physik und besitzen ihre sichtbare Stärke ausschließlich außerhalb der Bahn; Kreis- und Rechteckhindernisse verwenden ihre exakten Weltkonturen. Abpraller berücksichtigen tatsächlichen Kreisrand und abgerundete Kontaktgeometrie an Ecken. Wasser und offene Kanten lösen bereits beim ersten Berühren des Ballrands aus; Rücksetzen und Tunnelteleport werden nicht als künstliche geradlinige Bewegung gezeigt. Die flachen Schwung-, Spinner- und Tunnelzonen bleiben bewusst Mittelpunkt-Auslöser. Ein dezent gestrichelter Orientierungskreis im Stand ist keine Kollisionsfläche.

[Konzept und Abnahmeplan](mini-golf-project-plan.md)

## Aktuelle Gameplay-Demo (v3.15.0)

[Aktuelle Full-HD-Demo mit Originaleffekten (52,3 s)](../media/mini-golf-demo-v3.15.0.mp4). 18 tatsächliche simulierte Würfe, fünf eingelochte Bahnen, alle fünf Welten mit präziser Kontaktphysik und aktualisiertem Ziel-HUD. Keine Hintergrundmusik, keine externen Aufnahmen. SHA-256 `e4e314d3d928ae270cf787a2ca9d2a92efddfdaebfa6b22bea1d2c7d0dc4bb91`. Physischer Boardtest und reale Betrachtung aus 2–3 m noch offen.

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
