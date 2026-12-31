# Arcade – Optimierungsrunde 2

Basis: unveröffentlichter, vollständig geprüfter Kandidat der Runde 1 (v3.15.1). Kein Release ohne separate Freigabe. Die sechs Empfehlungen aus dem [Jurybericht Runde 1](arcade-optimization-jury-round1.md) werden getrennt nach technischer und physischer Abnahme bearbeitet. Die ursprüngliche Classic-Wertung und die freiwilligen Testfunktionen bleiben erhalten.

| ID | Aufgabe | Akzeptanzkriterien | Status |
|---|---|---|---|
| R2-1 | Board-/TV-/Sound-Praxisprüfung | Echte Würfe und Korrekturen, Takeout, Standby, Soundeinsatz und Lesbarkeit aus 2–3 m; Protokoll und Messdaten, keine Simulation als Hardwaretest | Protokoll erstellt und frühgeprüft; Board-Status-GET Timeout, menschliche Praxis ausstehend |
| R2-2 | Optionales Arcade-Abend-Turnier | Zwei bis vier unterschiedliche Spiele; feste gemeinsame Spielerliste; Platzierungspunkte und geteilte Ränge; keine Vermischung von XP/HP/Golfschlägen; sicherer Abbruch; nur kompatible Spielerkonstellationen | 5/5 Domain, zwei 2er- und echte durchgehende 4er-Browserketten; Jury-Retest grün |
| R2-3 | Interaktiver Probeturnus | Freiwillige drei ungewertete Würfe; klare Ziel-/Treffer-/Entnahmeanzeige; MISS und Korrektur; kein Matchscore, kein paralleler Boardzugriff | 11/11 Checks, 3/3 E2E, 12 Bilder und Jury (Note 2) grün; Hardware offen |
| R2-4 | Retro Combat | Fair-Varianten und Traits nur freiwillig, Classic unverändert; erneute Paarvergleich-Simulation und dokumentierte Dauer; reale Attraktivität mit Menschen erst nach Praxistest | 72/72 Fokuschecks; 108.000 Fair/V4 plus 108.000 Kombination und 30.000 Tempo-Partien; Jury-Retest grün; Menschenspiel offen |
| R2-5 | Cannon Clash | Einstellbare Aufnahmezeit inkl. Abziehen zur Annäherung an echte gemessene Gruppendauer; Default unverändert, identische XP beider Burgen; Experten-XP bleibt unverändert | 91/91 fokussierte Tests, Lint und echter Browser (35/65 s) samt Jury grün; reale Messwerte ausstehend |
| R2-6 | Persönliche Highlights | Freiwillige, rein lokale Karte aus realen Spielereignissen; je Spiel passende Highlights; keine erfundene MVP-Wertung, keine zweite Scorecard; Korrektur/Reset/Bot-Fälle | 21/21 fokussierte Tests, Vault-Endscreen/Rematch-Browserpass; Cannon/Vault/Retro-Jury grün; Retro-1024-P1 geschlossen |

## Abnahme vor Empfehlung zur Veröffentlichung

- Unabhängige fiktive Spielerjury (Anfänger, Gelegenheitsspieler, erfahrener Spieler, gesellige Gruppe): echte Kandidatenoberfläche und reproduzierbare Regressionen; Schulnoten und Prioritäten, Nachbesserung bis keine offenen blockierenden Befunde bestehen.
- Lokale technische Tests; für gemeinsame Infrastruktur und Orchestrierung integrierter Regressionstest. Sichtprüfung Full HD und 1024×600, insbesondere lange Namen, Fokus, Entnahme, Hilfe und optionaler Turniermodus. Ressourcengrenze für spätere Produktionsverpackung unverändert. Kein ungefragtes Release.
- Echte Hardware-/Sound-/Distanzprüfung ist ein eigener, nicht durch automatisierte Tests ersetzbarer Gate. Siehe [Praxistest](arcade-optimization-round2-practice.md).
## Abschluss 31.12.2026

Fünf digitale Umsetzungspakete (R2-2 bis R2-6) sind durch Entwickler und unabhängige fiktive Spielerjury abgenommen (Mittel 1,51). R2-1 ist vorbereitet und bleibt als realer Board-/TV-/Sound-Test offen; reale Dauer und Traits-Wirkung ebenfalls als Teil davon. Integrierte Regression 2.018/2.018, Lint, Source-Bundle-Budget und Sonar Quality Gate OK; drei Formalbefunde mit 11/11 fokussierten und 3/3 Browser-Nachtests korrigiert. [Finaler Jurybericht](arcade-optimization-jury-round2.md). Kein Commit/Push/Release, keine angeblich menschlichen Testwürfe.
