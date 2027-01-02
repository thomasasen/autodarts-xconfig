# Retro Combat R5 – ein zusammenhängender Tritt

**Status:** isolierter Review-Kandidat, keine Veröffentlichung. R4 bleibt unangetastet.

## Befund

Die Beobachtung trifft zu: Jeder der drei generischen Tidal-Kicks konnte als zwei Kicks aussehen, obwohl der Reducer nur einen Dart und einen Schaden verarbeitet. Die generische Rendersequenz ließ nach dem ersten Zurücknehmen des Beins erneut die ausgestreckte Pose aktiv werden. R4-Mount-Beispiel S1: Roundhouse → Lowkick → Roundhouse, exakt 7 HP. Auch die beiden MISS-Animationen im Originalfilm zeigten dieselbe visuelle Wiederholung.

## Kleine Änderung

Nur die Nachkontakt-Pose in `src/features/retro-combat/animation.js` geändert. Bodenkick: Chamber → Extension/Kontaktframe 0,1,2 → Chamber → Guard → Retreat. Sprungkick: Jump → Extension/Kontaktframe 0,1,2 → Jump → Land → Retreat. Kein Rücksprung zur Extension. Keine neuen Assets, keine Regel-, HP-, Kontakt-, Shake-, Sound- oder Zeitänderung. Signature-Attacken, separate Perfect-Combo und separater Finisher bleiben unverändert. R4s normale/entscheidende Inferno-Uppercut-Zeitbasis bleibt erhalten.

## Evidenz

39/39 gezielte Tests; der hinzugefügte Regressionstest war vor dem Fix reproduzierbar rot und prüft nachher je drei Kickarten und zwei Richtungen, Angriff, Block und KO, drei Kontaktframes, exakt ein Impact-/Sound-Ereignis. Vorhandene Tests decken weiterhin alle 16 Double-/Triple-Signaturen beider Richtungen, Combo/Finisher, reduzierte Bewegung und R4-KO-Zeitbasis ab. Datei-Lint und `git diff --check` grün.

Reproduzierbarer tatsächlicher UI-A/B: eigenständiger Test `D:\Autodarts-CI\retro-motion-r5-evidence\kick-r5-ab.mjs`, aus R5-Repo mittels `Get-Content <Pfad> -Raw | node --input-type=module`. Tatsächlicher Produktionsmount, Hard, Mensch/Mensch, je drei S-Treffer derselben Angriffsnummer, jeweils 7 HP ohne Combo. Feste Seeds 7 (Tidal links), 30 (rechts), keine Netzwerk-/Browserfehler, kein Board und kein Ton. Derselbe Dartverlauf pro Richtung in beiden Builds:

| Richtung | Tritte | R4 zusammenhängende Extensionen | R5 | HP Gegner |
|---|---|---:|---:|---|
| Links | Hoch, Tief, Sprung | 2/2/2 | 1/1/1 | 100→93→86→79 |
| Rechts | Sprung, Tief, Hoch | 2/2/2 | 1/1/1 | 100→93→86→79 |

`r4-tidal-0/1-trace.json` und `r5-tidal-0/1-trace.json` enthalten die exakte Pose-/Impact-/HP-Zeitfolge. Raw-WebM jeweils separat. `RetroCombat_R5_Tidal_Einzeltritte.mp4`: unveränderte Echtzeitspielsequenzen (links, dann rechts), stumm, H.264, Full HD, 17,96 s. Nur Videokodierung/Verkettung, keine synthetischen Treffer, Zeitlupenänderungen oder zusammengesetzten Kampfposen. SHA-256 `ABF73AA769230DBC761507D646F931E3F69DA3FF20D822CBBEA961102368A7EE`. Film dient visueller Prüfung; kein physisches Board- oder Audio-Abnahmeversprechen.

## Prüfkommando

```powershell
node --test tests/runtime/retro-combat-animation.test.js tests/runtime/retro-combat-decisive-motion.test.js tests/runtime/retro-combat-directional-motion.test.js
node node_modules/eslint/bin/eslint.js src/features/retro-combat/animation.js tests/runtime/retro-combat-animation.test.js
git diff --check
```