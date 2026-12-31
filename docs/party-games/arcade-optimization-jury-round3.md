# Autodarts Arcade – Jurybericht Runde 3: Konfiguration und intuitiver Einstieg

**31.12.2026 · unveröffentlichter Kandidat auf Basis 3.15.1 · digital abgenommen, reale Praxis separat offen.**

## Auftrag und Verfahren

Die Konfiguration aller vier lokalen Arcade-Spiele sowie des Arcade-Abends wurde komplett aus Sicht eines neuen Spielers und erfahrener Gruppen betrachtet: Spielmenü, Namen, Menschen/Bots, Auswahl, Grundeinstellungen, Expertenmodus, Board-Adresse, freiwilliger Probeturnus, Start, Rückkehr und ungültige Kombinationen. Die Entwicklungsrollen Mia (gemeinsamer Spielereditor/Golf), Alex (Retro), Ben (Cannon/Vault/Turnier) und die Integration arbeiteten getrennt; die vier fiktiven unabhängigen Prüfperspektiven Julia (Dart-Anfängerin ohne IT-Kenntnisse), Markus (Gelegenheitsspieler), Stefan (erfahren) und Sandra (Gruppenorganisation) bewerteten echte Browserbilder und technische Nachweise. Keine behaupteten menschlichen Beobachtungen. Die Bewertungen sind qualitative Red-Team-Noten, keine wissenschaftliche Nutzerstudie.

## Was geändert wurde und warum

| Bereich | Optimierung | Nutzen |
|---|---|---|
| Alle Spiele | Einheitliche Aktionen „Am Dartboard starten“, „Ohne Board ausprobieren“, „Probeturnus · 3 Darts“; sichtbare Spielerplätze, Namen, Menschen/Bots, elf Botstufen und Bottempo; verständliche Erklärung der Punkte je drei Darts. | Neues Spiel ohne Suche nach Start, Rollen klar; Simulation nie stiller Fehler-Fallback. |
| Alle Spiele | Beide Standard-Spieler und die drei Start-Aktionen im Sichtfenster bei 1024×600 und Full HD; interaktive Start-, Name- und Typ-Kontrollen ≥44 px hoch, Trefferflächen nicht überdeckt. Viele Teilnehmer über begrenzte Scrollflächen. | Tabletbedienung und Erkennen der Auswahl; keine ungewollte Aktion durch überlappende Elemente. |
| Board | Adresse gespeichert/eingetragen bedeutet nicht „verbunden“; Prüfung erst beim Start. Nur bestehende private LAN-IPv4 erlaubt, keine Änderung des Sicherheitsvertrags. Reine Bot-Runden nur Simulation, sichtbare Begründung; fehlerhafte Eingaben nachvollziehbar. | Anfänger unterscheiden Einrichtung, echte Verbindung und Test. Kein versehentliches Wertungsspiel. |
| Mini Golf | Nur Bahnen, Schwierigkeit und Zielhilfe in der Basis; zusätzliche Bahnstile, Ring-Erkennung, Ballweg und Audio separat mit aktueller Zusammenfassung. 1–8 Spieler, Status Menschen/Bots, Scrollhinweis nur bei tatsächlichem Überlauf; Musik „an (falls verfügbar)“. | Wenige nötige Entscheidungen, kein Verlust der Optionen. Präzise Hinweise zu den Dart-Single-Zonen. |
| Retro Combat | Links beide Spieler/Fighter mit Vorschaubild; rechts Schwierigkeit und Runden. Leicht, Einzelrunde, Classic bleiben Standard. Fair, Taktik, Fähigkeiten und Kampfdruck separat mit Abhängigkeiten und Status; Kurzregeln vor Artwork. | Anfänger erkennen Gegner/Fighter; Fortgeschrittene behalten bewusste optionale Varianten. Korrigierte IP entfernt ihre veraltete Fehlermeldung. |
| Cannon Clash | Teams, Wertung/Abschluss und Dauer klar getrennt, detaillierte Zeitplanung optional. Zeit/XP als Schätzung, Hinweise bei ungleichen Teams bzw. Taktik/Fair. | Weniger Fachbegriffe und Entscheidungen, nachvollziehbare Regeln. |
| Cannon Clash – Zustandsfehler | Vor Turnier vollständige Standalone-Einstellungen einschließlich XP, Niveau, Pace, Startreihenfolge und erweiterter Anzeige gesichert; nach Abbruch und abgeschlossenem Turnier wiederhergestellt. Lobby zeigt neutrale vorhandene Landschaft, alte Kampfobjekte/Ergebnisbanner nicht sichtbar; Matchzustand bleibt unverändert. | Kein versehentliches Überschreiben des normalen Spiels und keine alte Siegeranzeige beim Neustart. |
| Vault Cracker | Gemeinsames Knacken vs Gegeneinander und Zeit verständlich; Schwierigkeit mit konkretem Codebereich. Solo gemeinsam erlaubt, Solo-Battle wird erklärt und nicht gestartet. Bei fehlender Adresse öffnet/scrollt/fokussiert der Startversuch das Eingabefeld. | Keine unzulässige Partie und keine Suche nach einem versteckten Pflichtfeld. |
| Arcade-Abend | Teilnehmerzahl, Eingabemodus sowie tatsächliche Reihenfolge der ausgewählten Spiele als drei Schritte; Gründe für unpassende Spiele sichtbar, keine Teilnehmer stillschweigend entfernt. | Gruppen können selbständig zusammenstellen; Platzierungswertung bleibt unverändert. |

