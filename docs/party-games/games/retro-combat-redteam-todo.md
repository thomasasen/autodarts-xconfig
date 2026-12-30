# Retro Combat – verbindliche Red-Team-Abnahmeliste

Status: lokal, nicht veröffentlicht. Alle 13 Punkte sind vom Nutzer freigegeben. Ein Häkchen bedeutet ausschließlich nachgewiesene Abnahme; Implementierung allein reicht nicht. Keine Änderung der Wurf-, KO-, Heilungs-, Undo- oder Board-Ownership-Regeln. Keine geschützten Originalspiel-Assets oder Musik.

## Reihenfolge und Abnahmekriterien

### Phase 1 – Animation und HUD (1–6)

- [x] **1. Treffergefühl:** 40–90 ms sichtbarer Hitstop am Kontakt, Kopf/Körper/Bein-Reaktion je Schlag, abgestufte S/D/T-Intensität; HP und Treffer-SFX zur selben Kontaktmarke. Block ohne HP-Abzug. Test: exakte Zeitmarker und sichtbare Frames.
- [x] **2. Tempo:** normale Angriffe 850–1150 ms, Blocks 650–900 ms, Sprung bis 1300 ms; keine künstliche Wartezeit zwischen ihnen. Test: deterministische Zeitmessung sowie reduzierte Bewegung.
- [x] **3. Bewegung:** pro Pose passende Kontakt-Distanz, kurze Gewichtsverlagerung, explosiver Ausfallschritt, kontrollierte Rückkehr; Sprung mit Absprung/Landung, Fußkontakt, kein spiegelbildliches Gleiten. Test: vier Bewegungsfamilien in echten Browserframes.
- [x] **4. Identität:** acht sichtbar individuelle Specials, Posen und Siegesgesten; alle acht Originalfigur-Sets mit High/Low-Block, mindestens zwei Daze-Posen und bodennaher Attacke. Asset-Abhängigkeit: separate autorisierte Asset-Erstellung; keine generischen Ersatzposen als fertig deklarieren. Test: alle acht Sets, eindeutige Posen, tatsächliche Browserdarstellung.
- [x] **5. Finisher:** sofortiger eindeutiger Zielmarker nach gültigem KO, leicht abgedunkelte Arena, stehender Gegner mit zwei Daze-Posen und subtiler Bewegung, kurze Spannung, eigene FINISH HIM/HER-Anzeige; kein Timer, kein Auto-Finisher, nur gültiger verbleibender Dart derselben Aufnahme. Test: letzter Dart, falscher Versuch, korrekter Versuch, frühes Abziehen, Undo und reduzierte Bewegung.
- [x] **6. Perfect Combo:** 3/3 als BONUS BEREIT, dritter gewöhnlicher Angriff vollständig separat, Ansage vor Charge, vierter individueller Bonusangriff 3200–3500 ms; tatsächliche gekappte +10 HP am separaten Kontakt; kein zusätzlicher Dart. Test: getrennte HP-Marker, einmalige Ansage, kein falsches HP-Delta, KO-Reihenfolge.

### Phase 2 – Audio (7–11)

- [x] **7. Angriff:** vier originale/zulässige Soundfamilien für Faust, Sprungtritt, hohen und tiefen Tritt; Kontaktmarke, ringabhängige Stärke ohne ungewollte Dopplung.
- [x] **8. Block:** drei hörbar unterschiedliche Cues für hohen, niedrigen und Sprungblock, kontaktgenau, null HP.
- [x] **9. Identität:** acht elementbezogene Original-Cues, KO/Heal separat, Combo-Ansage vor Ausführung, kein erneutes Abspielen am Einschlag.
- [x] **10. Mix:** 6–8 dB weiches Ducking, kontrollierte Gains/Limiter, Ansage vor Effekten, keine hörbaren Clipping-/Schaltartefakte, Musik durchgehend. Audio-Tests: Reihenfolge, Entsorgung, Lautheit/Peak.
- [x] **11. Bühne:** Rundenstart-Cues und je eigene Foundry-/Storm-Temple-Ambience unter Musik/SFX; sauberer Wechsel und Stop bei Verlassen.

