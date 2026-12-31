# Autodarts Arcade – Jurybericht, Optimierungsrunde 1

**Kandidat auf Basis v3.15.1 · 31.12.2026 · noch nicht veröffentlicht**

## Prüfauftrag und Grenzen

Vier unabhängige fiktive Spielerrollen bewerteten die echte Kandidaten-Oberfläche, Bildschirmaufnahmen, Regel-Dokumentation und reproduzierbare Tests. Keine Mitgliedschaft in echten Studios, keine behaupteten menschlichen Spiele am Board. Noten sind begründete qualitative Einschätzungen, keine Statistik. Die Schlussbewertung gilt für den getesteten Kandidaten; vor dem öffentlichen Release bleiben die von Thomas gewünschte Demo-Freigabe und die physische Board-/TV-Prüfung gesondert sichtbar.

- **Julia:** Dart-Anfängerin, kein IT-Fachwissen; erste Partie ohne Anleitung.
- **Markus:** Gelegenheitsspieler; verständliche Regeln, Spieltempo, Abwechslung.
- **Stefan:** erfahrener Dartspieler; taktische Entscheidungen, fairer Wettbewerb.
- **Sandra:** gesellige Mehrspielerrunde, wechselnde Fähigkeiten, Fehlerkorrektur.

## Noten der unabhängigen Jury (1 = sehr gut; 6 = ungenügend)

| Spiel | Julia | Markus | Stefan | Sandra |
|---|---:|---:|---:|---:|
| Mini Golf | 2 | 2 | 1 | 1 |
| Vault Cracker | 2 | 2 | 2 | 1 |
| Retro Combat | 2 | 2 | 2 | 2 |
| Cannon Clash | 2 | 2 | 1 | 2 |

Gesamtmittel 1,75 (gut). Die unabhängigen Teilnoten sind bewusst konservativ und wurden nicht nachträglich aufgewertet. Julia/Markus detaillierte Noten: Verständnis / Lesbarkeit / Spielfluss / erwarteter Spaß / Fairness.

| Spiel | Julia | Markus |
|---|---|---|
| Mini Golf | 2 / 2 / 2 / 2 / 2 | 1 / 2 / 2 / 1 / 2 |
| Vault Cracker | 1 / 1 / 2 / 2 / 2 | 1 / 1 / 2 / 2 / 2 |
| Retro Combat | 2 / 2 / 3 / 2 / 2 | 2 / 2 / 3 / 1 / 1 |
| Cannon Clash | 2 / 2 / 2 / 2 / 2 | 2 / 2 / 1 / 2 / 1 |

Audioqualität: **nicht separat benotet**. Die aktuellen Browser-Rohclips waren stumm/offline; vorhandene Audio-Runtime-Tests überprüfen Auslösung/Timing, nicht subjektive Klangqualität. Für alle Spiele bleibt die echte Lesbarkeit aus 2–3 m offen.

## Design- und Entwicklerprüfung

