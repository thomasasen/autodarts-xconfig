# Retro Combat — Nachbau-Doku

- **Typ:** New / Plus, Web-only (Stand der Erfassung)
- **Version:** 0.1.0 · **Spieler:** genau 2 · **Darts pro Wurf:** 3
- **Screenshots:** `../screenshots/retro-combat/` (`cover.jpg`,
  `1.jpg`–`5.jpg`), UI-Dialog: `../ui/retro-combat-detail.png`
- **Medien-URL:** `https://experiences.autodarts.com/public/retro-combat/43f4987c2e59e004/media/`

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
