# Arcade-Ressourcenoptimierung – technischer Nachweis

Stand 31.12.2026 · Welle 0, A1/A2 · isolierter Kandidat auf v3.15.1 (`1d11732584cbeb7822a12c99f85c2c452aa2c0f7`).

## Entscheidung und Umsetzung

**Hotspot:** Die Userscript-Nutzlast lag bei exakt 26.213.997 Bytes, also nur 403 Bytes unter dem unveränderten 25-MiB-Limit. Neben bereits komprimierten Retro-Kampf-Sprites entfallen 7,39 MB Inline-Nutzlast auf elf große transparente PNG-Originale der Wurfanzeige. Weitere verlustbehaftete Rekodierung der Fighter-Sprites wäre ohne Qualitätsnachweis riskant.

Elf **verlustfreie WebP-Runtime-Derivate** der bereits bestehenden Original-PNGs werden daher in `src/assets/turn-darts/runtime/` gebündelt. Die Original-PNGs samt kanonischen Prüfsummen verbleiben unverändert im Repository. Beide Asset-Registry-Varianten (Browser/Node) verweisen über dieselben Schlüssel auf die Derivate. Keine neuen Netzwerkressourcen, Grants, Musik-, Grafik- oder Audio-Inhalte; kein Hochsetzen des Limits. Der Browser dekodiert die betreffende Bildquelle beim tatsächlichen UI-Gebrauch; die übrigen Quellen sind weiterhin kompakte Strings und nicht vorab als Canvas- oder Bildpuffer materialisiert. Keine Behauptung, dass alle Bilddaten bei einem Wechsel vom Browser gelöscht werden: dessen Cache bleibt sichtbar.

| Messgröße | Original | Optimiert | Gewinn |
|---|---:|---:|---:|
| 11 Bilddateien | 5.545.506 B | 3.730.618 B | 1.814.888 B (32,7 %) |
| Kodierte Base64-Nutzlast | – | – | ca. 2.419.850 B |
| Vollständiges reproduzierbares v3.15.1-Referenz-Bundle, nur Registry ausgetauscht | 26.213.997 B | 23.798.310 B | 2.415.687 B (9,2 %) |
| Reserve unter 26.214.400 B | 403 B | 2.416.090 B | 2,304 MiB nach isoliertem Asset-Change |

Die letzte Zeile ist noch nicht der integrierte Gesamtstand aller Gameplay-/UI-Änderungen. Vorabnahme und Release müssen das vollständige neue Bundle erneut messen; keine Release-Erstellung durch dieses Paket.

## Bild- und Funktionsparität

- 11/11 ursprüngliche Dateidimensionen und Original-PNG-SHA-256 erhalten.
- FFmpeg `rgba`: bei allen 11 Derivaten exakt null Unterschiede an Pixeln mit Alpha > 0 und null Alpha-Unterschiede. Unterschiede ausschließlich unter Alpha = 0 (unsichtbare RGB-Daten). Die Originaldateien bleiben dafür erhalten.
- Tatsächlich gebündelte Browser-Registry und `resolveTurnDartAsset` in Chromium: 11/11 offline dekodiert, dimensionsgleich, alle opaken Farbwerte exakt; Alpha exakt. Subpixel-/Alpha-Premultiplikationsrundung beim Compositing gegen Schwarz/Weiß max. eine Stufe je Kanal (1/255), bei gleicher sichtbarer Form und Transparenz. Keine Netzwerkanfragen; keine Browserfehler.
- Originalhashes, Runtimehashes, Vollständigkeit des Manifests und ≥2 MiB Base64-Nutzlastgewinn sind regressionsgesichert. Strikte Build-Allowlist zugelassener Assetpfade bleibt erhalten; die großen PNG-Originale werden nicht versehentlich zusätzlich eingebettet.

## Gepaarte Browser-Profilmessung (gleicher Referenzcode)

Vier getrennte headless-Chromium-Läufe auf dem Dell: Baseline, Optimiert, Optimiert, Baseline; Auflösung 1024×600. Der unveränderte vollständige Userscript-Referenzcode von v3.15.1 wird nur mit alternativem Asset-Registry-Eingang gebaut. Jede Variante öffnet und schließt alle vier tatsächlich gemounteten Arcade-Lobbys je zweimal (8 Wechsel), danach ein aktiver Retro-Combat-Simulationstreffer (Double, 88 HP Gegner), mit drei Sekunden rAF-Messfenster. Garbage Collection vor Heap/DOM-Messungen. Browser Working Set und Private Bytes sind die Summe vier per DevTools erfasster Chromium-Prozesse in jedem Lauf. Netzverkehr wird in der Fixture abgefangen: die gleichen sechs versuchten Requests je Lauf wurden **vor Netzübertragung blockiert**, die vorgesehenen Cover/Update-Metadaten lokal bedient. Kein physisches Board, keine reale Netzwerk-/Speicherbelastung durch Streams.

