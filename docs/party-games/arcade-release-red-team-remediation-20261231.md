# Autodarts Arcade – Freigabe-Nachbesserung und erneute Red-Team-Abnahme

Stand 31.12.2026, abschließende Nachabnahme. Isolierter Kandidat auf v3.15.1 (`1d11732584cbeb7822a12c99f85c2c452aa2c0f7`). Die Veröffentlichung ist an einen **ungerundeten Durchschnitt ≤ 1,20**, null P0/P1 und ein vollständig grünes technisches Release-Gate gebunden. Bis zum Abschluss bleibt v3.15.1 stabil. Die sechs Bewertungsbereiche und ihre gleiche Gewichtung bleiben unverändert; zur unabhängigen Nachabnahme bewerten Rollen nicht ihre eigenen Korrekturen. Die Jury besteht aus unabhängigen KI-Prüferrollen, nicht aus echten Spielern.

## Abgearbeitete Befunde

| Befund | Umsetzung und Nachweis |
|---|---|
| F01 Cannon Board-Handoff (P1) | Der Board-Request-Marker sperrt Menschen und Folge-Bots bis zu einem nach Bot-Ende gestarteten, explizit leeren Snapshot. Alter leerer GET, Pause/Fortsetzen, Folge-Bots und unerwarteter physischer Dart reproduziert; alter Fehler vor Fix rot, nach Fix grün, unabhängiger Replay: GET #2 blockiert, neuer GET #3 gibt frei. Keine Hardwarebehauptung. |
| F02 Cannon-Hilfe (P1) | Aktueller authentischer Setup-Screenshot, drei nummerierte Schritte, echte Beschriftungen, Beispiel-LAN-IP und Probe; alte Hilfen als historisch gekennzeichnet. Aktive v2-Packs mit exakten SHA-Pins, v1 unverändert. |
| Textalternative (P2) | Acht lokal verfügbare semantische Karten mit nummerierten Schritten, Textansicht, Offline-/Ressourcen-Fallback, Tastatur/Fokus, sichtbare Navigation und Zoom. Cannon-Text1 nach unabhängiger Kritik an die visuelle Setup-Karte angepasst; finaler Browsertest beide Auflösungen und visuelle Kontrolle grün. |
| Einsteiger/Dauer (P2) | Retro Schwer+Bot 1–3 bereits ab einer Einzelrunde, ohne Zeitversprechen; Vault Bot 1–2 und fünf Codes realistisch erklären, Leicht/stärkerer Bot/Koop anbieten. Einstellungen/Scoring/Level bleiben gleich; Warnungen werden bei Wechsel und nativem Import sofort aktualisiert, Turnier berücksichtigt feste Spieler. 19/19 gezielte Tests, kombinierte 1024/1920-Browserprüfung 1/1 nach Import-Fix. |
| Doku-Wahrheit (P2) | Aktuelle Start-CTA und LAN-IPv4 in README/Spieldoku, alte Retro-Demo klar historische Referenz; Golf erklärt optionale Ziellinie und 3/4 Kraftzonen in Lobby, Bild- und Textkarte ausdrücklich. 379 lokale Linkvorkommen in 51 Markdown-Dateien ohne fehlendes Ziel; acht Ressourcenpakete, 16 exakte PNGs, 1920×1080, v1 bytegleich. |
| Zusätzlicher Golf-Handoff (P2) | Unerwarteter leerer Taking-Snapshot während eines Bot-Zuges hält den virtuellen Timer an, keine Punkte; physische Darts und neue frische Leerbestätigung weiterhin korrekt. 3/3 tatsächliche Produktions-Board-Mock-Tests, inklusive 0/9 nach 1,2 s. |
| Performance (P2) | Exakt cachebare Kindposition wiederverwenden, formal konservative Suchgrenze: 187 gepaarte Löcher / 1.137 echte Entscheidungen je Variante, identische Ziele, Würfe, Positionen, History. Node-Rechenzeit gesamt 15,600→10,599 s (−32,1 %), P95 41,083→32,100 ms. R5-vs-R4 Gegenprobe weiterhin 859→852 Schläge und 108→110 eingelocht, Fehlwürfe und Wasser unverändert. Bounded Cache, keine künstliche höhere Treffergenauigkeit. |

