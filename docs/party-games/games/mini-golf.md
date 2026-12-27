# Mini Golf — Nachbau-Doku

- **Typ:** New / Plus, Web-only (Stand der Erfassung)
- **Version:** 1.1.0 · **Spieler:** 1–8
- **Screenshots:** `../screenshots/mini-golf/` (`cover.jpg`, `1.jpg`–`4.jpg`),
  UI-Dialog: `../ui/mini-golf-detail.png`
- **Medien-URL:** `https://experiences.autodarts.com/public/mini-golf/d6de35b7e4051d04/media/`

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