| Messgröße, Mittel je Variante (2 Läufe) | Baseline | Optimiert | Auswertung |
|---|---:|---:|---|
| Paket-Boot bis Runtime-API | 2.008 ms | 1.667 ms | ca. −17 %; kleine Stichprobe |
| Aktivierung bis alle 4 Menü-Kacheln bereit | 135 ms | 117 ms | indikativ kürzer |
| Mittlerer Lobby-Öffnungszeitpunkt (16 Wechsel pro Variante) | 72,8 ms | 71,4 ms | praktisch gleich |
| Mittleres Lobby-Schließen | 38,4 ms | 35,5 ms | praktisch gleich |
| JS-Heap nach Menü-GC | 28,708 MB | 26,282 MB | −2,426 MB |
| JS-Heap nach 8 Lobby-Wechseln + GC | 29,132 MB | 26,706 MB | −2,426 MB |
| JS-Heap-Veränderung Menü → 8 Wechsel | +0,424 MB | +0,424 MB | kein zusätzlicher wachsender Heap durch Assetänderung |
| JS-Heap nach aktivem Match und Schließen | 28,022 MB | 25,597 MB | −2,425 MB |
| V8-Backing-Storage nach 8 Wechseln | 26,557 MB | 24,141 MB | −2,416 MB |
| Browser Working Set im Menü | 351,20 MB | 341,31 MB | ca. −9,89 MB |
| Browser Private Bytes im Menü | 203,26 MB | 194,01 MB | ca. −9,25 MB |
| Browser Working Set nach 8 Wechseln | 503,41 MB | 494,78 MB | ca. −8,63 MB |
| Browser Private Bytes nach 8 Wechseln | 242,23 MB | 234,27 MB | ca. −7,96 MB |
| Aktiv animierter Retro-Treffer (3 s) | 181 Frames | 181 Frames | je 16,7–16,8 ms p95 |
| DOM-Knoten Menü / nach 8 Wechseln | 2477 / 2487 | 2477 / 2487 | identisch; Listener 124 / 124 |
| Browserfehler | 0 | 0 | Trefferwert 88 HP in allen vier Läufen |

Alle ausgewiesenen MB in dieser Tabelle sind dezimal; das Userscript-Limit und die Reserve werden in MiB (IEC) ausgewiesen. Start-/OS-Speicher timings sind indikativ und kein Versprechen für den gesamten Laptop. Der Working Set steigt während der Lobbywechsel in beiden Varianten: die Messung erlaubt keine pauschale Leak-Freiheitsbehauptung bei längeren echten Matchserien. Der vergleichbare post-GC-JS-Heap-/DOM-Verlauf und der reduzierte Paket-/Backing-Storage sind belastbare lokale Nachweise.

## Reproduktion & Abnahmegrenze

```powershell
# Optionaler FFmpeg-lesender RGBA-Nachweis aller 11 Derivate:
node scripts/optimize-turn-dart-runtime-assets.mjs --ffmpeg="C:\path\to\trusted\ffmpeg.exe"
# Bei ausdrücklich gewünschter Regenerierung aus unveränderten Originalen:
node scripts/optimize-turn-dart-runtime-assets.mjs --ffmpeg="C:\path\to\trusted\ffmpeg.exe" --write
# Gezielte Tests:
node --test --test-concurrency=1 tests/runtime/feature-assets.test.js tests/runtime/theme-background.test.js tests/runtime/userscript-build.test.js
node --test e2e/turn-dart-runtime-assets.node.mjs
# Paired Profile: Pfad zu einem sauberen v3.15.1-Checkout als Argument
node e2e/arcade-asset-profile.mjs <v3.15.1-Referenz-Checkout> test-results/arcade-asset-profile.json
```

Der Rohdatensatz wird nur lokal unter `test-results/arcade-asset-profile.json` gespeichert. Gezielte Auswahl: 24/24 lokale Regressionstests (Feature-Assets, Theme Background, Userscript-Build) und 1/1 zusätzliche reale Chromium-Pixelprüfung, zielgerichtetes ESLint und Syntaxprüfung erfolgreich; Originalzustand und Asset-Only-Build auf exakt v3.15.1 gemessen. Keine neuen Abhängigkeiten, kein Release. Gemeinsame Gesamtvalidierung (Tier 3) einschließlich finaler Bundlegröße, Restfunktionen und Updatekanälen läuft in der integrierten Projektabnahme. Keine Live-Board-/TV- oder systemweite RAM-Zusicherung.

**Entwurfsnachweis:** A1 und A2 erfüllen die Asset-Only-Anforderung; endgültige Gesamtreserve, Installations-/Release-Readiness und Live-Board-Betrieb bleiben beim Gesamtteam.

Die erneute SonarQube-Prüfung markierte die frühere implizite FFmpeg-PATH-Auflösung (S4036). Der optionale Prüf-/Regenerierungsbefehl erfordert nun einen explizit ausgewählten absoluten, existierenden FFmpeg-Dateipfad; kein PATH-Lookup und keine Shell. Die produktive Runtime und die Bilddaten ändern sich nicht.