### Phase 3 – Eingabe, Lesbarkeit, Leistung (12–13)

- [x] **12. Eingabe:** physischer Dart und Finisher-Ziel sofort sichtbar, Präsentations-Backlog transparent und adaptiv beschleunigt, keine Blockierung/Verwerfung, keine vorzeitige Übergabe des Boards. Test: schnelle Burst-Würfe, Duplikat, frühes Abziehen, KO/Finisher, Undo, Bot-Handoff.
- [x] **13. Lesbarkeit/Leistung:** kontrastreicher HUD ohne Fußüberdeckung, echter Fullscreen plus Fallback und Restore, pro Frame einmaliger DOM-Commit je Sprite, gewählte Fighter-Bilder vorab dekodieren, reduzierte Bewegung. Browser 1024×600 und 1920×1080; CPU/Frame-Messung, Bundle unter 25 MiB. Alle acht Posen müssen geladen werden können.

## Abnahmeablauf

1. Phase 1 technische Tests und unabhängiges Red Team; Befunde korrigieren.
2. Phase 2 Audio-Integration anhand abgestimmter Cue-Schnittstelle; unabhängige Hör-/Timing-Prüfung.
3. Phase 3 Browser- und Board-Sicherheitsprüfung; unabhängiges Red Team, Fix und relevante Gegenprobe.
4. Erst danach vollständige Repo-Gates und echter Produktions-UI-Spielmitschnitt mit simulierten Darts (keine manipulierten Zustände, alle sichtbaren Kernaktionen), durchgehende leise Musik und aktuelle Screenshots, README/Regeln. Physischer Board-Test gesondert markieren, wenn nicht durchgeführt. Keine Veröffentlichung ohne Freigabe.

## Evidenzjournal

- Start: bisheriger Demo-Stand zeigt nur Inferno/Tidal mit neuen Defense-Posen; noch kein Punkt formell abgenommen. Vorherige Fullscreen-Arbeit bleibt erhalten. Tests und unabhängige Abnahmen werden je Phase hier eingetragen.

### Präzisierte Abnahmegrenzen (Red-Team QA Lead)

- #7: 2–3 hörbar verschiedene Varianten je Familie, S/D/T deutlich abgestufter Gain.
- #9: für alle acht Figuren Charge → Travel → Contact → Tail, KO und Spannung vor Finisher, kürzere separate Heilung.
- #10: weiche 6–8 dB Sprachabsenkung mit Ramp/Release; gemessener True Peak ≤ −1 dBTP, kein Clipping und keine Musiklücke beim Fallback.
- #11: eigene Round-2/3-Cues, keine gestapelten Ambience-Loops.
- #12: erkannter Dart und Finisher-Ziel innerhalb desselben/nächsten UI-Paints; HP erst am jeweiligen Impact; Ownership bis bestätigter Leerung.
- #13: vergleichbare Baseline-/Nachher-Messung für Frame/DOM/CPU, gewählte Figuren vorausladen, genaue Bundle-Bytes unter 25 MiB.
- Phasenübergreifend: acht Figuren × beide Arenen (16 Erscheinungen), pro Figur echte unterschiedliche High-/Low-Block-, Daze1/2-, Low-Sweep-, Special- und Win-Pose nachweisen; Spiegelrichtung und volle/reduzierte Bewegung, Pause/Undo, Fullscreen-Rejection/Escape/Close bei 1024×600 und 1920×1080. Kein automatischer Finisher nach letztem Dart oder früher Entnahme.

### Phase 1 Zwischenstand

