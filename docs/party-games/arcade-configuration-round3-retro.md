# Arcade-Konfiguration – Runde 3: Retro Combat

## Ziel und Änderungen

- Zuerst beide Spielerplätze, Name, Mensch/Bot und Fighter mit eigener Vorschau; danach Schwierigkeit und Runde. Basic: Leicht, Einzelrunde, Classic +10; erweiterte Regeln eingeklappt. Bestehende Spielregeln und Default-Wertungen unverändert.
- Fair, Taktisch, Fighter-Fähigkeiten und Kampfdruck bleiben echte getrennte Optionen. Abhängigkeiten und gewählte Kombination sichtbar; Traits nur Fair, Druck nur Fair + Schwer. Kurzanleitung vor dekorativer Fighter-Grafik.
- Zwei klar beschriftete Startpfade und ein erreichbarer, nicht wertender Probeturnus. Reale Board-Anbindung wird beim Start validiert, nicht bei Eingabe behauptet. Private LAN-IPv4; falsche Adresse erhält Fehlermeldung und Fokus, gültige Korrektur entfernt diese. Keine automatische Simulation bei fehlerhafter Board-Verbindung. Reine Bot-Runden nur in Simulation.
- Zur Lobby zurück: aktueller Namens-/Fighter-/Regelstand bleibt. Schließen und erneutes Öffnen: Sitzungsdaten werden neu initialisiert; nur bestehende explizite Board-/Audiopräferenzen bleiben erhalten. Turnier-Konfiguration wird durch den gemeinsamen Turnieradapter gekapselt.

## Reproduzierbare Prüfung

In der isolierten Arbeitskopie:

```powershell
node --test tests/domain/retro-combat-rules.test.js tests/runtime/retro-combat-presentation.test.js tests/runtime/retro-combat-menu.test.js
node_modules\.bin\eslint.cmd src/features/retro-combat/index.js src/features/retro-combat/style.js
$env:AD_RC_SCREENSHOTS = 'test-results/retro-optimization'
node --test e2e/retro-combat-r3-lobby.node.mjs
```

36/36 gezielte Unit-/Runtime-Tests, ESLint und final 1/1 fokussierter Browsertest bestanden (2,75 s Testlauf). Browser-Harness startet den tatsächlichen Produktions-Entry, synthetische Host-Kachel und Board-Request-Stubs, Audio aus, externe Requests gesperrt. Er prüft Sicht- und Hit-Tests einschließlich 44px-Höhe bei 1024×600, FullHD, Board-Eingabefehler, Namensfehler mit Rücksetzung, beide Bots, native Tastaturbedienung der erweiterten Regeln, tatsächlichen Simulationsstart mit gewählten Teilnehmern und Rückkehr bzw. Neuöffnung. Der echte Board-Startpfad wird nur mit read-only GET-Fixture belegt; keine physischen Pfeile oder Board-Verbindung behauptet.

Screens: `test-results/retro-optimization/retro-r3-standard-1024.png`, `retro-r3-standard-1920.png`, `retro-r3-all-bots-1024.png`, `retro-r3-advanced-1024.png` und `retro-r3-advanced-1920.png`.

Kompakt bei aktivierten Experten-Funktionen und gemischter Bot-/Mensch-Besetzung benötigt die vollständige Spieler- und Trait-Detailsicht vertikales Scrollen; in der Standard-1024-Ansicht sind beide Namen, Typen und Fighter, beide Regel-Selects sowie beide Startpfade und Probe vollständig sichtbar und per Hit-Test bestätigt. Die Startleiste bleibt bei Scrollen erreichbar. FullHD zeigt auch die erweiterten Teilnehmerdetails.

Keine menschliche Distanz-/TV- oder physische Dartboard-Abnahme. Kein Release, kein Audio-Download. Jury verwendet tatsächliche Screenshots und technische Ergebnisse, nicht behauptete Nutzerbeobachtungen.