- **Alex – Kampfregeln/Animation:** Fair-Gegenrunde mit identischen Zielen, abwechselnder Eröffnung, Classic-Zielgenerator identisch. 165 Zellen (3 Schwierigkeitsgrade × 11 Botstufen × 5 Serien) × 1.000 gepaarte Spiele, 48,7–51,1 % Starter-Siege, kein Timeout. Keine perfekte menschliche Informationssymmetrie: der Antwortspieler kennt die vorläufige gegnerische Leistung. Fair vergleicht gleiche Wurfchancen, nicht gleiches Wissen.
- **Ben – Strategie/Simulator:** 616 gepaarte Cannon-Fälle. Fair 609/1232 Starter-Siege (49,4 %, 14 Unentschieden; ohne Draws genau 50 %), Classic 758/1232 (61,5 %). Keine ungleichen Teamaufnahmen in Fair. Taktik-Zielbonus +15, maximal +30; Zielstrategie bei sechs geprüften Botstufen in vier bis neun von zehn Zielvarianten besser als T20. Nicht alle Ziele sind für jeden Spieler optimal – bewusste Taktik.
- **Mia – Golf/UX:** 3×3 Kombinationen physische Schwierigkeit × Zielhilfe; fünf neue eigenständige Bahnen. 600 qualifizierte Kombinationen, 1.800 Spiegelungsrouten; Dartrose bleibt unverändert. Scorecard und Ergebnis geprüft, neue visuelle Unterscheidung Double/Triple/MISS, eindeutige Entnahme.
- **Leon – Performance:** Elf verlustfreie WebP-Ableitungen, ursprüngliche PNGs unverändert. Asset-only Bundle 26.213.997 → 23.798.310 Bytes; Reserve 2.416.090 B / 2,304 MiB. In vier gepaarten Profiling-Läufen ~9,9 MB weniger Browser-Working-Set im Menü, rund 2,4 MB weniger JS-Heap, p95 Frame 16,7–16,8 ms. Keine zugesicherte Einsparung für den ganzen Laptop. Integrierte Endmessung separat.

## Befunde und Nachbesserungen

| ID | Priorität | Befund | Abnahmekriterium/Änderung |
|---|---|---|---|
| J-G1 | P1 | Unklare Ring- und Bull-Zuordnung | Voll/Richtung/Aus getrennt, Karte erklärt Ringzonen, unveränderte Rose |
| J-G2 | P1 | Inaktive Bälle, Entnahme bei MISS, Scorecard-Kontrast und Ende | Halbtransparente inaktive Bälle; 3/3 und Entnahme sichtbar; weißer Tabellenkontrast, Ergebnis ohne veraltete Wurfanzeige, 960×540 Stress-Fixture |
| J-V1 | P2 | Code 21 und Überwerfen missverständlich | Beispiel T7 oder D10 + S1; gesammelte Teilpunkte verfallen, ursprünglicher Zielcode erneut gültig; geöffnete Schlösser bleiben offen |
| J-C1 | P1 | Team- vs. persönliche Fairness und Bonusdeckel unklar | Gleich viele Teamaufnahmen; kleineren Teams mehr individuelle Wurfgelegenheiten; HUD BONUS VOLL 30/30 |
| J-C2 | P2 | Zwei Classic-Bezeichnungen, finaler Stechenscore fehlt | Punktewertung Classic/Taktik getrennt von Sofort-KO/Fair; Stechenscore im Ergebnis |
| J-R1 | P1 | Fair erhält Informationsvorteil des Antwortspielers; Classic darf sich nicht ändern | Wechselnde Eröffnung, exakt gleicher Classic-Generator; Regeltext erklärt Informationsasymmetrie |
| J-R2 | P1 | Retro Hard, schwache Spieler, Best-of-9 kann extrem lang werden | Deutlicher Lobby-Hinweis auf lange Partie; Einsteiger Leicht/Einzelrunde oder Best-of-3; kein autonom verändertes Zeitlimit |
| J-R3 | P1 | 28 vorläufige HP, gleichzeitig HEILUNG VOLL; Startbasis nicht sichtbar | Paar-Startbasis und vorläufige HP ausdrücklich kennzeichnen |
| J-R4 | P2 | Noch sichtbare vorherige Combo bei bereits neuem Spieler | Verursachenden Spieler eindeutig im Feedback anzeigen, keine Eingabesperre |
| J-R5 | P1 | Optionale Fighter-Checkbox entfernt vom Label; Taktisch-Option abgeschnitten | Checkbox unmittelbar am Label, kompakte Wertungsoption, Details getrennt |

Technische Evidenz: [Cannon Clash](cannon-clash-optimization-evidence-20261231.md), [Ressourcen/Performance](arcade-asset-optimization-evidence-20261231.md), [Arbeitsplan und Abnahmen](arcade-optimization-plan.md). Alle genannten Befunde wurden den unabhängigen Rollen mit aktualisierten echten Kandidatenbildern erneut vorgelegt.

