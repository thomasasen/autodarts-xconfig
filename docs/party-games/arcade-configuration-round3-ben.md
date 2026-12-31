# R3: Konfigurationsprüfung – Cannon Clash, Vault Cracker und Arcade-Abend

**Prüfbereich:** lokale Spielmenüs des unveröffentlichten Kandidaten. Bestehende Spielregeln und Standardeinstellungen bleiben unverändert, abgesehen von der klaren Sperre eines sinnlosen Einzelspieler-Battle in Vault Cracker. Keine Veröffentlichung und kein Zugriff auf ein physisches Board.

## Beobachtete UX-Probleme und Korrekturen

- Cannon: In der alten 1024×600-Ansicht schnitt der untere Bildschirmrand Start-/Demoaktionen ab; fünf parallele Einstellfelder überforderten die Schnellkonfiguration. Neu: sichtbare Schritte Spieler/Teams, Regeln/Spielzeit, Start. Spielniveau und Aufnahmedauer sind unter „Erweiterte Zeitplanung“ erreichbar. Die tatsächliche XP-/Zeit-Schätzung bleibt sichtbar; die Detailplanung nennt erwartete Punkte und Aufnahmedauer. Taktik setzt Fair voraus; die Auswahl Classic für die Punktewertung verändert das davon getrennte Spielende nicht automatisch. Bei ungleichen Teams Hinweis auf unterschiedliche persönliche Wurfgelegenheiten. Eingabe Board-Adresse bleibt eindeutig, gespeicherte/eingegebene Adresse ist keine Bereitschaftsprüfung.
- Cannon: Beim Turnierstart wird der eigenständige Lobbyzustand vollständig gesichert (Roster, Punktewertung, Spielabschluss, Dauer, geschätzte Punktstärke, Aufnahmedauer, Experten-XP einschließlich Eingabetext, letzter lokaler Starter/Roster-Key, offenes Expertenfeld). Rückkehr nach Abbruch/finalem Ergebnis stellt ihn wieder her.
- Vault: Code-Spannweiten der Schwierigkeiten konkret benannt, Solo gemeinsam bleibt möglich. Gegeneinander setzt mindestens zwei Teilnehmer voraus; ungültige Auswahl wird erklärt, kein Moduswechsel oder Start im Hintergrund. Rein Bot-Board gesperrt mit Hinweis auf Simulation. Start und Probeturnus kompakt nebeneinander; Adressprüfung weiterhin erst beim echten Start.
- Arcade-Abend: Nummerierung der drei Einrichtungsschritte, Rosterzahl und Scroll-Hinweis, Reihenfolge und Ursache der Nichtverfügbarkeit sichtbar. Keine Änderung der Ränge, Gleichstände oder Spieleadapter.
- Gemeinsame Startaktionen: „Am Dartboard starten“ und „Ohne Board ausprobieren“. Keine automatische Simulation bei Boardfehler. Private IPv4 im Heimnetz, z. B. 192.168.1.50; localhost wird nicht als Board-Adresse akzeptiert.

## Nachweise / Abnahme

- `e2e/arcade-config-round3-ben.node.mjs`: tatsächliche Menü-Kacheln, Testfixture und lokal gebündelte Produktionsmodule; 1024×600/FullHD, sichtbare und unverdeckte Startaktionen, Namen/Teilnehmerart, erweiterte Konfiguration, acht Teilnehmer, Solo gemeinsam und blockiertes Solo-Battle, alle Bots, Turnierabbruch und Rückkehr nach abgeschlossener Fair-Partie. Screenshots unter `test-results/arcade-config-round3-ben/`.
- Sechs fokussierte Cannon-Regressionen bestanden (Import, XP, Startbedingungen, Roster, getrennte Punkte-/Endregeln, Zeitplanung). File-spezifischer ESLint erfolgreich.
- Spielsitzungen in Browserprüfung sind Simulation; keine echten Darts geworfen. 30-Sekunden-Ziel ist ein UX-Designziel, keine gemessene reale Amateurspielerdauer.<br>

### Jury-Nachprüfung

- Cannon: Nach einer tatsächlich abgeschlossenen Fair-Partie und Rückkehr in die Lobby werden alte Siegerbanner, Treffertexte und Ergebniszeichen ausschließlich in der Lobby visuell ausgeblendet. Der vorherige Matchzustand wird dadurch nicht verändert. Acht Teilnehmer sind als 4:4 inklusive Scrollhinweis erkennbar (Scrollhinweis nur kompakt), auch die geöffnete erweiterte Zeitplanung erhält in kompakten Viewports einen Scrollhinweis.
- Vault: Bei fehlender Board-Adresse öffnet der Startversuch die Board-Einstellungen, scrollt das Eingabefeld ins Sichtfeld und setzt einen sichtbaren Fokus. Kein Board-/Netzwerkzugriff findet statt. Screenshot: `vault-board-input-focused-1024.png`.
- Finale Browser-Gegenprobe: 1/1 bestanden in 12,32 s; sämtliche bisherigen Prüfungen einschließlich tatsächlicher Fair-Turnier-Rückkehr, 2/8 Teilnehmer, Solo-Gültigkeit, Board-/Simulationsabgrenzung weiterhin grün. Keine unerwarteten Netzwerkanfragen, keine Browserfehler. Drei fokussierte Cannon-Regressionen nach Nachbesserung ebenfalls bestanden.

Letzte integrierte Nachprüfung: neutraler Landschaftshintergrund bei sichtbarer Lobby ohne alte Kampfobjekte/Schäden; keine Mutation des Matchzustands. Eingabefelder und Aktionen in Vault auf mindestens 44 px gesetzt. Ben-E2E und spielübergreifender 44-px-/Hit-Test zusammen 2/2 bestanden (21,70 s).
