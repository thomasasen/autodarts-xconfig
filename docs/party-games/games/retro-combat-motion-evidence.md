# Retro Combat: Präsentationsanimationen, Native/Anime A/B

## Entscheidung

Native Web Animations API (WAAPI) über den kleinen gemeinsamen Motion-Scope. Die vorhandene Animation bleibt ausschlaggebend für Charge, Spriteposition, Kontakt, Schaden, Knockdown, Knockout, Finish, Tempo und Audio; die zusätzlichen rein dekorativen Ebenen verwenden die bereits exakt berechneten Effektkoordinaten. Kein neuer RAF-Pfad, keine neue Produktionsabhängigkeit, keine Musikänderung. Anime.js ist nur ein ignorierter lokaler Versuch, nicht aktiv im Produktivcode. Siehe auch `../arcade-motion-driver-evaluation.md`.

## Verbesserung

- Ladungsring am tatsächlichen Hand-/Energieanker, kurzer spiegelnder Projektillaufstreifen nur bei sichtbarem bestehendem Projektil; kein künstlicher Versatz.
- Lokaler Kontaktring mit Abstufung, blaue eckige Blockkontur; vorhandene Trefferanzeige/Sprites unverändert.
- Goldene, kurze Combo- und Finish-Klammern um die vorhandenen Schriftzüge, keine zusätzliche Verzögerung. Bei 1024×600 wurde eine obere Combo-Zierlinie entfernt, damit HP/Rundensiege frei sichtbar bleiben.
- Bei reduzierter Bewegung nur statische Banner; keine dekorative Animation. Reset, Pause, Fighterwechsel, Rematch und Dispose räumen eigene Tracks auf.

## Nachweis (Softwarefixture, ein Durchlauf)

Das Testspiel wird tatsächlich über den gemounteten Retro-Einstieg in der Simulation gespielt, mit identischem Seed, Tidal/Inferno, drei gültigen Triple-Angriffen mit Perfect Combo, MISS/Block, weiterem Angriff und Finish. Alle akzeptierten Zustandsverläufe (Health, Visit, Dartwerte, Combo, Würfe, Sieger) waren exakt gleich. 26/26 gezielte Animator-Unit-Tests einschließlich exakter vorher/nachher Posen, Kontaktpositions- und Audio-Cue-Folge an 16 ursprünglichen Cue-Grenzen, mit und ohne Akzente, sowie Reset und Motion-Reduktion bestanden. Kombinierte gezielte Animator-, Präsentations- und Menütests: 41/41 bestanden. Im Browser 1/1 gemounteter A/B-Test mit 1024×600 Vergleich und nativem FullHD-Checkpoint; Ruhe/Rematch/Dispose entfernt alle Akzente, keine externe Request, keine JS-Fehler, keine beobachteten Longtasks. Off = bestehende Darstellung ohne neue Akzente, nicht alte Release-Binärdatei.

| Modus | RAF p50/p95/p99 (ms) | Max (ms) | Frames | neue Starts | Laufzeit s |
|---|---:|---:|---:|---:|---:|
| Off | 17,7 / 18,5 / 19,0 | 461,0 | 1429 | 0 | 27,86 |
| Native | 17,7 / 18,4 / 18,9 | 511,2 | 1438 | 40 | 28,19 |
| Anime WAAPI | 17,6 / 18,4 / 19,0 | 426,6 | 1425 | 40 | 27,74 |
| Native reduziert | 17,9 / 18,7 / 375,2 | 463,8 | 320 | 0 | 7,77 |

Die Screenshots laufen während des Messens; große Einzel-Lücken können dadurch/Hostlast entstehen. Reduzierte Bewegung ist keine direkt vergleichbare Dauer, da die ursprünglichen Animationszeiten ebenfalls variieren. Die einzelnen p95/p99 und Laufzeitwerte belegen **keinen** materiellen Vorteil eines der beiden Treiber; keine FPS-/CPU-Garantie. Native gewinnt hier aufgrund kleinerer Abhängigkeit und einfacherer Lebenszyklussteuerung. Einzelne Visual-Checkpoints aus einem absichtlich schnell gefüllten Animationsqueue sind keine echte Dartboard-Partie oder Langzeitmessung. Der tatsächliche Abstand/TV-Eindruck und physisches Board bleiben zu testen.

## Reproduktion

```powershell
node --test tests/runtime/retro-combat-animation.test.js tests/runtime/retro-combat-presentation.test.js tests/runtime/retro-combat-menu.test.js
$env:AD_RC_MOTION_EVIDENCE='test-results/retro-motion-ab'
node --test e2e/retro-combat-motion-ab.node.mjs
# Optional nur mit lokalem bewusst installiertem Versuchsadapter, siehe Treiber-Dokumentation:
$env:AD_RC_MOTION_ANIME='1'
node --test e2e/retro-combat-motion-ab.node.mjs
# kompakter Final-Check nach minimaler CSS-Korrektur:
Remove-Item Env:AD_RC_MOTION_ANIME -ErrorAction SilentlyContinue
$env:AD_RC_MOTION_BANNER_RECHECK='1'
node --test e2e/retro-combat-motion-ab.node.mjs
```

Lokal erzeugte Evidenz: `test-results/retro-motion-ab/retro-motion-evidence.json`, `retro-off-1024-*.png`, `retro-native-1024-*.png`, `retro-native-1920-charge.png`, `retro-anime-waapi-1024-*.png`, `retro-native-reduced-1024-static.png`. A/B-Bilder vor minimalem Combo-CSS-Fix; `retro-native-1024-combo-final.png` nach dem Finalcheck. Finaler kompakter Browser-Recheck: 1/1 bestanden, Banner-Oberkante 152,89 px und HUD-Unterkante 147,47 px, 5,42 px Abstand; obere Border 0 px. Kein Commit/Release.