## Empfehlungen der Jury

1. **Mini Golf** ist aktuell das zugänglichste Spiel mit der größten Bandbreite für Anfänger und fortgeschrittene Spieler. Voll als Standard, Richtung/Aus freiwillig.
2. **Vault Cracker** ist der beste Einstieg für eine Gruppe, weil der Zielwert sofort verständlich ist.
3. **Cannon Clash** bietet im Fair-Modus ein besonders überzeugendes Teamsystem; Zielbonus als freiwillige Taktik-Variante.
4. **Retro Combat**: Classic als Standard, Fair separat. Einsteiger beginnen mit Leicht und Einzelrunde; Serien erst erhöhen, wenn Trefferfrequenz erkennbar ist.
5. **Fighter-Fähigkeiten (D4)**: nur optionaler Fair-Testkandidat, voreingestellt aus. 108.000 gepaarte Matches (28 Paarungen + 8 Spiegelpaarungen × drei Botstufen 3/7/11, Medium, Best-of-1), Fighter0-Sieganteil je Zelle 46,6–53,2 %, keine Timeouts. Die Aktivierungen unterscheiden sich stark (Quake auf Level 11 gar nicht, Thorn 60, Wraith 36 über alle Paarungen). Diese Stichprobe belegt keine allgemeine menschliche Balance oder gleiche Attraktivität. Thomas bestätigte um 13:01 CET: als optionale Testfunktion behalten, standardmäßig aus. Veröffentlichung bleibt separat freizugeben.

## Technische Schlussprüfung

**Zweite unabhängige Sichtung: bestanden.** Julia/Markus und Stefan/Sandra bestätigen die korrigierte Heilbasis mit vorläufigen HP, Combo-Absender, unmittelbar beschriftete Traits-Checkbox, kurze Taktisch-Auswahl und Einsteigerwarnung. Cannon trennt Punktewertung und Spielabschluss; Lobby 1920×1080/1024×600, Bonusvoll und finaler Stechenscore sichtbar, Demo-Test-XP ausdrücklich gekennzeichnet. Vault-Code-Beispiel und Überwurfregel wurden korrigiert. Alle konkreten P0/P1/P2-Findings geschlossen. Julia und Markus werten Retro-Spieltempo als UX-Prognose von 3 auf 2 auf; die Gesamt-Schulnote bleibt 1,75. Beide unabhängigen Jury-Gruppen geben grünes Licht zur Demo-Vorlage an Thomas, nicht zur Veröffentlichung oder zum physischen Board-/TV-Test.

**Demofilm:** [Kandidaten-Demo (122,76 s, Full HD)](media/arcade-optimization-round1-demo.mp4). SHA-256 `253cd8a7b195a1b0b64743dfe8448530b8f4f09c98a6c4421eb9167a8b8d2c09`, 15.380.783 B, H.264/1920×1080/25fps, vollständig decodiert, 16 visuelle Zeitstichproben nach korrigierter Vollbildaufnahme. Originalgeschwindigkeit, stumm; keine Audio-Freigabe behauptet.

