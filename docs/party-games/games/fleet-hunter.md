# Fleet Hunter — Nachbau-Doku

- **Typ:** New / Plus, Web-only (Stand der Erfassung)
- **Version:** 1.0.1 · **Spieler:** 1–8 · **Darts pro Wurf:** 3
- **Screenshots:** `../screenshots/fleet-hunter/` (`cover.jpg`,
  `1.jpg`–`3.jpg`), UI-Dialog: `../ui/fleet-hunter-detail.png`
- **Medien-URL:** `https://experiences.autodarts.com/public/fleet-hunter/e5dfcd3901e3061a/media/`

## Offizielle Beschreibung (API, wörtlich)

> Scan the waters, find the hidden ships and keep your fleet afloat.
>
> Choose Easy, Medium or Hard before starting: the harder the level, the
> more accurate your throw has to be. Then pick 3, 5 or 7 ships per player.
>
> Ships are hidden at random across the board. Throw up to 3 darts per
> turn to track down your opponent's ships: small ships sink after one
> hit, medium after two and large after three. Every hit scores a
> point – just be careful not to sink your own!
>
> Playing solo? Sink the whole fleet to finish. Playing with friends?
> Lose your fleet and you're out – the last fleet afloat wins.

## Regeln (API-Feld `rules`, wörtlich)

> 1–8 players · 3, 5 or 7 hidden ships per player · Easy / Medium / Hard
> accuracy. Small ships take 1 hit, medium 2 and large 3; every hit
> scores 1 point. All ships can be damaged, including your own. Throw
> up to three darts, then take them out before the next player.
> Eliminated players are skipped. In solo, destroy the hidden fleet to
> finish; in multiplayer, the last fleet afloat wins.

## Nachbau-Notizen (aus Screenshots)

- **Board-Zuordnung:** Board als Radar-Overlay mit den 20 Segmenten
  (siehe `1.jpg`): Schiffe liegen auf Segmenten/Ringen, werden erst
  nach einem Treffer sichtbar. Legende: Speedboat = 1 Treffer,
  Submarine = 2, Carrier = 3.
- **HUD:** Spielerflotten („4 ships · 3 pts"), „THIS VISIT"-Dartwerte,
  „RADAR ACTIVE – TURN 2 – MEDIUM · 5 SHIPS – FRIENDLY FIRE ON",
  Take-Out-Banner zwischen Würfen.
- **Friendly Fire:** Eigene Schiffe sind genauso treffbar – für die
  Hit-Prüfung sind *alle* Flotten relevant, nicht nur die des Gegners.
- **Solo vs. Multi:** Solo gegen eine versteckte Flotte; Multi =
  Elimination („last fleet afloat wins"), ausgeschiedene Spieler werden
  übersprungen.

## Offen / nicht verifiziert

- Ob ein Schiff mehrere Segmente belegt (Ausdehnung über Ringe).
- Was „accuracy" bei Easy/Medium/Hard exakt ändert (Trefferfenster?
  Sichtbarkeit?).
- Ob ein Treffer nur Single-Ringe zählt oder auch Double/Triple.
