# Cannon Clash – Optimierungsrunde 1: Entwicklung und technische Nachweise

Baseline: xConfig v3.15.1, `1d11732584cbeb7822a12c99f85c2c452aa2c0f7`. Kandidat im isolierten Entwicklungscheckout (kein Release). Datum: 2026-12-31. Freigabe D2/D5: Fair-Antwort und optionaler Zielbonus +15/maximal +30, Classic bleibt verfügbar.

## Abnahme vor Browserprüfung

| Paket | Nachweis | Ergebnis |
|---|---|---|
| C1 – Teamfairness | 192 festgelegte Trace-Paare und 616 gepaarte Seed-/Level-/Gruppengrößen-Fälle | 0 abweichende Fair-Sieger bei Startseitentausch; jeder Fair-Fall gleiche Teamaufnahmen. Startseitensieg Classic 758/1232 (61,5 %) versus Fair 609/1232 (49,4 %), 14 Unentschieden. Bei Classic 142/616 Siegerwechsel. |
| C2 – Zeitmodell | 2/3/4/8 Teilnehmer bei 20/54/90 PPR, Expert-Pool; zusätzliche 2/4/6/8 Teilnehmer × 3 PPR × 3 Presets × 64 Seeds | Zeitpreset nicht an Gesamtspielerzahl gekoppelt. Synthetische Median-Minuten Kurz/Normal/Lang = Anfänger 11,7/23,3/42,0; Mittel 12,8/25,7/46,7; Fortgeschritten 12,8/24,5/44,3. Keine Echtzeitmessung. |
| C3 – Taktik | 6 Bot-Level × 10 Ziele × bis zu 3 Aim-Optionen × 1000 Aufnahmen; genaue Feldkorrektur, Bonusdeckel, Bull | Zielstrategie besser für Level 1/3/5/7/9/11 in 8/9/9/7/5/4 von 10 Fällen, schlechter in 1/0/0/2/4/5, je 1 gleich. Kein für alle Ziele/Level dominantes Targeting. |
| C4 – Feedback | Bestehende Legacy/HUD-/Audio-Regression, faire visuelle und akustische Ereignisse, Bonus-Voll-Hinweis | Vorläufiges 0 ist keine Endruine und kein finaler Sieg; finales Audio einmal; bei Gleichstand neuer sichtbarer Stechenstatus. Browser-Darstellung wird gesondert geprüft. |
| U1 – Cannon-Anbindung | Realistische synthetische Board-Snapshot-Sequenz S20 → D10 bei gleichem Wert, Pause, frischer identischer Poll, Takeout | Wert und Feld getrennt, dritter Dart bleibt korrigierbar, kein falscher Abzug. Demo-Tastaturhilfe/Beenden-Bestätigung und Vollbild/Wake-Lock über gemeinsamen Adapter. |

Die Teamfairness bedeutet ausdrücklich nicht gleiche persönliche Dartanzahl bei 3:2 Teams. Frühes Abziehen verzichtet auf ausstehende Darts, keine zusätzliche Aufnahme. Bei normaler Fair-Aufnahme kann die gegnerische Burg vorläufig auf 0 stehen, bevor die gleichwertige Teamantwort beendet ist. Ein Stechen nutzt reine Aufnahmesummen; Gleichstand nach drei Stechrunden endet unentschieden. Classic + Expert + 180 XP reproduziert ursprüngliche Blau-Startseite und Spielerzahl × XP.

## Reproduzierbarkeit

```powershell
node --test --test-force-exit tests/domain/cannon-clash-rules.test.js tests/domain/cannon-clash-match.test.js tests/runtime/cannon-clash.test.js tests/runtime/cannon-clash-board.test.js tests/runtime/cannon-clash-live.test.js tests/runtime/cannon-clash-audio.test.js
node scripts/simulate-cannon-clash-fairness.mjs
node scripts/simulate-cannon-clash-balance.mjs
node scripts/simulate-cannon-clash-duration.mjs
```

156/156 gezielte Tests bestanden am 31.12.2026 (6 neue Domain-Tests, 2 neue UI-/Board-Tests); gezieltes ESLint und `git diff --check` ohne Befund. Nach Jury-Feedback zur Bonusanzeige beide neuen Runtime-Tests erneut grün. JSON-Rohberichte: `test-results/cannon-clash-optimization/fairness.json`, `tactic-balance.json`, `duration.json` (lokale Testartefakte).<br>

Die Simulation verwendet bekannte unabhängige Score-Streams, modellierte Bot-Streuung und angenommene Aufnahmezeit; die 264 gemischten Profilfälle wechseln simulativ zwischen zwei Fähigkeitsstufen. Sie ersetzen weder reale Mensch/Bot-Partien noch eine Blindprobe am physischen Board oder einem TV in Dart-Entfernung. Das Zeitmodell ist explizit eine unverbindliche Schätzung. Die kanonische Anleitung bleibt [cannon-clash.md](games/cannon-clash.md).

## Abschließende Browserprüfung und Nachbesserung

`node --test e2e/cannon-clash-optimization.node.mjs` (Offline-Fixture, tatsächliches gemountetes Feature; kein physisches Board): 1/1 bestanden, erneut 1/1 nach Korrektur des finalen Stechenscores und kompakter, überlauffreier Feldanzeige. Kein Page-Error. Nach Wiederherstellung der versehentlich gekürzten Arbeitsdatei 82/82 Runtime-Tests erneut bestanden; gezieltes ESLint erneut grün.

Kontrolliert: Classic-/Taktik-Lobby, Bonuslimit +30, vorläufige 0 XP ohne Endruine, Stechen, Pause/Fortsetzen, endgültiger Sieger ausschließlich nach Antwortaufnahme, finaler Stechenstand (Blau 180:0 Rot), kein aktiver Spieler nach Spielende, sichtbare HUD-Bereiche bei 1024×600 und 1920×1080. Finale PNGs und stummes 1280×720-Originalvideo sind lokal unter `test-results/cannon-clash-optimization/` zusammen mit `timeline.json` gespeichert. Bilder nochmals visuell geprüft. Fair-/Taktik-Regeln sind nur lokale Arcade-Wertungen.

**Letztes Jury-Feedback (P2):** Lobby trennt nun eindeutig „Punktewertung“ (Classic/Dartwert oder Taktik/Zielbonus) vom „Spielabschluss“ (Sofort-KO/Classic oder Fair/gleiche Aufnahmen). Keine Regeländerung. 3/3 gezielte DOM-Tests einschließlich Auswahltexten, unverändertem Default, Taktik-Fair-Zwang und Rückwahl, XP-Regler und Board-Korrektur bestanden; ESLint grün.

Lobby-only-Browser-Retest: `CANNON_LOBBY_ONLY=1 node --test e2e/cannon-clash-optimization.node.mjs` (PowerShell: `$env:CANNON_LOBBY_ONLY='1'` separat setzen), 1/1 grün in 3,27 s, vier aktualisierte Screenshots in 1920×1080 und 1024×600, keine abgeschnittenen Auswahlfelder. Visuelle Nachprüfung erfolgreich; bei 1024×600 ist das längere Lobby-Formular wie zuvor vertikal scrollbar. Der unveränderte Gameplay-Abschnitt der vorherigen Aufnahme bleibt gültig.
