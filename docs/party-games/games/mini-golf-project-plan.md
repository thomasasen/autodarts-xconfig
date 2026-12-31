# Mini Golf Arcade (Lokal) – Konzeptpapier und Projektplan

> Historischer Konzept-/Abnahmeverlauf. Die maßgeblichen aktuellen Regeln des Optimierungskandidaten, insbesondere getrennte Zielhilfe und physische Schwierigkeit, stehen in [Mini Golf (Lokal)](mini-golf.md#mini-golf-lokal---optimierungskandidat-basis-xconfig-3151). Frühere Beschreibungen sind keine abweichenden aktuellen Spielregeln.

**Stand:** 30.12.2026 · **Version:** 1.0 (Mini Golf V1, xConfig 3.15.0)
**Basis:** Entwicklungsbeginn xConfig v3.13.0; V1 integriert auf dem verifizierten xConfig v3.14.0.
**Status:** V1 entwickelt und mit automatisierten Browser-Simulationen geprüft; physischer Boardtest bleibt offen.
**Ziel:** ein intuitives, eigenständiges Dart-Minigolfspiel mit nachvollziehbarer Ballphysik, originellen abwechslungsreichen Kursen, optionaler Zielhilfe und automatischem Spielablauf.

## 1. Leitidee und Originalbezug

Ein Dart ist genau ein Golfschlag. Die **Zahl steuert die Richtung**, der **Trefferbereich steuert die Kraft**. Das Ziel ist Einlochen mit möglichst wenigen Schlägen, nicht möglichst viele Dartpunkte. Jeder kann mitspielen: ein guter Single ist oft besser als ein Triple. Der Bildschirm soll auch Anfänger ohne Bedienungsanleitung anleiten.

| Im Original dokumentiert | Eigener Vorschlag / noch zu prüfen |
|---|---|
| 1–8 Spieler, 5/10/15/20 Löcher inklusive Flipper-Finale | Einheitliche lokale Spielerauswahl mit Mensch/Bot, eigenes Design |
| Easy/Medium/Hard, maximal 9 Schläge je Loch | Konkrete Kraftkurven, Lochfang, Hindernisphysik, Hilfestufen |
| Zahlen um den Ball = Richtung; näher am Bull schwächer; Double am stärksten | Vier eindeutig beschriftete Ringzonen und sichtbare Vorschau |
| Niedrigste Gesamtschlagzahl gewinnt; Pfeilentnahme vor Spielerwechsel | Detailregeln für Gleichstand, frühes Einlochen, Bull, Ausball |
| Flipper-Finale mit Rampen, Bumpern, Slingshots und Spinnern | Eigene Flipperbahnen, reproduzierbare und faire Mechaniken |

Originalquellen im Repository: [Erfassungsdokument](mini-golf.md), [Original-Screenshot Bahn](../screenshots/mini-golf/1.jpg), [Flipper](../screenshots/mini-golf/2.jpg), [Konfiguration](../screenshots/mini-golf/3.jpg). Original-Physik und exakte Ringkraft sind nicht verifiziert. Unsere Grafik, Levels, Sounds und Namen werden eigenständig erstellt. Keine fremden Spielgrafiken, Musik oder Hooks übernehmen.

## 2. Fiktives Red Team und Prüfauftrag

| Inspiration / Perspektive | Auftrag |
|---|---|
| Golf With Your Friends | Überraschende Kursformen, sinnvolle Abkürzungen und Gruppenspaß |
| Everybody’s Golf | Verständliche Schlagstärke, angenehmes Golfgefühl, fairer Putt |
| Golden Tee Golf | Arcade-Lesbarkeit, unmittelbares Feedback, flüssige Runden |
| Pinball FX | Spannende, aber berechenbare Bumper, Rampen und Abschlussbahn |
| Autodarts Mini Golf | Originalprinzip, lokale Board-Eingabe und Ablauf |
| Physik-/Gameplay-Entwickler | Determinismus, Kollision, Lochfang, reproduzierbare Korrekturen |
| UX/Accessibility-Designer | Kontrast, 2–3 m Lesbarkeit, kein Pflichtklick, reduzierte Bewegung |
| Vier fiktive Amateur-Dartspieler | Zwei Gelegenheits-Darter ohne IT-Erfahrung, kompletter Anfänger, erfahrener Freizeitspieler |

**Erste simulierte Red-Team-Befunde:** (1) Festes, wie physisches Board orientiertes Richtungsrad verhindert gedankliches Umrechnen. (2) „Single“ allein ist zweideutig; innerer und äußerer Single brauchen beschriftete, grafisch getrennte Zonen. (3) Bull hat keine geometrische Richtung; explizite, vorher erkennbare Regel statt versteckter Richtung. (4) Jeder Wurf muss als genau ein Schlag nachvollziehbar sein. (5) Keine Bahn, die nur per Bull/Triple lösbar ist; Flipper bleibt deterministisch. (6) Aufgeschobene Animation, frühe Pfeilentnahme und Fehlwurf dürfen keine Schläge unterschlagen oder versehentlich den Spieler wechseln. Das sind fiktive Prüfungen, **keine realen Nutzertests**; echte Amateurspieler sind vor dem Release ein eigenes Abnahmekriterium.

## 3. Empfohlene V1-Regeln (zur Freigabe)

- 1–8 Teilnehmer, identische Auswahloberfläche zu Retro Combat inkl. gemeinsamer Bot-Stufen; ein Mensch mindestens im Board-Modus. Solo, Mehrspieler und Mensch/Bot-Mix.
- Jede Bahn ist für alle Teilnehmer identisch, einschließlich Startpunkt, Hindernissen, Difficulty-Variante und Seed. Keine spielerspezifischen Zufallsvorteile.
- 5 / 10 / 15 / 20 Löcher, das letzte ist immer eine Flipperbahn. Kein Matchtimer. Ein Teilnehmer hat pro Aufnahme genau drei gewertete Darts (nur Einlochen oder Schlaglimit beenden sie früher), pro Loch höchstens neun **gewertete** Schläge. Ballposition bleibt bis zum nächsten eigenen Besuch erhalten.
- Wer einlocht, beendet sein Loch mit tatsächlicher Schlagzahl; nach 9 nicht eingelochten Schlägen Abschluss mit 9 und klarer Anzeige „Limit erreicht“. Alle anderen Spieler beenden die Bahn, bevor die nächste Bahn beginnt. Erster Starter ausgelost, Starter reihum pro Loch wechseln.
- Niedrigste Gesamtschlagzahl gewinnt. Bei Gleichstand: zunächst mehr eingelochte Bahnen, dann geteilter Platz (keine Zusatzrunde als Default). Statistik zeigt Hole-in-One, persönliche beste Bahn und Gesamtzahl; Par nur als Orientierung, kein anderes Scoring.
- Sobald Ball im Loch bzw. Limit erreicht, noch steckende Darts sicher entnehmen; verbleibende Darts innerhalb der abgeschlossenen Aufnahme dürfen nicht als Würfe des nächsten Spielers zählen. Bei vorheriger Entnahme bleibt dieselbe Aufnahme mit ihren bereits gewerteten Schlägen aktiv; nur die restlichen Darts fehlen. Keine zusätzlichen Pflichtklicks.

### 3.1 Richtungs- und Kraftzuordnung

Die Richtungen entsprechen der realen Dartscheibe. Die feste Zielrose bleibt unabhängig von der zugelassenen Blickrichtung immer aufrecht. Die inverse, je Bahn feste Kamerakalibrierung bestimmt die physikalische Wurfrichtung; kein automatisches Ausrichten auf das Loch. Die spätere Navigation-Ansicht ist unten beschrieben.

`20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5` (im Uhrzeigersinn ab 20).
20 = oben, 6 = rechts, 3 = unten, 11 = links; 18° pro Sektor. Pfeilrichtung und tatsächlich erkannte Zahl müssen jederzeit übereinstimmen.

| Boardbed | Kraft | Erste Kalibrierung auf ebener Bahn* | UI |
|---|---|---:|---|
| Inner Bull | sehr kurzer Putt | 35 Einheiten | DB • Mini-Putt |
| Outer Bull | kurzer Putt | 55 Einheiten | SB • Putt |
| Innerer Single | leicht | 90 Einheiten | S innen • leicht |
| Triple | mittel | 160 Einheiten | T • mittel |
| Äußerer Single | kräftig | 235 Einheiten | S außen • kräftig |
| Double | stark | 340 Einheiten | D • stark |
| MISS / außerhalb | keine Ballbewegung, Luftschlag | 0 | Fehlwurf • +1 Schlag |

**Initiale Designparameter**, keine Originalwerte oder finalen Balancingwerte. In einem festen logischen Spielfeld von z. B. 1000 × 600 Einheiten gelten die gleichen physikalischen Parameter kursübergreifend, unabhängig von Bildschirmgröße. Die tatsächliche Strecke wird durch Hindernisse, Steigung und Abprall beeinflusst.

**Bull-Entscheidung (bestätigt):** Beide Bulls besitzen keine Winkelinformation. SB ist ein kurzer, DB ein noch kürzerer Präzisionsputt entlang des sichtbar angegebenen Pfeils zum Loch, ohne Zielmagnet. Ein Hindernis bleibt ein Hindernis; der tatsächliche Ballweg entscheidet.

**Datenqualität:** Der Board-API-Vertrag dokumentiert v2.0 `segment.bed=SingleInner` und `coords` sowie v2.1 `bed=singleOuter`, `coordsX/Y`, `segmentName=S20`. S20 allein reicht nicht zur Unterscheidung! Adapter muss Bed und Rohkoordinaten konsistent normalisieren, an bestehende Identitäts-/Korrekturrechnung binden und unbekannte oder widersprüchliche Daten sicher pausieren (keine still erfundene Ringzone). Wenn Firmware lediglich Sxx liefert, muss ein transparent angekündigtes Drei-Kraft-Modell für **alle** Spieler der Partie oder eine Kompatibilitätswarnung gewählt werden. Kein gemischtes, unfaire Regeln pro Spieler. Simulation ermöglicht S-innen/S-außen explizit.

## 4. Ballphysik und Spielfeld

### 4.1 Kern – simpel, reproduzierbar, visuell greifbar

- Eigenständige 2D-Physik auf logischer Bahnebene, 3D-/isometrische Darstellung nur Renderer. Ballradius, Begrenzungen, Kollisionskörper, Fangradius und Start-/Zielpunkte gehören zu Daten der Bahn.
- Deterministische feste Simulationszeitschritte, bounded substeps/swept collision bei hoher Geschwindigkeit; Reibung/rollender Ball, abbremsen bis Ruhe. Startgeschwindigkeit so kalibrieren, dass in freier Ebene die obigen Weglängen entstehen.
- Wandkontakt spiegelt Richtung mit sichtbarem Energieverlust. Tiefe Hindernisse blockieren eindeutig; Rampen mit vereinfachtem reproduzierbaren Höhenprofil, Tunnel als definierter geometrischer Transfer mit sichtbarem Ausgang. Kein Tunneling, keine magischen Abkürzungen. Jede ausgeführte Bahnbewegung passt zu Vorschau.
- Loch nimmt Ball nur bei passender Position **und** ausreichend geringer Geschwindigkeit auf. Zu harter Schlag kann über das Loch rollen. Fangen mit sichtbarem Einrolltrichter, Sound und kurzer Zielanimation.
- Verlässt Ball die Bahn / fällt in Wasser: sichtbare Rücksetzung auf letzte sichere Position (ein bereits gezählter Schlag, keine zusätzliche Strafe in V1). Keine Teleportation ohne Kennzeichnung.
- Simulationsdauer pro Schuss begrenzen; bei seltenem Grenzfall ohne Ruhe definierte sichere Position und Diagnose, nicht Endlosschleife. Darstellung normal ca. 0,7–2,5 s; längere physikalische Strecke ggf. beschleunigte Kameraführung, keine inhaltlich veränderte Physik.
- Schlag 2, 3 usw. werden logisch in der richtigen Reihenfolge aus neuem Ballzustand angenommen, auch wenn Bilder noch laufen. Reihenfolge/Score verändern sich nicht bei FPS-Schwankungen. HUD zeigt akzeptierte Würfe und eindeutiges „Ball rollt“, automatische Bildsequenz.

### 4.2 Zielhilfe und Schwierigkeitsgrade

| Stufe | Bahndesign | Hilfe |
|---|---|---|
| Leicht | Breite Bahnen, wenig Hindernisse, größerer Fangbereich; kein erzwungener Spezialring | Eine große Empfehlung (Zahl + Ring) und kurze Vorschau, optional alternative Richtung |
| Mittel | Ecken, Bande, Rampen, stärkere Kraft-/Bremsplanung | Empfehlung plus Richtungspfeil; präziseres Loch |
| Schwer | Schmale Wege, kontrollierter Risiko-Shot, komplexe Bande | Exakter Zielblock und Richtungskompass, keine automatische Ballweg-Linie oder Kraftzonenlegende; kein Zufallsnachteil |

Empfehlung über alle zulässigen Zielrichtungen/Kräfte aus **demselben** Physikkern berechnen. Begrenzte Vorschau mit Kandidatenbewertung nach verbleibender Distanz, Fangwahrscheinlichkeit/idealer Simulation, Hindernisrisiko und einfacher Wurfzone. Empfehlung niemals Voraussetzung für Wertung, nicht nachträglich optimieren. Ein Anfänger darf leicht ins Ziel kommen, ein Könner profitiert durch weniger Schläge. Mindestens eine nachweislich lösbare Route pro Bahn in ≤9 Schlägen ohne zwingenden Triple/Bull; schwierige Bahnen dürfen präzises Zielen belohnen, nicht nur perfekte Ringe verlangen.

## 5. GUI, Visuals, Animation und Audio

Angelehnt an die gelieferte eigene GUI-Studie (Alpeninsel Emerald Peaks; visueller Entwurf, nicht Spielaufnahme).

- Vollbild aus der Startgeste wie gemeinsame Arcade-Spiele. Oben Loch X/Y, Name, optional Par. Links besser als enge Kacheln: eindeutiger aktiver Spieler, Name + farbiger Marker, aktueller Lochscore, Gesamtschläge, 8 lesbare Statuszeilen bei Bedarf. Klare tabellarische Übersicht zwischen Löchern.
- Zentrale große Bahn (mind. ca. 70% der nutzbaren Fläche), Ball/Flagge deutlich sichtbar. Halbtransparente Dartscheiben-Richtungs-/Kraftzonen um Ball, nicht ein zusätzliches Punktezähl-Dartboard. Bei Bedarf Außenzonen am Rand kollisionsfrei verlagern, niemals Zahl verstecken.
- Rechte feste Hilfe: **„ZIELE AUF 6“ + markierte Zone** (z. B. „S außen · kräftig“), Vorschau als kurzer Pfad mit Endmarker statt kleiner komplizierter Erklärung. Kraft als abgestufte Balken PLUS Namen/Icons, nicht nur Farbe. Anzeige je neuem Ballstand aktualisieren.
- Untere große Meldungen: „DEIN WURF“, „DEINE PFEILE ENTNEHMEN“, „1/3“, „SCHLAG 2/9“, „HOLE IN ONE!“, „AUS DER BAHN“, „LOCH GESCHAFFT“ und „VERBINDUNG UNTERBROCHEN“. Mind. 1,5 s lesbar; kein Scrollen und keine abgeschnittenen Texte. Korrektur/Reset/Pause/Boarddiagnose/Musik/Sound separat, keine Pflichtklicks.
- Farbkontrast und Formsymbole für Farbsehschwäche; Schrift/HUD mit Displaygröße skalieren, 1920×1080 und 1366×768 gezielt testen, hochauflösende Tablets berücksichtigen. Keine visuellen Informationen ausschließlich durch Ton vermitteln.
- Charakter des Spiels: originelle, charmante 3D-Arcade-Inseln im Alpen-/Abenteuer-Look, nachvollziehbare Bahnhöhen und schöne, nicht unruhige Kulissen. Ball bleibt Hauptfigur. Keine fremden Logos/Assets. Animationen: Schlagimpuls, rollender Ball mit sichtbarer Schattenposition, Bande, Rampe, Lochfang, feierlicher Hole-in-One, Endscoreboard. Reduced Motion: nur notwendige Ballbewegung, keine Kamera-Shakes/Flash.
- Audio: angenehm rhythmischer eigener Arcade-Loop, leichte Natur-/Arcade-Atmosphäre; jeder Schlag hat klaren Kontakt, Reibungs-/Banden-/Rampeneffekt, Wasser/Ausball, kurzes Loch-Ereignis, Hole-in-One, Flipper-Effekte, Rundenabschluss. Musik und Effekte getrennt regelbar, Ansager optional. Nur eigenes bzw. vom Nutzer bereitgestelltes rechtmäßig nutzbares Material, Quellen/Lizenzen/Credits vollständig; keine geschützte Musik aus externen Quellen abrufen oder nachbilden. Automatische Fallbacks ohne Pegelsprünge für später freigegebene Streams.

## 6. Bahnen und Progression

| Themenwelt | Bahnideen | Lernziel |
|---|---|---|
| Emerald Peaks (Alpen) | lange Gerade, S-Kurve, Felseninsel, breites Tor | Richtung und Kraft |
| Tropical Bay | Brücke, Kurve am Wasser, ruhige Steigung | Dosierung, sicherer Umweg |
| Canyon Trails | Bande, Serpentinen, kurzer Tunnel | Bande und Winkel |
| Clockwork Gardens | Rampen, bewegte Optik, definierte Hindernisse | Timing ohne Zufall |
| Neon Finales | Pinball-Bumper, Slingshots, Spinner, klare Ausfahrten | kombinierte Richtung/Kraft und Abpraller |

Prototyp zuerst **4 normale Bahnen + 1 Flipper**. V1 mit 19 verschiedenen normalen Layouts + 3 Flipper-Finalen, falls alle Original-Rundenlängen Pflicht sind; Layouts datengetrieben und mit Schwierigkeitsvarianten. Keine Duplikate innerhalb einer Runde, gleiche Reihenfolge/Seed für alle. Jedes Finale mindestens zwei sinnvoll nötige Schläge; Pinball-Energie durch markierte deterministische Bumper/Additionen begrenzen, kein unendliches Ping-Pong oder Zufallstreffer-Multiplikator. Jede Bahn als Testfixture mit korrekten Start-/Zielpositionen, Kollisionskörpern, lösbarer Route, optimalem Testscore und Screenshot. Vollständigen Content erst nach Freigabe der Spielphysik bauen.

## 7. Board, Zustände, Korrekturen und Bots

```
LOBBY → START → BEREIT → DART_AKZEPTIERT → BALL_IN_BEWEGUNG → BALL_RUHT
  → (Restschläge & Restdarts) BEREIT
  → (Abschluss/3 Darts) ENTNEHMEN → LEER_BESTÄTIGT → NÄCHSTER SPIELER
  → (alle Loch fertig) LOCHERGEBNIS → NÄCHSTES LOCH / MATCHERGEBNIS
```

- Gemeinsame lokale Board-Schnittstelle, Nutzer-spezifische Board-Manager-IP, kein Hardcoding; nur GET, keine Board-Schreibzugriffe oder Änderung einer nativen Partie. Unterbrechungen sicher pausieren, kein stilles Fallback auf Demo. Native Arcade-UI nach Schließen wiederherstellen.
- Backend-Akzeptanz setzt eindeutige geordnete Würfe und sichere Board-/Takeout-Zuordnung voraus. Einlochen nach Dart 1/2: frühzeitige Entnahme ausdrücklich unterstützen und am echten Board prüfen; bereits steckende Rest-Darts nicht falsch werten. Bot-Move erst nach bestätigt leerem Board.
- Manuelle Korrektur des aktuellen Besuchs: genaue Zahl **und Bed** (inner/outer Single separat) auswählen. Besuch aus davor unverändertem Zustand deterministisch komplett neu simulieren, späteres Einlochen bzw. Strokes/Limit korrigieren, alte Animationen/Audio/Vorschauen abbrechen. Keine nachträgliche Wertung bereits abgeschlossener Aufnahmen. Korrektur- und Testroute mit eindeutiger Kennzeichnung.
- Bots nutzen das gemeinsame Schwierigkeitsmodell für Zielstreuung/Board-Genauigkeit, suchen aus denselben Richtungs-/Kraftoptionen geeignete nächste Position. Keine versteckte Änderung von Kollision, Kraft oder Fangradius. Bot-Level regelt Wurffehler/Planung, nicht Physik. Teste alle 11 Stufen, gemischte menschliche und bot-Aufnahmen, gleiche Seeds, nachvollziehbarer Zielvorschlag. Schwierigkeit bleibt für alle Spieler gleich.

## 8. Technische Architektur und Umfang

- Reuse: bestehende Player-Config/Bot-Level, Board-Adapter, Fullscreen-Lifecycle, Audio-Fallbacks, Route-Isolation, Aufnahme-/Korrekturmuster. Separate Module `src/domain/mini-golf-rules.js`, `src/features/mini-golf/`, `src/shared/party-games/` nur nach konkreter Repository-Konventionsprüfung.
- Separater deterministischer, DOM-freier Physikkern; serialized Course-JSON schema mit ID/Version, bounds, geometry, material, start, hole, par, difficulté, safe positions, solver fixtures. Renderer liest akzeptierte Schuss-Ergebnisse; keine zweite Simulationslogik im DOM. Bewegungs-/Audioqueue ist von Spielwerten isoliert.
- 2D Canvas/WebGL nach Messung (V1 vorzugsweise einfacher Canvas/leichtgewichtige isometrische Layer; kein riesiger zusätzlicher Engine-Dependency). Wiederverwendbare Texturen und vektorbasierte Bahnformen; echte Performance-Messung am Ziel-PC und Tablet. Das Userscript ist aktuell fast am 25-MiB-Limit: vor Assetproduktion Paketbudget prüfen, separate erlaubte releasegebundene Ressourcen/kompakte Assets planen, sichere Offline-/Fallback-Variante; keine Cap-Erhöhung ohne nachvollziehbare Entscheidung.
- Eigene Kachel, bestehende Kacheln/Spiele unverändert; echte Board-Modi und Simulation deutlich getrennt, Tooltips nicht zur Pflicht machen. Kein Commit, Push, Release oder tatsächliches Spiel-Update vor ausdrücklicher Freigabe des jeweiligen Schritts.

## 9. Projektphasen und Abnahme

| Phase | Ergebnis | Akzeptanz / Stop-Gate |
|---|---|---|
| 0 – Konzept | Diesen Plan prüfen, offene Entscheidungen bestätigen | Thomas genehmigt Grundregeln, Bull, Schwierigkeiten, Zielhilfe, Turnierlänge |
| 1 – Physik-Prototyp | Eine Gerade + Ecke, Ring/Kraft-Vorschau, Lochfang | Automatisierte reproduzierbare Wurf-Demo; keine neue Grafikproduktion bis Physik abgenommen |
| 2 – GUI/Board | 4 Bahnen + 1 Flipper, gemeinsame Auswahl, Aufnahme/Takeout/Korrektur | Fiktives Red Team, echte Amateurspieler und physischer Board-Durchlauf; keine versteckten Pflichtklicks |
| 3 – Content | Alle gewünschten Rundenlängen und drei Schwierigkeitsgrade, Bots | Jede Bahn solver-geprüft, visuelles/Audio-Review, Performance und Paketlimit |
| 4 – QS/Release-Kandidat | Produktionsbrowser, Videos, Screenshots, aktuelle README/Spielregeln/Changelog | Alle Tests grün, echte Board-Grenzfälle verifiziert oder offen ausgewiesen; keine Veröffentlichung ohne Thomas |

### 9.1 Pflicht-Abnahmematrix

- 20 Zahlen in richtiger Reihenfolge × 4 Beds (80), SB/DB/MISS; aus verschiedenen Ballpositionen, beide Board-API-Formate, widersprüchliche oder fehlende Ringmetadaten, keine zufällige Richtung. Jede akzeptierte Eingabe genau 1 Stroke; doppelter Snapshot 0 weitere Strokes.
- Determinismus auf gleichem Course/Seed und Input, 30/60/120 FPS gleiche Endlage/Score, ausgeführter Schlag entspricht Vorschau. Kollision an Wand/Ecke, schnelle Kollision, Rampe/Tunnel, Ausball-Reset, glancing/slow cup und Overshoot, neun Schläge Limit.
- Frühes Einlochen nach Dart 1/2/3, restliche Darts und Entnahme, Korrektur S innen→S außen / Richtung korrigiert / MISS→Treffer / Lochabschluss rückgängig, Doppel-Events, Verbindungsabbruch und frischer Board-Snapshot, kein Board-Write.
- 1–8 Spieler, gleiche Bahnen/Reihenfolge, 5/10/15/20 Runden und korrektes Finale, niedrigster Score/gleichstand, Bot-Level und spielbare Zielstreuung. Kein erzwungener Triple/Bull, jede Bahn ≤9 lösbar, keine unfairen RNG-Bumper. Reproduzierbare Seeds und quantitative Balance (Median/P90 Lochschläge, Abbruch/9er-Limit, Verteilung je Stufe).
- UX-Red-Team: fiktive Analyse ist Vorprüfung; reale Amateurgruppe testet ohne Anleitung. Ziel ≤10 Sekunden für aktiven Spieler und empfohlene Richtung/Kraft, innerhalb ≤20 s verständliche Ringzone, nach drei Würfen Erklärung des Prinzips in eigenen Worten. 4/4 Testpersonen sollen Spieler, Ziel, Kraft, Score, Ballbewegung und Entnahme richtig erkennen; keine einzige Pflichtmausaktion nach Start. Wenn Nichterfolg, UI nachbessern und neue reale Probe.
- Produktion: Fullscreen, 1920×1080/1366×768 und Tablet-Querformat, 8 Spieler ohne Überlappung, kontrastreiche Anzeige 2–3 m, Farbblindheit/Reduced Motion, alle Audiocues, durchgängige angemessen leise Musik und Notfall-Fallback, Spiel-Bundlegrößenlimit, CPU/RAM/FPS/Tearing. Keine Leistungsbehauptung vor Messung.
- Film: tatsächliche automatisierte Spielsimulation mit transparentem Hinweis „simulierte Würfe“; Zielzahl/Kraft, Ballbahnen, Kollision, Einlochen, Fehlwurf, Entnahme, Pinball, Ergebnisse zeigen; keine künstlich veränderten Spielregeln. Originale Assets, Credit-Nachweise, Audio-/Bild-QS. README mit aktuellen echten Screenshots und kurzer Regelbeschreibung.

## 10. Offene Konzeptentscheidungen – nicht stillschweigend festlegen

1. **Kraftzonen:** empfohlen 4 reguläre Beds (Inner Single, Triple, Outer Single, Double) und 2 Bulls; drei Stufen als expliziter Kompatibilitätsmodus falls Boardbed nicht gesichert ist.
2. **Bull:** kurzer automatischer, vorab angezeigter Putt Richtung Loch oder Leerschlag? Empfehlung kurzer Putt ohne Zielmagnet/Physikbonus.
3. **Zielhilfe:** Easy immer ein großer Vorschlag, Mittel reduzierter Hinweis, Hard ebenfalls exakter Zielblock, keine Ballweg-Linie; Richtungskompass immer. Empfohlen.
4. **Turnierstart:** Original alle 4 Rundenlängen (5/10/15/20), oder zunächst 5/10 und später erweitern? Empfehlung erst 5-Löcher-Prototyp abnehmen, release V1 alle gewünschten.
5. **Maximal 9 und Gleichstand:** 9er-Limit ohne zusätzliche Strafe; bei Gleichstand mehr gelochte Bahnen, danach geteilter Platz. Empfehlung ja.
6. **Kamerastil (weiterentwickelt):** projektive Navigation-Perspektive mit je Bahn fester, variierender Blickrichtung, aufrechter Zielrose und dynamischem Ausschnitt; siehe abschließende Weiterentwicklung.
7. **Finale:** deterministischer Flipper, keine Zufallsjackpots, mindestens zwei nachvollziehbare Schläge. Empfehlung ja.
8. **Musik/Sounds:** später anhand Originalmusik-/SFX-Hörprobe gesondert auswählen; keine Audio-Produktion vor Stilfreigabe.

**Nächster Schritt:** Konzept gemeinsam anhand dieser Entscheidungen abnehmen. Danach erst eine kleine automatisierte Physikdemo bauen, von der aus wir Zielhilfe und Physik kalibrieren. Große Bahn-/Assetproduktion erst, wenn Anfänger wirklich wissen, wohin sie werfen sollen.

## Entwicklung und Abnahmewellen bis V1

- Grundregeln und Empfehlungen zur Umsetzung freigegeben; Entwicklung erfolgte zunächst in einem isolierten Kandidaten.
- Phase 1: fünf Prototypbahnen nachweislich in 2–3 Schlägen ohne Triple/Bull lösbar. Phase 2/3: 22 Layouts (19+3) in allen drei Schwierigkeitsgraden und beiden Kraftmodellen; 132 deterministische Lösungspfade mit höchstens 9 Schlägen nachgewiesen.
- Originale Vektor-GUI, gemeinsamer Spielereditor, Bot-Zielstreuung und striktes lokales Board mit simulierter GET-Integration implementiert. Echtboard und reale Amateurgruppe sind nicht durchgeführt. Musik/SFX bleiben gemäß §10 gesondert abzunehmen.
- Zweite Darstellungswelle: originale dimensionale Kursmaterialien, Vegetation und Spielfigur in stabiler Spielerfarbe. Kraftabhängige, rein visuelle Aushol-, Schlag- und Ausrollphasen folgen der unveränderten Physik und den autoritativen Dart-Ereignissen. Fehlwurf ohne Schlagbewegung; reduzierte Bewegung ohne Ausholen und visuelle Effekte. Später freigegebene temporäre, abschaltbare nichtmusikalische Foley-Sounds sind implementiert; vor Veröffentlichung wurde die ursprüngliche zusätzliche Aufnahmedatei wieder entfernt; öffentlich ausschließlich eigene Effekte (siehe [Audioquellen](../mini-golf-audio-sources.md)).

- Dritte Darstellungswelle (visuell bestätigt): Perspektivische Canvas-Bühne mit echten projizierten Weltkoordinaten, originalen Bildmaterialien und dynamischen Golfer-Posen; optionale kollisionsgeprüfte Alpen-Kurvenbahn. Die exakte Empfehlung erscheint direkt am berechneten Ballpfad, nicht als mathematische Garantie für die gesamte Runde. Hohe Kontraste/lesbare HUDs werden im Browser bei 1920×1080/1366×768/1024×600 geprüft. Eine echte 2–3-m-Praxisabnahme bleibt offen.
- Medienarchitektur: versioniertes JSON-Ressourcenpaket ausschließlich für Originalgrafiken (keine Audio-Daten, Skripte oder fremden URLs), Tampermonkey-`@resource` ab 3.15.0 mit unveränderlicher Versions-URL und SHA-256-Integrität. Laufzeit prüft erwartete Größe, SHA-256, Identität, Datenformate und Bilddimensionen; keine Medien-Netzanfrage im Spiel. Fehlende/defekte Ressource führt zu eingebetteter, ausdrücklich gekennzeichneter Offline-Grafik bzw. Offline-Effekten. Die Browser-QA prüft den Cache-Reader und Offline-Fallback; die Release-Prüfung verlangt den exakten getaggten Grafik-Ressourcenhash und das unveränderte 25-MiB-Paketlimit. Eine tatsächliche Installation im Nutzerbrowser bleibt von der automatisierten Prüfung getrennt.
- Scenic-Abnahme: Die optionale Fünf-Welten-Runde nutzt fünf unterschiedliche Originalpanoramen, echte Kurvenbegrenzungen und die jeweiligen geprüften Wasser-/Wand-/Rampen-/Flipper-Objekte. Die 22 Standardlayouts bleiben verfügbar. 30 Scenic-Solverreplays in drei Schwierigkeiten und beiden Kraftmodellen sowie die ursprünglichen 132 Standardreplays bestanden; reale Browser-Simulation aller fünf Welten in 15 Schlägen vollständig abgeschlossen. Der unabhängige visuelle Red-Team-Review akzeptiert den Prototyp, nicht eine identische Nachbildung der Designstudie.
- Audio: Der öffentliche V1-Code enthält ausschließlich originale prozedurale nichtmusikalische Foley-Geräusche. Sieben optionale Effekte und fünf optionale Loops können durch ein autorisiertes kompatibles lokales Audiopaket gewählt werden; es verbleibt im Arbeitsspeicher, keine öffentliche Datei und kein Download. Browser-Decodierung der privaten Testdatei und getrennte Musik-/Effektregler geprüft, keine echte Board- oder Raum-Hörabnahme.

### Präzision der sichtbaren Kontakte

- Physikalischer und sichtbarer Ballradius identisch (7 Einheiten); Kontaktradius und optischer Orientierungsring getrennt.
- Innere Bandenkante, Wand- und Kreisumriss aus derselben Weltgeometrie; kontinuierlicher Kugelkontakt einschließlich Ecken, exakte Ereignispunkte und Zeitpunkte.
- Wasser-/Kanten-Kontakt hält kurz am echten Rand, dann diskontinuierliches Rücksetzen; keine gefälschte Bahn über Tunnel/Reset.
- Alle 132 Standard-, 30 Scenic- und 6 Dogleg-Kombinationen erneut deterministisch geprüft; Projektionsprüfung bei 1920/1366/1024, keine echte Distanzmessung oder Hardwareprüfung.

### Zielanzeige aus der Entfernung

- In allen Schwierigkeitsstufen ein großer gelber exakter Dart-Zielblock (Ring einschließlich innerem/äußerem Single bzw. SB/DB), nach tatsächlicher Physik empfohlen. Leicht: Ballweg; Mittel: Ziel und Kraftzonen; Schwer: Ziel ohne Zusatzlinie/Kraftlegende.
- Blau bezeichnet den tatsächlich erkannten Treffer, nicht den nächsten Wurf. Keine Empfehlung bei Pause, Ausfall, Pfeilentnahme oder unsicherer Bahn.
- Acht Spieler einschließlich langer Namen: stabile Platznummer, aktive Farbe/Name, vollständiger Name im Titel. Browserprüfung 1920×1080, 1366×768, 1024×600 sowie Wurf, Korrektur, Undo/Pause; reale 2–3-m-Lesbarkeit noch kein Probandentest.

### v3.15.1: abwechslungsreiche Runden und Hindernisse

- UI-Standard abwechslungsreiche Runde, 23 normale IDs und vier Finalen, Seed-basierte ausgewogene Auswahl ohne Wiederholung, ganze Spiegelung und begrenzte geprüfte Versätze. Alle Teilnehmer behalten dieselbe Geometrie über Korrektur/Takeout. Klassisch/Scenic/Dogleg weiterhin wählbar.
- Domain-Abnahme: 96 erzeugte Runden, 648 gespiegelte Basis-Kombinationen und 432 begrenzte Versatzkombinationen; akzeptierte Varianten bleiben lösbar und kollisionssicher.
- Perspektivische, original gerenderte Hindernismaterialien mit dekorativen Wasserwellen, Flagge, Roller/Spinner und Kontaktlicht. Physische Flächen/Schwungtrigger unverändert, Wassersteinrand nur Pflaster außerhalb des Triggers, exakte Wandhöhe auch in der grafischen Tiefenmaske. Reduzierte Bewegung: statische Dekoration, Pause/Schließen beendet die Idle-Zeichnung.
- Durch echte Browser-Simulation, nicht physische Hardware oder Betrachtung aus 2–3 m, zu prüfen.

### Weiterentwicklung: Navigation-Perspektive und feste Zahlenrose

Die physische Segmentreihenfolge bleibt fest (20 oben, 6 rechts, 3 unten, 11 links). Alle Bahnauswahlen einschließlich Klassik erhalten eine deterministische inverse Kameradrehung aus 20 möglichen Blickrichtungen. Klassik behält die ursprüngliche Geometrie, die anderen Auswahlarten die bestehenden geprüften Spiegelungen und Versätze. Eine kompakte vorqualifizierte Blickrichtungs-Tabelle und ein deterministisches Matching verbinden Bahnen mit verschiedenen ersten empfohlenen physischen Zielzahlen; jede gewählte Empfehlung wird vor Spielbeginn mit echter Simulation und Solver-Fortsetzung geprüft. Bei Abweichung wird nur vor dem Start erneut geprüft; keine neue Ausrichtung während einer Bahn.

Die Zielansicht nutzt eine ballbezogene projektive Tiefenabbildung mit fester Zielneigung (0,42), ohne Scherung. Die inverse Kalibrierung bestimmt die physikalische Welt-Richtung; Kamera-Ausschnitt, ein anderer Blickwinkel während der Animation, Auflösung und Spielerwechsel verändern einen angenommenen Wurf nicht. Die feste Zahlenrose erscheint erst in der stabilen Zielansicht. Nahansicht, Ausholen mit erweitertem Ausschnitt, Ballverfolgung und Rückkehr zur Zielansicht; reduzierte Bewegung lässt eine statische Übersicht stehen. Die Perspektive wird rechnerisch auf echte Weltkonturen angewendet, kein Drehen eines fertigen Bilds. Kamera- und Hindernisprojektion dürfen keine neuen Collider oder sichtbaren Schein-Kollisionen erzeugen.

Bei mehreren direkt erfolgreichen Schlägen bevorzugt die Empfehlung die vor dem Einrasten am Loch nächstliegende Mittellinie, dann die ausreichende Kraft und feste Segmentreihenfolge. Double-Windspur und Triple-Feueroptik zeigen nur die tatsächlichen Ballweg-Samples nach dem letzten Sprung/Reset und sind reine Darstellung; Double bleibt stärker als Triple, Single außen stärker als Triple. Korrektur, Pause, Abziehen oder Wiederverbindung löschen nur veraltete Präsentation, nicht die gültige Bahn-Kalibrierung. Keine neue Musik oder Aufnahme. Physische Hardware- und menschliche Distanztests bleiben offen.
**Paketgrenze:** Die 25-MiB-Grenze bleibt unverändert. Für v3.15.1 sind zusätzlich ausschließlich die vorhandenen, unveränderten Module `x01-checkout-route.js` und `screen-profiles.js` auf die bestehende esbuild-Kompaktierung (Syntax und lokale Bezeichner, kein Property-Mangling) begrenzt. Die gepaarten Roh-/Kompilat-Fixtures für Checkout und Bildschirmprofile prüfen 111 bzw. 49 unveränderte Fälle; die erzeugte Profil-CSS ist byteidentisch. Bei einer neuen Paketversion müssen die unveränderlichen Hilfe-Ressourcen erneut anhand ihres Inhalts gepinnt werden.
