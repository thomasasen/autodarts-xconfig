# Cannon Clash MVP — Bauplan

Status: **Plan, keine Implementierung.** Erstellt aus drei Team-Rollen
(Architektur-Analyse, Game-/Animations-Design, Red-Team-Prüfung) auf
Basis der verifizierten Regeln in
[`games/cannon-clash.md`](games/cannon-clash.md). Keine Datei im Repo
wurde für diesen Plan geändert; `src/`, `dist/` und Tests bleiben
unberührt, bis Phase 0 bewusst gestartet wird.

## 1. Lead-Entscheidungen (aus der Red-Team-Prüfung übernommen)

| # | Entscheidung | Begründung |
|---|---|---|
| D1 | **Teams explizit, keine Auto-Zuweisung in Phase 0.** `createInitialState` erhält explizite Teams, validiert `|blue − red| ≤ 1`. Eine alternierende Zuweisung (p1 blau, p2 rot, …) existiert nur als Demo-Helfer im Feature, klar als *unverifiziert* markiert. | „Balanced in lobby order" belegt nicht, ob Rotation alternierend oder Halb/Halb ist (Red-Team B1). |
| D2 | **Keine erfundenen Munitions-Schwellen.** Phase 0 testet nur mit injizierten Schwellen. Phase 1 zeigt keine erfundenen Ammitions-Namen; die Ballgröße leitet sich aus `score/60` ab. | Die 6 Klassen sind unverifiziert (Red-Team B6). |
| D3 | **Phase 1 ist ein Offline-Demo/Sandbox, kein Live-Spiel.** Sichtbares Banner „Demo — kein Live-Spiel", keine Turn-Lifecycle-Harness, kein `getActiveScore`/`getActiveTurn`. Live-Overlay erst in Phase 2, und dann nur kompakt (XP/Banner), nicht als Duplikat der nativen Voxel-Szene. | Alle bisherigen Leser sind X01/Cricket-spezifisch; `classifyVariantFamily` kennt Cannon Clash nicht (Red-Team B4). |
| D4 | **Domain-XP ist sofort autoritativ; nur die Burgen-Visuals verzögern sich.** Die Animations-Queue serialisiert Projektile, `castleDamaged` wird visuell erst bei der Landung angewendet. Jede Flug-Animation trägt `gameId` + Generation; Reset/Leave verwirft sie. | Löst den Widerspruch „sofortiger Schaden vs. Queue" (Red-Team M1). |
| D5 | **Dart-Korrektur gehört in Phase 0.** `replaceLastDart` (nur vor `visitEnded`), XP wird aus den gespeicherten Wurfdarts neu berechnet; Undo eines Gewinns revokiert `gameWon`. | Append-only würde einen Tippfehler in der Sandbox zum Reset zwingen (Red-Team B5). |
| D6 | **Input-Vertrag: roher, erreichbarer Dartwert.** `applyDart(state, score)` akzeptiert nur `0` und die erreichbare Menge (Singles 1–20/25, Doubles 2–40 gerade/50, Triples 3–60 Vielfache von 3). Segment-Strings werden in der UI über vorhandene Dart-Regeln in Werte übersetzt. Ungültiger Wert: `RangeError` *vor* jeder Zustandsänderung. Falsche Phase: No-Op (`{ state, events: [] }`, gleiche Referenz). | 21/23/26/41/59 sind keine Einzel-Darts (Red-Team B3). |

## 2. Verifizierte Fakten (Quelle: Autodarts-API, v1.0.0)

- 2–8 Spieler, 3 Darts pro Wurf. Teams auto-balanciert in
  Lobby-Reihenfolge; ungerade Spielerzahl gibt einer Seite +1.
- Start: beide Teams `Gesamtspieler × 180` XP. Blau beginnt. Teams
  wechseln sich ab, rotieren durch ihre eigenen Spieler.
