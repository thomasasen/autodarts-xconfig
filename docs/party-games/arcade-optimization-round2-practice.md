# Arcade – Protokoll für echten Board- und TV-Test (Runde 2)

**Status: ausstehend; keine realen Testwürfe oder menschlichen Bewertungen behauptet.** Am 31.12.2026 ca. 18:52 CET lief eine rein lesende Statusabfrage des zuletzt dokumentierten Board Managers in den 5-s-Timeout. Die Erkennung wurde nicht verändert; dies beweist keinen Hardwaredefekt.

## Aufbau

Vier Erwachsene mit unterschiedlichen Erfahrungen (Dart-Anfänger, Gelegenheitsspieler, erfahrener Spieler, Gruppen-/Alltagsspieler), echte Board-Verbindung wie im Projekt dokumentiert, vorhandenes TV/Tablet und Kandidat. Bestehende Geräte-/Sound-Einstellungen nicht unangekündigt ändern. Keine personenbezogenen Daten erforderlich; P1–P4 genügen. Zuerst 2 m, dann 3 m Abstand. Standort/Abstand, Bildschirmauflösung, Browser, Lautstärke und Raumgeräusch als Rahmenbedingungen notieren. Für den Standby-Test die längste plausible Spielpause verwenden (mindestens die eingestellte Bildschirm-Timeout-Dauer plus 1 Minute). Reale Betriebssystem-Energieeinstellungen getrennt vom Browser-Wake-Lock überprüfen; Wake-Lock allein ist keine Garantie.

## Ablauf für jedes der vier Spiele

| Fall | Erwartung | Ergebnis (P/F/NV) |
|---|---|---|
| Nach Spielstart, vor erstem Dart | Je P1–P4 einzeln aus 2 m und 3 m zuerst ohne Hilfe: aktiver Spieler, Ziel/Zahl/Ring (soweit zutreffend), Restdarts und grobes Regelverständnis benennen; dann freiwillige Hilfekarte. Mindestens 3 von 4 korrekt pro Distanz, Fehler dokumentieren. | |
| Freiwilliger Probeturnus | Drei Darts, inklusive tatsächlich erkanntem MISS außerhalb des Boards; fehlende Erkennung separat protokollieren (nicht als MISS erfinden). Ersten und dritten Dart korrigieren, Abbruch während Aufnahme/Entnahme prüfen; keine Wertungs-, Highlight- oder Fortschrittsübertragung | |
| S/D/T sowie Outer Bull/Bull soweit im Spiel relevant | Animation, Text, Wertung und Ton stimmen mit tatsächlich erkanntem Feld überein | |
| Korrektur eines Treffers | Falschen Wurf vor Entnahme korrigieren, korrekter Zustand, kein doppelter Event | |
| Entnahme und Spielerwechsel | Nächster Spieler erst nach bestätigter Entnahme (spielabhängiges frühzeitiges Ende berücksichtigen) | |
| Pause und Standby | Keine verlorene/eigenständige Wertung; Bildschirm und WebSocket/Board-Verbindung prüfen; kontrollierter Resume oder sichtbarer sicherer Fehler | |
| Audio | Wurf-/Treffer-/Block-/Hole-out-/Tresor-/Cannon-Feedback dem Ereignis zuordnen; keine ungewollte Stille, keine Überlagerung mit Sprache/Musik | |
| Ziel/HUD | Spieler kann Zahl, Ring, aktuellen Wurf und Spielstand auf Anhieb erkennen; visuell und akustisch eindeutige Rückmeldung | |
| Spielende und Restart | Ergebnis/optionale Highlights korrekt, keine alte Wurf-/Matchwertung beim Neustart | |

P = beobachtet bestanden, F = Fehler mit Repro, NV = nicht verifiziert. Wertungs- und sicherheitsrelevante Fälle müssen zu 100 % P sein. Für F: Spiel, Einstellung, Schritte, erwartetes/tatsächliches Verhalten, Screenshot oder Zeitpunkt; nach Fix gezielt wiederholen. Keine Veröffentlichung als physisch getestet, wenn noch NV/F in sicherheits-/wertungsrelevanten Fällen.

### Spielübergreifend

Turnier mit zwei Spielen und anschließend mit vier (soweit Spielerzahl kompatibel), gleicher Teilnehmerliste, geteiltem Rang, Abbruch und Rückkehr ins Menü; Ergebnisse mit einer handgerechneten Platzierungswertung vergleichen. Mindestens eine Partie am Board pro Spiel. Soundqualität je Spieler subjektiv 1–6, sichtbare Fehlzuordnungen als objektive Befunde getrennt festhalten.

### Cannon Clash: echte Aufnahmedauer kalibrieren

Nur menschliche Aufnahmen mit der Stoppuhr messen: vom Beginn der Wurfgelegenheit bis zur bestätigten Entnahme und Freigabe des nächsten Spielers. Darts, Korrektur und Entnahme einschließen; außerordentliche Unterbrechungen separat markieren und nicht in Normaltempo mischen. Mindestens zwölf vollständige Aufnahmen je tatsächlich getesteter Gruppengröße (mindestens sechs je Team); mindestens zwei unterschiedlich schnelle Gruppen oder Gruppengrößen. 2, 4 und nach Möglichkeit 6/8 Teilnehmer; keine erfundenen Zeitwerte.

| Gruppengröße | Team | Aufnahmen | Median / Mittel / Min / Max / P90 Sekunden inkl. Abziehen | Ø Punkte pro Aufnahme (ohne Bonus) | Pausen/Anmerkung |
|---|---|---|---|---|---|
| | | | | | |

Die optionale Auswahl „Aufnahme inkl. Abziehen“ in der Lobby auf den nächstliegenden Median stellen, die Punkteklasse passend zum beobachteten Average wählen. Standard 35 s bleibt unverändert ohne Messung. Kurze, normale und lange Presets mit tatsächlicher Matchdauer vergleichen; Stechen separat mit und ohne berechnen, außergewöhnliche Pausen separat protokollieren. Beispiel Normal 20–30 min: Abweichung ist ein Kalibrierbefund, nicht automatisch ein Bug. Erst auf Basis repräsentativer Messungen weitere Standardwerte diskutieren. In Fair beide Teams mit gleicher Zahl an Aufnahmen prüfen; Expert-XP nicht durch Tempo umrechnen.

### Retro Combat: echte Trait- und Spieldauerbeobachtung

Classic und Fair ohne Traits als Vergleich; danach freiwillige Traits mit gleichmäßigen Paarungen/Startwechsel. Pro Paarung tatsächlich beobachtete Aktivierungen, verständliche Anzeige, subjektive Attraktivität und Zeit je Runde erfassen. Schwächere Spieler Leicht/Best-of-1, später Hard/Best-of-3 (lange Serien nur nach Zustimmung). Matchzeit, Anzahl kompletter Aufnahmen, Art der Treffer getrennt. Keine Ableitung menschlicher Balance aus Botstatistik.

| Modus/Stufe | Paarung | Starter | vollständige Aufnahmen | Minuten | Trait / Auslösungen | Feedback (1–6) |
|---|---|---|---|---|---|---|
| | | | | | | |

## Abschluss

Datum, Testrollen, tatsächlich beobachtete Fehler, gezielte Nachtests, verbliebene NV-Fälle. Für die Jury nur echte Beobachtungen als solche kennzeichnen; fiktive UX-Bewertungen separat. Die Entscheidung zur Veröffentlichung bleibt bei Thomas.