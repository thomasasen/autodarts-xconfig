# Retro Combat (Lokal) – Projektplan und Umsetzungskonzept

**Stand:** 30.12.2026 · **Status:** Umsetzung und lokale QA abgeschlossen; historischer Projektplan mit späteren Entscheidungen und offenem physischen Board-Test.
**Referenz:** xConfig v3.11.0, GitHub-main d5ebfc54537081076e26a283a58abde37d6db649 (Dokumentationscommit nach dem Release). Der lokale Hauptcheckout war beim Schreiben noch v3.10.4; vor der Implementierung auf den tatsächlichen aktuellen main-Stand prüfen, lokale Änderungen erhalten und einen getrennten Feature-Branch/Worktree verwenden.


## 0. Verbindlicher Konzeptstand - 29.12.2026, 13:52 CET

Diese Fassung fasst Thomas' sechs Hauptentscheidungen und die anschließenden Spiellogik-Entscheidungen zusammen. **Abschnitt 0 hat Vorrang** vor den älteren Vorschlägen in Abschnitten 3, 6, 10, 12, 14 und 15. Die früheren Regeln und Simulationen bleiben als Historie/Nachweis erhalten, sind nicht die aktuelle Spezifikation. Die neue Regelmatrix ist noch nicht implementiert oder simuliert. Gesamtplan und weiterer Umsetzungsbeginn stehen noch zur abschließenden Freigabe.

### 0.1 Spielziel, Modus und Zielvergabe

- Genau zwei Spielerplätze: Mensch oder einer der elf gemeinsamen Bot-Level je Platz; acht kosmetisch unterschiedliche Fighter, gleiche Spielwerte.
- Beide beginnen jede Runde mit 100 HP. KO bei 0 HP ist die einzige reguläre Rundenentscheidung. Kein Timer, kein Sieg durch Aufnahmezahl oder Punktestand. Manuelles Beenden ist möglich, aber kein Sieg.
- Einzelrunde oder Best-of 3/5/7/9, passend zur gewählten Mehrheit. Erster Starter ausgelost, anschließend alternierend. Einzelrunden-Startervorteil bleibt zu simulieren, keine Fairness-Garantie behaupten.
- Easy: je drei eindeutige Angriff-/Heilungszahlen, je Gruppe mindestens ein benachbartes Paar auf dem tatsächlichen Dartboard. Medium: je zwei; Hard: je eine. Gruppen disjunkt.
- Je Aufnahme automatisch neue Zielzahlen; drei Darts lang unverändert. Anzeige nur der Grundzahlen 1-20 (z. B. ATTACK 7, 19, 20). Keine Auswahl oder Bestätigung durch Spieler.
- Ziele dienen der Bewertung des echten Segment-Namens, niemals nur der Summe des Darts.

### 0.2 Aktuelle Regelmatrix und Reihenfolge der Auswertung

| Ereignis | Gegner verliert HP | Eigene HP steigen | Aktion |
| --- | ---: | ---: | --- |
| Single auf Angriffszahl | 7 | 0 | normaler Angriff |
| Double auf beliebige Angriffszahl | mindestens 12 | 0 | Element-Move |
| Triple auf beliebige Angriffszahl | 20 | 0 | Special-Move |
| Single auf Heilungszahl | 0 | 4 | Recovery |
| Double auf beliebige Heilungszahl | 0 | mindestens 7 | Recovery-Element |
| Triple auf beliebige Heilungszahl | 0 | 11 | Recovery-Special |
| Nicht-Zielzahl Single / Double / Triple | 1 / 2 / 3 | 0 | kleiner Grundschaden, kein Combo-Aufbau |
| Outer Bull (SB) | 0 | 4 | eigenständige Heilung |
| Bullseye (DB) | 8 | 4 | eigenständiger Spezialeffekt |
| Fehlwurf | 0 | 0 | Miss |
| Heilungsziel bei voller HP | 0 | 0 | FULL (keine Umwandlung in Angriff oder Schild) |

**Wichtig:** Die Ring-Boni gelten für alle angezeigten Zielzahlen in allen Schwierigkeitsgraden, nicht nur D/T18–20. Die zuvor diskutierten 4/6 HP für hohe Fremdtreffer wurden nicht übernommen; Zielbindung und einfache Grundregel 1/2/3 gelten. Bullwerte sind eigene vorher bestätigte Startwerte; 7/12 Angriff sind durch Original-Screenshots plausibel belegt. Andere Werte sind eigene Vorschläge und werden nicht als Original behauptet.

Auf Easy/Medium steigern konsekutive Treffer desselben Typs innerhalb einer Aufnahme die Aktionsstufe auf 1/2/3. Effektive Stufe = max(Ringstufe, echte Trefferkettenstufe); Stufe wird nicht addiert, ein Dart zählt nur einmal. 7/12/20 Schaden bzw. 4/7/11 Heilung. Auf Hard ist nur der Ring maßgeblich; drei Singles bleiben drei normale Treffer. Heilung und Angriff unterbrechen die jeweils andere Kette. Fremdtreffer, Miss, Bull und Aufnahmewechsel setzen die Kette zurück. Ein neutraler FULL-Heiltreffer baut keine wirkungsvolle Kette auf und unterbricht einen Angriff. HP immer auf 0–100 begrenzen. Keine Überheilung, kein Schutzschild, kein extra Heilungslimit. Kein negativer HP-Wert, kein Mehrfach-KO.

Beispiele: Angriffsziel 19, fremd 5, Heilungsziel 8. S19 = -7 Gegner; auf Easy/Medium S19,S19,S19 = -7,-12,-20 (39 gesamt); D19 als erster Dart = -12; T19 als erster Dart = -20. S19,S8,S19 = -7 Gegner, +4 eigene, -7 Gegner (wenn HP fehlen). T5 = -3; T8 bei 100 HP = 0, Anzeige FULL. DB = -8 Gegner und bis +4 eigene. Diese Beispiele sind Abnahmetests, keine zusätzliche Spielregel.

### 0.3 Bedienung am echten Board

- Nach einmaligem Start keine Pflichtklicks. Automatische Spieleransage und Zielvergabe, erkennbare einzelne Darts, drei große Dart-Slots, nach drittem Dart TAKE OUT / DARTS ENTNEHMEN. Erst verlässliche bestätigte Entnahme/leerer Boardzustand löst den nächsten Spieler/Bot und neue Zahlen aus.
- KO sofort terminal, Finisher automatisch, Restdarts nicht dem nächsten Spieler zuordnen. Folgerunde erst nach sicherer Entnahme. Korrektur des letzten Darts deterministisch, Reload/Rematch ohne Geisterwürfe; Verbindungsausfall sichtbar und kein Demo-Fallback. Manueller Start/Pause/Korrektur/Beenden bleiben erreichbar, aber kein regulärer Pflichtklick.
- Read-only Board-Adapter und gemeinsame native Spielerauswahl/Bot-Infrastruktur wiederverwenden. Vor Veröffentlichung reale Mixed-Human/Bot-Aufnahme, KO/Takeout und Korrektur prüfen; keine Board-Write-API, keine Zugangsdaten oder privaten IP-Adressen im Repo.
- Aus 2–3 m Entfernung verständlich: aktiver Spieler eindeutig, große kontrastreiche ATTACK-/RECOVERY-Zahlen, Symbole und Text statt nur Farbcode, FULL-Status, HP-Balken plus Zahlen, Rundenstand, Dart-Slots und prominente Entnahme-/Verbindungsstatus. Responsive Querformat für typisches Dartzimmer. Keine Anzeige eines überflüssigen virtuellen Dartboards. Lesbarkeit am echten Bildschirm prüfen, nicht allein im Entwickler-Screenshot.

### 0.4 Gestaltung, Animationen und Ton

- Freigegebenes Roster v5 und Foundry-HUD; eigene frühe 90er-Arcade-Ästhetik ohne kopierte Spielgrafik. Acht Fighter, identische Kampfwerte. Gemeinsame Basisangriffe/Bewegungslogik, jeweils charaktereigener Element-Move, Special, Finisher und Siegerpose. Wirkungsorientierte Effekte: Tidal Wasser, Quake Erde, Volt Blitz, Tempest Luft, Monolith Stein, Inferno Feuer, Thorn Holz, Wraith Geist.
- Fünf Arenen: Gießerei, stürmischer Tempel, verfallene Katakomben, mondbeschienener Hafen, überwucherter Innenhof. Automatischer zufälliger Wechsel je Runde ohne direkte Wiederholung, neutral gegenüber allen Charakteren.
- Normale, Chip-, Fehlwurf-, Recovery-, Element-, Special- und Bull-Aktionen klar unterscheidbar, verständliche HP-Veränderungen sofort sichtbar. Big-Hit-Inszenierung auf passenden Double-/Triple-Zielen, mit größerer Wirkung für Specials, klare Einblendungen, rascher Spielfluss. KO mit kurzem charaktertypischem automatisch ausgelöstem Finisher, ohne weitere Würfe/Klicks. Zustandsverarbeitung unabhängig von Animationswarteschlange; keine Darts verlieren, keine falschen Wiederholungen, Reduced Motion.
- Eigene Musik: düsterer 90er-Arcade-Soundtrack, durchgängiger leiser Loop, deutlich hörbare Treffereffekte und eigener tiefer Ansager (Round One, Fight, Big Hit, KO, Winner). Dezente Arena-Geräusche, separate Pegel für Musik/Effekte/Ansager. Keine geschützte Melodie, Hook oder Aufnahme nachbauen oder übernehmen. Vor Produktion Soundprobe für Thomas, später Demo-Musik bis zum Ende leise durchlaufen lassen.

### 0.5 Prüf- und Umsetzungsplan (noch nicht freigegeben)

1. Regelkern an diese Matrix anpassen. Reproduzierbare Tests aller Ring-/Kettentypen einschließlich Hard, FULL und HP-Kappung, Miss/Bull, KO/Entnahme, Korrektur und Deduplikation. Simulation aller 11 Bot-Level in drei Schwierigkeiten, gleiche Seeds, zusätzlich gezielte Heilstrategie und ungleiche Gegner; Median/P90 Aufnahmen, nicht beendete Partien, Startervorteil/HP-Entwicklung. 500-Visit-Simulationswache ist **keine** Spielregel. Falls Balance scheitert, konkrete Vorschläge mit Messwerten, keine eigenmächtigen Regeländerungen.
2. Spielbare Demo Inferno/Tidal in Gießerei mit allen Trefferarten und Automatenablauf, großen Zielzahlen, echten Animationen und passendem Sound. Thomas nimmt Lesbarkeit, Bedienung und Spielgefühl ab, bevor weitere sechs Figuren/4 Arenen produziert werden.
3. Gesamte Content-Produktion nach visueller Demo-Abnahme. Eigene Assets separat, klare Anker, skalierbare UI, kurze Audio-Loops und Effekte, Leistungsprüfung.
4. Integration ohne extra Klicks, reale Board-Prüfung, Red Team aus Hobbyspieler-, Grafikdesigner- und Programmiererperspektive, CI, Dokumentation, Demo-Video.
5. Version/Changelog/READMEs/API-Doku und separater Release-Gate. Keine Veröffentlichung ohne Freigabe.

**Fortschritt:** bisheriger Prototyp und 15 Tests/3.300 Simulationen beziehen sich auf die historische Big-Hit-Regel (Abschnitt 14), nicht auf die neue Matrix. Keine Umsetzung der neuen Entscheidungen, kein Commit/Push/Release. Nächster Entscheidungspunkt: abschließende Planabnahme, danach erst Welle A/B.



### 0.6 Animations-Storyboard mit bestätigtem cineastischem Tempo (29.12.2026)

**Gestaltungsziel:** Das Dartboard ist der Controller; die Figuren übersetzen jeden Wurf in ein lebendiges, gut lesbares 90er-Arcade-Duell. Kein Klick, kein künstliches Warten auf die Animation. Jeder erkannte Wurf zählt unmittelbar, auch wenn gerade ein vorheriger Effekt läuft. Die nachfolgenden Zeiten sind Designbudgets und noch nicht als reale Spielzeiten gemessen.

#### A. Ablauf / Timing / Sound

| Zustand/Auslöser | Bildhandlung | HUD und Ton | Zielzeit |
| --- | --- | --- | ---: |
| Rundenbeginn | Arena fährt mit kurzem Lichtimpuls ein; Fighter treten an den Bodenankern in Haltung | große Runden-Nr., Ansager ROUND / FIGHT; aktive Spielerfarbe plus Name | 1,8–2,2 s |
| Warten auf Dart | ruhige Idle-Schleife: Atmen, Gewichtsverlagerung, dezente Elementaura; Arena belebt, nicht unruhig | dauerhaft ATTACK / RECOVERY, drei freie Dart-Slots | unbegrenzt |
| Fehlwurf 0 | kurze Ausweich-/Fehlschlagbewegung, kein Schaden, kein künstlicher gegnerischer Treffer | MISS am Treffer-Slot, kurzer Whoosh | 0,25–0,4 s |
| Fremdzahl 1/2/3 | kurzer leichter Treffer / Streifschlag, kleiner Impuls, Gegner zuckt | kleiner -1/-2/-3 HP-Popup, dezenter Trefferklang | 0,3–0,45 s |
| Zieltreffer normale Stufe | abwechselnder gemeinsamer Punch/Kick; Gegner reagiert nur einmal | -7 HP, Slot z. B. S19 grün/Angriffssymbol, prägnantes Impact | 0,45–0,65 s |
| Element-Stufe (2. Folge oder Double) | kurze Aufbaupose, erkennbarer elementarer Angriff, deutlich stärkerer Einschlag | -12 HP oder +7 Recovery, ELEMENT / DOUBLE HIT passend zur tatsächlichen Ursache, eigener Sound | 0,75–1,0 s |
| Special-Stufe (3. Folge oder Triple) | individuelle Signature-Pose und großer Effekt, kurzer Hit-stop + sehr kurzer Arena-Impuls; HUD bleibt stabil | -20 HP bzw. +11 Recovery, SPECIAL / TRIPLE HIT; charaktertypischer Impact, Ansager bei starken Treffern | 2,0–2,5 s |
| Healing (unter 100 HP) | aktive Figur geht kurz in Schutz-/Regenerationspose, Elementpartikel zum Körper, Gegner bleibt unverändert | +4/+7/+11 HP in Grün plus Heilungssymbol; heller, aber dezenter Klang, kein Schadenssymbol | 0,45–0,8 s |
| Recovery bei 100 HP | kurze FULL-Rückmeldung ohne Attacke, ohne fingierte Heilung | FULL; Dart-Slot zählt, keine HP-Veränderung | 0,2–0,35 s |
| Outer Bull | eigenständiger kurzer Energieimpuls zur eigenen Figur | BULL; tatsächlich geheilte HP bis +4 | 0,55–0,8 s |
| Bullseye | kurzer zentraler Energieausbruch mit separatem Gegner-Impuls und eigener Regeneration | BULLSEYE, -8 Gegner, bis +4 eigene, eigener Ton | 0,9–1,2 s |
| 3. Dart / Aufnahmeende | beide in Idle, keine neue Angriffshandlung, bis die Darts entnommen sind | großer TAKE OUT / DARTS ENTNEHMEN-Hinweis, einmalige kurze Ansage | solange erforderlich |
| Bestätigte Entnahme | Status blendet weich um, neuer aktiver Fighter hervorgehoben | neuer Spielername, neue Ziele; bei Bot analog Wurf für Wurf | 0,2–0,4 s |
| KO | finaler Treffer, auffällige KO-Einblendung; Gegner fällt erschöpft zu Boden; individuelle Finisher-Sequenz als rein visuelles Finale | KO, 0 HP, Ansager; Musik kurz absenken, dramatischer Stinger | 4,0–5,0 s |
| Rundensieg / Matchsieg | Gewinner richtet sich auf bzw. charaktertypische Siegerpose; nächster Stage-Wechsel erst nach Entnahme | ROUND WIN / WINNER, Serienstand, ggf. REMATCH erst am Matchende | 0,8–1,2 s |
| Fehler / Korrektur / Reload | alte FX abbrechen oder deduplizieren, direkt auf autoritativen Zustand setzen | verständliches Statusbanner statt falscher Animation; kein neuer Ton für alte Events | unmittelbar |

#### B. Fighter-Move-Matrix (Originalentwürfe; keine fremden Spielfiguren-Assets)

Alle Fighter benutzen dieselben Spielwerte und je eine gemeinsame Choreografie für normalen Schlag/Tritt, Trefferreaktion, Heilungsgrundpose und Idle-Grundschema. Die Silhouetten und sichtbaren Posen werden an Körperbau und Kostüm angepasst. Jede Zeile benennt die drei individuellen visuellen Höhepunkte. Keine eigene Hitbox, keine unterschiedlichen Schadenswerte.

