# Autodarts Arcade – Jurybericht, Optimierungsrunde 2

**Kandidat auf Basis v3.15.1 · 31.12.2026 · noch nicht veröffentlicht**

## Auftrag und Abnahmegrenzen

Alle sechs Empfehlungen der ersten [Jury](arcade-optimization-jury-round1.md) wurden als getrennte Arbeitspakete geprüft; der [Abarbeitungsplan](arcade-optimization-round2-plan.md) ist die Statusquelle. Vier unabhängige fiktive Perspektiven (Julia, Markus, Stefan, Sandra) prüfen tatsächliche Kandidatenbilder, nachweisbare Tests und Regeln. Noten sind begründete qualitative Einschätzungen, keine statistische Nutzerstudie. Echte Würfe, menschliche Attraktivität, Klangqualität, Entfernung und reale Aufnahmedauer sind ausschließlich mit freiwilligen Testpersonen vor Ort verifizierbar. Der Board-Status-GET der zuletzt bekannten LAN-Adresse lief in einen Timeout; das ist kein Nachweis eines Hardwaredefekts.

## Veränderungen, Nutzen und Nachweis

| Paket | Was, warum, wie | Nachweis/Status |
|---|---|---|
| R2-1 | Prüfprotokoll für Board, TV, Sound, Standby, Korrektur, Entnahme und echte Messungen. Blindes Verständnis aus 2/3 m, wertungsrelevante Fälle 100 % bestanden; fehlende Hardware-Erkennung nicht zu MISS umdeuten. | Protokoll und frühe Juryprüfung fertig; **Praxistest offen**. |
| R2-2 | Optionales Arcade-Abend-Turnier: 2–4 kompatible Spiele, feste Teilnehmerliste und Modus; Platzierungspunkte statt HP/XP/Golfschläge, geteilte Ränge, sichere Wiederholung nach Abbruch. Retro 2, Cannon gleich große Teams, Vault Battle, Golf 2–8. | 5/5 Domain-Tests; zwei zweistufige Browserketten plus durchgehender Vier-Spiele-Durchlauf (25,76 s), 1/4 bis 4/4, Rangpunkte gesamt 4 bei zwei Teilnehmern, keine Doppelergebnisse, kein Page-Error/unerwarteter Netzwerkrequest, Overlay-Cleanup; Full HD/1024. |
| R2-3 | Freiwilliger Probeturnus: drei ungewertete Übungsdarts, sichtbares Feedback und Korrektur, echte Entnahme/Board-Freigabe vor Matchstart, sichere Barriere auch über Spiellobbywechsel. | 11/11 fokussierte Checks, 3/3 echte Browser-Szenarien mit Simulation und Board-Snapshots; 12 aktuelle UI-Bilder. Physische Hardware bleibt offen. |
| R2-4 | Retro: optionaler Kampfdruck nur Fair/Schwer zur Verkürzung langer Serien; +7 HP ab Paar 7, weitere +7 je vier Paare bis +28, nur tatsächliche Angriffstreffer, beide Spieler gleiche Stufe. Fighter-Traits opt-in mit V4-Umverteilung statt neuen Punkten; Classic unverändert. | 72/72 Fokuschecks; 25.000 gepaarte + 5.000 unabhängige Tempo-Partien, 0 Timeouts, 49,2–51,0 % Starter-Siege. Hard/Best-of-9 Botstufe 1 Median 1.278→324 Aufnahmen (weiterhin sehr lang). V4 Medium 108.000 Spiele 47,2–51,8 %, Kombination Hard 108.000 Spiele 48,6–54,2 %, beide 0 Timeout. Reale Spieler bleiben offen. |
| R2-5 | Cannon Clash: Aufnahmezeit inkl. Abziehen optional 20/35/50/65/90/120 Sekunden wählen; Ziel-XP entsprechend Gruppen-Erwartung, Standard 35 s und Expert-XP unverändert. | 91/91 fokussierte Domain-/Runtime-Checks, Lint, unabhängiger Browser- und Pixel-Retest: 35 s = 1.160 XP/Burg, 65 s = 620 XP/Burg, beide 26 Min. geschätzt. Full HD/1024. **Reale Messung offen.** |
| R2-6 | Lokale optionale Highlights: tatsächlicher Perfect Combo, Hole-in-One, letzter Tresorcode, starker Cannon-Einzelwurf. Keine zweite Wertung, kein MVP, kein Tracking. Korrektur/Reset/Bots/doppelte Namen berücksichtigt. | 149 Regressionen, 21/21 gezielte Korrekturtests, tatsächliche Vault/Retro/Cannon-Endbildprüfung inkl. Rematch, Golf-Domain/View, korrigiertes Hole-in-One und echte geöffnet sichtbare Golf-Karte in verkürzter QA-Einloch-Fixture (Full HD/1024). Keine menschliche Audio- oder Boardabnahme. |

