# Arcade-Optimierung Runde 4 – Spielverständnis der Bots

Stand: 31.12.2026, unveröffentlichter Kandidat auf Grundlage v3.15.1 und Runden 1–3.
Ausgangsbefund: [Bot-Strategieaudit](arcade-bot-strategy-audit-20261231.md).
Ziel: intelligentere Zielwahl bei unveränderten elf Wurfstufen, keine künstlichen Treffer,
keine geheimen Gegeninformationen und keine Änderung real geworfener Darts. Zeitregel
für Vault separat transparent und unabhängig von sichtbarer Geschwindigkeit.

## Abnahmeplan
- [x] Vault: unabhängige Prüfung der exakten Codeplanung (alle elf Stufen).
- [x] Vault: gleiche gewertete Zeit für Schnell/Realistisch, beide Eingabewege, Pause/Bust/Timeout/Übergabe.
- [x] Cannon: situative Sieg-/Stechenchance, Bonusdeckel, Fair-Antwort.
- [x] Mini Golf: levelabhängige Einloch-/Fortschrittswahrscheinlichkeit, Hindernisse und verbleibende Schläge.
- [x] Retro: situationsabhängiger Ring, erreichbare Combo, HP und optionale Traits/Kampfdruck, Fair-Gegenprobe.
- [x] Integrierte Regression (347 ausgewählte Domain-/Runtime-Prüfungen); unabhängige fiktive Spielerjury bestanden; physische Praxis separat.

## Vault Cracker: exakte Codeplanung
Die Policy maximiert die Chance, den **aktuellen** Code in den verbleibenden 1–3
Darts exakt zu erreichen. Sie bewertet pro Stufe die möglichen tatsächlichen
Scores einschließlich MISS und Nebenfeld, nutzt die reale Dartboard-Geometrie
und hält bei erreichbaren Codes eine theoretisch vollständige Route offen.
Unvollständige Teilpunkte verfallen wie zuvor; fertig geöffnete Schlösser bleiben
offen. Keine globale Optimierung aller fünf Codes behauptet.

Pro Stufe werden fünf kanonische Ziele (Single/Double/Triple 20 und beide Bulls)
mit 8.192 separaten deterministischen Samples modelliert; die isotrope
Streuung wird auf andere Sektoren übertragen. 453 Planungszustände pro Stufe
werden einmal berechnet und gecacht. Zufall der tatsächlichen Würfe bleibt
unverändert und vom Planer unberührt.

Unabhängige Bewertung mit 8.192 Wurfsamples je Ziel (alle 62 Ziele und elf Stufen,
insgesamt 5.586.944 Samples, separates Xorshift-Seeding) und rekursiver Auswertung
der tatsächlichen Scoreverteilung. Gleichmäßig gewichtete erreichbare Startcodes
je Schwierigkeit; Baseline ist der bisherige greedy Zielwähler. Modellwerte, keine
empirischen menschlichen Quoten.

| Stufe | Leicht alt → neu | Mittel alt → neu | Schwer alt → neu |
|---:|---:|---:|---:|
|1|1,86 → 2,08 %|0,29 → 0,33 %|0,03 → 0,03 %|
|2|6,11 → 7,28 %|1,25 → 1,38 %|0,17 → 0,19 %|
|3|20,03 → 24,37 %|5,41 → 6,65 %|1,04 → 1,34 %|
|4|39,05 → 46,32 %|14,90 → 17,99 %|4,10 → 4,96 %|
|5|53,18 → 63,04 %|24,30 → 29,88 %|7,47 → 9,30 %|
|6|64,14 → 76,01 %|35,61 → 43,33 %|12,81 → 15,73 %|
|7|72,60 → 85,79 %|46,20 → 55,97 %|18,58 → 22,90 %|
|8|79,83 → 92,45 %|56,63 → 67,19 %|25,48 → 30,85 %|
|9|85,05 → 96,50 %|65,59 → 77,01 %|32,49 → 39,51 %|
|10|89,37 → 98,80 %|74,48 → 84,92 %|41,32 → 48,90 %|
|11|92,39 → 99,62 %|80,68 → 90,20 %|48,64 → 57,16 %|

Mittlerer absoluter Gewinn über 33 gleichgewichtete Zellen **5,97 Prozentpunkte**,
keine relevante Verschlechterung (Toleranz 0,5 Prozentpunkte). 4.983 Stufen-/Rest-/Dart-Kombinationen
legal, bei erreichbaren Codes bleibt der Zielrest erreichbar. Test der echten
MISS-Ziehung: Live-RNG exakt zwei Aufrufe, keine Planungszufallsziehung.
Kalte Policy-Berechnung einschließlich 453 Einzelprüfungen je Stufe 25,8–71,7 ms
auf dem Dell, danach Tabellenzugriff. Unabhängige Prüferin bestätigt konzeptionelle
Abnahme. `node --test tests/runtime/vault-cracker-bot-strategy.test.js`: 2/2,
5,4 s; spezifischer ESLint erfolgreich.