| Fighter | Element-Move | Special-Move / Triple | KO-Finisher und Siegerpose |
| --- | --- | --- | --- |
| Tidal (Wasser) | konzentrierter Wasserstoß in Wellenform | brechende Wasserwand, kurzer Schaum-/Spray-Impuls | abschwellende Welle; ruhige Kampfhaltung, Wasser kreist an den Händen |
| Quake (Erde) | heftiger Tritt, Bodenring und Staubstoß | große Erdschockwelle mit wenigen stilisierten Steinfragmenten | Staub senkt sich; breiter Kraftpose, Faust auf Brust |
| Volt (Blitz) | einzelner heller Blitzbogen | mehrere violette Blitze, heller zentraler Impuls | Blitzkranz vergeht; erhobene Hand mit kleinem Funken |
| Tempest (Luft) | Fächerschwung, klare Windschneise | große stilisierte Windspirale, wirbelnde Stoffbänder | Wind löst sich in Bändern; elegante Fächer-Siegerpose |
| Monolith (Stein) | zwei der vier Arme erzeugen Steinstoß | vierarmiger Bodenschlag, ringförmiger Felsimpuls | Steinpartikel fallen zu Boden; vierarmige, monumentale Pose |
| Inferno (Feuer) | kompakter Flammenstoß | großer Feuerwirbel in Schwarz-Orange mit glühenden Partikeln | Flammen klingen ab; kurzer Flammenkranz in Siegerpose |
| Thorn (Holz) | lebendiger Rankenarm schnellen lassen | Rankenbogen mit schnell wachsender Dornenranke | Ranken ziehen sich zurück; grüner Blätterwirbel um Siegerpose |
| Wraith (Geist) | geisterhafte violette Projektion | große gespenstische Schattenwelle, kurzzeitiger Schwebe-Impuls | Schatten verflüchtigt sich; schwebende Siegerpose mit Aura |

**Beispiel Inferno vs. Tidal:** Attack 7/19/20. S19: schneller Grundangriff (-7). D19: Infernos Feuerstoß (-12). T19: Feuerwirbel (-20). HP wird bei jeder Erkennung sofort aktualisiert, gegnerische Trefferreaktion und Ton treffen visuell auf den jeweiligen Impact. Auf Recovery-Ziel: orange Energierückgewinnung plus grünes Symbol, kein gegnerischer Effekt. Bei KO: Feuerwirbel klingt ab, Tidal verliert die Haltung, KO-Ansage, automatische Entnahme-Anweisung. Für die spätere Demo auch eine Fehldart-, Fremdzahlen-, FULL- und Bullseye-Sequenz zeigen.

#### C. Arena- und UI-Regie

- 5 Arenen: Gießerei (Glut und Funken), Tempel (Regen und vereinzeltes entferntes Licht), Katakomben (Fackeln/Staub), Hafen (Wasserreflexe und leichte Bewegung), Innenhof (Blätter und Schatten). Alle dezent lebendig; Gegner, Zahlen und Lebensbalken bleiben stets stärker als der Hintergrund.
- Zielblock und Namensanzeige werden nicht erschüttert; Screen shake nur im Kampffeld, bei Special kurz und deutlich, optional Reduced Motion. Kein Fullscreen-Stroboskop, keine schnell wiederholten Blitzfolgen.
- Große, aus 2–3 m sichtbare Zielzahlen. Bei Treffer kurz den konkret getroffenen Wert markieren; nach dem Wurf wieder dauerhafte Anzeige. Eingeblendete HP-Differenz bleibt lange genug lesbar, niemals mehrere überlappende -HP-Werte an gleicher Stelle. Letzte drei Dart-Slots zeigen die reale Wurffolge.
- Einfache und eindeutige Rückmeldung: normale Aktion / DOUBLE oder ELEMENT / TRIPLE oder SPECIAL / Heilung / FULL / MISS / BULL / KO. Nur Ursache und tatsächliche HP-Veränderung, kein zusätzlicher Score innerhalb der Partie.
- Audio: Musik als eigener leiser Loop, Treffer kurz und punchy; stärkere Varianten unterscheiden sich in Klang und Lautheit, ohne übersteuert zu sein. Ansager nur bei Rundenstart, markanten Treffern, KO und Sieg; schnelle Ansagen priorisieren bzw. überzählige unterdrücken, keine Tonüberlagerung. Separat regelbar, Reduced Motion wirkt unabhängig vom Ton.

#### D. Technische Abnahmekriterien für Welle B

1. Drei Würfe schnell hintereinander: jeder wird genau einmal verarbeitet, sofort in HUD/Slots und HP angezeigt; bei voller FX-Queue vorherige Effekte verkürzen/zusammenfassen, keine Darts oder HP-Wirkungen verschlucken.
2. Keine Tastatur/Maus während normaler Board-Partie: Start, Würfe, Entnahme, nächste Aufnahme, KO und nächste Runde. Keine Eingabesperre durch Intro, FX oder Siegpose. Kein nächster Spieler vor echtem leeren Board.
3. Doppelte/veraltete Event-ID, Korrektur und Reload: keine wiederholten Angriffseffekte/Ansagen; optischer Zustand folgt korrigierten HP.
4. Normale/Element-/Special-Aktionen allein anhand Bild und Ton unterscheidbar; echtes Damage-/Healing-Popup entspricht Domain-Wert. FULL zeigt null Wirkung, MISS null Schaden; Bullseye zeigt beide Effekte getrennt.
5. Lesetest im Dartzimmer aus 2–3 m; realistische schnelle Aufnahmen, auch mit Bot. Ein Hobbyspieler erkennt ohne Anleitung den aktiven Spieler, die Ziele, den Wirkungstyp und Entnahme-Hinweis. Performanceprüfung auf üblichen Browsern/Dell; keine dauerhaft teure Partikelsimulation.
6. Erst Welle B mit Inferno/Tidal und Gießerei bewerten, insbesondere Posen, Effektstilsprache, Trefferlesbarkeit, Tempo und Audio. Wenn Thomas den Stil bestätigt, verbleibende Fighter/Arenen ausarbeiten. Kein Asset-Serienbau und keine Umsetzung durch das Schreiben dieses Storyboards.

**Tempoentscheidung (13:56 CET, Thomas):** längere cineastische Specials und KO. Normale Aktionen bleiben kurz; Specials 2–2,5 s, KO 4–5 s inklusive Übergang in Siegerpose. Kein künstliches Warten; bei schnellen Darts FX verkürzen oder in Reihenfolge abbrechen, HP/Slots sofort aktualisieren. Der KO ist nach terminalem Domain-Ereignis geschützt; Entnahme wird auch während des Finishers registriert, Folgerunde nur nach bestätigter Entnahme und visueller Freigabe. Timing ist ein Designbudget; tatsächliche Spielbarkeit wird in der Demo geprüft. Noch keine neuen Programmdateien, Assets oder Musik erzeugt.


### 0.7 Verbindliche Präzisierung: individuelle Bewegung, optionaler Finishing Dart (29.12.2026, 14:13 CET)

Thomas' jüngste Rückmeldung hat Vorrang vor allen widersprechenden Aussagen in 0.3, 0.4, 0.6 und älteren Abschnitten zu gemeinsamem Idle, gleichartigen Angriffen oder stets sofort automatisch abgespieltem Finisher. Das ist eine **Konzeptrevision**, keine Freigabe zur Änderung des Regelcodes, der Assets oder einer Veröffentlichung. Die schon genehmigten HP-/Ring-/Ziel-/Combo-Regeln bleiben unverändert.

#### A. Echte charakteristische Kampfbewegung statt Skalierungs-Puls

- Idle ist ein sichtbarer, individueller Bewegungsablauf aus Gewichtswechsel, kleinen Steps, unterschiedlichen Fußpositionen, wechselnder Deckung, Atmung und Kleidung/Haar/Elementen. Kein bloßes Vergrößern/Verkleinern oder Bewegen eines statischen Ganzkörperbilds. Jeder Fighter hat einen wiedererkennbaren Bewegungsrhythmus, natürliche Übergänge und einen stabilen gemeinsamen Bodenanker; Monolith bleibt schwer, Tempest leichtfüßig, Wraith darf bewusst schweben.
- Normale Angriffe sind abwechslungsreiche, glaubwürdige Choreografien: mehrere unterscheidbare Faustschläge und Tritte, Ausfallschritt, Sprung mit Kick und sauberer Landung, Rückkehr zur individuellen Kampfhaltung. Kontakt, Reichweite, Blickrichtung und perspektivische Spiegelung müssen sichtbar zusammenpassen. Variationen verändern nicht die Wirkung; ein Dart löst genau eine passende Aktion aus.
- Gegenseite reagiert abhängig von der visuellen Aktion: kurzer Treffer-Stagger, Zurücktaumeln bei kräftigen Schlägen, Abfang-/Rückschritt, passend zum Sprungkick zeitversetzte Reaktion und Landung; keine grundlose Animation ohne validierten Treffer. Kein teleportspringender Fighter, kein verfrühter Impact, keine zusätzliche Schadenswertung durch visuelle Zwischenbilder. Treffer und HP-Änderung gehören logisch zum selben Ereignis.
- Element, Special und Finisher besitzen je Fighter eine eigene **Choreografie** mit sichtbarer Vorbereitungsposition, Bewegungsschwerpunkt, Körpereinsatz und charakteristischer Auflösung. Austauschbare Farbe/Partikel vor immer derselben Standpose genügen nicht. Beispiel Inferno: sichtbarer Antritt und Feuerbogen; Tidal: ausweichende Gewichtsverlagerung und Wellenbewegung. Die übrigen sechs behalten ihre genehmigten Elemente und Silhouetten.
- Recovery erhält eine eigene, klar unterscheidbare Regenerationspose/Bewegung (z. B. kontrolliertes Sammeln von Energie, Deckung/Selbstfokus, danach sichtbare Rückkehr in Haltung), dazu charaktertypischer Effekt am Körper und eindeutiges +HP-Feedback. Kein offensiver Schlag, kein Gegner-Stagger und kein vorgetäuschter Heilbetrag bei FULL.
- Für Wave B zuerst Inferno und Tidal vollständig: mehrere Idle-/Footwork-Phasen, mindestens mehrere optisch verschiedene normale Angriffsmoves einschließlich Punch, Kick und Jump-Kick, passende gegnerische Reaktionen, eine vollständige Element-/Special-/Recovery-/Finisher-Choreografie je Fighter. Die Demo zeigt Bewegung und Reaktion über die volle Sequenz, nicht nur einzelne Standbilder. Keine Dauerverlangsamung oder Schadensunterschiede. Für Wave C auf alle acht erweitern. Reduced Motion: ruhige Pose und klare Rückmeldung ohne starke Bewegungs-/Kameraeffekte.

#### B. KO bleibt endgültig; optionaler kosmetischer letzter Wurf

| Situation | Autoritatives Spielverhalten und Präsentation |
| --- | --- |
| Ein regulär gewerteter Dart senkt die gegnerische HP auf 0 | Sofort terminaler KO: 0 HP, genau ein Rundensieg, ggf. endgültiger Matchsieg. Ergebnis ist bereits bestimmt, keine weitere Schadenswertung möglich. KO-Treffer und KO-Ansage erscheinen sofort. |
| KO vor dem letzten Dart der aktuellen Aufnahme, Dart(s) bleiben vorhanden | Einmalig offene kosmetische Finisher-Gelegenheit für **denselben** aktiven Menschen oder Bot. Prominent FINISH HIM / FINISH HER passend zur Darstellung des besiegten Fighters (explizites Figurenmetadatum, nicht vom Spielernamen abgeleitet), eigene originale Ansagerstimme passend zur Einblendung, keine Kopie eines bestehenden Spiels/Sprachsamples. Besiegter Fighter zeigt zur Gelegenheit passende erschöpfte/wehrlose Haltung. Nicht bereits den automatischen Finisher auslösen. |
| Nächster eindeutig erkannter Dart des aktuellen Spielers (beliebiges gültiges Segment, auch als Miss erkannt) | Ausschließlich kosmetischer Trigger für den einmaligen individuellen Finisher und passenden Ton. Die physische Dartposition wird als FINISHER-Slot erfasst; kein normaler Angriff, kein Bonus, kein Schaden, keine Heilung, keine Streak, kein Einfluss auf HP, Rundensieg oder Serienergebnis. Keine Neuberechnung von Zielen; der Folgespieler erhält diesen Dart niemals. |
| Weitere Darts nach ausgelöstem Finisher, auch wenn rechnerisch noch einer übrig wäre | Keine zweite Animation und keine zusätzliche Wertung, kein neuer Spieler. Nur als physischer Board-Zustand für gesichertes Takeout berücksichtigen. |
| KO durch dritten/letzten regulären Dart | Keine offene Finish-Gelegenheit. Automatischer dramaturgischer Finisher (genau einmal), dann TAKE OUT / DARTS ENTNEHMEN. |
| Spieler entnimmt die Darts vor Nutzung der offenen Gelegenheit | Nur verlässlich bestätigte Entnahme/leeres Board schließt Gelegenheit und löst den einmaligen automatischen Finisher aus. Unbestätigtes, vorübergehend leeres oder widersprüchliches Snapshot darf das nicht auslösen. Es ist kein weiterer Wurf oder Klick erforderlich. |
| Bot verursacht KO mit Restdart | Derselbe kosmetische Ablauf: Bot-Planung darf genau einen Finishing Dart simulieren, der keine Punkte-/HP-/Siegwirkung hat; keine neue reguläre Bot-Aufnahme, danach sichere Übergabe wie bei Mensch. Ist die Aufnahme ausgeschöpft oder bereits wirksam beendet, automatischer Finisher. |
| Finaler Match-KO | Auch hier derselbe optionale/automatische Finisher; Serienergebnis bleibt sofort fixiert. Danach Siegespose/Rematch-Bedienung erst nach gesichertem Abschluss der Entnahme. |

Es gibt **keine harte Wartefrist, keinen Spieltimer, keine Zeitwertung und keine Pflichtklicks**. Der Spieler kann den kosmetischen Dart werfen oder seine Darts einfach abziehen; die entsprechende Folge erfolgt automatisch. Während der offenen Gelegenheit bleibt FINISHER sichtbar und der Eigentümer der Aufnahme unverändert. Kein Übergang zum nächsten menschlichen oder Bot-Spieler, keine neuen Ziele und keine neue Runde, bis die einwandfreie Entnahme bestätigt und der Finisher einmalig logisch abgeschlossen ist. Die Präsentation kann das Finale cineastisch ausspielen, darf aber die echte Erkennung und sichere Eventverarbeitung nicht blockieren. Normaler Siegerbildschirm/TAKE OUT bleibt stets verständlich; keine zusätzliche Auswahl.

#### C. Technischer Vertrag und Abnahmekriterien (später bei Freigabe)

- Terminalen KO von der kosmetischen Präsentationsphase getrennt halten. Vorgeschlagene Zustände/Flags: KO-Winner bereits gesetzt, `finisherPending`, `finisherPlayed` und bestätigtes `takeout`; explizite Events FINISHER_AVAILABLE, FINISHER_TRIGGERED (dart/automatic), TAKEOUT_REQUIRED/CONFIRMED. Doppelte Board-Snapshots, wiederholte Callback-Generationen und zusätzliche physische Darts dürfen niemals einen zweiten KO, zweiten Finisher oder eine neuen Spielern zugeordnete Wertung erzeugen.
- Verbindungsfehler/-abbruch während der Gelegenheit: klar pausieren/fail-stop, nicht aus mangelnden Snapshots einen automatischen Finisher oder einen Wechsel ableiten. Bei bestätigtem identischen Reconnect denselben Status fortsetzen; Reload dedupliziert Ansagen/Effekte. Bei Rematch/Abbruch alte kosmetische Timer/Queue und Generation sicher beenden.
- Korrekturen bleiben explizit und deterministisch: Finishing Dart ist kein regulärer Scoring Dart. Wird der vorherige KO-Treffer sicher korrigiert, der tatsächlich 0 HP auslösende reguläre Dart rekonstruieren, ggf. KO/Finisher-Status und zugehörige ausstehende/abgespielte Darstellung zurücknehmen, lediglich die autoritative neue Lage zeigen. Keine erneute Wertung des kosmetischen Darts, keine automatische nachträgliche Zuordnung. Wenn bereits erkannte physische Extras sichere Zuordnung verhindern, synchronisieren/pausieren, statt Treffer zu erfinden.
- Tests: KO bei Dart 1/2/3 für Mensch und Bot; optionaler Dart, Miss, frühes bestätigtes Abziehen, nicht bestätigtes Abziehen, Extras, doppeltes Event, Verbindungsabbruch/Reload, letzte-Dart-Korrektur, finaler Match-KO, Reset; in jedem Fall exakte HP- und Match-Winner-Unveränderlichkeit nach KO außer ausdrücklich autorisierter Korrektur. Kein neues Visit vor validiertem Takeout. Visuell: mehrere Idle-/Bewegungsabläufe, jeweils mindestens Punch/Kick/Jump-Kick mit passender Gegenseitenreaktion, echte Recovery-Choreografie, einzigartige Specials und FINISH HIM/HER-Anzeige mit Originalansager.
- Der aktualisierte Konzeptstand und die separate, revised visuelle Demo dienen der Abnahme. **Noch keine Implementierung** der neuen Finisher-Regel, keine Animation-/Asset-/Test- oder Release-Arbeit durch diese Dokumentrevision.
### 0.8 Verbindliche Präzisierung: bodenständige Arcade-Bewegung und spektakuläres Finale (29.12.2026, 14:22 CET)