- Jeder Dart feuert sofort; Schaden = Dartwert (1–60), 0 = kein
  Schaden. Über 0 XP fallen → Sieg, exaktes Finish nicht nötig.
- Frühes Take-Out lässt die nicht geworfenen Darts des Wurfs ausfallen.
- Plus, Web-only (Stand der Erfassung). **Unverifiziert:** die 6
  Munitions-Klassen/Schwellen, Zerstörungsstufen der Burgen,
  Team-Zuordnungs-Algorithmus im Detail, native DOM-/WebSocket-Form.

## 3. Architektur-Fit (aus der Architektur-Rolle, Datei-Belege)

- Feature-Form: `src/features/<name>/{index,logic,style}.js`;
  reine Logik nur in `src/domain/*.js` (4 Dateien), aggregiert über
  `src/domain/dart-rules.js` in `context.domain` (`core/bootstrap.js`).
- Mount-Kette (Pflicht, durch Konsistenz-Tests erzwungen):
  `feature-catalog.js` → `config/feature-config-spec.js`
  (Normalizer + Defaults) → `features/feature-registry.js` →
  `xconfig-ui/descriptors.js` + `sections.js` + `copy.js`.
  Zusätzlich: README/FEATURES-Generierung, hartcodierte Zähler in
  `tests/runtime/readme-docs.test.js`, Varianten-Labels in
  `xconfig-ui/copy.js` und `shell-view.js` (Red-Team M4).
- Datenquellen: `core/game-state-store.js` fängt WebSocket-Daten ab
  (`autodarts.matches`, `players`/`turns`-Form), aber alle abgeleiteten
  Zugriffe (`getActiveScore`, `getActiveTurn`, `isX01Variant`) sind
  X01/Cricket-spezifisch. **Kein Beleg, dass xConfig irgendein
  anderes Spielbild liest.** Phase 2 ist daher an eine Live-Erfassung
  gebunden (DOM + WS-Frames), keine geratenen Selektoren.
- Animation: `shared/raf-scheduler.js` ist ein Coalescing-One-Shot,
  **kein** Render-Loop. Bewährte Muster: CSS `@keyframes` in
  `style.js`, SVG-Overlays via `createElementNS`
  (`dart-marker-replacer` hängt ein `<svg>` an `document.body`),
  Vendors `anime` / `canvas-confetti` (lazy über `vendors/index.js`,
  Konfetti bisher ungenutzt). Canvas nur für Einmal-Bilder –
  daher **SVG-Szene + CSS + eigener rAF-Loop pro Flug** (Phase 3).

## 4. Phasen

### Phase 0 — Domäne + Tests (heute baubar, kein UI)

- `src/domain/cannon-clash-rules.js` (rein, keine Imports aus
  `features/`, `style/`, Vendors), Export in `dart-rules.js` +
  Assertion in `tests/domain/dart-rules.test.js`.
- `tests/domain/cannon-clash-rules.test.js` nach Testmatrix (§7).
- **Außerhalb:** UI, Mount-Kette, Live-Lesen, echte Schwellen.
- **Abnahme:** Alle Invarianten (§5) ohne DOM beweisbar; falsche
  Annahmen aus dem ersten Entwurf (alternierende Zuweisung,
  Dekaden-Schwellen) kommen in keinen Default.

### Phase 1 — Demo/Sandbox + SVG-Overlay (heute baubar)

- Volle Mount-Kette (~10 Dateien, §6) mit `featureKey`
  `cannon-clash` / `configKey` `cannonClash`, Config nur
  `enabled` + `debug` (keine unverifizierten Schwellen in der UI).
- Eigenes Plain-Mount (keine Turn-Lifecycle-Harness), Demo-Banner,
  eigene Cleanup-Funktion, Observer-Exklusion für den Panel-Root.
- Manuelle Eingabe: Spieler-Setup 2–8, Wurf starten, Wert 0–60
  (UI validiert gegen die erreichbare Menge), Take-Out, Reset,
  `replaceLastDart` für den letzten Dart.
