# Arcade R5: Performance-Nachpruefung vor Freigabe

Stand: isolierter Kandidat auf v3.15.1, keine Veroeffentlichung. Technische Nacharbeit zu P2 aus der Freigabejury. Die beiden Golf-Optimierungen aendern weder Strategieentscheidung noch Trefferverteilung oder Spielregeln:

1. Der bereits exakt berechnete physische Landepunkt eines Kindes darf zur unmittelbar naechsten Zielwahl wiederverwendet werden. Nur identische Kursobjekte, exakte x/y-Koordinaten und gleiches Schwierigkeits-/Boardmodell. Voriger Eintrag wird weiterhin ersetzt; maximal sechs Kindtabellen, kein wachsender Verlauf.
2. Vor dem Kindbaum kann konservativ bewiesen werden, dass kein Kandidat die bestehende - bereits konservative - Wechselgrenze schlagen kann. Fuer jeden ausgewaehlten Kindpunkt ist die unbekannte Einlochchance v in [0,1]. Die Differenz Kandidat-Untergrenze minus R4-Obergrenze enthaelt den Term 0,8*(Kandidatenmasse - R4-Masse)*v; nur positive Koeffizienten koennen die optimistische Differenz steigern. Nicht ausgewaehlte R4-Masse bleibt als maximal erfolgreich in der Obergrenze. Wenn diese maximale Differenz <=0,025 (mit zusaetzlicher Rundungstoleranz) liegt, wird R4 ohne Kindphysik zurueckgegeben. Ansonsten bleibt die urspruengliche Suche unveraendert. Keine zeitabhaengige Suchschranke.

## Exakter gepaarter Nachweis

Eingefrorene R5-Vorher-Quelle SHA-256 `c17e5c5bbc81950a6bbf9b11f0bca46415cd438b6c246cb6519622eea26f61f2`; optimierte Quelle SHA-256 `7adf91c01bbdfb3d7a0bd3e0f74af3ecd64d244ad4d66bea3e8752ddce2a57da`. Alter Vorher-Quelltext lokal in `test-results/mini-golf-r5-before.js` (kein Produktbestandteil), mit demselben Reducer/Physik/Sampler in derselben Node-Instanz geladen. Pro Bahn wechselnde Ausfuehrungsreihenfolge, frische Kursobjekte, identische Seeds.

187 erste Bahnen (alle elf Stufen, vier Layouttypen, exakt/kompatibel, Easy/Medium/Hard), 1.137 echte Dartentscheidungen **je Variante**. Alle Zielsegmente/Ringe, tatsaechlich gesampelten Darts, exakten Ballpositionen, Status und finales History-Objekt sind identisch. Jede Differenz ist Testfehler. Vorhandene 143-Bahnen-R5-vs-R4-Gegenprobe reproduziert exakt ihre bisherigen Ergebnisse: 859->852 Schlaege, 108->110 eingelocht, 144 MISS/3 Wasser bzw. Aus je Seite, zwoelf differierende R5-Zielentscheidungen. Neue Cache-Gegenprobe deckt Optionenwechsel und Zielwahl mit frischem Kursobjekt ab.

| Laufzeit ms (Node, 1.137 Entscheidungen je Seite) | Vorher | Nachher | Differenz |
|---|---:|---:|---:|
| Median | 6,121 | 4,238 | -30,8 % |
| P95 | 41,083 | 32,100 | -21,9 % |
| Max | 119,103 | 94,397 | -20,7 % |
| Summe | 15.600,367 | 10.598,562 | -32,1 % |

Die Messung ist lokal und indikativ (Systemlast/JIT/GC nicht vollstaendig kontrolliert), kein Echtzeitversprechen. Der alte R5-P95-Wert 43,90 ms aus anderer Testumgebung wird nicht direkt mit 32,10 ms als kontrollierter Vorher/Nachher-Wert verglichen. Reproduzierbar mit:

```powershell
node scripts/profile-mini-golf-bot-r5.mjs test-results/mini-golf-r5-before.js test-results/mini-golf-r5-performance-parity.json
node --test --test-concurrency=1 --test-name-pattern "bounded stochastic|every level|reused child outcomes" tests/domain/mini-golf-bot-strategy.test.js
```