Diese jüngste Designentscheidung konkretisiert und überschreibt widersprechende visuelle Vorschläge aus 0.6/0.7 und älteren Abschnitten. Thomas will die charakteristische Bewegungswirkung klassischer Arcade-Kampfspiele, **keine künstliche Hin- und Herbewegung**. Dies ist nur eine Konzeptrevision. Die in 0.7 geregelte optionale kosmetische Finisher-Gelegenheit und alle Sicherheits-, HP-, Combo-, Takeout- und Spielereignisregeln bleiben unverändert.

#### A. Bewegungsbild ohne Pendeln oder künstliches Gleiten

- Zwei Fighter stehen näher und stabil auf einer gemeinsamen Bodenlinie, in gut lesbarer Ausgangs- und individueller Deckungspose; die Füße sind in dieser Phase sichtbar verankert. Idle bedeutet lebendige Haltung, Gewichtsverlagerung und charaktertypische Bewegung von Körperteilen/Cloth/FX innerhalb der Pose, aber **keine rhythmische Translation des ganzen Sprites zwischen zwei Positionen und kein Scale-Pulsing**. Kein gleitendes Heranschieben vor einem Treffer oder mechanisches Zurückgleiten danach.
- Normale gültige Angriffswürfe wählen abwechslungsreich aus sechs klar unterschiedlichen rein fiktiven Arcade-Move-Posen: hoher Punch, Body Punch, Uppercut, hoher Kick, tiefer Kick und Sweep. Zusätzlich eine charaktertypische Sprungvariante mit sichtbarem Abheben, überzeugender Flugpose und Landung auf dem Bodenanker. Jede Variation ist an Statur/Outfit des jeweiligen Fighters angepasst und bleibt bei gleicher Aktionsstufe rein visuell. Eine gemeinsame Animationsmechanik darf als Basis dienen, jedoch keine einheitliche statische Pose für acht verschiedene Figuren erzwingen.
- Kontakt entsteht dort, wo die gezeichnete Faust bzw. der Fuß tatsächlich ausgefahren ist. Kopf-/Oberkörper-/Unterkörper-Reaktion des Gegners wird passend zum visualisierten Kontakt ausgelöst und hat nachvollziehbare zeitliche Zuordnung im Impact-Frame. Knockback existiert nur als sichtbar animierte Trefferreaktion mit Pose/gesetzt wirkender Landung, niemals als künstliches Pendeln des Ganzkörpersprites. Eine Positionserholung ist durch die Figur sichtbar motiviert, nicht durch einen unvermittelten Reset oder ein Tween des gesamten Körpers. Die gewertete HP-Änderung bleibt genau eine.
- Bei Sprungangriffen: sichtbare Vorbereitung/Abheben, klarer bogenförmiger Luftabschnitt, dazu passende gegnerische Trefferreaktion, Rückkehr zur Bodenlinie und sichtbare Landung. Nicht ein unbewegtes Bild vertikal oder horizontal verschieben und dabei größer/kleiner skalieren.
- Referenz für das Vokabular klassischer Arcade-Moves: das zeitgenössische [Mortal Kombat II Midway-Handbuch, Oktober 1993, S. 12](https://www.arcade-museum.com/manuals-videogames/M/MortalKombat2.pdf#page=12) dokumentiert hohe/tiefe Schläge und Tritte, Block sowie Richtungsbewegungen, Sprung und Ducken. Es dient ausschließlich als historische Orientierung für sichtbare Unterscheidbarkeit und Arcade-Choreografie. Die verlinkten [YouTube-](https://www.youtube.com/watch?v=UbJLQT8HcqQ) und [Dailymotion-Gameplay-Beispiele](https://www.dailymotion.com/video/x8pbcjv) existieren als zusätzliche Referenz, eine Bild-für-Bild-Wiedergabe war in der verfügbaren Browserumgebung nicht möglich. Kein überprüfter Frame-Vergleich wird behauptet. Keine Kopie von Originalanimationen, Charakterposen, Grafiken, Audio oder Musik; keine realen Kampfanleitungen.

#### B. Originäre mehrstufige Finisher – klar vom normalen Special unterscheidbar

Finisher sind ein erzählerisches Highlight mit eigener, je Fighter klar unterscheidbarer Sequenz, nicht nur ein verstärkter Special mit mehr Partikeln. Die kosmetische Finisher-Auslösung aus 0.7 bleibt unverändert: optional nach einem KO mit Restdart, sonst automatisch, höchstens einmal. Bereits feststehender KO-Ausgang wird nicht verändert. Siegerpose folgt der abgeschlossenen Sequenz. Non-Graphic/Stilisierung, kurze cineastische Dramaturgie und stabile HUD-Lesbarkeit; Bewegungen zeigen das Fantasieelement und eine erschöpfte Niederlage, keine expliziten Verletzungen oder Gore.

- **Inferno:** Charakter bewegt sich sichtbar in ein eigenes Beschwörungsritual; eine flammende Phönix-Silhouette entsteht, Flügel schließen sich zu einem Feuerring, daraus entwickelt sich eine aufsteigende Feuerfontäne/Feuersäule. Gegner bleibt als dazed/erschöpfter Fighter erkennbar, bricht danach stilisiert zusammen. Elemente klingen ab, charaktertypische Siegerhaltung. Ein eigener dramaturgischer Ablauf, nicht nur ein großer Feuerball oder der normale Feuerwirbel in anderer Größe.
- **Tidal:** Charaktertypische Beschwörung einer aus Wasser geformten, seeschlangenartigen Welle, die einen großen Strudel bildet; anschließend aus demselben Element ein kurzer Geysir, der sich auflöst. Gegner verliert sichtbar die Haltung und fällt stilisiert. Wassereffekt zieht sich zurück, Tidal beendet in eigener Siegerpose. Kein bloßer stärkerer gewöhnlicher Wasserstoß.
- Die übrigen sechs Fighter erhalten später originäre mehrstufige Sequenzen nach demselben Anspruch: Vorbereitung, einzigartiger Element-Höhepunkt, klare non-graphic Niederlage und eigene Auflösung/Siegerpose; keine identische Choreografie mit lediglich anderer Farbe.

**Abnahme Wave B (bei späterer Freigabe):** Bewegungsdemo Inferno/Tidal zeigt beide in naher, geerdeter Ausgangsposition; erkennbare Varianten Punch (hoch/Körper), Uppercut, Kick (hoch/tief), Sweep und Sprung mit Landung; jeweils synchron passende Gegenseitenreaktionen statt Pendeln. Normale Special-Sequenz und originärer mehrstufiger Finisher sind nebeneinander klar voneinander unterscheidbar. Keine generische Objektverschiebung als Ersatz für Figurenbewegung. Diese Kriterien sind Konzeptprüfpunkte, noch keine ausgeführten Tests; die separate Visualisierung dient Thomas zur Designabnahme.
### 0.9 Verbindliche Präzisierung: individuelle Siegergesten und beobachtete Arcade-Bildregie (29.12.2026, 14:30 CET)

Thomas hat acht weitere GIF-Referenzen übermittelt und wünscht individuelle animierte Siegergesten. Dieser Abschnitt ergänzt 0.6–0.8. Die dort vereinbarten echten, geerdeten Kampfbewegungen ohne künstliches Gleiten, das mehrstufige Finale sowie der sichere kosmetische Finishing Dart bleiben unverändert.

#### A. Ausgewertete Referenzen – nur Bewegungs- und Dramaturgie-Merkmale

Die acht von Thomas bereitgestellten GIFs wurden anhand zeitlicher Kontaktbögen analysiert. Nummern entsprechen seiner Reihenfolge (1–8). Nicht jedes GIF ist als unveränderte MKII-Originalszene verifiziert: einzelne können Fan-Montagen oder Aufnahmen anderer Spielversionen sein. Verwendet werden ausschließlich diese beobachteten, allgemeinen Inszenierungsprinzipien, keine kopierten Figuren, Einzelbilder, Animationen, Originalmusik oder Sprachsamples.

| GIF | Beobachtung | Konsequenz für das eigene Spiel |
| --- | --- | --- |
| 6 | 9 Frames / ca. 0,73 s: wechselnde Oberkörper-/Armhaltungen, Füße bleiben geerdet | Lebendiger echter Idle-Zyklus durch eigenständige Posen, keine horizontale Pendelbewegung. |
| 2 | 30 Frames / ca. 2,1 s: gestaffelte ROUND-/FIGHT-Inszenierung | Kurze, klare, zeitlich gestaffelte eigene Rundenansage mit bereits lesbarem HUD und sichtbaren Startposen. |
| 1, 3, 5, 7 | Separat erkennbare Phase des benommenen Gegners, Vorbereitung, entscheidender visueller Höhepunkt, Nachwirkung und Siegergeste | Originäre mehrteilige Finisher mit sauberer Auflösung; nur die allgemeine Dramaturgie übernehmen. Siegergeste bewusst nicht mit der normalen Kampfhaltung oder dem Höhepunkt vermischen. |
| 4 | 11 Frames / ca. 0,88 s: Arme heben sich, Energiewirkung begleitet die Figur | Ein Sieg besteht aus sichtbar animiertem Übergang in eine prägnante Siegerpose statt einem statischen Badge oder bloßen Effekt-Layer. |
| 8 | Montage, 10 Frames / ca. 1 s: mehrere unterscheidbare figurenbezogene Posen | Acht eigenständige Siegergesten an Element, Silhouette und charakteristische Haltung anpassen. |

#### B. Originäre Siegergesten aller acht Fighter

Je Figur zwei bis drei sichtbar gezeichnete, sinnvoll verbundene Phasen: Aufrichten/Sammeln, individuelle Triumphgeste mit ggf. begleitendem Element-Effekt, abschließende kurze stabile Siegerhaltung (ca. 1,5–2 s Hold). Kein künstliches horizontales Gleiten, keine Ganzkörper-Skalierung und keine generischen Wiederholungen derselben Pose mit ausgetauschter Farbe. Ein natürlicher Ground-Anker gilt weiterhin; Wraith darf ihrem bestehenden Konzept entsprechend tatsächlich schweben.

| Fighter | Eigenständige Siegergeste |
| --- | --- |
| Inferno | Er richtet sich aus eigener Kampfbewegung auf, hebt eine geballte Faust; Flammenflügel öffnen sich als charakteristisches Triumph-Echo, danach glimmende Funken und stabile Siegerpose. |
| Tidal | Ruhiges Aufrichten und souveräner Gruß mit geöffneten Handflächen; ein kontrollierter Wasserring bildet sich um ihn und fließt aus, abschließende ruhige Haltung. |
| Quake | Breiter geerdeter Stand, sichtbarer Faust-zur-Brust-Triumph, kurzer Staubimpuls aus dem Element Erde; Haltung bleibt kraftvoll und ruhig. |
| Volt | Arme heben sich nacheinander in einen eigenen Triumph, kurze Blitzenergie entlang seiner eigenen Silhouette; anschließend ruhiger, klarer Stand mit verebbenden Funken. |
| Tempest | Elegante animierte Fächer-Flourish, kontrolliertes Windband begleitet eine kleine Verbeugung; anschließend offene, souveräne Endpose. |
| Monolith | Monumentales Aufrichten mit vier deutlich voneinander animierten erhobenen Armen, kleine Felsstücke setzen sich ab; stabiler schwerer Triumph ohne Gleitbewegung. |
| Thorn | Lebendiger Rankenarm entfaltet eine eigene Blüte, zweite Hand vollführt eine kontrollierte Triumphgeste; Blätter klingen ab, charaktertypische Endhaltung. |
| Wraith | Ruhige eigene Schwebebewegung, gespenstischer Bogen um ihre Silhouette, kontrollierte gelassene Geste; danach komponierte Endpose mit kurzer verblassender Aura. |

Die Geste beginnt **erst nach dem abgeschlossenen einmaligen Finisher** (automatisch oder kosmetischer Finishing Dart), nicht während des wartenden FINISH HIM/HER-Zustands. Sie besitzt keine Punkte-, HP-, Combo-, Bot- oder Gewinnerlogik und erfordert keinen Wurf/Klick. Sie darf sichere Board-Erkennung oder Takeout nicht blockieren. HUD, Gewinneranzeige, entnommene Darts und Serienstand bleiben lesbar; nach sicherem Takeout und logisch abgeschlossenem Finale automatische Fortsetzung in die nächste Runde beziehungsweise das Matchende. Reduced Motion zeigt die eindeutig unterscheidbare statische Endpose mit dezenter Wirkung anstelle ausgeprägter Bewegung.

**Abnahme bei späterer Freigabe:** Wave B zeigt Inferno und Tidal mit vollständiger jeweils eigenständiger animierter Siegergeste einschließlich stabiler Endhaltung nach ihrem mehrstufigen Finisher. Wave C erweitert das auf alle acht und prüft die visuelle Unterscheidbarkeit, sichere HUD-Überlagerung, automatische Übergänge und unveränderte Punkte-/HP-Wirkung. Keine neue Implementierungsfreigabe, keine ausgeführten Code-, Asset- oder Tests durch diesen Konzeptnachtrag.
### 0.10 Verbindliche Präzisierung: glaubwürdige Kampfdistanz, echter Anlauf und Fernangriffe (29.12.2026)

Thomas hat entschieden, dass die beiden Fighter anfangs in glaubwürdiger Distanz zueinander stehen und der aktive Nahkämpfer diese Distanz mit echter, individueller Schrittanimation überbrückt. **Diese Entscheidung ersetzt ausdrücklich die feste enge Ausgangsdistanz aus 0.8**; das Verbot künstlichen Hin- und Hergleitens und des bloßen Skalierungspulses bleibt dagegen verbindlich. Alle Scoring-/Automatik-/Combo-/KO-/Finishing-Dart-/Takeout-Regeln und die Siegergesten aus 0.7–0.9 sind unverändert.

#### A. Distanz und räumliche Regie

- Zwei gut unterscheidbare, stabile Ausgangspositionen auf der gemeinsamen Bodenlinie, mit einem visuell plausiblen Abstand zwischen den Figuren. Idle mit individuellen lebendigen Haltungsvarianten, verankertem Bodenkontakt, ohne künstliche Pendeltranslation. Distanz responsiv aus der sichtbaren Spielfläche ableiten, Silhouetten und HUD nicht überdecken. Kein unnötiger Lauf und keine wiederholte Annäherung ohne vom Dart ausgelösten Move.
- **Nahkampf**: Ausschließlich der aktive angreifende Fighter nähert sich sichtbar durch einen passenden, individuellen Schrittzyklus (Fußheben, Fußsetzen, Körpergewicht verlagern, anschließend weitere Schritte) oder einen bewusst gestalteten Sprungangriff mit Abheben, Flugpose und Landung. Bewegung der Figur und zurückgelegte Bildschirmdistanz müssen zum sichtbaren Schrittrhythmus passen; fest gesetzte Füße gleiten nicht über den Boden. Gegner bleibt bis zum tatsächlichen Impact an seiner Ausgangsposition verankert. Kein spiegelbildliches Schieben beider Sprites und kein gemeinsames Zentrieren.
- Nach dem animierten Kontakt folgt die passende, zeitgenaue gegnerische Trefferreaktion, ggf. animierter Rückstoß. Der aktive Fighter löst sich dann mit einer nachvollziehbaren Rückschritt-/Rückzugsbewegung und eigenem Fußkontakt wieder aus der Nahdistanz, kehrt in seine Ausgangsposition und individuelle Deckung zurück. Gegner bleibt stabil bzw. findet aus seiner tatsächlichen Trefferreaktion nachvollziehbar wieder in seine Ausgangshaltung; kein dekoratives, synchrones Zurückgleiten. Variationen für Punch/Kick/Uppercut/Sweep und Jump-Kick aus 0.8 bleiben erhalten.
- **Fern-/Elementangriff**: Der Angreifer behält seine Ausgangsposition. Ein klar erkennbarer eigener Aushol-/Beschwörungs-/Abwurfgestus setzt einen originären Elementeffekt (z. B. Infernos Feuerball) von der tatsächlich gezeichneten Hand frei. Der Effekt durchquert sichtbar die Strecke vom Ursprung zum passenden Zielbereich des Gegners, mit Startpunkt, lesbarer Flugphase und Impact. Gegner bleibt bis zum Eintreffen unverändert; Körperreaktion und Trefferwirkung werden genau zum animierten Einschlag gezeigt, nicht beim Start der Bewegung. Effekte folgen der individuellen Figur, Elementwahl und Aktion, nicht einer generischen unsynchronen Overlay-Explosion. Kein tatsächlicher Treffer durch reine Animation.
- Je Move ist der räumliche Ablauf eine eigene visuelle Sequenz: Nahkampf = Anlauf/Schrittzyklus → animierter Kontakt → Recoil → Rückschritt/Idle; Fernkampf = Ausholpose am Platz → sichtbarer Projektil-/Effektflug → zeitgenauer Einschlag/Reaktion → Rückkehr zur Ausgangshaltung. Der Domain-Reducer verarbeitet jede validierte Dartwertung weiterhin sofort und genau einmal. Darstellung von HP/Impact nachvollziehbar an dasselbe autoritative Event binden, keine erneute oder verzögerte Wertung durch den Renderzeitpunkt. Schnelle reale Wurfereignisse nicht verlieren; automatische Abläufe, KO und Finisher bleiben unabhängig von der Animationsdauer sicher.

#### B. Zusätzliche Referenzen und Sound

Thomas hat elf weitere Tenor-GIF-/WebP-Referenzen sowie zwei YouTube-Links für Schrittzyklus, Distanz, Impact und Klang geliefert. Sie dienen nur als Referenz für allgemeine Animations-/Soundprinzipien, nicht als distributierbare Assets; es wird weder eine vollständige Einzelbildanalyse aller neuen Referenzen noch eine erfolgreiche direkte Wiedergabe/Audioanalyse der Videos behauptet. Keine geschützten Figuren, Grafiken, Animationen, Tonaufnahmen, charakteristischen Sprachsamples oder Musik übernehmen. Musik und Soundeffekte bleiben vollständig originär.

Für die eigene Inszenierung kurze, klare, zur sichtbaren Pose bzw. tatsächlichen Animation synchronisierte originäre Geräusche: Lauf-/Step-Foley dezent zur Fußsetzung, dynamischer Whoosh bei Aushol- oder Sprungphase, eigenes Impact-Foley exakt beim animierten Kontakt, bei Fernattacke separates Start-/Flug-/Impact-Feedback, passende ruhigere Rückkehrbewegung. Individuelle elementare Klangfarbe und spektakuläres Finisher-/Siegerfeedback; Spielmusik leiser, kontinuierlich passend zum Geschehen. Keine behauptete Analyse geschützter Video-Tonspuren.

**Abnahme bei späterer Freigabe:** Wave-B-Visualisierung zeigt Inferno/Tidal mit anfänglicher plausibler Distanz, mindestens je einen erkennbaren Schritt-Nahkampfangriff und Sprungangriff, echte Fußkontakte beim Annähern/Rückweg, geerdeten Verteidiger bis Impact, synchronisierter Trefferreaktion und Rückkehr in die Ausgangshaltung. Ein originärer Fernangriff zeigt gestengesteuerte Freisetzung an der Hand, sichtbare Flugstrecke und Reaktion erst beim Eintreffen; kein Anlaufen des Fernangreifers. Finisher bleiben eigenständige mehrstufige Choreografien, Siegergesten klar und HUD lesbar. Keine zusätzliche Spielmechanik und keine Pflichtinteraktion. Diese Planrevision löst keine Implementierungs-, Test-, Asset- oder Release-Arbeit aus.
### 0.11 Konzeptverfeinerung: Arcade-Antritt/Dash und charakterbezogene Finisher (29.12.2026)

Thomas bewertete die Bewegungsdemo V4 als „schon besser“ und wünscht für Nahbewegungen eine Mischung aus kleinen Schritten und Gleiten sowie spektakulärere, character- bzw. angriffsspezifische, arcade-stilisierte Finisher (z. B. Skelett-Effekt). **Dies ist die nächste Designrichtung.** Die konkrete Demo V5 und die nachfolgenden visuellen Ideen sind Vorschläge, noch nicht von Thomas abgenommen. Keine Änderung des Spielcodes, der HP-/Wurf-/Combo-Regeln oder der erlaubten Finisher-Auslösung.

#### A. Bewegungsprinzip V5 – kurzer Antritt und motivierter Arcade-Dash

- Die bestehende plausible Startdistanz aus 0.10 bleibt erhalten. Der aktive Nahkämpfer allein macht eine kurze individuell animierte Schrittfolge mit erkennbarem Fußkontakt, nimmt Schwung auf und überbrückt den Rest der Distanz in einem kurzen, bewusst stilisierten beschleunigten Dash. Er bremst sichtbar in einer Kontaktpose ab, die gewählte Angriffsaktion trifft am gezeichneten Kontaktpunkt. Die Bewegung kann abhängig von Figur und Move aus mehreren kleinen Schritten und einer kurzen gleitenden Beschleunigung bestehen; Realismus ist nicht Selbstzweck, die Bewegung soll schnell und nach Arcade aussehen.
- Das unterscheidet den Dash ausdrücklich vom zuvor ausgeschlossenen Pendeln: keine willkürliche Ganzkörpertranslation ohne sichtbaren Antritt/Abbremsen, kein gleichzeitiges spiegelbildliches Schieben des Gegners, kein Scale-Pulsing. Der Verteidiger bleibt verankert bis zur tatsächlichen animierten Trefferreaktion. Danach natürliche kurze Rückzugssequenz mit derselben Kombination animierter Schritte/Dash, passend zum individuellen Fighter. Sprung und Fernangriffe folgen weiterhin 0.10.
- Variationen in Haltung, Beschleunigung, Dauer und charaktertypischer Bewegungswirkung sind ausschließlich visuell. Ein Treffer löst genau das autoritative Domain-Ereignis aus. Keine zusätzlichen HP/Punkte, kein eigener Timer, keine zusätzliche Eingabe.

#### B. V5-Finisher-Vorschläge – spektakuläre stilisierte Fantasie statt austauschbarer Partikel

Die mehrstufigen Finisher aus 0.7/0.8 werden für Arcade-Drama weiterentwickelt. Das Finale soll an Element und konkretem Angriff erkennbar sein. Dramatisches Vorbereiten, eigenständiger visueller Höhepunkt und bewusst überzeichnete, nicht-realistische Nachwirkung; keine fotorealistischen Verletzungen oder kopierten Spieleffekte.

- **Inferno:** Originäre Feuerphönix-Sequenz: Beschwörung, Flügel schließen sich, Flammenring steigt auf, kurze stilisierte schaurige Skelett-Silhouette als klarer Fantasieeffekt (keine anatomische Verletzungsdarstellung); grafisch vereinfachte Knochen-/Aschepartikel fallen und verglimmen, danach Infernos eigene Siegergeste.
- **Tidal:** Vorschlag als zusätzliche Wasser-Element-Variante „Frostbrecher“: ein dramatischer Wasser-/Frosteffekt umgibt den Gegner, eine vereiste figürliche Statue entsteht und zerfällt stilisiert in transparente Eissplitter. Keine realistische Zerlegung; Eiskristalle statt körperlicher Details. Das ist eine weitere individuelle Finisher-Idee, nicht automatisch ein Ersatz für die zuvor geplante Meeresschlangen-/Strudelfassung. Welche Variante(n) final verwendet werden, entscheidet Thomas nach der Demo.
- Weitere Fighter erhalten in Wave C vergleichbar eigene, originäre stilisierte Finale mit eindeutigem Elementcharakter, jeweils gefolgt von individueller Siegergeste aus 0.9. Alle sind rein kosmetisch und verändern weder Gewinner noch HP, Punktestand, Zähler oder die bestehende sichere Takeout-Automatik. Kein zusätzlicher verpflichtender Input; optionale Finisher-Gelegenheit aus 0.7 bleibt bestehen.

V5 soll die kurze Schritt-/Dash-Sequenz und beide spektakulären Finisher-Ideen visuell vorführen; die Freigabe der Ausgestaltung steht aus. Keine geschützten Assets, Figurenanimationen, Musik oder Videospiel-Originaltöne übernehmen. Keine Implementierung der neu beschriebenen Animationen oder Spielregeln im Zuge dieser Dokumentation.
### 0.12 Verbindliche Audiorichtung: eigene Musik für jede der fünf Arenen (29.12.2026)

Thomas möchte für jede Arena einen eigenen, originalen Arcade-Soundtrack. Das konkretisiert den allgemeinen Loop-Ansatz aus 0.4 und Abschnitt 7. Fünf eigenständig komponierte Hörentwürfe wurden tatsächlich gerendert, jeweils als Stereo-OGG, 16 Takte im 4/4-Takt mit nahtarmem Schleifenübergang. Die Klangentwürfe stehen **noch zur ausdrücklichen Hörabnahme durch Thomas**; kein finaler Musikstil, keine Integration und keine Veröffentlichung durch diese Planrevision.

| Arena | Entwurf | Tempo | Loop-Dauer ca. |
| --- | --- | ---: | ---: |
| Gießerei / Foundry | Iron Pulse | 144 BPM | 26,67 s |
| Stürmischer Tempel / Storm Temple | Thunder Rite | 132 BPM | 29,09 s |
| Verfallene Katakomben / Catacombs | Hollow Vault | 116 BPM | 33,10 s |
| Mondbeschienener Hafen / Moonlit Harbor | Night Tide | 126 BPM | 30,48 s |
| Überwucherter Innenhof / Overgrown Courtyard | Wild Grove | 138 BPM | 27,83 s |

**Spiel- und Audioregietreue:** Die Arena bestimmt den eigenen Loop; Musik läuft im Match kontinuierlich in Schleife bis zum Rundenende, unabhängig von Dart-Treffern und Animationen, und ist bewusst leiser als die SFX und die eigene Ansagerstimme. Ansagen und Finisher erhalten kurzes Ducking des Musikpegels (Audioabsenkung, kein unbeabsichtigtes Stoppen der Schleife), anschließend sauberer Fade-back. Erst bei neuem Arena-/Rundenstart erfolgt ein bewusst gesteuerter kurzer Übergang zum passenden Track; nie unkontrolliert mehrere Musikinstanzen parallel. Bei Pause/Route verlassen/Runden- oder Matchende lifecycle-gerecht beenden, keine verwaisten Loops. Musik und SFX separat konfigurierbar, Ansager getrennt regulierbar, bereits bestätigte Reduced-Motion- und Gameplay-Regeln bleiben unverändert.

**Provenienz und Pflichtabnahme vor Einbau:** Originale eigenständige Kompositionen, keine Wiederherstellung geschützter Melodien, Hooks, Fremdaufnahmen oder übernommener Videospielmusik. Renderworkflow mit TimGM6mb-Soundfont (analog bisheriges Projekt). Herkunft, Lizenzbedingungen, benötigte Copyright-/Lizenzhinweise und gegebenenfalls vollständiges zugehöriges Source-Archiv für die tatsächlich eingesetzten Bestandteile sind vor Integration und jeder späteren Veröffentlichung zu prüfen, zu dokumentieren und beizulegen; die Lizenz-/Source-Prüfung ist derzeit ausdrücklich offen. Entwürfe anhören, Lautheitsabstände und kontinuierlichen Loop über mehrere Wiederholungen prüfen, keine abgeschnittenen Audiospuren, keine hörbaren Klicks oder Pausen am Schleifenübergang, kein Clipping, richtige Zuordnung je Arena. Vor Einbau Hörabnahme durch Thomas, vor Release zusätzlich reguläre technische/License-/CI-Abnahme. Kein Spielcode wurde durch diesen Planabschnitt geändert.
## 1. Ziel und Erfolgskriterien

Ein eigenständiges, offline spielbares, optisch hochwertiges Arcade-Duell im frühen 90er-Jahre-Look. Retro Combat soll wie ein echtes Zwei-Spieler-Fighting-Game wirken, bei dem das Dartboard die Eingabe ist und die Figuren das Ergebnis eines eindeutigen Regelzustands unterhaltsam darstellen. Zwei Menschen, Mensch gegen Bot oder eine separat gewählte Bot-/Simulations-Demo; ein lokales Board mit alternierender Aufnahme. Keine native Cloud-Partie, kein Eingriff in native Retro-Combat-Spiellogik, kein Kopieren geschützter Originalgrafik oder Musik.

**Vollständiges Ziel:** 8 originäre Kämpfer, alle drei Schwierigkeitsgrade, Einzelrunde und Best-of-3/5/7/9, abwechslungsreiche Arenen, 11 Bot-Stufen, Treffer-/Heilungs-/Combo-/KO-Animationen und Originalsound, zuverlässige Board-Anbindung, Korrektur/Rematch, deutsche Erklärung, README und Demo. Bedienung und Wartbarkeit mindestens auf dem Niveau von Cannon Clash und Vault Cracker. Nicht einfach eine HTML-Punktetabelle mit zwei Avataren.

**Nicht im Umfang:** Online-Multiplayer, Matchmaking, Bezahldienste, echte Käufe, Training eines proprietären Bot-Modells, identische Kopie der offiziellen Assets oder ihrer Implementierung, reale Kampf- oder Waffenmechanik. Es handelt sich ausschließlich um stilisierte fiktive Animationen des Dartspiels.

## 2. Belege: Originalregeln und offene Details

Primärvorlage im Repository: [Retro Combat – Nachbau-Doku](retro-combat.md), erfasst aus dem offiziellen Detaildialog/API am 26.12.2026, Version 0.1.0; keine vollständige native Partie verifiziert. Screenshots unter ../screenshots/retro-combat/ nur als Design-/Regelreferenz, nicht als distributierbare Spielassets. [Party-Spiele](../README.md).

### Gesichert

| Merkmal | Dokumentierter Spielstandard |
| --- | --- |
| Teilnehmer | Genau zwei, je drei Darts per Aufnahme |
| Spielbeginn | Je 100 Prozent Gesundheit, Kämpfer wählen |
| Elemente | Wasser, Erde, Blitz, Luft, Stein, Feuer, Holz, Geist |
| Easy | Je drei Angriffs- und Erholungszahlen; zwei benachbarte Zahlen für ein breites Ziel |
| Medium | Je zwei Angriffs- und Erholungszahlen |
| Hard | Je eine Angriffs- und Erholungszahl; Double/Triple für stärkere Aktionen |
| Angriff | Treffer ergibt Schlag/Tritt, zweiter konsekutiver Angriff in derselben Aufnahme Elementangriff, dritter Spezialaktion auf Easy/Medium |
| Heilung | Treffer einer Erholungszahl gewinnt Gesundheit zurück; maximal 100 Prozent |
| Runden | 1 oder Best-of-3/5/7/9; Arena pro Runde wechseln |
| Ende | 0 Prozent Gesundheit beendet Runde mit individuellem Finisher; Mehrheit gewinnt Match |
| Bedienung | Takeout, Board-Steuerung, letzter Dart korrigieren, Reload, Rematch mit denselben Spielern |

### Nicht belegt – als eigene Regelvorschläge, nicht als Original behaupten

Konkrete Schadens- und Heilungswerte; exakt welcher Ring auf Easy/Medium zählt; Sonderbedingungen/Regeln für Hard bei aufeinanderfolgenden Treffern; Zielgenerator und Überlappungen; Bull/Miss-Zuordnung; Starterwechsel je Runde; Zeitlimit, Draw und Ablauf nach einem KO während einer Aufnahme. Diese Punkte vor Phase A als explizite, testbare Entscheidungen festschreiben. Keine unbekannten offiziellen Regeln erfinden oder unbemerkt nachträglich verändern.

## 3. Empfohlenes eigenes Regelmodell (erste Balancing-Fassung)

- Health integer 0–100; jede Aufnahme besitzt feste, getrennte Attack-/Recovery-Zielmengen, Ziele werden erst bei bestätigtem Aufnahmewechsel neu erzeugt. Seed für reproduzierbare Tests, keine nachträgliche Zielverschiebung. Easy: pro Kategorie drei distinct Zahlen mit mindestens einem benachbarten Paar im echten Dartboard-Zahlenkreis. Attack und Recovery disjunkt; Medium jeweils zwei und Hard jeweils eine. Bull, Miss oder andere Zahlen verbrauchen einen Dart und brechen beide Folgen ab. Angriff und Erholung dürfen nicht gleichzeitig gelten.
- Easy/Medium: erster, zweiter, dritter konsekutiver Treffer derselben Kategorie ergibt Normal-, Element- und Spezialstufe; Wechsel der Kategorie oder Miss setzt die andere Folge zurück. Jeder Dart ist gültig unabhängig von seinem numerischen Score; S20, D20 und T20 teilen Zielzahl 20, der Ring bleibt als Information verfügbar.
- Hard-Vorschlag, vor Umsetzung abnehmen: Single = Normalaktion, Double = Elementaktion, Triple = Spezialaktion auf korrekter Zielzahl; keine Aufwertung durch drei bloße Singles. Keine Multiplikation mit dem Punktewert. Visualisierung muss die Hard-Regel vor Spielbeginn klar erklären.
- **Startwerte zur Simulation**, in einer zentralen Balance-Konfiguration: Angriff 7/12/20 HP; Erholung 4/7/11 HP (siehe Originalbeobachtung und Abnahmevorschlag in Abschnitt 12). Bei Hard dieselben drei Wirkungsstufen mit Ring-Auswahl. Alle acht Charaktere zunächst gleiche Werte und Hitbox-Logik (kosmetische Elemente, kein Pay-to-win/Rubberbanding). Werte sind Vorschläge, keine belegten offiziellen Werte; Kalibrierung anhand definierter gewünschter Rundenlänge und tatsächlicher Zieltreffer.
- 3 Darts je Aufnahme, physische Extras nach KO werden bis zum bestätigten Abziehen nicht dem nächsten Spieler zugeordnet. KO sofort als terminales Rundenereignis, Finisher einmalig, Rundenergebnis fixieren. Erst bestätigtes leeres Board erlaubt den nächsten Rundenstart. Bei Best-of-N genügt floor(N/2)+1 Siege; kein unnötiger Finalkampf nach erreichter Mehrheit. Abwechselnder Starter, Rematch übernimmt Teilnehmer/Fighter/Modus, erzeugt neue Serie; Reset und Rematch explizit bestätigt. Kein künstliches Zeitlimit als behauptete Originalregel.
- Undo/Letzten Dart korrigieren: deterministischen State/Event-Verlauf vor dem Dart wiederherstellen, Effekte und Bot-Timer abbrechen. Im physischen Modus nur nach dokumentiertem sicherem Synchronisationsschritt freigeben; wenn das Board widersprüchlich ist, pausieren statt doppelt zu zählen. Korrektur darf keinen Rundensieg zweimal zählen.
- Fairness: dokumentierte Grenzfälle (Heilung bei 100%, Überheilung, gleiches Feld wiederholt, Fehleingaben, KO Dart 1/2/3, Zielewechsel, Reload und Abort). Nicht aus Animation oder einem Timeout ableiten, dass eine Aufnahme beendet ist.

**Erste Balancing-Abnahme:** deterministische Simulation aller 11 Levels und 3 Schwierigkeiten mit mehreren Seeds. Bericht zu Median/90%-Quantil der Darts und Aufnahmen pro Runde, Sieganteil bei spiegelgleichen Bots, Combo-/Erholungs-/KO-Häufigkeiten, Dauer bei realistischer Bot-Geschwindigkeit, Ausreißer ohne Fortschritt. Gewünschter Startkorridor: auch Anfänger erreichen Fortschritt; keine Vielzahl aussichtsloser Runden; stärkere Bots im Mittel klar stärker, nicht garantiert. Konkrete Zielwerte nach Simulation/Playtest bestätigen.

## 4. Wiederverwendbare bisherige xConfig-Spielstandards

Die folgenden Standards sind aus veröffentlichten Cannon-Clash-/Vault-Cracker-Implementierungen und ihren Tests abgeleitet, nicht neu zu erfinden.

| Standard | Umsetzung / Referenz | Konsequenz für Retro Combat |
| --- | --- | --- |
| Separate lokale Kachel | Cannon Clash und Vault Cracker, je eigene 16:9 Grafik mit LOKAL-Badge; native Karte bleibt erhalten | Eigener Feature-Key retro-combat, default aus; kein Hijacking der nativen Karte, kein Plus-Umgehungsaufruf |
| Modulstruktur | src/domain/vault-cracker-rules.js, src/features/vault-cracker/{index,presentation,style,art,audio,music,tile-art,tile-replacer}.js | eigener reiner Reducer, UI nur State-Render, Controller für Eingaben, Effekt-/Soundmodule und Originalassets getrennt |
| Board-Transport | [Board-API-Vertrag](../../AUTODARTS-BOARD-API.md), src/shared/party-games/board-adapter.js | gemeinsamer anonymer, read-only GET auf private IPv4:3180/api/state; exakte IP in Tampermonkey erlauben, keine Wildcard, keine Board-Writes |
| Board-Adapter | boardEndpoint, normalizeBoardState, createBoardCursor, createBoardAdapter; Tests shared-party-board-adapter.test.js | Snapshot monoton, stabile Dart-/Visit-IDs, dedup; bekannte Segmentnamen/Ring/Miss normalisieren; unbekannte Werte nicht als 0 interpretieren |
| Live-Controller | src/features/vault-cracker/live/board-controller.js, native-route-guard.js | nur Start nach bestätigtem leeren Board; Takeout zwingend; keine Gleichzeitigkeit Demo/Bot/Mensch; bei fremder/nativer Lobby/Match-Route alles abbrechen; Fail-stop/gebundener Reconnect nur identischer Snapshot |
| Spieler | [Spielerauswahl](../../AUTODARTS-PLAYER-API.md), src/shared/party-games/player-roster.js (localPlayer, nativeLobbyCandidates, currentNativeLobbyId) | exakt 2 Plätze, je Mensch oder Bot Stufe 1–11 inkl. verständlicher Stufenbeschreibung, freie Fighter-Wahl; optional bewusst gewählte lokale native Spieler importieren, kein Auto-Import/Remote-Spieler |
| Bots | [Bot-Konzept](../../AUTODARTS-BOT-CONCEPT.md), src/shared/party-games/bot-engine.js (BOT_PROFILES, sampleBotDart, classifyBotPoint, botDelay, createBotTurnCoordinator) | 20+ bis 120+ PPR-Leistungslabels als Scoring-Kalibrierung, nicht als Trefferquote; zielbasierte echte Ring-/Nachbarfeld-Streuung mit eigenen Level-Profilen; realistisch/schnell, keine versteckten Vorteile |
| Segmentabhängige Spieleingabe | Vault nimmt Scores, Retro Combat benötigt Zahlen und Ring; Board-Rohpayload liefert segment.name, number, multiplier | prüfen, ob der gemeinsame normalisierte Eventvertrag diese Werte bereits trägt; fehlende Felder minimal abwärtskompatibel ergänzen (keine parallele Erkennungslogik, keine Ableitung aus Score allein: S18/D9/T6 sind verschiedene Darts) |
| Animation | Cannon Clash: direkte HUD-Werte, Trefferanimation erst am Ereignis; Vault: segmentbasierte Feedbacks und sichere Cancellation | Effekte aus validierten Domain-Events; Animation-Queue mit kurzer Dauer; Eingaben sofort korrekt verbuchen; Undo/Reset/Navigation killt alte Queue; Reduced Motion respektieren |
| Audio | game-lokale Persistenz, Original-SFX, separate Musik/FX-Regler; Musik erst nach ausdrücklichem Start | leise originäre Arcade-Musik, kurze deutliche SFX, sauberer Loop; auf Pause/Route/Matchende stoppen, keine gemeinsam genutzten Storage-Keys |
| UI / Marketing | feature-registry.js, feature-catalog.js, xconfig-ui/{descriptors,copy,sections}.js, Vorschau-Manifest/Sources im Repo | eigene Kachel, Einstellungsbeschreibung, Anker im README, Vorschau/Asset-Budget, kein Ändern der zwei bestehenden Spiele |
| Release | AGENTS.md, bestehende release-/update-Verträge, Dell CI (vertrauenswürdiger main; Standard-Runner Fallback) | docs-first, lokale schnelle QA, keine Veröffentlichung ohne gesonderte Freigabe; Tag/Release-Dateien/Roh-main und Updates bytegenau prüfen |

Board-Nachweislage: Cannon Clash und Vault Cracker verwenden die gemeinsame lokale Basis. Vault Cracker v3.11.0 bestand einen echten gemischten Aufnahme-/Übergabetest (Mensch, bestätigtes Abziehen, Bot, bestätigtes leeres Board); vollständiges physisches Match wurde nicht behauptet. Für Retro Combat einen eigenen segmentbasierten Hardwaretest einplanen.

## 5. Architektur und Datenvertrag

**Vorschlag für Dateistruktur** (vor Implementierung gleiche Konventionen/Exports wie aktuelle Referenz prüfen):

- src/domain/retro-combat-rules.js: pure State-Transitions, Validierung der Darts, Zielgenerierung, HP/Combo/Heilung, Runden/Best-of, Events, deterministische Korrektur.
- src/shared/party-games/retro-combat-bot.js: nur Spielstrategie, verwendet vorhandenen Sampler. Zielwahl Attack/Recovery anhand HP, gegnerischer HP, Kombination, Rest-Darts und Level; keine echte Treffer-Garantie; Recovery bei 100% nicht wählen, außer explizite Testvariante. Harte D/T-Ziele fair mit echter Streuung.
- src/features/retro-combat/index.js und live/board-controller.js: Lokaler Setup, Eingabequellen, Lifecycle, Board-Adapter, exklusiver Turn, Korrekturfallback, sicherer Stop.
- src/features/retro-combat/presentation.js, style.js, art.js, stage-art.js, tile-art.js, tile-replacer.js: Renderer/Layout, Animationen, Figuren/Arenen/SVG-/Sprite-System, 16:9 menufähige Kachel.
- src/features/retro-combat/audio.js, music.js und ggf. eigene geprüfte Assets: getrennte Engine, Lifecycle und Lizenzdokumentation.
- Tests: tests/domain/retro-combat-rules.test.js; tests/runtime/retro-combat-{live,menu,presentation,audio,bot}.test.js; ergänzende Regel-/Board-Adapter-Regressionsfälle und passende Chromium-E2E-Szenarien analog Vault. Tatsächliche Repo-Testpfade vor Anlage abgleichen.

Zustandsphasen: setup → waiting-board-empty → active-visit → waiting-takeout → round-over → next-round/series-over; paused/fault/quit. Daten: fighters[2], players[2], health[2], roundNumber, wins[2], activePlayerId, visitId, dartIndex, orderedDarts, attack/recoveryTargets, combo, stageId, rngState, pendingTakeout/terminal flags. GameEvents: HIT/MISS, ATTACK(n), RECOVER(n), COMBO(n), SPECIAL, ROUND_KO, TAKEOUT_REQUIRED/CONFIRMED, ROUND_START, MATCH_WON. Alle Eingangsereignisse über eine validierte Grenze, nicht über DOM-Animation. Aufnahmen und Events mit IDs; generation token bei Wechsel/Undo/Reset. Keine doppelte Wirkung bei Snapshot-Replay.

## 6. Bildsprache, Spielablauf und Animation

**Kreative Richtung:** zeitgenössischer 16-bit Arcade-Look mit eigenen Charakteren und glaubwürdigen Arenen, nicht generische KI-Übersicht, nicht Nachbau erkennbarer Street-Fighter-/Mortal-Kombat-Figuren. Starke Lesbarkeit vom Dartboard aus, große Gesundheitsbalken, Spielziele, aktueller Spieler. Farbidentität pro Element plus Symbole/Text (nicht nur Farbe). Hintergrund ruhig, Spielfiguren zentral; kein permanentes Dartboard, außer kleines optionales Zahlenrad zur Erklärung der Ziele, wenn erforderlich.

| Figur / Element | Entwurf (originär) | Spezialeffekt / Finisher (rein visuell) |
| --- | --- | --- |
| Wasser | aquatischer, beweglicher Kämpfer | Wellenbogen, Nebel, große Wasserfontäne |
| Erde | schwerer Boxer mit Erdfarben | Staubwelle, Bodenriss |
| Blitz | schlanker schneller Kämpfer | elektrische Impulse, kurzer Lichtbogen |
| Luft | leichter Akrobat | Wirbel, Luftschweif |
| Stein | massiger Felswächter | Partikel, Riss-/Splittereffect |
| Feuer | dynamischer orange-roter Kämpfer | Flammenbogen, glühende Partikel |
| Holz | Waldwächter, markante Silhouette | Ranken, Blätterwirbel |
| Geist | schemenhafte Figur | kontrollierte Aura, Schattenimpuls |

Alles originär, keine realistische Gewalt, kein Gore; Treffer als stilisiertes Arcade-Feedback. Nur fiktive Spielanimationen, keine Anleitung realer Kampftechniken. Gegnerische Fighter müssen unabhängig animierbar, gespiegelt und eindeutig unterscheidbar bleiben. Elemente kosmetisch gleich stark.

**Asset-System:** skalierbare SVG/Layer oder bewusst pixelige Sprite-Sheets mit einheitlichen ViewBox/Baseline/Pivot; pro Fighter mindestens idle, normal attack 1/2, recovery, element attack, special, hit/knockback, KO defeat, victory; Varianten können aus modularen Posen und Effektlayern erzeugt werden. Sprite-Atlas bzw. SVG-Layer mit transparentem Hintergrund, einheitliche Maße; keine starre Vollbildgrafik. Arena-Hintergrund/Parallax, Vordergrund, Licht getrennt. 3 Arenen für Vertical Slice, anschließend mindestens 5 visuell unterschiedliche Arenen, Stagewechsel ohne Wiederholung bis Pool ausgeschöpft. Bedrohungslose dekorative Ambient-Animationen; keine ablenkenden blinkenden Vollbildflächen.

**Event → Animation / Sound:**

| Ereignis | Feedback / Zielzeit |
| --- | --- |
| Rundenstart | kurze 0,7–1,2 s Intro, klare Zielzahlen, HUD sofort sichtbar |
| Gültiger Treffer | kurzer Schlag/Tritt, mini impact, HP-Wert lesbar, 0,2–0,45 s |
| Combo 2 | Elementanimation, eindeutiger Combo-Hinweis, 0,4–0,7 s |
| Combo 3 / Hard-T | großer individueller Spezialeffekt, kurzer Shake/Hitstop, 0,6–0,9 s |
| Recovery | sichtbare Heilungswelle, +HP, bei FULL klar neutral |
| Miss / Fremdzahl | kurzer Ausweich-/Fehlwurfimpuls, Combo-Reset verständlich |
| KO | individuell stilisierter Finisher und klare Runde gewonnen, ca. 1–2 s, kein Kamera-/Board-Blocker |
| Takeout | persistenter eindeutiger Spielerwechsel-Hinweis, keine automatische Wertung bis leer |
| Serie gewonnen | Siegespose/konfettiartige Arcade-Grafik, Scoreboard und Rematch |

Timing-Vorschläge, kein Pflicht-Blocking. Reduced Motion: nur statische Posen, Zahlen, kurze Farbakzente; kein Shake/Parallax, keine schnellen Lichtwechsel. Kein dauerhafter Overlay-Text über Zielzahlen. Schnelle reale Würfe sofort in Domain verbuchen und sequenziell/kompakt darstellen; maximal begrenzte Queue, niemals Eingabe verpassen.

**HUD/Responsive:** 16:9 Full-HD Bildschirm zuerst, 1280×720 und 1024×600 Pflicht; 390×844 als robuste sekundäre Darstellung. Top: zwei Health-Bars (Name, Fighter, Rundenwins), Mitte Szene und Timer/Status, unten aktive Attack-/Recovery-Zahlen in großem Kontrast und drei Dart-Slots, Einstellung/Reset/Exit korrekt erreichbar. Prüfungen aus ≥2–3 m Sichtabstand mit 720p. Keine horizontalen Scrollbars, keine abgeschnittenen Siegtexte, Texte nicht in Bildern fest codieren. Menu-Design: zwei sich gegenüberstehende originäre Kämpfer, Elementkontrast, deutlicher Titel RETRO COMBAT, genau ein LOKAL-Badge. Erst 3–4 unterschiedliche Kompositionen + Red Team visuell präsentieren, Thomas entscheidet vor finaler Kachel.

## 7. Audio / Medienherkunft

Kurze originäre Arcade-Foley und SFX: Schlag, Tritt, Element je Fighter, Spezial, Miss, Recovery, KO, Rundenstart, Sieg, Takeout-Hinweis. Klare Ereigniszuordnung, Lautstärkepegel ohne Clipping; Musik dauerhaft leiser als Effekte und nahtloser eigener Loop, aber keine erkennbare Musik aus bestehenden Kampfspielen. SFX auch bei deaktivierter Musik, individuell stumm/regulierbar, keine Überlagerung mehrfacher Musikinstanzen; Pause/Abort/Route/Matchende stoppen. Audiofreigabe nach Anhörbeispiel. Rechte/Provenienz je Asset, nur ausdrücklich erlaubte oder selbst erstellte Musik/Sounds; bevorzugt eigene Produktion und einfache kompatible Lizenz, separate Quelle/Notices für extern lizenzierte Samples. Vor Demo-Veröffentlichung tatsächliche decodierte Audiolänge und kontinuierliche Musikspur prüfen (Vault-Demo-Learning: Containerdauer allein beweist Audio nicht).

## 8. Umsetzung in abnahmefähigen Wellen

| Welle | Ergebnis | Abschlussnachweis | Abhängigkeit |
| --- | --- | --- | --- |
| 0 – Spezifikation | Original-/offene Regeln, eigene V1-Werte, Ziel-/Combo-/KO-/Korrekturlogik, Designbrief, Plan | Thomas entscheidet über V1-Regel- und Designrichtung; keine Umsetzung vor Freigabe | diese Datei |
| A – Domain & Bot | reiner Reducer, deterministic target generation, drei Darts, Best-of, Recovery, Korrektur und Bot-Policy; Headless-Simulation | gezielte Unit-Tests, 11×3 Balancebericht, Grenzfälle, seeded Wiederholbarkeit | Welle 0 |
| B – Vertical Slice | zwei originäre Fighter (z. B. Feuer/Wasser), eine Arena, echtes HUD, Menu/Lobby/Simulation, Angriff/Heal/Combo/KO, responsive | sichtbarer spielbarer Prototyp 1080/720/600p, ohne Board, Thomas bewertet Optik und Lesbarkeit | Welle A + frühe Designentscheidung |
| C – Content & Polish | 8 Fighter, 5 Arenen, Posen/Element-/Spezial-/Finisher-Layer, SFX/Musik, Reduced Motion, gewählte Menükachel | Asset-/Lizenzliste, visueller Zustandsvergleich aller 8, Musik/FX geprüft, Performance/Screenshots, keine externen Abhängigkeiten | Welle B, parallel zur Board-Integration nur nach klaren Schnittstellen |
| D – Board & Produktintegration | separater tatsächlicher lokaler Modus, Roaster/Import, Shared Adapter, exakte Segment-/Ringereignisse und sichere Next/Takeout/Korrektur/Rematch | Mock-Board-E2E, reale menschliche Treffer S/D/T/Miss und ein gemischter Bot-Übergabedurchlauf mit tatsächlichem Board, ohne native Match-Starts | A/B, unabhängig von zusätzlichen Content-Assets |
| E – Red Team & Abnahme | unabhängige fachliche Spieler-, Grafik/UX- und Entwicklerperspektive; Befunde priorisieren und korrigieren | reproduzierbare Befunde/Regressionen, repräsentativer Test/echtes Spiel (tatsächliche Nachweise), keine offenen blockierenden Fehler | A–D |
| F – Release & Demo | aktualisierte README, Regeln, Changelog, Menü-Vorschau, kompakte reale Gameplay-Demo, Version erst nach Freigabe | vollständige Repo-Freigabekette, immutable Tag, erfolgreiche CI, genau erwartete Release-Assets, SHA-/Raw-main-/Auto-Update-Parität und Release-Link | E und ausdrückliche Release-Freigabe |

Priorität: erst spielbare Domain und ein visuell überzeugender Slice, dann inhaltliche Breite. Keine acht Kämpfer bis das Grundsystem für zwei funktioniert. Arbeit im isolierten Feature-Worktree; aktuelle main-Änderungen nicht überschreiben. Kein Zeitversprechen aus bloßen Teststarts. Pro Welle Status: offen / in Arbeit / nachgewiesen / blockiert inkl. Datum, Commit, exakten Tests/Nachweisen, nächstem Schritt. Nur "nachgewiesen" nach funktionaler Prüfung; Hardware, Simulation und visuelle Freigabe getrennt. Bei langen Tasks zusammenhängende Arbeitspakete, sinnvolle Parallelität, sparsame Modell-/Token-Nutzung; Thomas informieren, wenn eine Welle fertig ist bzw. echter Blocker angegangen werden muss.

## 9. Prüfkatalog, Red Team und Release

Mindestens diese Fälle in automatisierten, deterministischen Tests: legaler Dart/Miss/S/D/T/Bull, gleiche Zahl mehrfach, zwei Kategorien disjunkt, Easy-Nachbarn auf tatsächlichem Dartboard-Zahlenkreis, Hard-Bonus nur bei Ring, Combo pro Aufnahme / Unterbrechung, Heilungsgrenze, Knockout nach Dart 1/2/3, überzählige physische Würfe ignoriert, korrektes Takeout, nächste Runde/Serienmehrheit, Spiegelung gleiche Fighter, Reset/Undo/Reload/Rematch, Bot-Level-Streuung/Seeds, Bot-Miss oder unerwarteter physischer Dart bei Bot, Validierungsfehler/Timeout/Reload/Navigation/Fault, kein paralleles Polling, pausierte Animation/Audio, keine doppelten Events. Separat vorhandene Cannon-/Vault-Regressionen (shared-party-board-adapter, party-game-bots, native route, Menü).

**Red-Team-Rollen und Freigabe:** Amateur (Ziel lesbar? Spielregeln ohne Erklärung? Frust/Heilung?), erfahrener Dartspieler (faire Ringe, Zielwechsel, Timing, Korrektur), Grafikdesigner (Silhouette, Farbe, lesbare Arcade-Komposition und Menükachel), Audio (Balance, Loop, eindeutiges Feedback), Entwickler/QA (Race Conditions, Event-Sicherheit, Ressourcen, Tests, Lizenzierung), tatsächlicher Board-Test durch Thomas. Keine angebliche externe Testerfahrung, wenn nur simulierter Rollenreview. Blocker: falsche Dartwertung/-Zuordnung, native Spielinterferenz, unverifizierte Audioquelle, unkontrolliertes Polling, unmöglicher KO/Endzustand, nicht lesbare Ziele, unkorrekte Release-Dateien.

Repo-AGENTS.md ist bindend: Tier 0 für diese Markdown-Datei (Diff und Pfade prüfen, keine Tests/Builds). Tier 1 gezielte Tests bei Moduländerungen, Tier 2 bei subsystemübergreifenden Änderungen; Tier 3 nur vor Release oder bei definierten Bedingungen. Vor Veröffentlichung analog v3.11.0 vollständige Release-Verträge, Lint, Agenten-/Dart-/Unit-/Runtime-Tests, Domain Coverage, Mutation (Baseline 80,17% v3.11.0), Chromium (Baseline 46/46), Sonar-Quality-Gate und neue Befunde (Ziel keine neuen offenen Findings), Release-Workflow, Asset-Prüfsummen, historischer Update-Pfad (Baseline 20/20) und Post-main CI. Keine bestehende Release-Tag-Änderung, keine manuelle dist-Änderung, keine Veröffentlichung ohne Freigabe. Dokumentation in README.md, docs/FEATURES.md, docs/party-games/README.md, Spielanleitung und CHANGELOG.md; Demo mit klickbarem Poster, tatsächlich decodiertem vollständigem Audio und klarer Angabe simuliert/real.

## 10. Entscheidungs- und Fortschrittsregister

| Entscheidung | Status | Empfehlung / nächster Nachweis |
| --- | --- | --- |
| Nächstes Spiel | entschieden | Retro Combat (Thomas, 29.12.) |
| Regelverhalten unbekannter Details | offen | eigene V1 aus Abschnitt 3 bestätigen, explizit dokumentieren |
| Stil / acht Charaktere | entschieden | 29.12.2026: Foundry-Duel Arcade-Look und Roster v5 von Thomas bestätigt; siehe Abschnitt 11 |
| Musik | offen | eigene ruhige Arcade-Musik + kurze klare SFX, Beispiel anhören |
| Hardware | offen | kein Board-Zugriff in Planung; gemischte tatsächliche Aufnahme erst in D |
| Version/Release | offen | erst nach Abnahme, kein neues Tag/Commit allein durch diese Planung |

**Erster Umsetzungsschritt nach Freigabe:** aktuellen origin/main verifizieren, Feature-Worktree auf Basis dieses Stands vorbereiten; Welle A mit präziser Regeln-/Target-Testmatrix; parallel nur reversible Gestaltungsentwürfe, wenn beauftragt. Welle B als erstes sichtbares echtes Gameplay zeigen. Keine Implementierung, kein Commit/Push und kein Release wurden durch die Erstellung dieses Plans ausgelöst.## 11. Verbindliche Designentscheidung (29.12.2026)

Thomas hat die finale Roster-Variante **Retro-Combat-MKII-Roster-v5.png** ausdrücklich bestätigt. Das Originalbild ist in der Retro-Combat-Aktivität archiviert; bei der Asset-Produktion exakt diese Variante als visuelle Referenz verwenden. Noch keine Gameplay-Implementierung, kein Commit oder Release freigegeben. Keine nachgebaute Original-Musik oder kopierten Ressourcen fremder Spiele.

| Fighter | Element | Freigegebenes Erscheinungsbild |
| --- | --- | --- |
| Tidal | Wasser | Maskierter aquatischer Martial-Arts-Kämpfer in Schuppenrüstung, blau-grau, Wasserbogen |
| Quake | Erde | Massiger menschlicher Wrestler, Lederharness, braun, Staub- und Erdimpuls |
| Volt | Blitz | Weißhaariger Donnermeister mit breitkrempigem Hut und violetten Blitzen |
| Tempest | Luft | Platinblonde Windkämpferin, Fächer, türkise und goldene Arcade-Kampfkleidung, weiße Stoffbänder |
| Monolith | Stein | Vierarmiger lebender Steinkoloss mit gemeißelten Mustern und Goldmanschetten; kein Roboter |
| Inferno | Feuer | Maskierter, schwarz-orange gerüsteter Feuerkämpfer mit Flammenkrone |
| Thorn | Holz | Waldkämpferin mit Holzhalbmaske, lebendem Dornenarm, grün-goldenem Outfit und Ranken |
| Wraith | Geist | Violette schwebende Geistermagierin, langes schwarzes Haar, geisterhafte Aura und Strapsen |

Das ausgewählte dunkle Foundry-Duel-Gameplay-HUD bleibt die Basis (zwei Lebensbalken, Runde/Serienstand, große Angriffs- und Heilungs-Zielzahlen und drei Dart-Slots). Digitisierte 90er-Arcade-Sprite-Ästhetik, kein Anime. 8 originäre Figuren, gleicher spielmechanischer Grundwert; individuelle Moves/Animationen rein kosmetisch. Finale Rostergrafik ist Konzeptreferenz, **keine Sprite-Sheet-Quelle mit eingebranntem HUD**. Separat produzierte transparente Fighter-Posen, Effektlayer, Arena/HUD, Ausrichtung/Baseline, skalierbare UI und Reduced Motion.

### Nächste Schritte
1. Welle 0: Noch offene Schadens-, Heilungs-, Ring-/Bull-, Combo- und Zielregeln verbindlich abstimmen (Abschnitt 3). Dann Welle A freigeben.
2. Welle A: reiner deterministischer Spielkern plus 11 Bot-Level; vollständige Testmatrix und Balancevergleich.
3. Welle B: spielbarer Vertical Slice mit Inferno/Tidal und Foundry-Arena; selbst testen und visueller Abnahmebildschirm, bevor weitere Figuren produziert werden.
4. Welle C/D: die restlichen sechs Figuren, fünf abwechslungsreiche Arenen, eigene Sounds/Animationen und reale Board-Integration. Unabhängige Red-Team-Prüfung, echtes Board-Spiel und vollständige CI. Release erst separat freigeben.
## 12. Welle 0 — Regelabgleich mit Original und Entscheidungsvorschlag

29.12.2026: Die in `retro-combat.md` dokumentierte Autodarts-API-Beschreibung (Version 0.1.0) und alle fünf archivierten Original-Screenshots erneut visuell geprüft. Die öffentliche Autodarts-Webseite und Benutzeranleitungen (autodarts.com, docs.autodarts.com) enthalten aktuell keine weitere belastbare Retro-Combat-Spezifikation. Kein kostenpflichtiger Zugriff umgangen, keine Originalgrafiken oder Quellcode übernommen.

**Neu belegte Original-Beobachtungen:** `../screenshots/retro-combat/3.jpg` zeigt 100%→93% HP und den eingeblendeten normalen Treffer `-7%`. `1.jpg` zeigt in derselben Runde und bei identischen Angriffszahlen 81% HP, `DOUBLE HIT!`, Elementaktion und `-12%`. Das passt exakt zu einer Folge 7+12=19 Schaden. `4.jpg` bestätigt voneinander getrennte Double-, Triple- und KO-Fighteranimationen; `5.jpg` bestätigt Easy-Zielbreite und aufeinanderfolgende Treffer. `2.jpg` zeigt eine weitere Feueraktion und 87%/81%, belegt aber weder deren konkreten Schaden noch den vollständigen Ablauf. Ein dritter Schadenstreffer und die Heilwerte sind nicht belegt; Screenshots zeigen Recovery FULL, nicht die Heilmenge. Keine allgemeine Garantie für alle Schwierigkeitsstufen oder alle Charaktere aus diesen Einzelbildern ableiten.

| Regel | Originalbeleg | Empfohlenes V1-Verhalten |
| --- | --- | --- |
| Start / Ziel | 2 Spieler, je 100% HP, 3 Darts/Aufnahme | Mensch/Bot je Slot, alle 8 Fighter gleich stark; Best-of 1/3/5/7/9, abwechselnder Starter |
| Easy | je 3 Attack/Recovery, zwei Nachbarn auf Board | in jeder Zielgruppe genau drei eindeutige Zahlen mit mindestens einem benachbarten Paar im realen Zahlenkreis; Gruppen disjunkt |
| Medium | je 2 Attack/Recovery | zwei verschiedene Attack- und Recovery-Zahlen, disjunkt |
| Hard | je 1 Attack/Recovery, nur Double/Triple stärker | Single 7/4, Double 12/7, Triple 20/11 (Schaden/Heilung); keine Aufwertung durch drei Singles nacheinander |
| Normal | Screenshot -7% | +7 Schaden pro erster zutreffender Attack-Aktion |
| Element / Double Hit | Screenshot -12% | +12 Schaden für zweiten konsekutiven Treffer in Easy/Medium |
| Special / Triple Hit | stärkere Aktion, Wert unbekannt | +20 Schaden für dritten konsekutiven Treffer; perfekte Aufnahme insgesamt 39 HP |
| Recovery | gleiche Kombos, max. 100% | +4/+7/+11 HP; bei FULL neutral, Treffer verbraucht Dart und unterbricht Attack-Folge; nicht über 100 |
| Ring auf Easy/Medium | nicht ausdrücklich beziffert | Ziel-Zahl entscheidet; Single, Double und Triple gleich behandelt; Trefferfolge statt Score/Ring-Multiplikator |
| Streak | aufeinanderfolgend in derselben Aufnahme | Wechsel Attack↔Recovery oder Fremdtreffer/Miss/Bull bricht jeweilige Folge; bei jedem Spielerwechsel zurücksetzen |
| Bull, Fehlwurf, nicht-Zielzahl | nicht spezifiziert | neutral, verbraucht Dart, setzt Streak zurück; kein Bonus oder Selbstschaden |
| Ziele | je Aufnahme | unveränderlich während Aufnahme; neu bei sicher bestätigter nächster Aufnahme, keine Attack-/Heal-Überlappung |
| KO/Takeout | 0 HP, Finisher, physische Entnahme, Serien | ab exaktem KO terminal, spätere Darts bis Takeout ignorieren; einmaliger Sieg, nächster Spieler/Runde erst mit bestätigtem leeren Board |
| Spielende | 1 oder Best-of 3/5/7/9 | Mehrheit gewinnt; kein Zeitlimit als behauptete Originalregel; Rundenlänge in Welle A analysieren, ggf. optionales Stalemate-Limit separat entscheiden |
| Korrektur | letzter Dart, Reload, Rematch | validierten letzten Zustand deterministisch rekonstruieren, keine doppelten Effekte/Siege; sichere Board-Synchronisierung |

**Abnahmevorschlag:** Schadenswerte 7/12/20, Heilwerte 4/7/11; erste zwei Werte am Original orientiert, restliche bewusst eigene Startwerte. Heilung bleibt schwächer als Angriff, damit keine endlosen Heilduelle entstehen. Welle A prüft alle Schwierigkeitsgrade und 11 Bots mit Seeds/realistischer Trefferstreuung; erst nach Test und Playtest Balancing endgültig fixieren. Bei Zustimmung Regelmatrix als V1-Startvertrag umsetzen. Kein exakter Nachbau nicht verifizierter Details behaupten.
## 13. Wave A – Headless-Nachweis (V1-Grundmodell)

29.12.2026: Die Wahl "V1 übernehmen und Spielkern bauen (empfohlen)" liegt vor. Umsetzung im isolierten Worktree `feature/retro-combat-wave-a` auf dem live verifizierten main `d5ebfc54537081076e26a283a58abde37d6db649`. Kein Commit, Push, Release, GUI- oder Hardwaretest.

- Reiner Reducer: `src/domain/retro-combat-rules.js` – zwei Slots, acht kosmetische Fighter, Best-of, Arena-Pool, deterministischer Seed, gezielte Segmente, Trefferfolgen, sichere Events mit Generation/Visit/Spieler/Quelle/Dartposition, KO, Takeout, Undo/Correct-last vor Takeout, Reset/Rematch.
- Bot-Zielstrategie: `src/shared/party-games/retro-combat-bot.js` – nutzt unverändert die gemeinsame 11-stufige Sampler-Geometrie. Treffer hängen vom echten Segment/Ring ab, nicht vom Score. Situative Recovery; auf Hard versuchen höhere Levels Triple-Ziele. Bot-Zeitsteuerung und physische Synchronisierung folgen in Wave D.
- Beleg: `node --test tests/domain/retro-combat-rules.test.js` 11/11 Tests erfolgreich, darunter 3.000 Zielgenerator-Seeds, alle Best-of-Optionen, Deduplikation, Korrektur eines KO, Rematch und sämtliche elf Bot-Stufen. Gezieltes ESLint für neue Dateien erfolgreich.
- Reproduzierbar: `node scripts/simulate-retro-combat-balance.mjs`: 100 Einzelrunden je Stufe/Schwierigkeit gleichstarker Bots (3.300 Runden insgesamt; 500-Visit-Simulationsgrenze, **keine Spielregel**). 3.299 beendet. Median der Anzahl Besuche beider Seiten:

| Bot-Level | Easy | Medium | Hard |
| --- | ---: | ---: | ---: |
| 1 | 93 | 186 | 197 |
| 2 | 41 | 70 | 67 |
| 3 | 12 | 23 | 23 |
| 4 | 8 | 11 | 15 |
| 5 | 8 | 9 | 14 |
| 6 | 7 | 8 | 13 |
| 7 | 7 | 7 | 13 |
| 8 | 7 | 7 | 7 |
| 9 | 7 | 7 | 6 |
| 10 | 7 | 7 | 5 |
| 11 | 7 | 7 | 5 |

**Balancing offen:** Sehr lange Runden insbesondere für Anfänger (Medium Level 1 einmal >500 Visits; Hard Level 1 maximal 448 beendete Visits). Ein-Runden-Spiele mit sehr genauem Gegner zeigen deutliches Startergefälle: Easy/Medium Level 10–11 gewinnt der Starter in 96–99/100 Simulationen. Die bestehenden V1-Regeln wurden deshalb nicht eigenmächtig geändert. Starterwechsel im Best-of ist implementiert, ein mathematisch neutrales Einzelduell aber nicht behauptet. Sondertreffer-Boni und gegebenenfalls spezielles Anfänger-Balancing bzw. optionaler Stalemate-Abschluss separat prüfen und ausdrücklich abnehmen. Keine echten menschlichen Spieldauern aus Bot-only-Daten ableiten.

## 14. Wave A – genehmigte Big-Hit-Erweiterung

29.12.2026, 13:27 CET: Thomas hat "Ja, direkte Big-Hit-Combos (empfohlen)" ausgewählt. Dieser Abschnitt ersetzt ausschließlich widersprechende Aussagen zum neutralen Bull, hohen Double-/Triple-Ringen und Nicht-Ziel-Treffern in der V1-Matrix. Die Grundwerte 7/12/20 (Attacke), 4/7/11 (Recovery), je drei Darts, Zielbreite, sofortiger KO und bestätigtes Takeout bleiben erhalten.

| Wurf | Wirkung |
| --- | --- |
| D18/D19/D20 auf Attack-/Recovery-Ziel | Aktionsstufe mindestens 2: 12 Schaden oder 7 Heilung; bereits erreichte Streak-Stufe 3 bleibt erhalten. |
| T18/T19/T20 auf Attack-/Recovery-Ziel | Aktionsstufe mindestens 3: 20 Schaden oder 11 Heilung. |
| D18/D19/D20 auf Fremdzahl | 1 Chip-Schaden, kein Combo-Aufbau, Streak zurücksetzen. |
| T18/T19/T20 auf Fremdzahl | 2 Chip-Schaden, kein Combo-Aufbau, Streak zurücksetzen. |
| Outer Bull / SB / S25 | +4 eigene HP, unabhängig von Ziel und Streak. |
| Bullseye / DB / D25 | 8 Gegner-Schaden und +4 eigene HP, unabhängig von Ziel und Streak. |
| Übrige nicht passende Treffer / Miss | neutral, Streak zurücksetzen, kein Bonus. |

Ein hoher Ring zählt weiterhin genau als **ein Dart** und ein echter Kettentreffer. Auf Hard wird ein Ring nicht doppelt verrechnet. Vollständige HP-Kappung auf 0–100; Recovery bei 100 HP heilt nichts. Bull und Chip brechen die Kette ab. Auch ein Bonus-KO endet die Runde sofort. Die Darts enthalten `damage`, `healing`, `bonus` (high-double / high-triple / outer-bull / bullseye beziehungsweise null) und tatsächliche Action `level`; zusätzliches Domain-Event `big-hit` erlaubt der späteren UI eine eigene Animation. Korrektur/Undo rekonstruiert den Zustand inklusive aller Bonuswirkungen und KO, ohne alte Animationen/Events erneut auszulösen. Bot-Stufen 8–11 zielen, wenn passend, bevorzugt auf hohe Triple-Ziele; der vorhandene stochastische Sampler bleibt unverändert.

### Nachweis

`node --test tests/domain/retro-combat-rules.test.js`: **15/15 erfolgreich**, inklusive aller drei hohen Zahlen in allen Schwierigkeiten, Hard-Verrechnung, Streak, Recovery-Kappung, Bull-Aliase, Chip/Bonus-KO, korrekter Korrektur und Deduplikation. Gezieltes ESLint für Domain, Bot, Tests und Simulation erfolgreich. Keine UI-/Hardwareprüfung oder Release.

Erneut derselbe 3.300-Partien-Test (100 Einzelrunden je Stufe/Schwierigkeit gleichstarker Bots, identische Seeds; Bonus-Bots sind jetzt bewusst auch bonusorientiert). Alle 3.300 Partien beendeten sich innerhalb der reinen Simulationsgrenze von 500 Visits. Median baseline -> Big-Hit:

| Level | Easy | Medium | Hard |
| --- | ---: | ---: | ---: |
| 1 | 93 -> 96 | 186 -> 181 | 197 -> 200 |
| 2 | 41 -> 41 | 70 -> 66 | 67 -> 66 |
| 3 | 12 -> 12 | 23 -> 23 | 23 -> 23 |
| 4 | 8 -> 8 | 11 -> 11 | 15 -> 15 |
| 5 | 8 -> 8 | 9 -> 9 | 14 -> 14 |
| 6 | 7 -> 7 | 8 -> 8 | 13 -> 13 |
| 7 | 7 -> 7 | 7 -> 7 | 13 -> 13 |
| 8 | 7 -> 6 | 7 -> 7 | 7 -> 7 |
| 9 | 7 -> 5 | 7 -> 7 | 6 -> 6 |
| 10 | 7 -> 5 | 7 -> 7 | 5 -> 5 |
| 11 | 7 -> 5 | 7 -> 7 | 5 -> 5 |

Starter gewinnt bei Easy L10/11 99/98 vorher und 94/96 nachher, bei Medium 96/98 vorher und 92/97 nachher (von jeweils 100). Bei Hard L10/11 unverändert 75/81 von 100. Anfänger-Level 1: P90 155/296/310 Visits (Easy/Medium/Hard), maximal 250/435/493 beendet. Bonus-Anteile der Würfe bei Easy L11 19,6%, Medium L11 13,1%, Hard L11 7,5%. Das verbessert Belohnung und bei erfahrenen Bots teilweise Tempo, behebt aber das grundlegende Anfänger- und Starterproblem nicht.

**Empfehlung zur separaten Abnahme:** Ein anfängerfreundlicher Trainingsmodus mit niedrigeren Start-HP oder optional begrenzter Rundenzahl/Visit-Limit (danach HP-Vorsprung; Gleichstand gesondert klären) ist einfacher verständlich als unsichtbare Schadenskorrekturen. Für wettbewerbsorientiert gleiche Chancen kann ein fairer alternierender Start über zwei Durchgänge bzw. eine auswählbare Best-of-Voreinstellung das Problem reduzieren; alternierender Start in Best-of existiert bereits, bei ungeradem Best-of bleibt jedoch ein möglicher erster Startervorteil. Keine dieser Regeln ist implementiert oder als Originalregel behauptet. Reales Spielverhalten bleibt gesondert zu prüfen.


## 15. Planungs-Gate vor weiterer Umsetzung (29.12.2026)

Thomas hat klargestellt: zuerst den Gesamtplan vervollständigen und abnehmen, erst dann weiter implementieren. Der vorhandene Headless-Kern aus Welle A bleibt ein Prototyp und liefert Messwerte; keine weiteren Spielregeln, Assets, UI, Sounds, Commits, Veröffentlichung oder Hardwaretests ohne die zugehörige Wellenentscheidung.

### 15.1 Balancing-Entscheidung (offen)
- Ziel: auch Einsteiger sollen regelmäßig sichtbare Aktionen erleben; typische Einzelrunde als Designziel ca. 5–12 Minuten, nicht als gemessene Spielzeit behaupten. Keine unsichtbare Bevorzugung eines Spielers oder Bots.
- Variante A (empfohlen, zuerst simulieren nach Freigabe): optionales Einsteigerprofil mit 60 statt 100 Start-HP und größerer Zielbreite; alle 8 Fighter gleich stark, normale Treffer/Big-Hit-Regeln bleiben verständlich.
- Variante B: beidseitig gleiche Zahl von Aufnahmen als Zeitgrenze, danach verbleibende HP; Gleichstand mit symmetrischer Zusatzaufnahme. Fairness einer möglichen frühen KO-Entscheidung explizit klären.
- Variante C: jeder gültige Nicht-Ziel-Treffer bewirkt kleinen Schaden, Ziele und Combos bleiben deutlich wertvoller. Risiko: Zielwahl verliert strategische Bedeutung.
- Erst nach Entscheidung je Variante identische Seeds für Bot 1–11, alle drei Schwierigkeitsgrade, Mensch/Bot simuliert, stark gegen schwach, gleiche Stufe und alternierende Starter. Median/P90 der Aufnahmen, Anteil KOs, Heil-/Angriffshäufigkeit, Starter-Siegrate; tatsächliche Spieldauer separat mit Menschen messen.
- Ziel: keine lange Leerlaufkette, keine Heil-Endlosschleife; Startervorteil messbar reduzieren. Keine mathematische Fairness behaupten, ehe sie nachgewiesen ist.

### 15.2 Spiel- und Animations-Storyboard vor Asset-Produktion
1. Auswahl: links/rechts Mensch oder Bot 1–11, Fighter, Schwierigkeit, Best-of, Arena; bestätigte Native-Roster-/Board-Integration, separate Demo.
2. Rundenstart: kurze Arena-Einblendung, Kämpfer-Intro, klare Zielzahlen, HUD und drei Dart-Slots aus Distanz lesbar.
3. Pro Dart: Treffer direkt quittieren; Standardangriff / Element / Special / Chip / Recovery / Miss / Bull mit unterschiedlichem sichtbarem Ergebnis. Hohe D18–D20/T18–T20 und DB eigene Big-Hit-Einblendung; nur tatsächlich eingetretene HP-Wirkung anzeigen. Kettenzähler und Animation folgen realer Dartfolge.
4. KO: kurzer charaktertypischer Finisher (nicht grafisch brutal), verbliebene Darts nicht dem Folgespieler zuordnen; Takeout-Hinweis und anschließend nächste Runde/Sieg.
5. Animationen sind rein visuell; in-domain Zustände unabhängig von FPS, Rendering und Audio. Korrektur überspringt alte Effekte; Reduced Motion, Sound/Musik separat regelbar.

### 15.3 Acht Fighter, eine gemeinsame Technik
Freigegebenes Roster v5 ist verbindlich. Zuerst Pose- und Effekt-Matrix je Fighter planen: Idle, Attacke, Element, Special, Recovery, Hit-Reaktion, Miss, KO, Sieg. Tidal Wasser, Quake Erdbeben, Volt Blitz, Tempest Wind, Monolith Stein, Inferno Flammen, Thorn Ranken, Wraith Geisterlicht. Keine individuellen Schadensboni. Grafiken als getrennte transparente Sprite-Assets, skalierbares HUD und responsive Arena; Beispiel mit Inferno/Tidal erst nach Planabnahme. Gleiche Größe, Bodenanker und Timing-Konvention sämtlicher Figuren. Keine fremden Spielgrafiken oder nachgebauten Melodien.

### 15.4 Abnahmewellen und Freigabe
| Welle | Ergebnis | Abnahme vor Weiterarbeit |
| --- | --- | --- |
| 0 – Gesamtplan | Entscheidungen zu Balance, Gameplay, visuellem Ablauf, Audio, Technik und Tests | Thomas bestätigt Plan und die offenen Regelentscheidungen |
| A – Domäne | Headless-Prototyp vorhanden, Balancing noch offen | nachvollziehbare Regeln, reproduzierbare Tests, faire Spielbarkeit |
| B – Vertical Slice | zwei vollständige Fighter, eine Arena, echtes HUD und alle Treffereffekte | spielbare Browserdemo, Hobbyspieler- und Design-Review |
| C – Content | alle acht Fighter, Arenen, Original-Sounds, Menükachel und Demo | visuelle Konsistenz, keine unzulässigen Fremdassets, Performance und Audio |
| D – Integration | gemeinsamer Spieler-/Bot-/Board-Vertrag, Takeout, Korrektur, Reload | echte Würfe, menschlich/bot gemischt, harter technischer Red-Team-Check, CI |
| E – Veröffentlichung | Version, Changelog, READMEs, API-Doku soweit berührt, Demo | Release-Gate und separate Veröffentlichungsgenehmigung |

Status: Konzept und Roster bestätigt; V1-Kern/Big-Hit-Prototyp technisch geprüft; Gesamtplan und Balancing-Entscheidung offen. Keine weiteren Implementierungsarbeiten durch diese Planrevision ausgelöst.

## 16. Freigabe und Implementierungsstand – 29.12.2026

Thomas hat den Gesamtplan einschließlich V5-Animation/Finisher-Konzept und der fünf Arena-Musikentwürfe am 29.12.2026 um 15:08 CET zur Umsetzung freigegeben. Der frühere offene Konzept-/Implementierungsstatus in Abschnitten 0, 0.11, 0.12 und 15 ist damit hinsichtlich dieses Arbeitsauftrags überholt. Die Veröffentlichung bleibt ein eigener Freigabeschritt. Implementierung im isolierten Worktree `feature/retro-combat-wave-a`, Basis `d5ebfc54537081076e26a283a58abde37d6db649`. Keine Änderung des kanonischen main-Codebestands, kein Commit, Push oder Release in diesem Schritt.

### 16.1 Implementierte Komponenten und Herkunft

- **Domäne/Spielkern:** aktuelle Regelmatrix 0.2 (alle matching Singles/Doubles/Triples, Fremdtreffer 1/2/3, Bulls, HP-Kappung), zufälliger reproduzierbarer erster Starter mit danach abwechselnder Runde; drei Darts, keine Spieluhr, Best-of 1/3/5/7/9, acht kosmetisch unterschiedliche Fighter, fünf nicht unmittelbar wiederholte Arenen. Optionaler reiner Finishing Dart aus 0.7 nach sofort terminalem KO; sichere bestätigte Entnahme vor Übergabe; korrigierbare State-Rekonstruktion, Generation-/Dart-/Event-Prüfung, Reset/Rematch. Bot-Zielstrategie nutzt die bestehende kalibrierte Geometrie aller 11 Stufen.
- **UI/Integration:** natives lokales Menü registriert; genau zwei lokale Plätze, Mensch/Bot-Stufen und Fighter, explizite Übernahme zweier lokaler nativer Teilnehmer ohne native Match-Erstellung. Echtes Board ist im Produkt der Standard, Simulation bewusst getrennt, in Board-Modus keine simulierten Dart-/Takeout-Steuerelemente. Exakte Segmentidentität, unmittelbare HP-/Ziel-/Dart-Anzeige, persistent verständliche FINISH HIM/HER und TAKEOUT-Anweisungen. Gemeinsamer lesender Board-Adapter, exklusiver Mensch/Bot-Besitz, bestätigtes leeres Board für Folgeaufnahme, kein automatischer Simulationsfallback. Geänderte bereits akzeptierte physische Dartidentität führt bewusst zum sicheren Stopp (physische Live-Dartkorrektur nicht anbieten, bis ein sicherer Synchronisierungsvertrag separat nachgewiesen ist); Simulation unterstützt Undo/Correction.
- **Artwork:** fünf eigens erzeugte Arena-Hintergründe, acht genehmigte Fighter nach Originaldesign, eigene Effekte und jeweils individuelle Finisher-Nachwirkungen. Inferno und Tidal haben je 36 einzigartige eigens produzierte Posegrafiken; die restlichen sechs je 16 individuell erstellte Posen, zusätzliche logische Alias-Posebezeichnungen verwenden vorhandene Posebilder. Gemeinschaftliche Animations-Mechanik mit individueller Pose/Optik, Dash und Rückschritt nur des aktiven Angreifers, Fernprojektil Hand→Ziel, sieben unterscheidbare Basisangriffsvarianten, Recovery-Pose und echtes Feedback, KO/Dazed-Phase, mehrstufiges Finale und separate Siegbewegung. Reduced Motion mit statischer Pose, knapper Rückmeldung, ohne Schütteln oder künstliche Bewegung. Keine fremden Spieleassets übernommen.
- **Audio:** originale fünf 16-Takt-Arena-Loops erhalten dieselben separat komponierten Themen; optimierte Stereo-Ogg-Opus-Versionen, unabhängige Musik/SFX-Regler, Loop-Lifecycle und Ducking. Eigene kurze SFX und originäre FINISH HIM/HER-Ansager-Samples; ROUND/FIGHT, KO und WINNER werden visuell gezeigt (keine weiteren nicht gelieferten Voice-Samples behauptet). Herkunft, Lizenznotiz, unveränderter TimGM6mb-Soundfont, Renderquellen und aktuelle OGG-Checksummen in `retro-combat-arena-music-source.zip`; Lizenzprüfung vor öffentlicher Distribution weiterhin erforderlich.
- **Optimierung:** Vollauflösende Vorlagen separat erhalten; Produkt-WebP/OGG komprimiert. Der optimierte Asset-Quellmodul ist 4.059.304 Byte (SHA256 `409cc1b8c0f620b30a7c5bdbf0749f22cd0c8131c56c4599531db0c17a18653a`). Finale Build-/Größenprüfung erfolgt nach sämtlichen Korrekturen; Grenze 25 MiB bleibt verbindlich.

### 16.2 Nachweis auf Dell, reale Hardware getrennt

| Prüfung | Beobachtung |
| --- | --- |
| Gezielte Domain-Tests | 13/13 bestanden; 3.000 Zielgenerator-Seeds, sämtliche 20 Segmentzahlen × alle S/D/T × alle drei Schwierigkeitsgrade für Attacke/Recovery/Chip, KO/Finisher/Takeout, beide Ansagen, Best-of, Korrektur/Generation, 11 Bots. |
| Headless-Balance nach aktuell freigegebenen Regeln | 3.300/3.300 Einzelrunden mit 33 Bot-/Schwierigkeitskombinationen im Simulationslimit 500 Visits abgeschlossen; Level 1 Median 57/74/83 (Easy/Medium/Hard), maximal 136 Visits; Level 2 Median 28/39/43. Anfänger-Spieltempo deutlich verbessert gegenüber alter Regelrevision. Erfahrene Bots behalten Startervorteil (Easy L10/11 92/96 %, Medium 92/94 %, Hard 80/74 %). Kein Zeitlimit in Spielregeln; zufällige Starteridentität und Alternation im Best-of implementiert, kein mathematisch faires Einzelduell behauptet. |
| Gezielter UI-View-Test | 4/4 erfolgreich: HP/Segmente, Live-/Simulationstrennung, physische Prompts, Bot-Kontrollen. |
| Offline-Chromium UI-Fixture | Native Auswahl genau zwei, gesperrter Start auf nativer Route, echtes Board mit eingegrenztem Mock-GET, keine simulierten Eingaben im Live-Modus, exakte Dartwertung, kosmetischer Finisher und Abschluss/Teardown. Erst mit Vollversion, dann mit optimierter und visuell korrigierter Version erfolgreich. |
| Visual QA tatsächlicher optimierter UI | 1440 × 900 und 1024 × 600 lokal gerendert, visuell kontrolliert. Kontrast und sichtbarer vollständiger vierteiliger HUD-Footer nach Responsive-Korrektur explizit geprüft; keine horizontale Überbreite. |
| Tatsächlicher Chromium Asset-Decode | 200 unterschiedliche Bild-URLs vollständig dekodiert. Alle fünf Ogg-Opus-Loops als Stereo erfolgreich: Foundry 26,6667 s, Temple 29,0909 s, Catacombs 33,1035 s, Harbor 30,4762 s, Courtyard 27,8261 s. Gemessene Peaks 0,720–0,821, RMS 0,101–0,117, keine auffällige Übersteuerung oder leere Spur im dekodierten Track. |
| Live-Controller und Produktionseintritt (Mock-Board) | Separat fokussierte Live- und Browser-Regressionsprüfungen bestätigen exakte Segmente, Deduplikation, frühe bestätigte Entnahme, Native-Route-Isolierung und Stopp der Erfassung. Kein tatsächliches Autodarts-Board im Test angesprochen. |
| Statische Prüfung | Gezieltes ESLint für neue Domain-, Bot-, UI-, Animations-, Audio-/Style- und lokale Tests erfolgreich; abschließende Gesamtprüfungen nach allen Änderungen separat dokumentieren. |

### 16.3 Offen vor Freigabe

Vollständige abschließende Repository-/Bundlegrößen-Prüfung, echte physische Runde im Dartzimmer inklusive gemischtem Mensch/Bot und echter Entnahme/Korrektur-Fail-Stop, subjektive Nutzerabnahme des tatsächlich laufenden Spiels samt Audio, ggf. visuelle Feinarbeit und unabhängige Spieler-/Grafik-/Technik-Red-Team-Abnahme. Kein Ersatz eines echten Hardwaretests durch die Browser-Mock-Simulation. Die vorbereitete Musik-/Asset-Provenienz vor Veröffentlichung vollständig rechtlich-/technisch prüfen. Erst nach allen erforderlichen Nachweisen und gesondertem Veröffentlichungsauftrag versionieren/taggen/pushen.

## Aktualisierung 29.12.2026: Musik und Audio

Die bisherige Fünf-Arenen-Konzeption bleibt als historische Entscheidung dokumentiert. Aktuell verbleiben Foundry und Storm Temple; Catacombs, Moonlit Harbor und Overgrown Courtyard werden aus der Spielrotation und den Laufzeitmedien entfernt. CC0-Musikstreams mit individueller Lautheitsanpassung und automatischem Fallback werden bevorzugt; die zwei originalen Arenenloops bleiben Offline-Fallback. Ereignisbezogene Effekte und Ansagen werden lokal eingebettet. Details und Lizenzen: [Audioquellen](../audio-sources.md).

## Aktualisierung: Drei Ziele, zwei Boni und gezielter Finisher (lokaler Kandidat)

Diese Festlegung überschreibt frühere Zielanzahl-, Chip/Bull- und automatische Finisher-Regeln. Aktuell immer je drei verschiedene disjunkte Angriffs-/Heilungszahlen, Leicht benachbartes Paar, Mittel zufällig, Schwer keine Nachbarn in der Gruppe. Wiederholungen zählen als normale gültige Treffer, aber nicht erneut zum Bonus. Nicht-Ziele, Bull und Miss werden ohne HP-Wirkung geblockt. Alle drei unterschiedlichen Ziele einer Gruppe in einer Aufnahme geben +bis zu 10 Schaden oder +bis zu 10 Heilung mit je Kämpfer eigenem Elementeffekt; HP werden auf 0–100 begrenzt. Normale Angriffe nutzen deterministisch aus Seed/Visit/Dart ausgewählten Faust-/Sprung-/Hoch-/Tieftritt, Schritt-/Sprungbewegung ohne alten Gleiteffekt. K.O. entscheidet sofort; nur besonders markierte ungetroffene Angriffszahl mit Restdart triggert kosmetischen Finisher. Fehlversuch verbraucht Dart, Restdart erlaubt erneuten Versuch, sonst normaler Sieg. Kein automatischer Finisher. Sicherheits-, Korrektur- und Entnahmesemantik bleibt bestehen. Neue Aufnahmen ausschließlich nach bestätigter Entnahme. Keine physische Board-Abnahme oder Veröffentlichung durch diese Änderung.

**Balanceprüfung:** 3.300 von 3.300 seedbaren Bot-Duellen endeten innerhalb von 500 Aufnahmen (100 pro Schwierigkeit und Bot-Stufe). Bei Medium liegen die Medianaufnahmen bei Stufe 1/2/3 bei 108/45/16 und bei Stufe 4–11 bei 8/6/5/5/4/3/3/3. Heilung ist bei mittelstarken Bots nicht endlos, dennoch sind Anfängerduelle lang und der Startvorteil bei Spitzenspielern erheblich (Medium Stufe 9/10/11: 84/97/96 von 100 Startspieler-Siegen). Kein stiller Balance-Eingriff; neue Einsteiger-HP/Initiative erst nach Abstimmung. Keine echte Hardwareprüfung.

### Nachtrag Animationsabnahme

Dritter tatsächlicher Angriff bleibt normaler Faust-/Sprung-/Hoch-/Tieftritt; der Perfect Combo folgt als getrennte vierte rein visuelle Elementattacke. Die autoritative Wertung bleibt ein Dart mit Basis- und maximal 10 Bonus-HP. HUD zeigt Basis erst beim regulären Kontakt und Bonus erst beim separaten Elementtreffer; vorher keine zusätzliche Wertung, kein zweiter Dart. Der lizenzierte Combo-Ansager ist einmalig vor dem Windup vorgesehen, dann Elementprojektil und eigenständiger Einschlag. Animationen: kurzer Gewichtswechsel, explosiver kontrollierter Ausfallschritt, separate Sprung-/Landepose, schneller Rückschritt; tiefer Tritt als bodennahe Sweep-Pose. Abwehr zeigt je Angriffshöhe eigene anatomische Pose, kleinen Kontaktspark, Blockton und null HP; Sprungtritt mit kontrollierter kurzer Abwehrreaktion. FINISH HIM/HER: benommene stehende Pose, pendelnde Haltung mit festem Fußpunkt bis bestätigtem Finisher oder normalem Sieg. Reduced Motion: erkennbare statische Posen ohne Pendeln; Stimme weiterhin vor Bonusimpact.

## Arcade-Treffer: gerichtete Kontakt-Effekte und Rückstoß (umgesetzt und lokal abgenommen)

Der Retro-Combat-Look bleibt eigenständig und an klassischen MK-II-Arcade-Prinzipien orientiert. Zwei fiktive Perspektiven eines Arcade-Kampfspiel-Designers und -Entwicklers haben die neuere, stärker lesbare Kontaktpause geprüft; sie sind keine tatsächlichen Mitarbeiter oder Vertreter von Capcom. Als Inspiration dienen die öffentlich indexierten Hinweise zu [Capcoms Effektproduktion](https://game.capcom.com/cfn/sfv/column/131545?lang=en) und dem [Designer-Interview](https://game.capcom.com/cfn/sfv/column/132051?lang=en). Die vollständigen Originalseiten waren beim Review nicht direkt abrufbar; die Vorschläge sind daher eigene Ableitungen aus sichtbaren Arcade-Konventionen und unserer geprüften Spielanimation, keine wörtliche oder offizielle technische Anleitung.

**Verifizierte Basis (bereits umgesetzt):** normaler Kontakt Single 200 ms, Double 250 ms, Triple 300 ms, geblockter Angriff 240 ms; tatsächliche Präsentationspause statt Video-Zeitlupe. 24/24 normaler Treffer- bzw. Blockkontakte bei 1920×1080 und 1024×600, vier Bewegungsfamilien, beide Arenen, Kontaktpose und Funken geometrisch passend, anschließender Rückstoß; 66/66 fokussierte Laufzeit-/Medien-/Doku-Tests und 3/3 relevante Production-Browsertests bestanden. 74,84 s vorheriger Simulationsmitschnitt (SHA-256 `1a92714ce11be5efd49545710f30cdd80dc887b57444c9865ec24ed23acda5f8`), vollständige Dekodierung, unabhängige technische Mix-Abnahme. Kein physischer Boardtest. Diese Basis bleibt unverändert.

### Welle A: gerichtete Kontakt-Effekte (bestanden)

- Effekt bleibt örtlich am anatomisch korrekten Kontaktpunkt: 0–30 ms kompakter heller Kern, 30–90 ms gerichteter kantiger Arcade-Ausbruch, 90–180 ms abklingende Partikel/Glut. Kein globaler Vollbildblitz; Fighter und HUD bleiben lesbar.
- Single: kompakt, warmweiß. Double: breiter und gelb/ocker. Triple: kräftiger, hell bernsteinfarben, gerichteter Ausbruch. Block: kompakter kühl blauweißer Abwehr-Effekt am tatsächlichen Unterarm oder Schienbein, Funken seitlich abgelenkt. Silhouette und Richtung unterscheiden Treffer von Block auch unabhängig von Farbe.
- Bestehende eigene Sprites, bereits freigegebene Foley-Aufnahmen und Treffer-Timings bleiben erhalten; keine Übernahme fremder Figuren, Spielgrafiken, Musik oder konkreter Effektframes.

### Welle B: Gewicht, Rückstoß und Bühnenbewegung (bestanden)

- Nach der unveränderten Kontaktpause folgt ein der Aktion entsprechender Rückstoß: Faustschlag bewegt Schulter/Kopf, hoher Tritt Kopf/Oberkörper, tiefer Tritt Knie/Hüfte, Sprungtritt mit nachvollziehbarem Abprall. Gewichtsverlagerung und Wiederfinden des Stands statt allgemeinem Schieben beider Fighter.
- Ausschließlich bei stärkeren Treffern ein kleines gedämpftes Bühnenzittern (ca. 2–5 Referenzpixel, 80–120 ms), nicht am HUD. Reduced Motion ohne Shake. Kein Dauerblitzen und keine künstliche zusätzliche Pause.
- Keine Änderung an Spielwertungen, HP-Regeln, Botwahl, Board-API oder Korrekturvertrag; Tonvarianten nur bei gesonderter Nutzerfreigabe. Bei schnellem Folgedart, Korrektur, Abbruch, Neuaufbau und Route-Wechsel keine überlebenden Effekte, kein HP- oder Ton-Duplikat.

### Abnahme und verbleibende Freigaben

- [x] Bestehende 24/24 Kontakte erneut nachweisen und Matrix um beide Seiten, alle vier Angriffe, S/D/T/Block, Full HD und 1024×600 sowie Randpositionen erweitern; Kontaktpunkt trifft Körper/Abwehr, keine Überdeckung der Zielzahlen.
- [x] Nachgewiesene einmalige HP-Anzeige und Audioauslösung je Ereignis, deterministische Warteschlange, Korrektur/Undo/Reset und Abbruch ohne veraltete Effekte; Reduced Motion sicher, unveränderte Quellmedien; installierbares Bundle unter 25 MiB.
- [x] A/B-Mitschnitt aus tatsächlicher Produktion in normaler Spielgeschwindigkeit, ohne manipulierte Punktestände; unabhängige fiktive Arcade-Design- und Engineering-Reviews bestanden.
- [ ] Separater menschlicher 2–3-m-Verständlichkeitstest: 80 % richtige Stärke-Zuordnung S/D/T und >90 % Treffer/Block-Unterscheidung bleiben Zielwerte, nicht gemessene Resultate.
- [x] Aktuelle Demo und sechs Screenshots nach unabhängiger visueller/technischer Abnahme lokal ersetzt; frühere historische Release-Medien unverändert. Kein Commit, Push oder Release.

**Abnahmenachweis der finalen Welle B:** 84/84 tatsächliche Production-Simulationskontakte, alle 64 einzigartigen Kombinationen aus Auflösung, Seite, Bewegung und S/D/T/Block. 32/32 starke Treffer mit nachgewiesener echter, begrenzter Szenerie-Translation erst nach Kontakt (maximal gemessen 3,803 px); 0 schwache Treffer/Blocks mit Shake, alle HUD-/Stage-/Footer-Rechtecke unverändert. 35/35 fokussierte Runtime-Tests, 6/6 relevante Production-Browsertests einschließlich Reduced Motion, Board-Mocks, Korrektur und Combo. Independent Visual und Technical QA bestanden. Bundle 26.142.969 / 26.214.400 Byte (71.431 Byte Reserve), unveränderte Quellen und Spielregeln. Finaler Mitschnitt 75,84 s, 16.214.673 Byte, SHA-256 `1c0a4a10dc080a9569d405dd4868ed3a7c8ff492d48708140ccc7a4eb99a757e`; vollständige Dekodierung, −26,3 LUFS-I, −6,1 dBTP, keine erkannten Stillen ≥75 ms bei −55 dB. Tatsächlicher Simulationsmitschnitt, keine Physik-Board-Abnahme und kein subjektiver Hör- oder Distanztest.

## Nächste freigegebene Animationserweiterung: drei Kontaktbilder und vollständiger Knockdown

Thomas hat anschließend ausdrücklich drei verlangsamte Kontaktbilder statt statischer Kontaktpause sowie einen vollständigen Sturz bei **jedem** nicht tödlichen Treffer bestätigt. Umgesetzt mit bestehenden, individuell gezeichneten Originalsprites: zuerst anatomisch korrektes Kontaktbild, dann sichtbare Kompression, schließlich Release/Rückstoß, jeweils über ein Drittel des bisherigen 200/250/300-ms-Fensters (Block 240 ms). Starke Treffer behalten die Stage-only-Erregung erst nach Kontakt. Jede nicht tödliche normale Attacke und der separat gewertete nicht tödliche Perfect-Combo-Bonus zeigen vollständige Bodenlage, danach hieraus Aufrichten über die gepflanzte Kniestellung und einen abschließenden Schritt; S/D/T-Fallzeiten 680/850/1000 ms, nach Elementarbonus 850 ms. Kopfseite in Bodenpose gespiegelt passend zur tatsächlichen Fallrichtung aller acht Fighter; feste Bodenlinie bei Prone und Aufrichten. Ein Block bleibt oben, ein terminaler Treffer bei 0 HP wechselt ohne erzwungenes Aufstehen zum bisherigen KO/Finisher. Reduced Motion weiterhin statisch. Keine Änderung der Spielregeln, der HP-/Audioereignisse, Board-API oder Medienquellen.

- [x] 84/84 Produktionsbeobachtungen, 64 einzigartige Kombinationen: jedes der 52 schadenden Ereignisse vollständig down→land→standing, alle 32 Blocks ohne knockdown; drei unterscheidbare Kontaktframes.
- [x] 60/60 exakte finale Orientierungskontakte (48 + 12): 44 schadende Ereignisse mit gepflanztem Aufrichten, 16 Blocks ohne down, alle acht Fighter als fallender Gegner, beide Auflösungen und Seiten. 38/38 Runtime-Testfälle und 6/6 relevante Production-Browsertests einschließlich Board-Mocks, Korrektur, Reduced Motion, Kombos und KO. Unabhängige technische und visuelle Review bestanden.
- [x] Finale reproduzierbare Userscript-Dry-Bundle-Größe 26.145.739 Byte unter 26.214.400 Byte (68.661 Byte Reserve), SHA-256 `21f6e56913c9ed79a3166d4c98d9c7ae33ab189ff6054343e62b9f8da3b6bf6c`. Aktueller normal schneller Gameplay-Mitschnitt 77,48 s, 18.165.117 Byte SHA-256 `f681af4bbda59278448ea16a8417297deb8f5c3f649a4401d4f611f3d846ad74`, vollständige unabhängige Dekodierung, −26,4 LUFS-I, −6,0 dBTP, 0 erkannte Stillen ≥75 ms. Sechs aktuelle Vorschaubilder und tatsächliche Bodenpose lokal erneuert.
- [ ] Menschlicher Distanztest und vollständige physische Retro-Board-Partie weiterhin offen. Keine Veröffentlichung, kein Commit/Push.