- Implementiert: 48/64/88 ms Kontakt-Hitstop (S/D/T-Level), vier Bewegungskontaktmarken, Normal 950/1050/1100 ms, Sprung 1250 ms und Block 800/900 ms; HP-/Sound-Synchronisation, separater 3350-ms Bonus, Sofort-Zielmarkierung. Zusätzliche Pose-Sets und unabhängige Abnahme noch offen.
- Eigenprüfung: node --test tests/runtime/retro-combat-animation.test.js tests/runtime/retro-combat-presentation.test.js: 12/12 bestanden. Browserprüfung läuft. Keine Abnahmehäkchen gesetzt.
- Produktions-Browser: 5/5 bestanden (50.6 s), native Kachel/Fullscreen/Rejection/Exit, 1024×600 und 1920×1080, gemockte Board-Snapshots, Block, Combo, Undo, Heilbonus, Finisher. Danach individuelle Element-Trajektorie/Siegesfolge und Cue-Metadaten aktualisiert; gezielte Animationstests 5/5, einschließlich exakter 48/64/88-ms Hitstop-Haltezeit. Scoped ESLint grün.
- Phase-3-Vergleichsbaseline (noch keine Performance-Optimierung): e2e/retro-combat-frame-profile.mjs, Seed7 D/T/S-Burst, 8 s, gemuteter Headless-Browser, tatsächliche native Produktionskachel, HP 38. 1024×600: 491 Frames, p95 16.7 ms, Sprite-src 864, Style 2676, Pose 1367, CDP TaskDuration 1.206 s. 1920×1080: 488 Frames, p95 16.7 ms, src 864, Style 2678, Pose 1367, TaskDuration 1.151 s. Lokales Nachweisprotokoll: redteam-frame-baseline.json. Wiederholung erst nach relevantem Performance-Diff.

### Abnahmematrix (nach Asset-Integration)

| Figur | Foundry | Storm Temple | Links/rechts | H/L Block | Daze 1/2 | Low Attack/Leg-Reaction | Special/Victory |
|---|---|---|---|---|---|---|---|
| Inferno | Browser PASS | Browser PASS | Paar gespiegelt | PASS | PASS | PASS | FX/Win/Gesten PASS |
| Tidal | Browser PASS | Browser PASS | Paar gespiegelt | PASS | PASS | PASS | FX/Win/Gesten PASS |
| Quake | Browser PASS | Browser PASS | Paar gespiegelt | PASS | PASS | PASS | FX/Win/Gesten PASS |
| Volt | Browser PASS | Browser PASS | Paar gespiegelt | PASS | PASS | PASS | FX/Win/Gesten PASS |
| Tempest | Browser PASS | Browser PASS | Paar gespiegelt | PASS | PASS | PASS | FX/Win/Gesten PASS |
| Monolith | Browser PASS | Browser PASS | Paar gespiegelt | PASS | PASS | PASS | FX/Win/Gesten PASS |
| Thorn | Browser PASS | Browser PASS | Paar gespiegelt | PASS | PASS | PASS | FX/Win/Gesten PASS |
| Wraith | Browser PASS | Browser PASS | Paar gespiegelt | PASS | PASS | PASS | FX/Win/Gesten PASS |

- Red-Team Phase1: anatomische Kontaktpunkte pro Figur/Angriffsbild aus 8 Sprite-Kontaktblättern abgeleitet; Ziel-/Blockanker gespiegelt und an tatsächliche Container-Abmessungen angepasst. Low-Hit bodengebundene neue Reaktion; echte individuelle Asset-Abnahme offen. Dritter Wurf normale Bezeichnung, Bonus separat, Finisher-Restdartzahl. 13/13 gezielte Tests, scoped ESLint grün. Unabhängige Wiederprüfung ausstehend.

