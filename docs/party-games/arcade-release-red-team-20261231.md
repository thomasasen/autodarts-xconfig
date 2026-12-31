# Autodarts Arcade – unabhängiges Freigabe-Red-Team R1–R5
Stand 31.12.2026 ca. 23:28 CET. Unveröffentlichter Kandidat
im isolierten lokalen Checkout, HEAD
`1d11732584cbeb7822a12c99f85c2c452aa2c0f7` (v3.15.1-Basis),
187 geänderte/ungetrackte Status-Einträge vor Erstellung dieses Berichts
inkl. früher erzeugtem dist. Kein neuer Commit/Tag/Build/Release.

## Entscheidung: NO-GO
Thomas hat eine ungerundete Durchschnittsnote **≤1,20** als Voraussetzung
zur Veröffentlichung vorgegeben. Zusätzlich muss jede P0/P1-Beanstandung
behoben sein und das technische Release-Verfahren vollständig grün sein.
Sechs gleichgewichtete, voneinander getrennte Prüfperspektiven, keine
nachträgliche Gewichtung oder Rundung auf eine gewünschte Note.
Notenmaßstab: 1,0–1,2 außergewöhnlich gut, ohne wesentliche offene Lücke
im überprüften Scope; 1,3–1,5 gut mit wesentlicher nichtblockierender
Lücke; 1,6–2,0 klare Defizite; darüber ernsthafte Defizite. Ein P0/P1
blockiert unabhängig von der Note. Fiktive unabhängige KI-Prüferrollen,
nicht sechs echte Personen oder echte Spieler-Hardwaretests.

| Perspektive | Note | Befund |
|---|---:|---|
| Julia/Markus – Erstbedienung, UX und Barrierefreiheit | 1,4 | Hilfe nur rasterbasiert ohne lokale Textalternative |
| Stefan/Sandra – Spielspaß, Bots, Fairness, Dauer, Turnier | 1,4 | Stufen gut, aber Frust-/Dauerlücke schwacher Spieler |
| Alex – unabhängiger Cross-Review Cannon und Vault | 1,8 | P1: veraltete Board-Leerbestätigung nach Bot |
| Ben – unabhängiger Cross-Review Retro und Golf | 1,2 | 24/24 aktuelle gezielte Prüfungen grün |
| Mia – Integration, Hilfe, Dokumentation, Audio | 1,4 | P1: veraltete aktive Cannon-Anleitung |
| Leon – Performance, Cache, technische Release-Reife | 1,4 | Integrierte R5-/Schwachgeräte-Performance offen |

Summe 8,6 / 6 = **1,433333…**, angezeigt 1,43. Notengrenze nicht
erreicht, zwei Freigabeblocker. Kein Release, keine Änderung an ausgelieferter
Version. Die Noten sind begründete Reviewurteile, keine wissenschaftlichen
Empiriemessungen. Vorherige R1–R5-Teilabnahmen sind gültige Nachweise innerhalb
ihres jeweiligen Scopes, ersetzen nicht diese Gesamtfreigabe.

## P1 – vor Veröffentlichung zwingend beheben

### F01 Cannon Clash: alte leere Board-Antwort nach Bot-Ende
**Reproduziert** am tatsächlich gemounteten lokalen Spiel mit FakeDocument/
Boardfixture (keine echte Hardware/Netzwerk). Blue ist ein schneller Bot
Stufe 5, Classic/Expert 360 XP, reproduzierbarer Wurfzufall. Initiales
leeres Board, GET Nr. 2 während der Bot-Aufnahme zurückgehalten. Nach Bot-Ende
(<3,6 s) zeigt die UI „Warte auf leeres Board nach Bot-Aufnahme“. Wird jetzt
die **vor Bot-Ende gestartete** leere Antwort Nr. 2 zugestellt, wird die
Wartebarriere fälschlich aufgehoben und „Wirf und ziehe die Darts am Board ab“
angezeigt, obwohl keine nach Übergabe gestartete Abfrage existiert.
Mögliches Risiko: physischer Dart wird falschem Besitzer zugeordnet.
Keine Behauptung, dass am echten Board bereits falsche Punkte entstanden sind.

Quelle `src/features/cannon-clash/index.js` um Zeilen 990 und 1102–1111:
`boardAwaitClear` wird gesetzt, aber jedes leere `onSnapshot(snapshot)`
akzeptiert. Der gemeinsame Adapter bietet bereits `getRequestSequence()`
und `onSnapshot(snapshot,{requestSequence})`.
Vergleich: Vault und Retro besitzen einen expliziten frischen
`handoffAfterRequest`-Marker. [Board-API-Vertrag](../AUTODARTS-BOARD-API.md).

