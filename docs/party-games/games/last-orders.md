# Last Orders — Nachbau-Doku

- **Typ:** New / Plus, Web-only (Stand der Erfassung)
- **Version:** 1.0.1 · **Spieler:** 2–8 · **Darts pro Wurf:** 3
- **Screenshots:** `../screenshots/last-orders/` (`cover.jpg`,
  `1.jpg`–`5.jpg`), UI-Dialog: `../ui/last-orders-detail.png`
- **Medien-URL:** `https://experiences.autodarts.com/public/last-orders/1af5a58ef4b5e15b/media/`

## Offizielle Beschreibung (API, wörtlich)

> Pour. Steal. Sabotage. Repeat. First to three perfect pours wins.
>
> Choose Classic, Party or Mayhem to decide how often the barman mixes
> things up.
>
> Throw up to 3 darts per turn to fill your glass – the higher you
> score, the more you pour. Hit the bull? Steal from the fullest glass.
> Miss the board? Lose a sip. Get it right to the brim for a perfect
> pour – just be careful not to overfill, or half your drink spills.
> Make sure you keep an eye on the barman – he might just ruin your round!
>
> Make sure you pull your darts from the board before the next player
> steps up. First to 3 perfect pours wins. Last orders, please!

## Regeln (API-Feld `rules`, wörtlich)

> 2–8 players, three darts per visit. Every dart pours its score in ml:
> single × 1, double × 2, triple × 3. Outer bull steals up to 25 ml and
> inner bull up to 50 ml from the fullest rival; a miss costs 20 ml.
> 170–200 ml is a perfect pour: a golden cap, and an empty glass. Over
> 200 ml the glass spills back to 100 ml. Random events shake up the
> bar; Classic, Party and Mayhem set how often. First to three golden
> caps wins.

## Nachbau-Notizen (aus Screenshots)

- **Keine Board-Grafik nötig:** Nur Dartwert × Ring-Multiplikator.
  HUD (`1.jpg`): ein Glas pro Spieler mit ml-Anzeige (128/185/60/168 ml),
  Runden-Anzeige („ROUND 4"), letzte Würfe („T20 +60 ml", „S10 +20 ml"),
  Golden-Cap-Zähler („FIRST TO 3 PERFECT POURS").
- **Zustandsregeln:**
  - Endstand 170–200 ml nach dem Wurf = Perfect Pour → goldener Cap,
    Glas wird geleert (0 ml).
  - Über 200 ml → Glas fällt auf 100 ml zurück.
  - Outer Bull: bis 25 ml vom vollsten Gegner stehlen; Inner Bull:
    bis 50 ml. (Wieviel genau – „up to" – ist offen, siehe unten.)
  - Board-Miss (0): −20 ml.
- **Events:** „Happy Hour! Double Beer – on every regular hit"
  (`1.jpg`). Classic / Party / Mayhem steuern nur die Ereignis-Häufigkeit.
- **Gewinner:** Erster mit 3 goldenen Caps.

## Offen / nicht verifiziert

- Steal-Menge bei Bull exakt (Fixwert, prozentual, oder min(25, Glasstand)?).
- Vollständige Event-Liste (Happy Hour, Barman-Sabotage u. a.).
- Reihenfolge der Prüfung: Perfect-Pour-Check pro Dart oder erst nach
  dem Wurf? (Screenshot zeigt 185 ml mitten im Wurf – „2 darts remaining".)