- Red-Team-Korrektur II: ggf. passender Kontakt zwischen Stirn/Rippen statt fester Y-Position; anatomisch geankerte Boden-Neigung. Trefferpose bis Ende des 48/64/88-ms Hitstops gehalten, erst dann Reaktion. Tatsächlicher Production-UI-Test (Seed9/7) 1/1, 18.2s: Faust→Brust, hoher Tritt→Kopf, tiefer Tritt→Schienbein + bodengebundener Kniefall, dritter S-Treffer Titel HOHER TRITT/3/3 BONUS BEREIT/61 HP; danach Bonus-Endstand 51 HP. Frame-Dateien `unblocked-9-0-highpunch.png`, `unblocked-9-2-roundhouse.png`, `unblocked-7-1-lowAttack.png`, `unblocked-leg-recoil.png` im lokalen Reviewordner. Fuß-HUD-Abhängigkeit #13 bleibt offen.
- Schneller Finisher: reine visuelle Prompt-Queue min.1300ms plus ggf. dekodierte Ansage-Laufzeit ab tatsächlichem Scheduling; Scheduling max.2600ms warten, danach fehlgeschlagene Ansage abbrechen, niemals Score-Dart blockieren. Test 6/6 inkl. Voice→Charge mindestens1300ms, HP0 bleibt. Roh-Ring als Audio-Metadatum zusätzlich zu Effektlevel, Heil-Cue bei HP-Kontakt. Reduzierte Bewegung: statische kurze Trefferbilder und ein verständlicher Cue statt mehrgliedriger Bewegungs-FX; Ansagezeit bleibt geschützt.

### Phase 3 / unabhängige Nachweise

- #1/#3/#6 Kernverhalten durch unabhängiges Red Team anhand neuer echter Kontaktbilder angenommen. All-Roster-Matrix und finaler Videonachweis bleiben offen.
- #7/8/9/11 unabhängig technisch angenommen: Audio-Produktions-Trace `retro-audio-production-qa-evidence-20261230.json`, SHA A77F3F0C48CA05CA673AA096BCBEA81E9A147A10817A2C730329B6DA7C5BD1ED; #10 technische Fixture-Peaks/Ducking geprüft, finaler Videomix noch zu prüfen. Nach korrigierter schneller KO-Aufnahme sichtbares FINISH HIM ohne neuen Wurfauftrag; Stimme→Charge 1329.2ms, Ende der Stimme→Charge 243.2ms, alle vier Phasen, HP100:0.
- #4/#5 Assetmodul integriert: SHA256 9c573985366fef27c4665e9aea08dbe85db9facb1c9be3e6e9bee29d795256c5, 1,039,109 B, alle 40 eindeutigen URL/Anker-Paare. Originalquellen/Manifest verlinkt; tatsächliche 8×2 Matrix läuft unabhängig.
- #12 Ergänzung manuelle Korrektur (Nutzerfreigabe): nur aktuell eigene Aufnahme; exakt bestätigte physische Segmentidentität und frischer Snapshot, keine Board-Writes, keine geratenen Korrekturen. UI erkannte Segmente sichtbar, Korrektur wartet auf sicheren Abgleich; veraltete Visual-/Audio-Queue verworfen, Regeln aus ganzer aktueller Aufnahme neu aufgebaut. Adapter/Domain/Live-Tests 46/46, unabhängige technische Implementierung. Actual production physical mock correction 1/1 (68→81 HP, keine stale Combo, Ownership gleich); manual simulation 1/1 (Combo entfernt, Heilung auf100 begrenzt, KO→normal→KO, Finisher als regulärer Dart neu klassifiziert, HP6 und 0 Siege). Kein physisches Board getestet.
- #13 Production-Viewport/Feet/Physical Burst 3/3 bestanden, echte 1024×600 und 1920×1080 UI; Sicherheitsstrip eigene Footer-Zeile unter den Füßen. Vergleich identischer 8s Native-Tile D/T/S-Burst Seed7: src 864→38 (−95.6%), style 2676→281 bzw. 2678→279, pose 1367→38. CDP TaskDuration 1.206→0.900s (−25.4%) bzw. 1.151→0.946s (−17.8%); p95 16.7ms unverändert, HP38 korrekt. `redteam-frame-optimized-final.json`. In-Memory Userscript: 25,733,350 /26,214,400 B, 481,050 B Spielraum; keine dist-Datei erzeugt.