## Mini Golf: sichere Schläge statt idealer, aber schmaler Felder
[Technischer Nachweis und Testkommando](mini-golf-bot-strategy.md). Der Bot
bewertet die tatsächliche Streuung auf dem Dartboard, echte Kollisionsphysik,
Hindernisse/Wasser, Einlochen und verbleibende Schläge. Human-Aim-Hilfe
unverändert. 384 geschichtete Stichproben je zulässigem Ziel, Caches für
maximal 22 Stufen/Ringmodell-Kombinationen. Keine Änderung der Ballphysik.

Held-out: sechs unabhängige Seeds × drei repräsentative Bahnen × drei Stufen,
54 erste Löcher je Policy, echte Reducer-Wertung und gepaarte Zufallszüge.
Schläge 358 → 325 (−9,2 %), eingelocht 34 → 36, MISS 165 → 124 (−24,8 %),
Wasser/Aus 0 → 1 (Stufe 1, schwere Lighthouse-Bahn). Kein universeller Vorteil:
L1 unveränderte Schlagzahl, schweres Lighthouse L6 44/44 Schläge und
5/5 eingelocht. Separater Putt-Versuch mit je 2.000 unabhängigen Würfen:
L6 und L11 jeweils mehr als 20 Prozentpunkte bessere Einlochchance. P95
Zielwahl nach Warmup 5,40 → 5,63 ms, Median 2,19 → 1,88 ms, beobachtetes
Maximum 7,68 → 11,17 ms (keine Worst-Case-Garantie).

6/6 gezielte Tests inkl. Produktionskachel und simuliertem Board (7,04 s);
Bot-Ausführung, tatsächliche Wertung und Übergabe erst nach neu bestätigtem
leeren Board. Unabhängige Jury **PASS**, Stefan 1,3 / Sandra 1,2.

