# Vault Cracker — Nachbau-Doku

- **Typ:** New / Plus, Web-only (Stand der Erfassung)
- **Version:** 1.0.1 · **Spieler:** 1–8 · **Darts pro Wurf:** 3
- **Screenshots:** `../screenshots/vault-cracker/` (`cover.jpg`,
  `1.jpg`–`5.jpg`), UI-Dialog: `../ui/vault-cracker-detail.png`
- **Medien-URL:** `https://experiences.autodarts.com/public/vault-cracker/b3e41bf1c93385db/media/`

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