- Unabhängige 8×2 Matrix abgeschlossen: 80 Runtime-Checks / 64 PNG, 0 Fehler; 48 High-/Low-Block/Sweep-Captures, 16 Daze-Posen, acht individuelle Special-FX und acht einzigartige Win-Posen; alle 40 neuen Asset-URLs ohne Fallback. Native Tile, echte simulierte Segmentereignisse und Rundenwechsel, beide Angriffsrichtungen. Lokales Matrixprotokoll `independent-matrix-v2/matrix.json`, SHA256 CFEF55B945291AB5190F61C80CD40D365B4081BB2958C4FCAEBB92D3D36F753F. Separate dynamische Sieges-Gestenprobe noch offen.
- Zwei echte kleinere Matrixbefunde behoben: DARTS `MISS` bei 1920×1080 abgeschnitten (nun gesonderte Schriftgröße); Low-Kick-Spark am tatsächlich transformierten Fußtreffer statt nominellem Schienbein. Actual Browser 2/2 (MISS/D25/T20 bei beiden Größen und Block); Animation 6/6 und ESLint bestanden.
- Erstes Gesamt-Gate: Lint PASS, 1856/1857, einziges Alttestproblem: genehmigte lizenzierte Heilung durch Originalelement-Sound ersetzt. Korrektur: lizenzierter Kurzcue beibehalten, Originalelement leise darunter; isolierte 12/12 inkl. Alttest PASS. Reguläre Domain-Coverage X01/Cricket PASS; direkte Retro-Domain + Live-Tests 33/33, 100% Zeilen / 98.80% Branches / 100% Funktionen. Production-Browser 9/9. Relevante letzte Änderungen erfordern abschließenden Gesamt-Recheck (läuft).

### Unabhängige finale Design-Abnahme

- #1–6, #12–13: finale Design-QA PASS. Alle acht tatsächlichen Siegergesten separat in RUNDENSIEG-Phase bestätigt: Quake `wind→recover→win` korrigiert (drei eindeutig verschiedene echte Posen), sieben weitere Profile ebenfalls dynamisch geprüft. Vier Full-Motion Low-Block-Korrekturen bei 1024×600 und 1920×1080: Spark exakt am Fuß/angehobenen Knöchel, keine Fußverdeckung, MISS/D25/T20 vollständig lesbar. Evidence `independent-victory-final/quake-low-fixed.json` SHA256 CD241EA3ECAAC8950CBA9270EC661C5C41BEA87FC0F0F12E6B285E375793EF40. Alle visuellen Design-Blocker geschlossen.
- #7/8/9/11: unabhängige Audio-Produktions-QA PASS; genehmigte lizenzierte Heilung und individuelle Originaltextur wieder zusammen, Originalcue kurz/lautheitsgeregelt. #10 bleibt offen bis zur finalen tatsächlichen Video-Mix-/Lückenprüfung; insbesondere zwei im Mitschnitt beobachtete Pause-Ereignisse werden untersucht.
- Aktuell 12/13 Punkte technisch abgenommen. Finales lokales Volltest-Gate: Lint bestanden, 1858/1858 Unit-/Runtime-Tests, 0 Fehler (80.5s). Finaler Production-E2E 10/10 bestanden, 0 Fehler (90.4s); direkter Retro-Domain-Coverage 100% Zeilen, 98.80% Branches, 100% Funktionen. Finale Userscript-Größe 25,735,489 B von 26,214,400 B, Reserve 478,911 B. Keine Veröffentlichung, kein physischer Board-Test.

- Finaler lokaler Recheck beendet: Lint=0, Unit=0 (1858/1858), Browser=0 (10/10). Exakter Nachweis `retro-combat-redteam-final-recheck-20261230.log`. Keine offenen technischen/visuellen Befunde; finaler Video-Audiomix #10 bleibt einziges Gate.

### #10 Nacharbeit: unerwartete native Medienpause

