# Arcade – Konfigurations- und Einstiegs-UX (Runde 3)

**Auftrag 31.12.2026 · Kandidat auf Basis 3.15.1, unveröffentlicht.** Kein Regel-, Audio- oder Release-Auftrag. Grundlage sind die unveröffentlichten Runden 1 und 2; keine Änderungen am produktiven Checkout. Ziel: Einstieg in möglichst 30 Sekunden ohne Anleitung für neue Spieler, erfahrene Spieler behalten sämtliche Optionen. Das ist eine Zielvorgabe, kein gemessener menschlicher Usability-Wert.

## Prüffelder und Abnahme

| ID | Prüfbereich | Abnahmebedingung | Verantwortlich | Status |
|---|---|---|---|---|
| UX1 | Menü → Lobby → Start | Kachel und Hilfe auffindbar, eindeutige Primäraktion für echtes Board; Simulation klar getrennt, kein unbeabsichtigter Moduswechsel; zurück und neu öffnen ohne alte Partie | Integration | digital bestanden |
| UX2 | Gemeinsame Spielerliste | Name, Mensch/Bot, Stufe und Bottempo verständlich, sichtbare Identität, Hinzufügen/Entfernen und Grenzwerte; keine versteckte Zuordnung; 1/2/8 abhängig vom Spiel | Mia | digital bestanden |
| UX3 | Mini Golf | Kurze Basiseinstellungen, optionale Details ohne Information zu verschweigen, gut sichtbare Ziele und Startaktion; zulässige Spielerzahl, eindeutiger Simulationsmodus | Mia | digital bestanden |
| UX4 | Cannon Clash | Teams, Dauer, Fair/Classic und Expert-Optionen selbsterklärend; Abschätzung nicht als feste Zeit behaupten; unzulässige Kombination erklären | Ben | digital bestanden |
| UX5 | Vault Cracker | Gemeinsames Knacken vs Wettbewerb, Schwierigkeit und Zeitlogik, 1–8 Teilnehmer; keine unzulässige Einzel-Battle-Partie | Ben | digital bestanden |
| UX6 | Retro Combat | Zwei Spieler, Fighter-Auswahl, einfache Schwierigkeit/Runden; Fair/Taktik/Traits/Kampfdruck klar und unverändert optional, Abhängigkeiten selbsterklärend | Alex | digital bestanden |
| UX7 | Arcade-Abend | Teilnehmer und Auswahlreihenfolge klar, nur kompatible Spiele, Auswahl und nächster Schritt nachvollziehbar; kein stilles Streichen | Ben | digital bestanden |
| UX8 | Barrierearme Bedienung | Tests in 1920×1080 und 1024×600, sichtbare/erreichbare Aktionen auch bei vielen Spielern, Fokus/Tab, Touch-Zielgrößen, Kontrast, lange und gleiche Namen | Integration/Jury | digital bestanden |
| UX9 | Sicherheit und Regression | Simulation getrennt, echtes Board nur bei zulässigem Mensch-Anteil; ungültige Daten sichtbar korrigieren, Einstellungen konsistent; relevante DOM-/Runtime- und Browserchecks | Integration | digital bestanden |
| UX10 | Unabhängige Jury | Vier fiktive Perspektiven, konkrete P0/P1/P2-Befunde, Nachbesserung und erneute Sichtung echter Kandidatenbilder. Menschliche 30-s-Messung, Touch-Hardware und Distanz ausdrücklich offen. | Julia/Markus/Stefan/Sandra | digital bestanden |

## Stichproben

- Unveränderte Grundeinstellung; Einsteiger spielt mit Mensch und Mensch oder einem Bot; alle Botstufen und Bottempo bleiben verfügbar.
- Alle zulässigen Spielerzahlen; bei 8 Teilnehmern lange/doppelte Namen, Entfernen, Scrollen, sichtbare Startaktion.
- Erweitert auf/zu, Änderung bleibt erhalten und ist zusammengefasst; invalid oder inkompatibel → klare Meldung, nicht stillschweigend simulieren.
- Start, Hilfe, freiwillige Probe, Rückkehr zur Lobby; Simulation offline mit reproduzierbaren Fixtures; reales Board bleibt unverändert und ausschließlich lesend.
- Echte visuelle Prüfung der Konfigurationsansicht, nicht nur Unit-Test; keine Behauptung realer Nutzertests. Testläufe möglichst sequenziell, kein Release-Build, keine Änderung an dist.

## Abschluss

Jurybericht mit getrennten Noten für Verständlichkeit, Konfiguration, Fehlerprävention, Touch-/TV-Lesbarkeit und Fortgeschrittenen-Optionen. Messung am realen Board/TV mit freiwilligen Spielern ist eine separate Abnahme. Bestehende Regeln, Default-Fairness und private Audio-Pakete nicht verändern.

## Ergänzung zum echten Board-/TV-Praxistest

Das bestehende [Praxistestprotokoll Runde 2](arcade-optimization-round2-practice.md) bleibt gültig. Vor dem ersten Wurf zusätzlich je vier freiwillige Personen (mindestens zwei ohne Dart-/IT-Erfahrung) einzeln und ohne Vorführung aus dem Menü starten lassen:

1. Zwei Menschen, Standardregeln, vorhandenes Board: Name/Spieler sehen, Spiel wählen, starten. Zeit vom ersten Menüblick bis zur ersten Wurfaufforderung stoppen. Ziel: höchstens 30 Sekunden, Setup nicht durch Vorab-Erklärung verfälschen.
2. Einen Spieler zu einem Bot ändern; Person erklärt in eigenen Worten Stufe und Geschwindigkeit. Nur Bots: Person erkennt, warum ein physischer Start nicht möglich ist, und wählt bewusst Simulation.
3. Wechsel auf erweiterte Werte (spielabhängig), Einstellungen vor Start benennen; schließen/neu öffnen und bewusst zwischen unveränderten Sitzungswerten oder einem Neubeginn unterscheiden.
4. Falsche Board-Adresse oder Offline-Zustand nur in sicherem Testaufbau; erkennen, was korrigiert werden muss, kein automatisches Umschalten. Keine gültige Verbindung absichtlich unterbrechen.
5. 1024×600 Tablet mit Touch und TV aus 2/3 m, vier bzw. acht Teilnehmer und lange Namen; Start und Scrollhinweis prüfen. Turnier mit unzulässiger Spielkombination: Grund verstehen, selbst korrigieren.

| Person | Spiel/Aufgabe | Sekunden | ohne Hilfe? | Noten Verständnis/Bedienung | beobachteter Fehler/Hinweis |
|---|---|---|---|---|---|
| | | | | | |

Keine fiktiven Sekunden als echte Nutzerzeit ausgeben. Für Fehlerkorrektur genaue Schritte und Screenshot dokumentieren, dann gezielt erneut testen.

Ergebnis und konkrete Nachweise: [Jurybericht Runde 3](arcade-optimization-jury-round3.md). Die digitale Konfiguration ist abgenommen; die reale 30-Sekunden-/Board-/TV-Praxis bleibt NV.