**Konkrete Korrektur:** Marker beim Bot-end/handoff speichern, beim
Snapshot explizit leeren Zustand und Request-Sequenz **größer** als Marker
verlangen; vor Markierung gestartete leere Antwort darf den nächsten
Besitzer nicht freigeben. Unverändert fail-stop für unerwartete physische
Aktivität, Reset/Abbruch/Pause müssen Marker zuverlässig bereinigen.
Automatisierter Mount-/Adapter-Test: gehaltene alte Antwort → weiter warten,
nachfolgende frische leere Antwort → genau einmal freigeben; Dart während
Handoff nicht werten; aufeinanderfolgende Bots, Pause/Restart, stale
Callback und tatsächliche 3-Dart-Aufnahme prüfen. Unabhängige Nachabnahme.

### F02 Cannon Clash: aktive Hilfe widerspricht neuer Konfiguration
Die in der nächsten Veröffentlichung verwendete v2-Karte 1
`media/help/cannon-clash-round1-01.png`, eingebettet in
`media/help/cannon-clash-v2.json`, zeigt die alte R1-Lobby und weist
per nummerierten Pfeilen auf die alten Positionen hin. Sichtbare
Startbezeichnungen „Partie starten (echtes Board)“, „Demo starten (simuliert)“,
sowie der alte localhost-Hinweis stehen im Widerspruch zur R3/R5 aktuellen
Lobby mit „Am Dartboard starten“, „Ohne Board ausprobieren“, Basis- und
Erweitert-Gruppe, privater LAN-IPv4. Root hat Original-Karte und aktuelles
1024×600-Foto aus tatsächlichem R5-Produktionsbrowsertest visuell verglichen.
Der Asset-Hash stimmt, daher ist es ein inhaltlicher Fehler, nicht Korruption.
`README.md` um Zeile 656 und `games/cannon-clash.md` um Zeile 146 enthalten
ebenfalls alte Startbezeichnung. Weitere Karten prüfen, nicht pauschal
alte historische Bilder austauschen.

**Konkrete Korrektur:** neue authentische Produktions-Screenshot-Karte
mit aktuellen Labels, Nummernpfeilen und klarer Trennung der Basis-/Erweitert-
Einstellungen. Private LAN-IP nur als Test-/Beispielwert, keine reale
persönliche Board-Adresse. Korrekte Anleitung, 2/2 Karten und neue
versionsgebundene Datei/Hash aktualisieren; veröffentlichte v1-Pins/
historische Tags unangetastet lassen. Readme-/Spielspezifikationsnamen
konsistent. Test echte lokale Hilfe inklusive Source/Hash, FullHD,
1024×600 und Offline-Fallback; keine neue Musik einbauen oder abrufen.

## P2 – Qualitätslücken für die 1,20-Grenze

1. **Barrierefreie Hilfe:** `src/shared/party-games/arcade-help.js`
   gibt Bildern nur Titel und Kartennummer als alt-Text; Regeln stehen
   als Rastertext auf dem Bild. Lokal zugängliche semantische Textansicht
   pro Karte, auch bei Offline-/Ressourcenfehlern, mit korrektem Alt,
   Tastatur-/Fokus-Behandlung und kompakter 1024-Ansicht.
   Die Karten haben Zoom, aber der löst das Problem für Screenreader nicht.
   Aktueller Mischbot-Roster bei Retro/Vault 1024 zeigt zweiten Platz ggf.
   nur nach Scrollen; vorhandener Hinweis sichtbar, kein belegter
   Funktionsverlust. Reale 2–3-m-Lesbarkeit bleibt offen.
2. **Anfänger-/Dauerhinweise:** Vault Level 1/2 haben je 0 vollständige
   Cracks in 672 R5-Simulationen (drei Schwierigkeiten kombiniert).
   Sehr niedrige Level müssen nicht künstlich besser treffen: kontextuell
   bei niedrigem Level/hoher Schwierigkeit auf Leicht, stärkeres Level
   oder gemeinsames Spiel hinweisen. Retro Hard/Fair/Druck Einzelrunde
   L1 P90 50–54 Aufnahmen; ältere R2 Hard BO9 L1 Median 324 Aufnahmen,
   getrennte Fallzahlen. `retroCombatDurationAdvice`
   (`src/features/retro-combat/index.js:91–97`) warnt Hard nur ab
   Best-of-3; verständlichen Hinweis auch für Hard/Schwach-Einzelrunde,
   kein erfundenes Zeitversprechen. Cannon geschätzte 35-s-Aufnahme:
   tatsächliche Gruppenzeit kalibrieren, keine Änderung ohne Messung.
3. **Performance:** R1 Asset-only 26.213.997 → 23.798.310 Bytes,
   Working Set nach 8 Lobby-Wechseln −8,63 MB, 181 Frames/3s p95
   16,7–16,8 ms. R2 Source-Bundle 23.906.164 Bytes, Reserve
   2.308.236 Bytes zur 25-MiB-Grenze. Nicht R5.
   R5 Golf-Wahl p95 16,53 → 43,90 ms, max. 138,66 ms bei 143 Bahnen,
   12/852 Entscheidungen mit kleinem Gewinn. Cannon tatsächlich aktiviert
   kalt 175 ms, warm variierte Zustände P95 17,57 ms; begrenzt, kein
   dauernder Renderloop. Reale R5 kombinierte Last-/RAM-/Wechsel- und
   Frametimemessung mit aktueller Source, reproduzierbarer CPU-Throttle
   für schwächere Geräte, 8 Lobby-Wechsel und realistischen Bot-Sequenzen.
   Nicht als erwiesene sichtbare Ruckler bezeichnen.