Tier 1: gezielte Node-Gegenproben 3/3 bestanden, scoped ESLint gruen. Zusaetzliche browserseitige Performanceprüfung gesondert (kein physisches Board). Der vollstaendige Release-Gate bleibt unabhaengig erforderlich.

## Aktuelles integriertes Browserprofil

Der synthetische, echte Full-Source-Mount `e2e/arcade-r5-profile.mjs` (SHA-256 `70f296dc00308584edd3e4011595ec165ea611ae07db1f2f5a94abd3f97e731f`) verwendet die produktive verschachtelte Mini-Golf-Kompilierung, mit zwei ausschliesslich messenden Test-Wrappern. Beide Wrapper werden beim Build explizit geprueft. 1024x600, Headless Chromium auf Dell, je ein frischer Browser bei normalem CPU-Takt und bei 4x CDP-CPU-Verlangsamung. Je acht echte Lobby-Wechsel (alle vier Spiele zweimal), anschliessend zwei echte Bot-Simulationspartien mit je 12 Sekunden rAF-Messfenster ab Start (Golf zwei L6-Bots, Emerald Peaks / Standard / gleiche Zufallsfolge; Cannon zwei L2-Bots, 180 XP, Expert/Classic, kein Taktikbonus). Alle externen Requests blockiert, ausschliesslich Fixture-Inhalte; kein physisches Board, kein echter Ton, keine hochaufloesenden externen Golf-Assets. Der Renderer verwendet lokale Fallbackgrafik. Alle vier Browserlaeufe Exit 0, kein Page-Error, keine unerwartete Netzanforderung. Die CPU-Verlangsamung ist ein synthetischer Belastungstest, **kein Nachweis an einem tatsaechlich schwaecheren Rechner**.

Die vorherige Golf-Quelldatei wird im Test-Build gezielt eingefuegt; der Rest ist der aktuelle Kandidat. Waehend der getrennten Profil-Builds wurden ausserhalb dieses Tests eine kleine Lobby-Textkorrektur und ein Hilfe-Bild-Pin angepasst. Die Paketmessungen (23.973.683 / 23.974.183 Bytes) sind instrumentierte Test-Bundles und keine Release-Groessen oder exakter Paket-Paritaetsnachweis. Die oben dokumentierte Node-Paarung isoliert die Golf-Quellaenderung eindeutig.

| Messung | 1x vorher | 1x nachher | 4x vorher | 4x nachher |
|---|---:|---:|---:|---:|
| Paket-Start bis Runtime-API, ms | 1749 | 1777 | 5754 | 5707 |
| Lobby-Oeffnen Median, ms | 98,6 | 85,0 | 334,4 | 274,1 |
| JS-Heap Menue, MB | 26,448 | 26,456 | 26,459 | 26,460 |
| JS-Heap nach 8 Wechseln, MB | 26,965 | 26,972 | 26,971 | 26,971 |
| JS-Heap nach 2 aktiven Partien und Schliessen, MB | 28,894 | 28,904 | 28,714 | 28,722 |
| Prozessgruppe Private Bytes Menue, MB | 197,99 | 196,68 | 200,09 | 197,03 |
| Prozessgruppe Private Bytes nach 8 Wechseln, MB | 237,87 | 235,81 | 238,19 | 234,02 |
| DOM-Knoten (Menue / Wechsel / nach Partien) | 3541 / 3555 / 3575 | gleich | gleich | gleich |
| Listener (alle drei Messpunkte) | 149 | 149 | 149 | 149 |
| Golf Zielwahl: kalter Erstaufruf, ms | 35,2 | 34,4 | 80,6 | 76,2 |
| Golf danach: Median / Max, ms | 12,2 / 30,6 | 17,6 / 47,4 | 15,2 / 103,8 | 26,2 / 114,0 |
| Golf rAF Samples / 12 s | 387 | 389 | 107 | 108 |
| Golf rAF P95 / Max Abstand, ms | 66,6 / 199,9 | 50,1 / 216,7 | 416,6 / 1016,6 | 450,0 / 1033,3 |
| Cannon Zielwahl: kalter Erstaufruf, ms | 131,3 | 125,3 | 506,8 | 512,5 |
| Cannon danach: P95 / Max, ms | 0,1 / 0,1 | 0,1 / 0,2 | 0,4 / 0,6 | 0,4 / 2,5 |
| Cannon rAF Samples / 12 s | 707 | 704 | 211 | 208 |
| Cannon rAF P95 / Max Abstand, ms | 16,8 / 133,3 | 16,8 / 133,4 | 116,6 / 600 | 116,6 / 600 |