- SVG-Szene (viewBox 960×540, `pointer-events: none`), XP-Balken,
  Wurf-Pips, Take-Out- und Sieg-Banner. Spieler-Namen nur via
  `textContent` (kein `innerHTML`).
- **Abnahme:** Runtime-Tests mit `fake-dom` (Mount, 60/60/60 → XP,
  Take-Out, Sieg blockiert Eingabe, Reset mid-flight, Unmount);
  Konsistenz-Tests grün. Tier-1-Validierung, kein `npm test`.

### Phase 2 — Live-Lesen (nur nach Erfassung, sonst `liveEnabled: false`)

- Zuerst Fixture: aufgezeichnete Session (Lobby → erster Wurf →
  0er-Dart → frühes Take-Out → Sieg) mit WS-Frames + HTML-Snapshots,
  anonymisiert. Ohne Fixture kein Adapter.
- Dann: dünner Adapter, der nur `startVisit`/`applyDart`/`endVisit`
  aufruft; `isCannonClashVariant` in `variant-rules.js`; Overlay
  nur kompakt (XP/Banner) über dem nativen HUD.
- **Abnahme:** Fixture-Replay führt zur erwarteten Zustandsfolge;
  doppelte/späte Frames sind No-Ops.

### Phase 3 — Animations-Juice

- Projektile mit Parabel, Trails, Explosionen, Shake, Banner,
  Konfetti (generations-geprüft, fail-soft), `prefers-reduced-motion`.
- **Abnahme:** Queue-Tests mit injizierter `requestFrame`/
  `cancelFrame` (zwei Flüge, Reset mid-flight, doppeltes
  `schedule()`, Unmount mid-flight), visuelle Stichprobe.

## 5. Domänen-Vertrag (eingefroren vor Phase 0)

```js
createInitialState({ players: [{ id, name }], teams: { blue: [ids], red: [ids] }, config? })
  // → { state, events: [{ type: "gameCreated", ... }] } | throws RangeError bei 1/9 Spielern, |blue−red| > 1, duplizierte/leere ids
startVisit(state)            // valid from: lobby / awaitingVisit; sonst No-Op
applyDart(state, score)      // valid from: visit, < 3 Darts; 3. Dart oder Sieg schließt den Wurf selbst
endVisit(state, "earlyTakeout") // nur bei 1–2 geworfenen Darts; 0 Darts = Wurf wird übersprungen (alle 3 ausfallen)
replaceLastDart(state, score) // nur vor visitEnded; recomputiert XP aus den Wurfdarts
resetGame(state)             // → frischer Initialzustand, neue gameId/generation
```

- Zustand (immutable, Rückgabe immer neu): `phase`
  (`lobby`/`awaitingVisit`/`visit`/`finished`), `gameId`,
  `visitSequence`, `players[]`, `teams { blue, red }` mit
  `xp`/`maxXp`/`nextPlayerIndex`, `activeTeam`, `currentVisit`
  (`visitId`, `team`, `playerId`, `darts[]`, `visitTotal`,
  `endedReason`), `winner`.
- Phase-Tabelle (exklusiv, `applyDart` besitzt das Auto-End):
  `dartFired → ammoClass|dartNoDamage → castleDamaged? →
  xpThresholdCrossed? → gameWon? → visitEnded?`
  (`visitEnded` genau einmal pro Wurf; ein nachfolgendes
  `endVisit` ist No-Op.) Destruktionsstufen sind **Präsentation**,
  aus `xp/maxXp` abgeleitet, keine Domain-Events.
- Invarianten: Spieler 2–8; `maxXp = Spieler × 180`; XP ∈
  `[0, maxXp]`, fällt nur durch gegnerische Darts; Wurf 0–3 Darts;
  Teams alternieren, Rotation nur innerhalb des eigenen Teams;
  `gameWon` höchstens einmal; nach `finished` keine Änderung.