4. **Doku-Wahrheit:** `games/retro-combat.md` nennt den Clip v3.14.0
   noch „Aktuelle Gameplay-Demo“: historische Referenz klar beschriften
   und auf aktuellen Kandidaten verweisen. Die Dokumentation zeigt aktuell
   bewusst v3.15.1 stabil und R1–R5 unveröffentlicht; bei Release erst nach
   verifizierter Tag-/Asset-Freigabe anpassen. Golf-Hilfe „Voll“ auf optionale
   Linie hinweisen, keine neue Mechanik behaupten.
5. **Reale Praxis:** [vorhandenes Board-/TV-/Sound-/Einstiegstestprotokoll](arcade-optimization-round2-practice.md).
   Echte Spieler, 2 m/3 m, Wurf/Entnahme/Korrektur, Standby, Sound,
   Gruppen-Matchzeit. Nicht durch KI-Rollen oder Mock-Browser simulierte
   menschliche Abnahme behaupten. Diese Evidenz ist zur außergewöhnlich
   guten Freigabebewertung relevant; nicht einfach Kriterien absenken.

## Positiv bestätigte Nachweise

- R5 alle 11 Bot-Stufen unabhängig auf T20 PPR 20,03 bis 119,93
  (1,65 Mio. Referenzdarts plus 1,1 Mio. Geometrievergleichspaare),
  88 echte Menüauswahlen in vier Spielen und zwei Auflösungen. Bots verbessern
  Strategie statt heimlicher Treffer. Vault 8s/Dart + 6s Abziehen,
  Bot-Tempo verändert Wertungszeit nicht. Retro-R5-Forschung ohne
  Laufzeitlast, echte R4-Strategie beibehalten. Cannon/ Vault Wechsel nur
  belegte Zellen; Golf konservative Zweischlag-Vorausschau.
- Ben: 24/24 neue gezielte Domain-/Board-Checks, zwei serielle Läufe
  0,52 + 1,48 s. Retro KO/Rest-Finisher, Korrektur, Fair, Doppel-KO,
  Heilbasis und Druck; Golf drei Darts, unbewegter MISS, beide Bulls,
  Kontakte, Wasserreset, feste physische Zielanordnung, keine Phantomdarts,
  frische Bestätigung, rechtmäßige Korrektur. Kein P0/P1 in diesen beiden.
- Alex: Vault frischer Request-Marker, strikte Deadline, Bust, Zeit,
  sichere Übergabe, R5 Gates; Turnier rangiert nur bestätigte Zustände,
  keine P1 dort. Cannon mit einer konkreten Ausnahme wie F01.
- Mia: 302 lokale Doku-Links ohne fehlendes Ziel; alle vier neuen
  Karten-JSON Bytezahl/SHA gültig. Aktueller R1-Demo-Clip 1920×1080 /
  122,76 s ausschließlich Video, SHA korrekt. Optionale private SFX-
  Pfade descriptor-/memory-only, neue Audiodateien nicht beobachtet;
  keine echte Audio-/Hardwareprüfung, keine Veröffentlichung privater Musik.
- Vorhandene R4/R5-Juryberichte und gezielte Renderer-/Boardfixtures
  bleiben valide, R5 318/318 integrierte + 5/5 Gate-Nachprüfungen.
  [R4](arcade-optimization-jury-round4.md) · [R5](arcade-optimization-jury-round5.md).

## Nächster Schritt zur Freigabe

F01/F02 zuerst, danach P2 Textalternative, Einsteigerwarnungen und
gezielte Performance-/Praxisevidenz. Anschließend erneute **unabhängige**
sechs-Perspektiven-Abnahme des exakten geänderten Kandidaten. Keine der
vorherigen Ziffern einfach „korrigieren“, keine neue Prüferauswahl nur
zur Notenverbesserung. Ungerundet ≤1,20 und keine offenen P0/P1.

Erst bei erfüllter Notengrenze: scoped diff (187 Status-Einträge im
ursprünglichen Kandidaten; keine fremden/privaten Dateien), aktuelles
Remote-main verifizieren, SemVer/Changelog aktualisieren, exakten
Build und Tier-3-Prüfung inklusive vollständiger Suite/SonarQube,
Version-/Release-Vertrag und 25-MiB-Assetgrenze. Tag-Workflow Draft
und Hashes prüfen, Payload veröffentlichen/verifizieren, erst danach
Raw-Brücken durch Fast-forward main bewerben; keine force-pushes,
keine Tag-Rewrites. Hier wurde wegen nicht erfüllter Bedingung bewusst
**kein** Release-Gate ausgelöst, keine Version geändert und kein
dist neu erzeugt. Vorhandenes dist ist der frühere R1-Build, nicht
R5. Dieses Red-Team ist abgeschlossen; Korrekturen gehören zur
nächsten gezielten Freigabewelle.