## Konkrete Red-Team-Befunde mit Retest

- P1: abgeschnittene Startaktionen und Spieler/Fighter bei 1024×600 → neu strukturierte Lobbys, reale Viewport-/Hit-Tests, zwei sichtbare Spielerplätze und alle drei Startwege.
- P1: alte Cannon-Spiel- und Turniereinstellungen beeinflussten neue standalone Partien → vollständige Wiederherstellung im Browser nach Abbruch und tatsächlich beendetem Fair-Turnierspiel. Vorherige Ergebnisgrafik ausschließlich in der Lobby verborgen; Prüfung nach erneutem Startbild.
- P1: Board-Einrichtung zu technisch bzw. Vault-Adresse unter dem sichtbaren Bereich und stale Retro-IP-Fehlermeldung → klare Adressprüfung, fokussierte gültige Korrektur, kein Netzrequest bei unzulässiger Adresse; echte neue Screenshots.
- P2: Bot-Fachbegriff, unsichtbare/zu kleine Touchziele, Scrollhinweise, unklare Wahlreihen und Musik-Verfügbarkeit → beschriftete Spielerplätze, mindestens 44 px im finalen integrierten Check, eindeutige Reihenfolge und Hinweistexte. Ein zu niedriger Vault-Input (42 px in Full HD) im verschärften Integrationstest gefunden und nachgebessert. Keine neue technische Prüfung der Audioqualität behauptet.

Alle konkreten visuellen Findings nach gezielter Nachbesserung und erneuter Sichtung geschlossen. Keine offenen P0/P1/P2 aus den gemeldeten Befunden. Erweiterte Einstellungen dürfen im kompakten Modus bewusst scrollen, damit Standardbedienung und Start sichtbar bleiben. Keine tatsächliche Nutzerzeit am Board gemessen.

## Finale Jury-Noten (1 = sehr gut; 6 = ungenügend)

| Konfiguration | Julia | Markus | Stefan | Sandra |
|---|---:|---:|---:|---:|
| Mini Golf | 1,5 | 1,3 | 1,1 | 1,1 |
| Vault Cracker | 1,5 | 1,5 | 1,1 | 1,2 |
| Retro Combat | 1,7 | 1,5 | 1,1 | 1,2 |
| Cannon Clash | 1,7 | 1,5 | 1,2 | 1,3 |
| Arcade-Abend | 1,7 | 1,5 | 1,1 | 1,2 |

**Mittel 1,35 (20 qualitative Einzelbewertungen).** Julia und Markus bewerten besonders einfache Standardwahl/Board-Setup; Stefan und Sandra bewerten die erhaltenen optionalen Regeln, transparente Kompatibilität, Teams und sicheren Rückweg. Alle vier geben digitale Freigabe zur Vorlage an Thomas. Kein tatsächlicher Menschentest; die Note bezieht sich ausschließlich auf nachvollzogene Oberfläche und dokumentierte Funktion. Keine Release-Freigabe ersetzt.