- In realer Aufnahme wurden zwei native Pause-Ereignisse ohne explizites Spiel-Pause/Stop beobachtet. Gemeinsamer Stream-Controller reagiert jetzt nur bei aktiver, noch gültiger Quelle: gleicher Stream und Zeitposition, maximal zwei Wiederanläufe, 1000ms Recovery-Timeout; Fehler/Timeout oder weitere Pause versucht nächste bereits freigegebene Quelle/Fallback. Expliziter Stop, dispose und ersetzte alte Medien können nicht neu starten. Verzögerte Promise-Ergebnisse werden generation-/identity-geprüft. Keine externen Musikdateien neu hinzugefügt.
- Scoped Audio/Stream/Lizenz 19/19 PASS, gemeinsamer Stream 7/7 PASS (inkl. unveränderter Position 5.75s, zwei Wiederanläufe, Fallback, verspätetes Ergebnis nach Timeout, Stop ohne Neustart). Produktions-Langlauf und finaler Video-Mix noch offen; #10 bleibt unchecked.
- Neue exakte Userscript-Größe 25,736,003 /26,214,400 B, Reserve 478,397 B. Voller lokaler Lint/Unit/Production-Browser-Recheck läuft aufgrund des gemeinsam genutzten Stream-Fixes; `retro-combat-stream-final-gates-20261230.log`.

- Tatsächlicher Production-Langlauf (>30s Medienposition): native Pause bei 7513.4ms, Wiedergabe 7514.2ms (0.8ms), unveränderte Quelle Street Chaos und Medienzeit 6.510148→6.512133s; nach weiteren 25.018s Position31.529738s, Playback aktiv. `retro-stream-pause-qa-evidence-20261230.json`, SHA256 14AA1CE03053BBC621E5781F76946D3993F42A36176C315D66CCBF369AE3085E. Echter neuer Mitschnitt: spontane Pause 19.862→19.863s an gleicher Medienposition13.84s, zweite24.922s gleiche Position18.869333s; keine Gameplay-Stille >.35s laut Capture. Unabhängige finale Mischungsprüfung steht aus. Reviewer fordert zusätzliche Schutzprüfung: wiederholte Waiting/Stalled-Events dürfen die feste 1000ms Recovery-Deadline nicht verlängern.

- Zusätzliche feste Recovery-Deadline umgesetzt: Waiting/Stalled darf bei laufendem Wiederanlauf den Timer nicht neu setzen. Deterministischer neuer Test, gemeinsam Audio/Stream/Lizenz 20/20, Scoped ESLint/Diff-Check PASS. Finaler `stream-music.js` SHA256 E944905739BB87C84E64A79561B7A706B37BBD3B5FB602B3C0154F1BECBFEBC1; Test SHA 3634188A0CAEB34AAE812F200E704C32D27DE81F137CE068424A80571AFCECBF. Finales In-Memory-Bundle 25,736,068 /26,214,400 B, Reserve 478,332 B. Die bereits gestartete volle Unit-Welle hatte den gemeinsamen Stream noch vor diesem kleinen Deadline-Fix geladen; exakter nachgelagerter Scoped-Check deckt die geänderte Stelle ab. Finales Video-Mix-Gate #10 weiterhin offen.

- Audio-Stabilitäts-Recheck abgeschlossen: Lint=0, volle Unit-Welle 1860/1860 PASS (69.4s; vor letzter enger Deadline-Schutz-Ergänzung), anschließend exakte Scoped-Regression 20/20 mit neuer Deadline-Gegenprobe, finale Production-Browser-Welle 10/10 PASS (96.9s) und exakte Bundle-Größe 25,736,068 B. Gesamtprotokoll `retro-combat-stream-final-gates-20261230.log`, Ergebnis lint=0 unit=0 browser=0. Keine offenen technischen Befunde, #10 nur noch unabhängige finale tatsächliche Video-Mix-Abnahme.

### Finale unabhängige Video-Mix-Abnahme

