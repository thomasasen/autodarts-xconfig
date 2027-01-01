# Arcade-Gameplay-Medien xConfig 3.16.1

Neue Aufnahmen aus dem isolierten Release-Kandidaten auf Grundlage von `408fe0c`, mit den tatsächlich eingebauten nativen/CSS-Animationen. Keine gestalteten Ersatzbilder, keine simulierten Animationen außerhalb des Spiels. Die Aufnahmen zeigen das Spiel mit lokalen simulierten Darts, keine reale Hardware.

## Aufzeichnung und Schnitt

`node e2e/capture-arcade-r7-media.mjs` erfasst die echten Spielflächen nacheinander in einem lokalen Chromium-Browser mit festem 1920×1080-Viewport und gleich großer Videogröße. Netzwerkanfragen werden abgefangen bzw. abgebrochen, das Grafikpaket für Mini Golf aus der vorhandenen Projektdatei gelesen. Keine externe Musik, keine privaten Audioassets, keine Audiospur. Die Testeingaben sind deterministisch, die Animationen laufen in echter Wandzeit. Vault und Retro wurden nach Sichtprüfung mit sauberem Fixture beziehungsweise nacheinander angenommenen Würfen erneut aufgenommen. Rohdateien und Ereigniszeitmarken liegen lokal in `test-results/arcade-r7-release-media/` (`captures.json`).

| Spiel | Rohdauer | Schnitt im Rohclip | Beginn im Gesamtvideo | Inhalt |
| --- | ---: | --- | ---: | --- |
| Cannon Clash | 8,28 s | 2,00–7,90 s | 0:00 | Kurze Testpartie mit tatsächlichem T20, zerstörter Burg und Siegereinblendung |
| Vault Cracker | 13,64 s | 1,00–13,40 s | 0:06 | 20+1 öffnet Code 21, 60 überwirft Code 22, restliche vier Codes öffnen den Tresor |
| Retro Combat | 34,64 s | 1,00–34,40 s | 0:18 | Triple-Angriff, Perfect Combo, Block, Finisher, Ergebnis |
| Mini Golf | 10,96 s | 1,80–10,60 s | 0:52 | Empfohlenes D2, zwei tatsächliche Double-Schläge, Loch geschafft und Entnahme |

Die Schnitte verbinden nur die vier unbeschleunigten Browser-Ausschnitte; keine künstliche Zeitstreckung, keine Änderungen an den Spielständen einer Aufnahme. Mit FFmpeg H.264 (CRF 22, yuv420p, `-an`, faststart) kodiert. **`media/arcade-animation-v3.16.1.mp4`: 60,52 s, 1920×1080, 25 Bilder/s, 12.213.623 Byte, SHA-256 `10c67895a00febc870146384a557d3ca88b91185123358cc9af1075878fc3ea3`.** FFprobe bestätigt genau eine Videospur, keine Audiospur. Zwölf decodierte Frames (1, 5, 7, 10, 16, 19, 29, 44, 50, 53, 56, 59 s) visuell geprüft: keine Beschnitte oder Host-Überlagerungen nach dem bereinigten Schnitt.

## Standbilder und Anleitungen

Acht tatsächlich aufgenommene 1920×1080-Standbilder, unverändert inhaltlich, nur JPEG-Komprimierung: `media/readme/*v3.16.1*.jpg` (2.680.084 Byte zusammen). Die zentrale README verlinkt den Film sowie je ein Bild; die vier Spielanleitungen zeigen die zugehörigen Motive und Spielabschnitte. 29 neue lokale Medienreferenzen, keine fehlende Datei. Historische Bilder, Videos und immutable Hilfekarten bleiben unverändert; die bestehenden Regelkarten sind weiterhin fachlich gültig. Neue Medien sind reine Repository-Dokumentation und werden nicht in das Userscript aufgenommen.