## Technische Qualitätssicherung

- Tier 2 (vier Arcade-Spiele, gemeinsame Lobby und Integrationsschnittstellen betroffen): **444/444** Domain-/Runtime-Tests in 46 relevanten Dateien, zwei Worker, 259,14 s, keine Fehler/Skips. Scoped ESLint und `git diff --check` Exit 0; keine fachfremde komplette Repository-Suite, kein neuer SonarQube-/Release-Build und kein `dist`-Refresh. Vorheriger R2-Quality-Gate-Nachweis gilt ausschließlich für R2.
- Vier neue browserbasierte Tests: Golf 1/1, Retro 1/1, gemeinsamer Default/Touch/All-Bot-Check + Cannon/Vault/Turnier-Check 2/2 (21,70 s gemeinsam); die letzte gemeinsame Prüfung kontrollierte an beiden Auflösungen die Sichtbarkeit beider Spieler, drei Startwege, ≥44-px-Höhe, tatsächliche Trefferfläche, Namenshaltung, All-Bot-Guard, Rückkehr, keine physischen Board-Requests/netzbedingten Fallbacks.
- Bestehende gemeinsame Browser-Regression 7/7: zwei Spielkarten-/Hilfeprüfungen, drei Probeturnus-/Board-Fixture-Prüfungen, gemeinsame Lobby mit geschützten Overlay-/Board-Pfaden und vollständiger Vier-Spiele-Arcade-Abend mit korrekter Teilnehmerliste/Rangpunkten. Dauer 83,29 s.
- Zusätzliche Offline-Audio-Bedienregression: vier von vier ausführbaren Fällen bestanden (zwei zunächst fehlgeschlagene Testannahmen gezielt korrigiert, Retest 2/2 in 10,18 s). Private SFX-Import und Decoder bestanden bereits; Credits öffnet das tatsächliche Cannon-Optionenmenü, Streaming-Test unterscheidet Retro-Ambiente von echtem Fallback und prüft alle geordneten Quellversuche, Requests und Teardown. Zwei nicht angeforderte optionale Live-/Release-Audiofälle bewusst übersprungen; keine externen Musikabrufe, keine Änderungen an Audiomaterial oder Produktionscode. Damit insgesamt **15/15 ausgeführte Browserfälle** bestanden.
- Automatisierter integrierter Kachel→sichtbare Basis-Bedienung (beide Namen/Typen und alle drei Start-Aktionen) 137–240 ms in acht Durchläufen; Golf eigener Kachel→Simulationsstart per Testautomation 1,224 s bzw. 1,157 s. Das sind technische Fixture-Latenzen, **keine menschliche Konfigurationsdauer**. Ziel ≤30 Sekunden pro Anfänger bleibt bei echtem Test zu messen.

Screenshots der tatsächlichen Kandidatenmodule (Beispiel-IP im isolierten Fixture, keine Kundendaten): `test-results/arcade-configuration-ux/`, `test-results/arcade-configuration-golf/`, `test-results/retro-optimization/retro-r3-*.png`, `test-results/arcade-config-round3-ben/`. Weitere Quellen: [Arbeits-/Praxisplan](arcade-optimization-round3-config-plan.md), [Cannon/Vault/Turnier](arcade-configuration-round3-ben.md), [Retro](arcade-configuration-round3-retro.md).

## Verbleibende Praxis und Release

Echte Anfänger-Aufgabe aus dem Menü mit Stoppuhr messen, 2/3-m-Sichtbarkeit und tatsächliche Touch-/Board-Bedienung prüfen, reale Board-/TV-/Sound-/Fairness-Prüfung aus Runde 2 fortführen. Digital ist die Kandidatenprüfung abgeschlossen; echte Durchführung und Veröffentlichung separat. Änderungen ausschließlich in isolierter Arbeitskopie, kein Commit/Push/Tag/Release, installierbare Version unverändert. Commitvorschlag: `feat(arcade): simplify game setup and validate intuitive player configuration`.
