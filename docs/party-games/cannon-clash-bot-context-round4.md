# Cannon Clash – situationsabhängige Bots (R4)

**Stand:** unveröffentlichter lokaler Kandidat. Spielregeln, 11 Streuungsprofile, Geschwindigkeitseinstellungen und Board-Transport unverändert. Keine physische Board- oder menschliche Spielrunde behauptet.

## Änderung

Der alte Bot betrachtete nur den erwarteten Schaden eines einzelnen Darts (T20 oder das aktuelle Bonusziel), selbst wenn ein anderer Treffer für den Sieg deutlich sicherer wäre. Der neue Bot berücksichtigt die verbleibenden Burg-XP, die noch verfügbaren Darts, das aktuell gültige Bonusziel und die bereits erhaltenen +15/+30 Bonus-XP. Er bewertet alle 62 regulären Zielfelder einschließlich Outer Bull und Bullseye. Ein angenäherter Treffer verteilt sich weiterhin nach dem bestehenden Bot-Streuungsprofil; die Zielwahl verändert weder die Streuung noch das Wurftempo.

Die Planung verwendet 32 radiale Quantile × 40 gleichmäßig verteilte Winkel je Zielfeld und Level über die unveränderte Streuungsfunktion. Die Winkel sind rotationssymmetrisch, damit gleiche Segmente nicht aufgrund einer zufälligen Schätzstichprobe unterschiedlich gut bewertet werden. Planung und tatsächliche Spiel-Zufallswürfe sind vollständig getrennt. Für bis zu drei Darts optimiert der Bot die Wahrscheinlichkeit, die gegnerische Burg auf null zu bringen. Ist das unmöglich oder bereits gesichert, maximiert er erwarteten Schaden. Beim Stechen berücksichtigt die Antwortseite den bereits erzielten gegnerischen Wert; Sieg wird mit 1, Gleichstand mit neutral geschätzten 0,5 bewertet. Der erste Stechende maximiert die erwarteten Punkte. Bei geringen geschätzten Unterschieden bleibt die bisherige Zielwahl erhalten (1,5 Prozentpunkte bzw. 0,25 XP; keine Konfidenzintervalle).

Die Spiellogik bleibt autoritativ: Sofort-KO in Classic, gleiche Team-Aufnahmen vor Fair-Sieg, +30 Deckel, kein Bonus im Stechen, Miss und Entnahme entsprechend vorhandener Regeln. Das Ziel wird vor jedem tatsächlichen Bot-Dart aus dem aktuellen Zustand gewählt. Kein Zugriff auf kommende Würfe, keine Änderung der Regeln, keine Vorhersage des tatsächlichen Zufalls.

## Vergleich mit Baseline

Synthetische, gepaarte 4.000 Versuche je Arm und Spielsituation mit frischem, von der Planung unabhängigen Seed. Jeder Versuch nutzt den tatsächlichen Reducer. Kein Versprechen eines optimalen Zielpunkts für sämtliche denkbaren Zustände.

| Situation | Alt | Neu |
|---|---:|---:|
| Level 1, letzter Dart, Gegner 1 XP | 50,8 % KO | 62,5 % KO (Outer Bull) |
| Level 3, letzter Dart, Gegner 10 XP | 52,7 % KO | 69,2 % KO |
| Level 5, letzter Dart, Gegner 10 XP | 68,2 % KO | 86,7 % KO (S11) |
| Level 5, letzter Dart, Gegner 20 XP | 63,2 % KO | 74,5 % KO (S20) |
| Level 5, komplette Aufnahme, Gegner 20 XP | 96,6 % KO | 99,6 % KO |
| Level 5, Fair/Bullziel, Gegner 30 XP, komplette Aufnahme | 89,6 % provisorisch null | 98,9 % provisorisch null |
| Level 9, Fair, Gegner 126 XP | 26,5 % provisorisch null | 29,1 % provisorisch null |
| Level 11, Fair, Ziel 16, Gegner 180 XP | 13,7 % provisorisch null | 13,7 % provisorisch null (identisch) |
| Level 5, Stechen-Antwort, gegnerischer Wert 10, letzter Dart | 68,0 % Sieg | 87,8 % Sieg |
| Level 1, keine KO-Chance in Aufnahme | 19,61 XP Schaden | 24,52 XP Schaden |

Aggregat dieses Szenariensatzes: 22 Kombinationen (ganze Aufnahme/letzter Dart aus 11 Situationen), 4.000 gepaarte Versuche je Arm; zusätzlich 4.000 Stechen-Antworten pro Arm. In den geprüften Szenarien keine Verschlechterung der KO-Wahrscheinlichkeit. Einige Fälle sind bewusst unverändert. Die Fair-Provisorik ist ausdrücklich **kein endgültiger Sieg**, solange die Antwortaufnahme aussteht.

100–110 ms beobachtete erste kalte Abschätzung eines Bot-Levels (finaler Lauf 52–82 ms bei erstmals getesteten Leveln), bei bereits verfügbaren Streudaten meist 0–10 ms für weitere Ziel-/Rest-XP-Zustände. Cache: höchstens elf Levelverteilungen, acht aktuelle Zielmodelle; keine Änderung an Audio/Grafik oder Netzwerkzugriffen. PPR-Level zeigen weiterhin die typische Stärke der unveränderten Streuung unter Referenzziel T20, nicht eine Garantie für jede Situation oder einen exakten Spielzeitwert.

## Nachweise

- `node --test --test-concurrency=1 tests/runtime/cannon-clash-bot-tactics.test.js`: **4/4** grün, alle 11 Level gültige Felder; Rest-XP, Bonusdeckel, Miss, Fair-Antwort und tatsächliche Stechenrunde.
- `node --test --test-concurrency=1 --test-name-pattern 'mounted situational bot|local roster adds bots|board physically thrown dart during bot turn' tests/runtime/cannon-clash.test.js`: **3/3** grün. Tatsächlicher Spielmenü-/Schedulerpfad: Level 1 wählt bei 2 gegnerischen XP Bull statt T20 und gewinnt unter reproduzierbar fast zentriertem Wurf; Human-to-Bot-Übergabe, gesperrte Benutzereingaben und Schutz vor physischer Board-Aktivität während eines Bots bleiben erhalten.
- `node scripts/simulate-cannon-clash-bot-context.mjs`: reproduzierbare unabhängige Vergleichssimulation.
- Gezielter ESLint aller geänderten JS-/MJS-Dateien grün. Keine vollständige Suite oder Veröffentlichung in diesem Arbeitspaket; integrierte Abnahme durch Projektleitung.