- Ereignisse tragen `sequence` (strikt steigend) und
  `visitId`/`dartIndex` (1-basiert). `castleDamaged` führt
  `xpBefore`, `xpAfter` (geclampt), `appliedDamage` und
  `overkill`; `gameWon` wird vor `visitEnded` emittiert.

## 6. Datei-Layout

```
src/domain/cannon-clash-rules.js            # rein: Teams, XP, Rotation, Validation, Events
src/domain/dart-rules.js                    # Aggregator-Eintrag (Phase 0)
src/domain/variant-rules.js                 # isCannonClashVariant (Phase 2)
src/features/cannon-clash/index.js          # Plain-Mount, Demo-Banner, Cleanup
src/features/cannon-clash/logic.js          # Event→Queue, Animations-Queue (injiziertes Frame-Handle)
src/features/cannon-clash/style.js          # STYLE_ID + buildStyleText() (@keyframes)
src/features/cannon-clash/overlay.js        # SVG-Rendering (nur Präsentation)
src/shared/feature-catalog.js               # catalogEntry("cannon-clash", "cannonClash", …, ["cannon-clash"])
src/features/feature-registry.js            # Initializer + defaultFeatureDefinitions
src/config/feature-config-spec.js           # Normalizer + Defaults (enabled/debug)
src/features/xconfig-ui/descriptors.js      # Descriptor-Eintrag
src/features/xconfig-ui/sections.js         # neue Sektion „party-games" (oder ähnlich)
src/features/xconfig-ui/copy.js             # Feature-/Optionstexte (+ Varianten-Label)
src/features/xconfig-ui/shell-view.js       # Varianten-Label (nur Phase 1/2, falls nötig)
tests/domain/cannon-clash-rules.test.js
tests/runtime/cannon-clash.test.js          # Mount/Overlay, fake-dom
tests/fixtures/autodarts-live-dom/cannon-clash-*/   # Phase 2, erst nach Erfassung
```

## 7. Testmatrix (Phase-0-Gate)

Spielerzahlen 1/2/8/9 (Ablehnung außerhalb), explizite Teams für
2–8, XP-Start für 2/4/5/7/8, Blau zuerst, Rotation pro Team,
0er-Dart, Overkill (`xpBefore: 5`, Dart 60 → `xpAfter: 0`,
`appliedDamage: 5`, `overkill: 55`, Gewinner = angreifendes Team),
mehrfache Schwellen, frühes Take-Out bei 0/1/2 Darts,
`startVisit` während eines Wurfs, doppeltes `endVisit`,
`applyDart` nach 3 Darts/nach Sieg, ungültige Werte
(21, 23, 59, 61, −1), Korrektur auf/von 0, Korrektur eines
Gewinns, Tiefgefrorener Eingabe-Zustand, Event-Reihenfolge,
Ammo-Klassifizierung nur mit injizierten Schwellen.

## 8. Nicht-Ziele

- Keine Nachbildung der nativen Voxel-3D-Szene; kein „Spiel" im
  nativen HUD (Phase 1 ist eine Sandbox, Phase 2 ein Overlay).
- Keine erfundenen Munitions-/Zerstörungs-Tabellen in Defaults.
- Keine Änderungen an `x01`/`cricket`-Logik oder `dist/`.
- Keine `npm test`-Suite für Phase 0/1 (Tier 0/1 nach
  `AGENTS.md`); Tier-2/3 erst bei Release-Arbeit.

## 9. Offen / Blocker (bewusst nicht im Plan gelöst)

1. Native DOM-/WS-Form des Cannon-Clash-Spiels (Phase-2-Gate).
2. Echte Munitions-Schwellen und Zerstörungsstufen (Phase-3-Gate).
3. Team-Zuordnungs-Algorithmus im Detail (Demo-Helfer bis dahin).
4. Ob `parseSegment` (Bull=50 vs. S25=25) für die UI-Eingabe
   genutzt wird – Phase-1-Detail, kein Plan-Risiko.