## Vault Cracker: faire Wertungszeit
[Spielanleitung, faire Bot-Wertungszeit](games/vault-cracker.md#faire-bot-wertungszeit).
Die Wahl Schnell/Realistisch verändert ausschließlich das sichtbare Tempo.
Für jeden angenommenen Bot-Dart einschließlich MISS und Überwurf zählen
8 Sekunden, für Abziehen 6 Sekunden bei noch aktivem Tresor. Eine vollständig
gespielte aktive Dreieraufnahme kostet 30 Sekunden, eine kürzere Aufnahme weniger.
Das ist eine transparente Designvorgabe, kein gemessener menschlicher Durchschnitt.
Menschliche monotone Echtzeit einschließlich physischem Abziehen bleibt erhalten.
Genau 8 Sekunden Restzeit bedeutet Timeout vor Wertung, 8.001 ms erlauben den Wurf.
Stale, ungültige, fremde Ereignisse und wiederholtes Takeout dürfen nicht doppelt
belasten. Die Zeit endet mit Öffnen/Timeout/mathematischer Entscheidung.
Die frische leere Board-Bestätigung bleibt Voraussetzung für die nächste Aufnahme;
Warten während Bot-Handoff belastet weder gemeinsame noch neue persönliche Uhr.

56 gezielte Node-Checks (37 Domain-/Live-Kernfälle plus 19 Präsentation/Audio/Highlights)
bestanden. Browser-Test mit tatsächlicher gemischter UI (synthetische Eingaben,
1024×600, vier Traces, 6,90 s) bestanden: sichtbar Fast 3,380 s / Realistisch
7,731 s vom Start inklusive menschlicher 1,750 s; beide unmittelbar nach
voller Bot-Aufnahme exakt 30 s Bot-Wertungszeit und ein geöffneter Code.
Coop gemeinsam 31.750 → 32.000 ms nach menschlichen 250ms; Battle getrennt
30.000 Bot / 2.000 Mensch (ms). 65 s simulierte Board-Übergabeverzögerung
werden nicht der nächsten Person zugerechnet. Lobby zeigt 5 Min. **Wertungszeit**,
8 s/6 s und „Tempo nur Darstellung“, aktiver Bot-Hinweis sperrt menschliche
Eingabe. Unabhängige finale 1024-Bildprüfung **PASS**, Julia 1,5 / Markus 1,3.
Keine neue Hardware-Partie.

## Cannon Clash: situative Siegchance
[Reproduzierbarer technischer Nachweis](cannon-clash-bot-context-round4.md).
Die Zielwahl berücksichtigt reale Spielzustände, aktuelle verbleibende Burg-XP,
verbleibende Darts, Zielbonus und Bonusdeckel, sowie den öffentlich bekannten
Stechenscore. Sie maximiert die Chance auf den entscheidenden Spieltreffer bzw.
den Stechen-Sieg; andernfalls erwartete Spielpunkte. Legal sind alle 62
Zielpunkte einschließlich Bull. 1–3 Dart-Horizont, geschichtete deterministische
Streuungsmodellierung (32 radiale Quantile × 40 Winkel), kein Verbrauch des
Live-Zufalls und keine neue tatsächliche Wurfpräzision.

Finale separate Seed-Stichprobe: je 4.000 gepaarte Aufnahmen für 22 Szenarien,
zusätzlich 4.000 Stechen-Antworten pro Strategie. Keine KO-Regression in genau
dieser Stichprobe. Letzter Dart:
- L1 bei 1 XP: 50,800 → 62,475 %.
- L3 bei 10 XP: 52,700 → 69,150 %.
- L5 bei 10 XP: 68,175 → 86,725 %; bei 20 XP: 63,175 → 74,500 %.
- L5 volle Fair-Aufnahme/Bull-Bonus, 30 XP: vorläufig 0 XP 89,625 → 98,925 %.
- L9 Fair, 126 XP: 26,475 → 29,050 %; L11 180 XP: beide 13,675 %.
- Letzte Stechen-Antwort gegen 10: 67,950 → 87,825 % Siegchance.
- Ohne KO-Ziel L1 mittlere Punkte 19,609 → 24,516 pro Aufnahme durch bessere Zielwahl.

Konservative Rückfallregel bei knappen Schätzdifferenzen und rotationsbezogene
Stichproben nach einer diagnostisch erkannten kleinen L11-Regression. Keine
Garantie allgemeiner Verbesserung. Kalte erste Zielwahl 52–82 ms, danach
0–10 ms (beobachtet); begrenzte Caches. 4/4 neue Laufzeittests und 3/3
Mount-/Scheduler-Regressionen, u.a. menschliche Übergabe und Schutz vor
physischem Fremdwurf. Kein reales Board und keine neue Browser-Partie behauptet. Unabhängige Jury **PASS**, Stefan 1,2 / Sandra 1,3.

## Retro Combat: situative Angriff-, Heil- und Combo-Entscheidungen
[Reproduzierbarer technischer Nachweis](games/retro-combat-round4-bot-evidence.md).
Die Strategie bewertet Single/Double/Triple im Kontext von HP, verbleibenden Darts,
erreichbaren Combo-Zielen, optionalen Fighter-Traits und Kampfdruck; sie verwendet
die echte gemeinsame Schadens-/Heilvorschau des Reducers. Fair plant mit identischer
Startbasis, ohne den vorläufigen tatsächlichen gegnerischen Schaden/Heilwert
auszunutzen. Projizierte null HP sind im Fair-Modus kein endgültiger Sieg.
Begrenzte Vorschau über drei Darts, keine globale optimale Strategie behauptet.
Finisher bleibt der markierte kosmetische Dart. Echte Trefferstreuung unverändert.

V1 wurde verworfen, weil starke Bots unnötig häufig heilten und schlechter
abschnitten. V2 nutzt einen konservativen Heilungsschutz für starke Bots;
nahe K.O.-Chance kann einen wiederholten Angriff statt eines fehlenden
Combo-Ziels sinnvoll machen. Ein Fehldart macht die unmögliche Perfect Combo
nicht weiter zum Planungsziel. Gezielte Tests: L5 bei 15 gegnerischen HP
T20 statt S20; bei 7 HP breiter S20; kritische eigene HP aktiv berücksichtigt;
Vorschau exakt wie Reducer bei legalen Zielringen/MISS/Bull und allen Modi.

Held-out 2.400 tatsächliche Reducer-Matches (3 Schwierigkeiten, 4 Stufen,
je 200; Starter und Policyzuordnung gepaart getauscht), unabhängiger Seed
4001: V2 1.340 Siege = 55,8 %, keine Zeitüberschreitung. L3 361/600,
L5 324/600, L7 361/600, L11 294/600; schlechteste Einzelzelle L11 Mittel
94/200 (47 %). Keine universelle Überlegenheit behauptet.

Charakter-/Fairness-Prüfung: 108 Fighter-/Stufenzellen je Schwierigkeit.
- Mittel/Fair/Tactical/Traits: 21.600 gepaarte Spiele (100 Paare/Zelle) plus
  2.700 separat unpaarige Durchläufe. Keine Timeouts, jeder gepaarte
  Starteranteil exakt 50 %. Gegen die korrespondierenden Spiegelkontrollen
  L3 −4,5/+2,5, L7 −1/+1, L11 −0,5/+0,5 Prozentpunkte.
- Schwer/Fair/Tactical/Traits/Kampfdruck: 10.800 gepaarte (50 Paare/Zelle)
  plus 1.080 separat unpaarige Durchläufe. Keine Timeouts, kein geänderter
  Sieger beim isolierten Starterwechsel. Spiegelrelative Abweichungen
  L1 −5/+2, L3 −6/+5, L11 −1/+1 pp. L1 P90 50–54 Aufnahmen, L3 22–26,
  L11 6; keine Aussage über reale Minuten oder lange Best-of-Serien.
- Gezielt nachgeprüft, weil L3 Monolith/Inferno −6 pp auffällig war:
  neuer Seed-Salt 193406, 300 unabhängige gepaarte Seedgruppen je Zelle
  (Monolith/Inferno und beide Spiegelkontrollen), dazu 100 unpaarige
  pro Zelle. Monolith/Inferno 302/600 (50,33 %), beide Spiegel
  314/600 (52,33 %), Abweichung **−2 pp**. Keine Zeitüberschreitungen/
  Siegerwechsel durch Startertausch. Kein isolierter Hinweis auf
  Charakterungleichgewicht in diesem gezielten Nachweis.

Die gemeinsamen Seeds je Stufe werden für alle Fighter-Zellen wiederverwendet;
unpaarige Durchlaufzahlen sind deshalb nicht genauso viele unabhängige
Zufallsexperimente über alle Zellen. Kein Ersatz für die größeren R2-Tests
oder menschliche Teilnehmer; keine Behauptung statistischer Gleichwertigkeit
zu R2. Die separat gemessenen Modelle unterstützen die digitale Freigabe.

25/25 Regeltests, weitere fokussierte Live-, Menü-, Präsentationsregressionen,
1/1 tatsächlicher Produktionskachel-Browsertest (2,54 s) mit zwei lokalen
L11 Fast Bots, Fair/Tactical/Traits, akzeptierter zeitgesteuerter Dart und
HP-Änderung, keine menschliche Eingabe, keine Board-Anfrage, sichere Rückkehr.
Jury **PASS** Stefan 1,3 / Sandra 1,3; keine offenen P0–P2-Befunde im Scope.

## Digitale Gesamt-Abnahme
| Arbeitspaket | Jury (qualitative Schulnoten) | Ergebnis |
| --- | --- | --- |
| Vault Cracker | Julia 1,5; Markus 1,3 | PASS |
| Mini Golf | Stefan 1,3; Sandra 1,2 | PASS |
| Cannon Clash | Stefan 1,2; Sandra 1,3 | PASS |
| Retro Combat | Stefan 1,3; Sandra 1,3 | PASS |

Mittel der acht qualitativen Bewertungen: **1,30**. Fiktive Rollen/AI-Reviews
und synthetische Experimente, keine gemessenen Bewertungen realer Personen.
Nicht jedes einzelne Spielszenario profitiert, und die Stichproben sind
keine Garantie künftiger Treffer.

Validierung **Tier 2** nach AGENTS.md: 347/347 ausgewählte integrierte Node-Tests
in drei disjunkten Läufen (85 Golf/Vault/gemeinsame Bot-Kalibrierung/Turnier;
160 Cannon; 102 Retro und gemeinsame Highlights/Probeturnus). Der vorhandene
T20-Kalibrierungstest prüfte erneut alle elf Stufen mit je 50.000
Dreieraufnahmen, insgesamt 1,65 Mio. Treffer; Zielabweichung je Stufe
höchstens 3 PPR, strikt ansteigend. Gemeinsamer bot-engine.js unverändert.
Drei fokussierte Produktions-Browserfälle (Golf, Vault mit vier gemischten
Traces, Retro) und gezielte Mount-/Scheduler-Tests für Cannon. Keine externe
Musik, kein reales Hardware-Board angesprochen. Scoped ESLint und Diff-Prüfung.
Keine Vollsuite, kein SonarQube, kein aktualisiertes Release-Paket oder Tag:
nicht Teil dieser freigegebenen Entwicklungsrunde, sondern eigener Release-Gate.

Offen: tatsächlicher Board-, TV-, Ton-, menschlicher Einstiegstest und
Spielgefühl bei längeren Serien gemäß [Praxistestprotokoll](arcade-optimization-round2-practice.md).
Schwacher Golf-Bot: einzelne zusätzliche Wasser-/Aus-Situation in der Stichprobe;
später empirisch mehr unterschiedliche Bahnen, Stufen und reale Spieler prüfen.
Wertungszeit Vault ist absichtlich modelliert, nicht echte 30-s-Messung am
Menschen. Keine weitere digitale Änderung ohne entscheidungsrelevante Evidenz.

Empfehlung: zusammen mit R1–R3 als getesteten **unveröffentlichten Kandidaten**
beibehalten; Veröffentlichung erst in einer getrennt freigegebenen Release-Runde.
Entwurf Commit: `feat(arcade): improve state-aware bot tactics and equalize vault scoring time`.