Die Golf-Browserstichprobe ist sehr klein (5/5 Aufrufe bei 1x, 4/4 bei 4x); keine statistische Behauptung eines warmen Laufzeitgewinns, im Gegenteil zeigt die kleine Stichprobe groessere Spitzen nachher. Alle beobachteten Golf-Ziele identisch S2 aussen. Cannon protokolliert jeden Strategiezugriff aus dem bestehenden Coordinator (156/156 bei 1x, 83/83 bei 4x), nicht 156/83 gewertete Darts. Beide Varianten haben gleiche beobachtete Zielreihenfolge. Der breitere echte Node-Reducer-Paarvergleich ist der Nachweis fuer die Verbesserungen des Algorithmus, nicht diese kleine Grafik-/Scheduling-Stichprobe.

**Verbleibender Befund:** Bei 4x CPU-Verlangsamung ist Golf mit ca. 9 Frame-Samples/s und einzelnen Abstaenden >1 s deutlich belastet. Auch normaler Headless-Lauf liefert rund 32 Samples/s, nicht 60. Cannon ist bei 1x weitgehend 60 Hz. Das ist kein gemessener Long-Task-Zaehler und kein subjektives TV-Klang-/Bildurteil. Der Planner allein erklaert die Golf-Renderlast nicht: `scene.js` zeichnet eine 1600x900 Canvas, inklusive kompletter kameraabhaengiger Grundflaeche, Rails/Wasser/Materialtexturen und 950-3000 Rasenpartikel im bewegten Bild (3500-10000 bei stehender Kamera). Bewegte Projektion invalidiert den Ground-Cache. Eine genaue Zuordnung einzelner Draw-Zeitkosten braucht separates CPU-/Rasterprofiling; kein pauschal behaupteter Ursachenbeweis. Pixelidentische substanzielle Renderentlastung ist nicht trivial; optionaler Grafikqualitaetsmodus/Offscreen-Rendering waeren eigenstaendige Design- und Regressionsthemen. Es wurden keine visuellen Details reduziert und kein FPS-Versprechen abgegeben.

Die vier nach GC gemessenen Heap-/DOM-Verlaeufe sind sehr aehnlich; keine zusaetzlich sichtbare Akkumulation durch die Golf-Optimierung in diesen acht Wechseln. Auch die Private Bytes steigen nach Lobby-Wechseln; Browser- und Grafikcaches bleiben im Prozess, keine pauschale Leak-Freiheit nach langer Spielserie. Der letzte vollstaendige Release-Build, SHA, Cap, Sonar, Release-Contract und echte Hardware-/Audio-/TV-Pruefung bleiben separate Gates.

Rohbelege (lokal, ignoriert): `test-results/arcade-r5-profile-before.json` SHA-256 `a2a9cbcc52aafc9591336335029778835e9cbadf83ca5e5b71ec01c5881ff508`; `test-results/arcade-r5-profile-after.json` SHA-256 `b651587127ec5c8d2346932326b2c5eb4b65ef910e4548a7a083a8562cb9fe17`; `test-results/mini-golf-r5-performance-parity.json` SHA-256 `0dc5779da532f7cf9afe8534c3f94282eace116d0a3af00e0fac4edf01096d12`. Zwischenmessungen `*.partial-1.json`/`*.partial-4.json` sichern Erhebungen vor Teardown. Reproduktion:

```powershell
node e2e/arcade-r5-profile.mjs test-results/arcade-r5-profile-before.json test-results/mini-golf-r5-before.js
node e2e/arcade-r5-profile.mjs test-results/arcade-r5-profile-after.json
```

Drei fruehere Testaufbauprobleme (Seed waehlt Menschen als Startspieler, Wrapper in der inneren Golf-Kompilierung nicht sichtbar, Cannon-Hauptmenue nur nach beenden/ bestaetigen) wurden jeweils konkret identifiziert und korrigiert, nicht als Produktfehler oder gueltige Vergleichslaufzeit gezaehlt.

## Isolierter Render-Gegenversuch: identische Pixel, messbarer Offline-Gewinn

Zusatzexperiment im echten 1600x900 Canvas (kein UI-FPS-Ersatz) mit 140 fest definierten Bildzustaenden: fuenf tatsaechliche Scenic-Kurse, pro Kurs sieben Ready-/Bewegungs-/Folgezustaende aus autoritativer Ballphysik und Animation, je Fallback- und **hashverifizierter** lokaler Originalgrafik, bei 1x und 4x CDP-CPU-Verlangsamung. In einer pausierten Fixture bleiben Zeit und Effekte deterministisch, Ready/Aktionskamera und Bewegungsparameter werden normal berechnet. Pro Zustand drei Varianten, wechselnde Ausfuehrungsreihenfolge; gemessen `draw` plus erzwungene Raster-Ausgabe `getImageData`. **Alle 280 paarweisen Kandidat/Baseline-Vergleiche pixelgenau identisch: kein abweichender RGBA-Kanal**. Kein Netzwerk und kein Page-Error. Die 35 Frames je Art-/CPU-Kombination sind keine FPS-Messung einer echten Partie.

Zwei nicht in Produktcode aktive Varianten getestet:

- Bounds: identische Polygonclips und Texturtransformationen, ganzzahlige um 1 Pixel gepolsterte Fuellrechtecke statt kompletter Canvas, eine wiederverwendete CanvasPattern-Instanz pro Rasenstreifenfolge. Exakter Ground-Key verwendet alle projektionsrelevanten Kameraparameter inkl. Fokus/Winkel/fast; keine Ball-/Ursprungskoordinaten, wenn sie die Projektion nicht aendern.
- Bounds+Sky: wie oben, zusaetzlich ein einziges kameraunabhaengiges Canvas fuer die deterministische Fallback-Himmel-/Landschaftsgrafik, solange kein echtes Hintergrundbild bereitsteht. Die Szene verwendet bei verifizierter Grafik weiterhin die Originalbilder; beim Wechsel zu einem verfuegbaren Hintergrund bzw. Dispose wird die Sky-Referenz freigegeben. Max. ein 1600x900-RGBA-Bild (ca. 5,76 MB Rohpuffer; Browser-Implementierung variiert). Keine Aenderung an Rasenpartikeln, Farben, Ueberlagerungsreihenfolge, Kollisionsphysik, Zielhilfe, Animation oder Effektqualitaet.

| Art / CPU (35 exakt gepaarte Frames) | Vorher Summe / P95 ms | Bounds Summe / P95 ms | Bounds+Sky Summe / P95 ms |
|---|---:|---:|---:|
| Fallback 1x | 1719,6 / 66,6 | 1709,8 / 65,8 | 1285,2 / 49,4 |
| Verifiziert 1x | 1348,2 / 51,9 | 1333,4 / 54,6 | 1333,9 / 53,4 |
| Fallback 4x | 9148,3 / 334,6 | 9174,3 / 334,8 | 7020,0 / 270,3 |
| Verifiziert 4x | 7267,4 / 272,1 | 6963,4 / 246,7 | 6931,7 / 258,7 |

