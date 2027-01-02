# Retro Combat Motion-R4 – normaler Uppercut vs. K.O.-Zeitlupe

**Unveröffentlichter Reviewkandidat.** Reaktion auf die konkrete Rückmeldung, dass im R3-Film jeder Uppercut wie Zeitlupe wirkt. R3 bleibt separat eingefroren und der vorherige Film bleibt unverändert. Kein Eingriff in Spielregeln, Schaden, Dart-Annahme, Korrektur, Art, Hand-/Kontakt-Geometrie, Audio-Impact oder Finisher.

## Zeitplan – nur Infernos Flammen-Uppercut

| Phase (Soll) | R3 normal | R4 normal | R4 echter K.O. |
|---|---:|---:|---:|
| Annäherung, tiefes Laden, aufsteigende Faust bis Kontakt | 841 ms | 493 ms | 493 ms |
| Drei Kontaktbilder | 300 ms | 72 ms | 160 ms |
| Bewegte Reaktion / Rückzug bis Abschluss | 1.520 ms | 760 ms | 780 ms + 200 ms stetiger Zeitramp |
| Summe (normaler Abschluss ohne weiteren Wurf) | 2.661 ms | 1.325 ms | 1.633 ms |

Normaler Schlag: keine Zusatz-Zeitlupe, rund halb so lange Gesamtdauer wie vorher, unverändert drei kompakte Kontaktbilder. Die kürzere Sturz-/Aufstehbewegung behält alle echten Posen und bleibt sichtbar. Reduzierte Bewegung besitzt keine Zusatzzeitlupe.

Nur der **tatsächlich schadende akzeptierte Angriff**, bei dem positiver gegnerischer HP-Stand auf exakt 0 fällt, aktiviert die weiterhin bewegte Zeitrampe (auch gekappter Overkill). Positiver Rest-HP, bereits leerer HP-Balken mit effektiven 0 Schaden, Block, MISS und separater Finisher tun das nicht. Die Annäherung des entscheidenden Uppercuts bleibt gleich schnell. Erst nach kurzem Kontakt läuft die Bewegung stetig langsamer und kehrt zu normaler Geschwindigkeit zurück; die Szene friert nicht ein. Der Finish-Him-Prompt und der separate kosmetische Restdart bleiben eigenständige Ereignisse. Andere Faust-/Tritt-/Spezialbewegungen wurden nicht geändert.

## Exakte digitale Prüfung

- 38/38 fokussierte Node-Tests inklusive neuem Kontrasttest in beiden Richtungen: 100→80 und 21→1 HP ohne Zeitrampe; 20→0 und gekappt 10→0 mit Zeitrampe; 0→0 bei effektiv 0 Schaden ohne Zeitrampe; Reduced Motion ohne Zusatzzeitlupe. Normales Hitstop 72 ms, bei 16-ms-Testuhr Impact 496 ms, Abschluss 1.328 ms; K.O. gleicher Impact, Kontakt 160 ms, 500+ ms bewegte Zeitrampe und 200 ms Zusatzzeit. Ein HP-/Audio-Impact, keine künstliche vierte Dart-Aktion. Lint und git diff --check grün.
- Tatsächlicher sequenzieller Produktions-Mount bei 1920×1080 und je Seite, Audio aus, Board/Netz ausgeschlossen. Rechts T3, T11, T14 und T5: normale Kontaktbursts 83,4/66,6/83,3/66,6 ms (RAF-Abtastung), alle drei Kontaktbilder beobachtet; 29–32 verschiedene bewegte Positionszustände in folgenden 800 ms und sichtbare hit→airhit→fall-land→down→land→recover→step→guard. **Nur T6 (HP10→0):** 150,0 ms Kontaktburst, 49 verschiedene Bewegungszustände im Folgefenster 800 ms, hit→bodyhit→back→daze2; danach eigener Finish-Him-Prompt und Restdart S20. Keine nachträgliche Videozeitlupe.
- Echte drei-Dart-Aufnahme Inferno links T/S/D + Perfect Combo, Gegner 38 HP. Vollständiges Match rechts 0:93 HP. Genau 13 akzeptierte Zustands-/Dart-Tupel identisch zwischen R3/R4 und zwischen normalem/reduziertem R4. Keine Browser-/Netzfehler.
- FullHD-Framemessung links 864 Frames p95 16,8 ms / max33,5 ms; rechts 1.579 Frames p95 16,8 / max33,4 ms; Reduced Motion 550 Frames p95 16,7 / max16,8 ms. Ein digitaler Lauf, keine allgemeine Hardwaregarantie.
- Alle R3 Native-Ganzkörperbilder, Richtungs- und Kontaktgeometrie byteidentisch. Write:false Produktion: 24.281.812 Bytes, 1.932.588 Bytes Reserve unter 25 MiB, SHA-256 5ed068e4ca748db6a60120b1672b8bacf3bb6088186d92959b9912aa1c0cf683.

## Film und Belege

**D:\Autodarts-CI\retro-motion-r4-evidence\RetroCombat_R4_Uppercut_Normal_vs_KO.mp4**: 42,28 s, FullHD H.264, 25 Bilder/s, stumm, 13.684.033 Bytes, SHA-256 7b8be073fb053da3acec93e67772caf3685ea230e8ca259904e64b7e050f3670. Beide echten Sequenzen wurden bei ihrer tatsächlichen 1×-Spielzeit zusammengefügt. R3-Reviewfilm separat erhalten.

Traces sequential-r4-0-trace.json, sequential-r4-1-trace.json, reduced-r4-trace.json. Lokale Repro-Skripte motion-r4-sequential.mjs und motion-r4-reduced.mjs aus diesem Evidenzordner, über stdin aus Repo-Root aufgerufen (Get-Content -Raw ... | node --input-type=module). Für die gezielte technische Prüfung:

    node --test tests/runtime/retro-combat-animation.test.js tests/runtime/retro-combat-decisive-motion.test.js tests/runtime/retro-combat-directional-motion.test.js

Digitale Rollen- und technische Prüfung, kein physischer Dartboard-/TV-/Ton-/Human-Playtest. Unabhängige visuelle Abnahme der neuen Filmfassung und explizite Freigabe weiterhin notwendig, insbesondere da R3 die Zielnote 1,2 zuvor nicht erreichte. Keine Veröffentlichung vorgenommen.