## Erneute unabhängige Bewertung (vor letzter Grafikprobe)

| Prüfbereich | Note vorher | Note jetzt | Begründung |
|---|---:|---:|---|
| Erstbedienung, UX und Barrierefreiheit | 1,4 | 1,2 | Lokale Textkarten, Bedienfokus, 1024/1920 und echte aktuelle Hilfe; keine digitale konkrete Lücke. |
| Spielspaß, Bots, Fairness, Dauer und Turnier | 1,4 | 1,3 | Klarere Auswahl, unveränderte Stufen und Regeln. Echte längere Partien mit Menschen und Cannon-Gruppenzeit weiterhin offen. |
| Cross-Review Cannon/Vault | 1,8 | 1,2 | F01 unabhängig reproduziert und behoben; keine Regel-, Uhr- oder Genauigkeitsregression. |
| Cross-Review Retro/Golf | 1,2 | 1,1 | Import-Hinweis und Golf-Handoff behoben; mathematisch sichere Bot-Optimierung mit exakter gepaarter Stichprobe. |
| Integration/Hilfe/Dokumentation/Audio | 1,4 | 1,2 | Alle acht Pakete und 16 Bilder, 379 lokale Linkvorkommen, finale Golf-Zonenkarte geprüft; R1-Demo nur Video, kein privates Audiopaket im Release. |
| Performance/Cache/technische Reife | 1,4 | 1,4 | Messbarer Node-Gewinn und unauffällige begrenzte Cache-/Listener-Messung, aber weiterhin materialer Golf-Render-Engpass bei CPU-Stress. |

Summe **7,4 / 6 = 1,233333…**, angezeigt 1,23. Keine offenen P0/P1 nach digitaler QS, aber Freigabegrenze noch nicht erreicht. Die Performance-Perspektive wird erst nach neuer, überprüfbarer Grafikänderung erneut bewertet; kein Umdiskutieren der Note.

## Technische Leistung und verbleibende Grenzen

- Source-bound headless 1×/4× CPU-Profil (keine echte schwächere Hardware): acht Lobbywechsel, anschließend tatsächliche Bot-Partien. JS-Heap nach GC ca. 26,46→26,97 MB; 149 Listener unverändert. Nach zwei Partien 28,90 MB; keine pauschale Langzeit-Leak-Freiheit. Private Bytes/Working Set separat betrachten. Golf normal 387→389 Frames/12 s, P95 Abstand 66,6→50,1 ms. 4×: 107→108 Frames, P95 416,6→450 ms, keine belegte Verbesserung. Nur wenige Planner-Aufrufe im Browser; Node-Stichprobe belegt Strategieoptimierung, kein 60-FPS-Versprechen. Kleine andere Text-/Assetänderungen zwischen Browser-Builds dokumentiert. Cannon 1× P95 16,8 ms, 4× 116,6 ms unverändert. Profilbericht: [Performance-Nachprüfung](arcade-r5-performance-remediation.md).
- Vollständige lokale Suite `AD_TEST_CONCURRENCY=2 npm run test:local` inklusive Syntax vor dem letzten isolierten Renderer-Fix: **2059/2059**, 0 Fehler, 271,8 s Testdauer. Danach gezielte Renderer-/Kontakt-/Viewport-Regression 17/17 plus 4/4 tatsächliche Browser-Fälle. Zusätzlich gezielte ESLint-/Diff-Prüfungen und tatsächliche Browser-Mocks. Release-Build, Sonar, Versionsabgleich, Tag/Asset-Hash und Veröffentlichungsprozess nur nach bestandener Freigabenote.
- Echte Hardware-/Firmware-/TV-/Sound-/Benutzerabnahme bleibt offen. Der bekannte Board-State-Endpunkt hat bei der reinen Erreichbarkeitsprüfung nach 5 s nicht geantwortet; das ist kein Nachweis eines Spielefehlers. Praxistestprotokoll: [Board- und TV-Test](arcade-optimization-round2-practice.md). Reale Reaktionszeiten, Lesbarkeit aus 2–3 m und Klangurteile nicht behauptet.