**Integrierte Bundle-Messung:** 23.856.183 B, unverändertes Cap 26.214.400 B, Reserve 2.358.217 B (2,249 MiB); SHA-256 `0fa4e4d0b7acf38c3409e110942d061a7377cc26284c26aa0ac117e25fdea613`. Lokaler Build (unveröffentlichte 3.15.1-Basis), Lint, Changelog und Release-Vertrag grün. Vollständiger initialer Lokaltest: 1997/1999; zwei konkrete Befunde (neue WebP-Anzahl, README-Längenbudget) behoben, fokussierter Retest 31/31. Finaler vollständiger Lokaltest **1999/1999** bestanden. Vier gemeinsame Browserchecks grün, zwei weitere Tests nach Korrektur ihrer überholten Setup-Annahmen jeweils grün (private Audio-Import/Timing; gemeinsame Lobby, Vollbild-Exit vor absichtlichem Resize, Offline-Musik aus). Produktionsverhalten unverändert. Domain-Coverage-Gates bestanden: X01 91,46 % Zeilen/88,44 % Verzweigungen/93,51 % Funktionen; Cricket/Tactics 95,29/83,79/100 %. SonarQube initial rot (ein neues S4036-Finding im optionalen FFmpeg-Tool), korrigiert durch expliziten absoluten Programmpfad ohne PATH-/Shell-Auflösung. 11/11 Bilder unverändert, zwei Negativfälle und Lint grün. Erneute Sonar-Analyse und unabhängige Serverabfrage: **Quality Gate OK**, neue Zuverlässigkeit/Sicherheit/Wartbarkeit/Sicherheitsreview A, 0 neue Blocker/Kritische, 0,0 % neue Duplikation, 0 offene Vulnerabilitäten. Die Analyse des unveröffentlichten Arbeitsstands enthält erwartete SCM-Blame-Hinweise; eine commitgebundene Release-Analyse bleibt separat. **Mutation bestanden:** 80,17 % (unveränderte Mindestschwelle 80 %), 774/968 Mutationen erkannt, 2 Timeouts als erkannt bewertet, 192 überlebt, 0 Fehler; X01/Cricket-Regeln, nicht sämtliche Arcade-Module. Vollständiger lokaler Qualitätsgate-Abschluss. `git diff --check` Exit 0. Kein Commit, Push, Tag oder Release; reale Board-/TV-/Klangbewertung und öffentliche Release-Freigabe offen.


## Jury-Empfehlungen für eine mögliche zweite Runde

Die folgenden Punkte sind ausdrücklich **neue Vorschläge**, keine noch offenen Fehler aus Runde 1. Keine Umsetzung oder Veröffentlichung ohne weitere Entscheidung.

| Priorität | Empfehlung | Warum |
|---|---|---|
| 1 (Praxis) | Echte Board-/TV-Prüfung aller vier Spiele mit Amateurspielern aus 2–3 m; Treffer, MISS, Takeout, Korrektur, Standby, Sound | Browser-Fixtures ersetzen weder Board-Hardware noch echte menschliche Bedienung oder Klangurteil. |
| 2 | Optionales Arcade-Abend-Turnier: 2–4 Spiele, gemeinsame Spielerliste, faire Platzierungspunkte | Markus erwartet mehr Abwechslung bei gemischten Gruppen, ohne HP/XP/Golf-Schläge naiv zu vergleichen. |
| 3 | Optionaler interaktiver Probeturnus: drei ungewertete Darts, Ziel/Treffer/Entnahme unmittelbar erklären | Julia möchte ohne Handbuch schneller in die erste echte Partie kommen. |
| 4 | Retro-Fighter-Traits in echten Mensch-Mensch-Partien und beobachtete Dauer schwacher Hard-Serien prüfen | Bot-Gewinnraten sagen nicht, wie häufig und attraktiv die einzelnen Fähigkeiten für echte Menschen sind; die Einsteigerwarnung besteht bereits. |
| 5 | Cannon-Zeitpresets anhand gemessener Aufnahmedauer echter Gruppen kalibrieren | Bisherige Dauern sind simulierte Schätzungen; ungleiche Gruppengrößen können unterschiedlich lange Wartezeiten erzeugen. |
| 6 | Freiwillige persönliche Highlight-Karte nach Partie (Perfect Combo, Hole-in-One, letzter Tresorcode, starker Cannon-Treffer) | Mehr Freude und Revanche-Motivation aus tatsächlichen Spielereignissen; keine erfundene MVP-Wertung, keine zweite Scorecard. |

Die fiktive Jury würde zuerst einen echten Boardabend und anschließend, nach Thomas' Wahl, den optionalen spielübergreifenden Turniermodus angehen. Die aktuelle visuelle Jury-Abnahme bleibt grün.