## Kritische Befunde und Nachbesserungen

| ID | Priorität | Befund | Abnahme |
|---|---|---|---|
| R2-J1 | P1 | Probeturnus bei 1024×600: untere Aktionstasten abgeschnitten, frühere Bildstichproben teils unklarer Probehinweis. | Kompaktes Dialoglayout, explizite Schriftfarben; Bounding-Box-Tests und 12 echte Kandidatenbilder bestanden. |
| R2-J2 | P1/P2 | Probe: Vault bei früh geöffnetem Code irrtümlich Folge-Darts als Matchende bezeichnet; SB/DB und doppelte MISS-Präfixe unklar; Test-Selector konnte zweiten statt dritten Dart korrigieren. | Korrektes Code-Folgefeedback, ausgeschriebene Bulls, deutsches Überwerfen, eindeutige Selektoren und expliziter Erst-/Drittdart-Nachweis. |
| R2-J3 | P1 | Turnier darf keine Teilnehmer aus unpassenden Spielen still entfernen, keine Doppelwertung durch alte Ereignisse und kein erfundenes Ranking bei Abbruch. | Kompatibilitätsregeln vor Start, eindeutige Teilnehmer-ID/Startplatznummer, expliziter Sieger/Draw, Versuchstoken, valide Ranggruppen, transparente Anpassungen und deutsche Fehler. |
| R2-J4 | P2 | Turnier-Startansicht klein/acht Spieler, Aktionsbuttons knapp und Singular falsch. | Kompakter 1024-Modus, scrollbare Liste und sticky Bedienelemente, 2/8er Bounding-Checks, korrekte Rangpunkt-Form. Jury-Retest grün. |
| R2-J5 | P1 | Vault-Highlight-Details nicht anklickbar, da Ergebniscontainer pointer-events:none. | Gezielte Pointer-Freigabe nur der Karte; tatsächlicher Browser-Click, langer Name und Rematch auf 1024/Full HD geprüft. |
| R2-J6 | P2 | Highlights: fehlender echter Rematch-Test und Korrektur des Highlight-Auslösers; gleiche Namen. | Echter Retro-Rematch, Golf-Hole-in-One zu MISS, Vault-Battle geänderter physischer Snapshot fail-stop/no card, Cannon Undo; Startplatz bei Namensgleichheit. 21/21 Fokuschecks. |
| R2-J7 | P1 | Retro: zusätzliche V2/V3-Punkte verzerrten Matchups; keine Übernahme ohne Evidenz. | V2/V3 verworfen; V4 netto-null, 108.000 gepaarte Spiele, Fighter0 pro Zelle 47,2–51,8 %, kein Timeout. |
| R2-J8 | P1 | Retro: Kampfdruck im Detailtext zu klein und Highlight-Summary bei 1024 abgeschnitten. | Druck-Badge direkt bei Angriffszielen, Highlight-Karte in erreichbarem Control-Tray; echter 1024-Click, sichtbare Combo, Rematch entfernt Karte. Jury-Retest grün. |

## Jury-Bewertung

| Optimierung | Julia (Anfängerin) | Markus (Gelegenheitsspieler) | Stefan (erfahren) | Sandra (Gruppe) |
|---|---:|---:|---:|---:|
| Arcade-Abend-Turnier | 2,0 | 1,5 | 1,2 | 1,1 |
| Probeturnus | 2,0 | 2,0 | 1,1 | 1,1 |
| Retro Combat: Tempo und Fighter-Eigenschaften | 2,0 | 1,5 | 1,2 | 1,3 |
| Cannon Clash: Zeitwahl* | 2,0 | 2,0 | 1,2 | 1,2 |
| Persönliche Highlights | 2,0 | 1,5 | 1,1 | 1,2 |