- #10 PASS durch unabhängige Audio-Reviewer: `Retro-Combat-Finale-Gameplay-SeamFix.mp4`, SHA256 `4609DAD0DCE62E358A387BAC1809B27A4549158DF465CE4C855F3BBB7F57F2EC`, 13,517,895 B. H.264 1920×1080, 25 fps, Video70.2s, AAC48 kHz70.18s; vollständige Dekodierung Exit0; integriert −26.1 LUFS-I, −6.8 dBTP, 0 interne Stilleintervalle ≥75ms bei −55dB. Initiale Schnittnaht korrigiert; zwei unbeabsichtigte Native-Pausen sofort an derselben Medienposition wieder aufgenommen, Musik läuft bis zum beabsichtigten Sieg-Stopp, Editorial-Intro/-Ausklang mit derselben autorisierten Quelle. Technische Messung, keine behauptete subjektive Hörprobe. Tatsächlicher Production-Gameplay-Mitschnitt mit simulierten Darts, keine unbestätigte physische Board-Abnahme.
- **Alle 13/13 Red-Team-Punkte verifiziert und abgenommen.** Gesamter Lint/Unit/Browser-Recheck nach Stream-Reparatur: 1860/1860 Unit (vor engem Fixed-Deadline-Fix), exakte post-patch Scoped-Regression 20/20 mit zusätzlichem Stalled/Waiting-Test, Production-Browser 10/10; lint=0 unit=0 browser=0. Direkte Retro-Domain-Coverage zuvor 33/33, 100% Zeilen / 98.80% Branches / 100% Funktionen; Domain unverändert. Finales In-Memory-Bundle 25,736,068 B <26,214,400 B, Reserve 478,332 B. Video/README-Medienintegration separat, keine Release- oder Push-Aktion.

## Zusätzliche Red-Team-Wellen A+B (separat lokal umgesetzt und abgenommen)

- [x] Welle A — gerichtete lokale Kontakt-Effekte: Single/Double/Triple und Block visuell unterscheidbar.
- [x] Welle B — anatomisch plausibler spezifischer Rückstoß und dezente, reduzierte Bewegungsoption bei starken Treffern.
- [x] Unveränderte Kontaktpausen, HUD, Spielwerte, Board-Vertrag und Foley; unabhängige visuelle/technische Abnahme gemäß [Erweiterung im Projektplan](retro-combat-project-plan.md#arcade-treffer-gerichtete-kontakt-effekte-und-rückstoß-umgesetzt-und-lokal-abgenommen).

Status: Nutzerfreigabe für beide Wellen erteilt, unabhängig abgenommen. 84/84 Production-Simulationskontakte, 64 einzigartige Kombinationen, 32/32 starke Treffer mit begrenzter Szenerie-Translation, 0 schwache/Blocks mit Shake; 35/35 fokussierte Runtime-Tests, 6/6 relevante Production-Browsertests, Bundle unter 25 MiB. Finales 76-s-Video einschließlich technischer Tonprüfung und sechs aktueller Screenshots lokal integriert. Menschliche Distanzprüfung und echte Retro-Board-Partie weiterhin nicht abgenommen; keine Veröffentlichung. Die bisherigen 13 Punkte bleiben nachweislich abgenommen.

## Folgeschritt: drei verlangsamte Kontaktbilder, jeder nicht tödliche Treffer wirft zu Boden

- [x] Drei verschiedene Kontakt-/Kompressions-/Reaktionsbilder statt statischem Freeze; bisherige Timing- und Tonmarken.
- [x] Alle nicht tödlichen S/D/T-Angriffe und nicht tödlicher Special-Bonus fallen vollständig zu Boden, knien und stehen auf; Block bleibt stehen, terminaler KO/Finisher ohne erzwungenes Aufstehen.
- [x] Unabhängiges visuelles/technisches Review: 84/84 plus 60/60 finale Orientierungskontakte, alle acht Fighter als fallende Gegner, 38/38 fokussierte Laufzeittests, 6/6 echte Production-Browsertests, finaler 77-s-Mitschnitt mit unabhängig technisch geprüftem Ton, aktuelle Medien und README lokal.
- [ ] Physische Board-Partie und menschlicher Distanztest bleiben offen, keine Veröffentlichung.