**Aussage:** Bounds allein zeigt in normaler CPU-Messung keinen materiellen Zeitgewinn. Bounds+Sky zeigt in Fallback einen reproduzierbaren, deutlichen Vorteil von 25,3 % (1x) bzw. 23,3 % (4x) bei exakt gleichen Pixeln; verifizierte Grafik bleibt bei 1x praktisch gleich, bei 4x rund 4,6 % weniger Summenzeit. Das ist eine sinnvolle Offline-Verbesserung, aber kein Beleg, dass die weiterhin hohe verifizierte Renderlast oder der synthetische 4x-Stresstest geloest ist. Ein Geraete-/Grafikqualitaetskonzept bleibt gegebenenfalls Folgeprojekt; kein verdeckter Detailverlust, keine neue physische oder menschliche Prüfung. Die zusaetzliche Fallback-Sky-Canvas muss beim RAM-Gesamturteil mitgerechnet werden.

Vorher-Quelle bytegenau SHA-256 `3f0a5735bab30186c3375ffe1db3b0e27c33df74715319f06eada6952b508999`; Bounds `6067d94b0ca1ded42818c9ebf755b561a3cb124b14da7a021b45d556cdb91b0a`; Bounds+Sky `342fd31cfd2c46aa77642e1bcd4821476e6ffbd043d39cd2a7031eb0050ce535`. Lokale snapshots `test-results/mini-golf-scene-{before,bounds,bounds-sky}.js`, Fixture `e2e/mini-golf-scene-profile.mjs` SHA `0388e24132ec3ba10f1bc484e389d9e289c7c7ef223d86ac01492eea2c230082`, Rohdaten `test-results/mini-golf-scene-perf.json` SHA `c30aef380c1426107b543a678bb8dae44ea82a9379b786b456397881e6ba203d`. Erster Versuch hatte zu kurze 2,5-s-Bildladegrenze bei drei parallel dekodierten Packungen; korrigiert serielle Initialisierung mit 15-s-Budget, Teilmessung nach jeder Art. Finaler Lauf Exit 0. Nochmaliger breiter Vergleich nur bei relevanter Quellaenderung.

**Abnahme und Uebernahme:** Nach Freigabe wurde ausschliesslich die kombinierte Bounds+Sky-Variante bytegenau in `src/features/mini-golf/scene.js` uebernommen; SHA-256 `342fd31cfd2c46aa77642e1bcd4821476e6ffbd043d39cd2a7031eb0050ce535` exakt wie das getestete Snapshot. Scoped ESLint und Diff-Pruefung gruen. Tier 1 gezielte Nachpruefung des tatsaechlich uebernommenen Codes:

- 17/17 Node View-/Kontakt-/Projektions-/Effekttests gruen.
- 1/1 neuer echter Browsercheck `e2e/mini-golf-scene-cache.node.mjs`: identischer Projektionscache wird wiederverwendet; verstellter Fokus und geaenderte Ausrichtung invalidieren; nur eine Fallback-Sky-Canvas ueber Bewegungen/Themen; Bildverfuegbarkeit gibt Cache-Referenz frei (spaeterer erneuter Fallback alloziert neu); Dispose unterbindet weitere Idle-Paints. Canvas-Allokationszaehler und Draw-Aufrufe, keine GC-Freigabegarantie.
- 1/1 tatsaechlicher Kamera-Integrationstest `e2e/mini-golf-camera.node.mjs` (1024/1366/1920; Rollbewegungen, Korrektur, Reduced Motion); rAF P95 real beobachtete Rollabstaende 50,1/50,1/55,1 ms, weiterhin kein 60-FPS-Versprechen.
- 2/2 tatsaechliche Produktionschecks: Ringeffekte, exakter Score/Owner bei Korrektur/rapidem Takeout und vollstaendiger Userscript-Entry/Launch/Remove in `e2e/mini-golf-production.node.mjs`.

Die vorhergehende Vollregression (2059/2059) war vor dieser Render-Aenderung abgeschlossen. Der neue exakte Scene-Source-Hash hat seine eigenen 280 pixelidentischen Gegenproben und die oben genannten vier Browser-/17 Node-Nachweise. Noch offene verifizierte Grafik- und echte Geraete-/TV-Praxisgrenze bleibt dokumentiert. Keine Wiederholung der vollen 4x Matchprofilierung nach Render-Aenderung, deshalb nicht behaupten, dass das fruehere belastete rAF-Ergebnis verbessert oder der Engpass behoben sei. Kein Commit, Release oder Push.
