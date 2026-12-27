# Cannon Clash — Nachbau-Doku

- **Typ:** New / Plus, Web-only (Stand der Erfassung)
- **Version:** 1.0.0 · **Spieler:** 2–8 · **Darts pro Wurf:** 3
- **Screenshots:** `../screenshots/cannon-clash/` (`cover.jpg`,
  `1.jpg`–`4.jpg`), UI-Dialog: `../ui/cannon-clash-detail.png`
- **Medien-URL:** `https://experiences.autodarts.com/public/cannon-clash/3c77aa3fbefed209/media/`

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
- Sichtbare Zerstörungsstufen der Burgen pro XP-Schwelle.