**Digitales Mittel: 1,51 (gut bis sehr gut).** Alle vier Perspektiven geben grünes Licht zur Vorlage an Thomas. *Cannon-Zeitwahl: menschliche reale Dauer nicht gemessen; die Noten beziehen sich auf das Konzept und verifizierte Softwareeffekte. Die physische Praxis R2-1 erhält keine simulierte Schulnote.*

Julia bevorzugt den kurzen optionalen Einstieg ohne Vorkenntnisse; Markus sieht Mehrwert in den abwechslungsreichen Spielkombinationen. Stefan bewertet die transparenten Rangpunkte und die überprüfbaren Fair-Gegenrunden besonders gut; Sandra lobt die nachvollziehbare gemeinsame Rangliste und sicher erhaltene Wertung bei Abbruch. Die Jury bewertet keine praktische Audioqualität oder tatsächliche Entfernungssicht. Noch sinnvolle, nicht blockierende Ideen: einen kleinen Dartboard-Zonen-Ausschnitt im Probeturnus als freiwillige visuelle Lernhilfe, reale Lesbarkeit und Gruppendauer messen und bei acht Spielern einen zusätzlichen Scrollhinweis prüfen, falls noch nicht ausreichend sichtbar. Keine künstliche Aufwertung durch erfundene Nutzerstimmen.

## Integrierte Regression und verbleibende Punkte

Integrierte Vollregression: **2.018/2.018 Tests**, 171 Testdateien, 2 parallele Worker, 197,1 s Testlauf; Syntax 517 JavaScript-Dateien und 2 JSON, Lint grün. Reproduzierbarer Source-Bundle-Test unter unverändertem 25-MiB-Cap: 23.906.164 Bytes, 2.308.236 Bytes Reserve (rund 2,20 MiB), SHA-256 `af85dfcdab6964cdfd6d593821a6b8e0437e2142aeccff0c9f1b9b591c482530`. Gegen Runde 1 lediglich 49.981 Bytes mehr. Kein Release-Build/Dist-Refresh, Commit oder Push. Der frühere Mutation-Gate-Nachweis für X01/Cricket bleibt historisch gültig; diese Regelmodule wurden in Runde 2 nicht verändert. Sonar-Erstscan: Reliability C wegen genau drei S2757-Befunden (mehrdeutig formatierte Verneinung direkt nach Zuweisung) im Probeturnus. Logisch identische Boolean-Ausdrücke eindeutig geschrieben; danach 11/11 fokussierte Tests, 3/3 wirkliche Browser-Szenarien, Scoped-Lint und doppelt identischer Source-Bundle grün. Vollregression war unmittelbar davor 2.018/2.018; keine erneute Vollsuite nur wegen dieser äquivalenten Formaländerung. Sonar-Retest: **PASSED**, unabhängiger Serverstatus OK; neue Reliability/Security/Maintainability/Security Review A, 0 neue Bugs, 0 offene Vulnerabilitäten, 0 neue Blocker/Kritische, 0,0 % neue Duplikation. 111 nicht-gating Code-Smells seit vorheriger Versionsbasis (Runde 1 und 2 zusammen) bleiben als technische Wartungshinweise, keine pauschale Bereinigung beauftragt. Analyse eines uncommitteten Kandidaten mit erwarteten SCM-Blame-Hinweisen; commitgebundener Release-Check gesondert.

### Nächster sinnvoller Schritt

Ein echter gemeinsamer Board-/TV-Abend gemäß [Praxistestprotokoll](arcade-optimization-round2-practice.md), zuerst Probe/Einzelrunde und danach Arcade-Abend. Die simulierten Fairnesswerte können die menschliche Spielerfahrung, subjektiven Sound und reale Aufnahmezeit nicht ersetzen. Praktische Erkenntnisse dienen zur späteren Kalibrierung, nicht zum voreiligen Überschreiben der Standards. Die installierte/veröffentlichte Version bleibt unverändert; Release ist eine eigene Entscheidung.

### Vertiefende Nachweise

- [Arcade-Abend und Punkte](arcade-tournament.md)
- [Probeturnus](arcade-practice.md)
- [Persönliche Highlights](arcade-highlights.md)
- [Retro technische Evidenz](games/retro-combat-round2-evidence.md) und [reales Retro-Spieltestprotokoll](games/retro-combat-round2-playtest.md)
- [Cannon Clash Regeln und Aufnahmezeit](games/cannon-clash.md)