## Letzter Grafikversuch

Die zusätzlich geprüfte Variante verwendet einen exakten Projektion-/Detailstufen-Schlüssel, begrenzt Textur-Füllbereiche, verwendet ein CanvasPattern pro Darstellung und hält maximal eine wiederverwendbare Fallback-Himmelsfläche (1600×900, ca. 5,76 MB rohe RGBA-Bilddaten; Freigabe bei verfügbarer Kulisse bzw. Dispose). Keine Bilddetails entfernt. 140 Zustände über fünf Themen, beide Art-Modi, sieben Bewegungsphasen und 1×/4× CPU, je zwei Kandidaten: **280 Vergleiche, null abweichende RGBA-Kanäle**. Gemessene Summe Draw+Readback (kein Echtzeit-FPS):

| Modus | Vorher | Nachher | Änderung |
|---|---:|---:|---:|
| Fallback 1× | 1719,6 ms | 1285,2 ms | −25,3 % |
| Fallback 4× | 9148,3 ms | 7020,0 ms | −23,3 % |
| Verifizierte Grafik 1× | 1348,2 ms | 1333,9 ms | −1,1 % |
| Verifizierte Grafik 4× | 7267,4 ms | 6931,7 ms | −4,6 % |

Der exakt getestete Quelltext `scene.js` wurde übernommen (SHA-256 `342fd31cfd2c46aa77642e1bcd4821476e6ffbd043d39cd2a7031eb0050ce535`). 17/17 gezielte Node-Tests, 4/4 reale Browser-Fälle (Cache-Lebenszyklus, Kameras in 1920/1366/1024, Schläge/Korrektur/Entnahme, voller Userscript-Start/Entfernen). Die neue Cache-Instanz ist begrenzt, invalidiert bei Perspektiv-/Detailwechsel und wird bei Art-Bereitschaft/Dispose freigegeben. Keine vollständige Wiederholung der 2059 Tests nach dem isolierten Grafik-Fix, da Release-Grenze weiterhin nicht erreicht; aktueller Renderer wurde separat geprüft.

## Finale Entscheidung – NO-GO

Unabhängige technische Neubewertung nach genau dieser messbaren Änderung: **1,3** statt 1,4. Fallback deutlich besser, verifizierte Grafik unter Stress noch immer schwer; keine 60-FPS- oder reale schwache Hardware-Behauptung. Die übrigen fünf Noten bleiben unverändert, da deren nachgewertete Befunde nicht von der exakten Grafikoptimierung betroffen sind.

**1,2 + 1,3 + 1,2 + 1,1 + 1,2 + 1,3 = 7,3 / 6 = 1,216666… (angezeigt 1,22).** Keine offenen P0/P1. Die verbindliche Grenze von ≤1,20 wird jedoch knapp verfehlt. Keine Version erhöht, kein Release-Build erzeugt, kein Tag/Commit/Push oder Veröffentlichung. Die lokale Kandidatenänderung ist erhalten. Der entfernte main-Stand wurde vor der Umsetzung lesend als `1d11732584cbeb7822a12c99f85c2c452aa2c0f7` bestätigt.

Empfohlener Folgeschritt: gezielt die verifizierte Grafik unter echten Spielbedingungen auf schwächerem Gerät profilieren und ggf. einen transparenten, optionalen Grafikqualitätsmodus testen. Gleichzeitig echtes Board, 2–3-m-TV, Klang und reale Gruppenspielzeit prüfen. Kein pauschales Absenken visueller Qualität oder stilles Runden der Note.

Entwurf Commit: `fix(arcade): harden board handoff, clarify accessible help and optimize bot planning`
