# Party-Spiele – Erfassung zum Nachbau

Erfasst von `https://play.autodarts.com/play?filter=party` (Autodarts Play,
Browser-Session, Ende Dezember 2026; Server-Datum der API-Antwort
26.12.2026). Ziel: Screenshots und Spielregeln so festhalten, dass die
Spiele nachgebaut oder eigene Varianten entworfen werden können.

> Stand: **Plus-Features / Web-only** wie auf den Detailseiten angegeben
> („Upgrade to Plus – Play now on Web. iOS and Android coming soon.").
> Die 6 neuen Spiele sind unter **PARTYSPIELE EARLY ACCESS** gelistet.
> Spielbare Runden wurden nicht gestartet (keine Board-Verbindung nötig
> für diese Erfassung) – alle Angaben stammen aus den offiziellen
> Detail-Dialogen, der Lobby („Spielregeln") bzw. der `experiences`-API.
> Nicht verifizierte Details sind je Dokument als *Offen* markiert.

## Eigener lokaler Cannon-Clash-Modus

Ab xConfig 3.10.0 stehen eine lokale Auswahl für 2–8 Teilnehmer, 11 Bot-Stufen (20–120 PPR), zwei Bot-Geschwindigkeiten und ein experimenteller, rein lesender Board-Modus bereit. Der Import aus einer eigenen nativen Lobby ist ebenfalls experimentell; das aktuelle Live-Antwortschema und die Browser-/Board-Integration sind noch nicht vollständig bestätigt. Details: [Cannon Clash](games/cannon-clash.md), [Board-API](../AUTODARTS-BOARD-API.md), [Spielerauswahl](../AUTODARTS-PLAYER-API.md), [Bot-Konzept](../AUTODARTS-BOT-CONCEPT.md).

## Eigener lokaler Vault-Cracker-Modus

Ab xConfig 3.11.0 bietet die separate lokale Kachel 1–8 Menschen und Bots, Battle/Collab, drei Schwierigkeitsstufen sowie elf Bot-Stufen. Echtes Board ist der Standard, Simulation bleibt separat; keine native Cloud-Partie wird gestartet. Ein echter gemischter Aufnahme-/Übergabedurchlauf (Mensch, bestätigtes Abziehen, Bot, bestätigtes leeres Board) ist verifiziert, vollständige physische Partien bleiben Praxisprüfung. [Spielanleitung](games/vault-cracker.md). Neue Soundimage-/CC-BY-Release-Musik, bestehende CC0-Musikstreams und lokal eingebettete Effekte sind im [gemeinsamen Audioquellen-Nachweis](audio-sources.md) dokumentiert. Der separate Code-Red-Offline-Soundtrack ist unter GPL-2.0-only mit [vollständiger entsprechender Quelle](music/code-red/README.md) veröffentlicht; der Programmcode bleibt MIT.

## Eigener lokaler Retro-Combat-Modus

Ab xConfig 3.12.0 ist ein eigenständiges lokales Dart-Duell für zwei Teilnehmer verfügbar: acht Fighter, zwei Arenen (Foundry und Storm Temple), Einzelrunde oder Best-of-3/5/7/9, drei Schwierigkeitsstufen, elf Bot-Stufen und separate Simulation. Lokale Board-Eingabe bleibt ausschließlich lesend; die native Kachel bleibt erhalten. **Dart korrigieren** berechnet nur die aktuelle Aufnahme neu; bei Board-Eingabe bleiben die Pfeile stecken, bis ein frischer, eindeutiger Snapshot die Korrektur bestätigt. Keine Board-Schreibzugriffe. Ab xConfig 3.16.3 unterscheiden drei kurze Kontaktbilder Berührung, Kompression und Rückstoß; ausschließlich der entscheidende positive-HP-auf-0-Schlag erhält bewegte Zeitlupe. Der separate Finisher bleibt in normaler Geschwindigkeit. Jeder nicht tödliche Schadenstreffer wirft den Gegner ganz zu Boden, danach steht er auf; Blocks bleiben aufrecht. Die vollständige physische Retro-Board-Partie ist noch nicht abgenommen. [Spielanleitung](games/retro-combat.md) · [Gameplay-Referenz v3.14.0 (55 s, simulierte Würfe)](media/retro-combat-demo-v3.14.0.mp4) · [Originalmedien, Lizenz und vollständige Quellen](games/retro-combat-assets.md).

## Eigener lokaler Mini-Golf-Modus

Ab xConfig 3.15.0: 1–8 Menschen und Bots, 5/10/15/20 Löcher, originale Landschaften und optionale Fünf-Welten-Kurvenrunde. Der Ring bestimmt die Kraft, die Zahl die Richtung, der große Zielblock zeigt den empfohlenen exakten Dart. Lokaler Board-Modus ist rein lesend; Simulation getrennt. Originale Spielgeräusche, optionaler autorisierter lokaler Audioimport ohne öffentliche Aufnahmen. Physischer Boardtest noch offen. Ab v3.15.1: abwechslungsreiche Runden, kollisionsgetreue Hindernisse, feste physische Zahlenrose, perspektivische Kamerafahrt und adaptive Nahsicht, Wind/Feuer sowie klare MISS-, Bull- und Aufnahme-Hinweise. [Spielanleitung](games/mini-golf.md) · [Gameplay-Referenz v3.15.1 (54,76 s)](media/mini-golf-demo-navigation.mp4) · [Historische Demo v3.15.0](media/mini-golf-demo-v3.15.0.mp4) · [Grafikquellen](mini-golf-art-sources.md) · [Audio](mini-golf-audio-sources.md).

Optional für Cannon Clash, Vault Cracker und Retro Combat: [Private Arcade-Klangpakete und Originalton](arcade-private-sfx.md).

## Inhalt

| Spiel | Typ | Spieler | Version | Doku |
|---|---|---|---|---|
| Mini Golf | New / Plus | 1–8 | 1.1.0 | [games/mini-golf.md](games/mini-golf.md) |
| Vault Cracker | New / Plus | 1–8 | 1.0.1 | [games/vault-cracker.md](games/vault-cracker.md) |
| Fleet Hunter | New / Plus | 1–8 | 1.0.1 | [games/fleet-hunter.md](games/fleet-hunter.md) |
| Last Orders | New / Plus | 2–8 | 1.0.1 | [games/last-orders.md](games/last-orders.md) |
| Retro Combat | New / Plus | 2 | 0.1.0 | [games/retro-combat.md](games/retro-combat.md) |
| Cannon Clash | New / Plus | 2–8 | 1.0.0 | [games/cannon-clash.md](games/cannon-clash.md) |
| Killer | Plus-Teaser | n. v. | n. v. | [games/killer.md](games/killer.md) |
| Shanghai | Klassiker (Lobby) | n. v. | – | [games/shanghai.md](games/shanghai.md) |
| Gotcha | Klassiker (Lobby) | min. 2 | – | [games/gotcha.md](games/gotcha.md) |
| Bermuda | Klassiker (Lobby) | n. v. | – | [games/bermuda.md](games/bermuda.md) |

## Screenshots

Offizielle Gameplay-Screenshots (heruntergeladen von
`experiences.autodarts.com/public/<slug>/<hash>/media/*.jpg`, je
`cover.jpg` + nummerierte Shots, 1440 px breit) liegen unter
`screenshots/<slug>/`. Zusätzlich eigene UI-Screenshots der
Detail-/Regel-Dialoge unter `ui/`:

- `ui/*-detail.png` – Detail-Dialog der 6 neuen Spiele (inkl. Karussell)
- `ui/killer-teaser.png` – Plus-Teaser-Dialog für Killer
- `ui/{shanghai,gotcha,bermuda}-rules.png` – „Spielregeln"-Dialog in der Lobby

Die Killer-Bilder (`slide_killer_de.webp`, `mobile_killer_de.webp`)
liegen unter `screenshots/killer/`.

## Optimierungsrunde 1 – Entwicklung zu xConfig 3.16.0

[Gameplay-Demo (Full HD, 122,76 s; stumm)](media/arcade-optimization-round1-demo.mp4) zeigt echte normal schnelle Browser-Simulationen und einzelne ausgewiesene Kandidatenansichten. Golf-Zielhilfen, D/T/MISS und Entnahme, Cannon-Taktik/Antwort/Stechen, Retro-Combat-Gegenrunde/Combo und die Vault-Bedienung. Keine Musik, keine externen Downloads und kein physischer Boardtest. SHA-256 `253cd8a7b195a1b0b64743dfe8448530b8f4f09c98a6c4421eb9167a8b8d2c09`. [Jurybericht](arcade-optimization-jury-round1.md) · [Abarbeitungsplan](arcade-optimization-plan.md).
## Optimierungsrunde 2 – Entwicklung zu xConfig 3.16.0

Die sechs Empfehlungen der ersten Jury werden im [Abarbeitungsplan Runde 2](arcade-optimization-round2-plan.md), im [Jurybericht Runde 2](arcade-optimization-jury-round2.md) und im [Protokoll für echte Board-/TV-/Sound-Tests](arcade-optimization-round2-practice.md) nachgehalten. Funktionen in 3.16.0: [Arcade-Abend-Turnier](arcade-tournament.md), [Probeturnus](arcade-practice.md), [persönliche Highlights](arcade-highlights.md). Die verlinkten Prüfberichte dokumentieren ihren damaligen Arbeitsstand.

## Optimierungsrunde 3 – Konfiguration (Entwicklung zu xConfig 3.16.0)

Einheitliche Einsteigerführung, Spielerauswahl, Basis-/Expertenoptionen und getrennte Startwege für echtes Dartboard bzw. Simulation; die Regeln und bisherigen Grundwerte bleiben erhalten. [Prüfplan und Praxistest](arcade-optimization-round3-config-plan.md) · [Jurybericht Runde 3](arcade-optimization-jury-round3.md). Die verlinkten Prüfberichte dokumentieren ihren damaligen Arbeitsstand.

## Optimierungsrunde 4 – Spielverständnis und Bot-Fairness (Entwicklung zu xConfig 3.16.0)

[Ausgangsaudit](arcade-bot-strategy-audit-20261231.md) · [Umsetzung, Vergleichstests und Jurybericht](arcade-optimization-jury-round4.md). Alle elf Wurfstufen bleiben bestehen; die Zielwahl berücksichtigt die Regeln der jeweiligen Arcade-Variante. Bei Vault Cracker sind Darstellungs- und Wertungszeit voneinander getrennt. Die Weiterentwicklung ist Bestandteil von xConfig 3.16.0.

## Optimierungsrunde 5 – modellbasierte Vorausplanung und Bot-Stufen (Entwicklung zu xConfig 3.16.0)

[Prüfergebnisse, alle elf Stufen und Jurybericht](arcade-optimization-jury-round5.md). Mehrzugplanung wird nur in nachweislich geeigneten Vault- und Cannon-Kontexten aktiviert, Mini Golf nutzt konservative Zweischlag-Vorausschau. Retro behält nach einem unabhängigen A/B-Test die bewährte R4-Strategie. Referenz-PPR gilt für T20 und bezeichnet keine Spielwertung. Die historische v3.15.1 bleibt unverändert.

## Einheitliche Bedienung der lokalen Arcade-Spiele

In der laufenden Partie öffnen **H** oder die sichtbare Tastenhilfe die Liste der verfügbaren Kurzbefehle. **P** pausiert bzw. setzt fort, wenn das jeweilige Spiel diese Aktion sicher unterstützt; **C** öffnet die aktuelle Dartkorrektur, sofern verfügbar; **Q** fragt vor dem Verlassen ausdrücklich nach. Tasten in Text-/Zahlenfeldern, modifizierte Tasten und Dialoge werden nicht abgefangen. Touch, Maus und das echte Dartboard bleiben funktionsfähig. Es wird kein Wurf oder Takeout per Tastenkürzel erzeugt.

Bei einer bestätigten manuellen Board-Pause in Retro Combat, Cannon Clash und Vault Cracker bleibt der Board Manager rein lesend überwacht. Bitte während der Pause weder werfen noch Pfeile entfernen. Fortsetzen erfordert einen neuen identischen, bestätigten Board-Snapshot; ein veränderter Zustand, Transportfehler oder gestoppte Erkennung bricht sicher ab. Eine Wiedergabe oder Demo ersetzt keinen echten Boardtest.

Ein unterstützter Browser kann nach der Startaktion Vollbild und Bildschirm-Wachhaltung (Screen Wake Lock) verwenden. Der Nutzer kann das Vollbild jederzeit verlassen; beim Verlassen der Partie wird nur die eigene Session freigegeben. Die Tastenhilfe zeigt den Wachhaltungsstatus. Bei fehlender Unterstützung/Verweigerung den Bildschirm-Standby am Gerät prüfen. Der Wake Lock hält **nicht die Autodarts-Hardware** wach; deren Erkennung muss separat laufen.
## Gemeinsame Board-Anbindung

[Spielübergreifender lokaler Autodarts Board-API-Vertrag](../AUTODARTS-BOARD-API.md):
verifizierter HTTP-Zugriff, Wurfdaten, Takeout-Zustände, Fehlerbehandlung und
wiederverwendbare Regressionen für eigene Spiele.

[Native Spielerauswahl und Lobby-API](../AUTODARTS-PLAYER-API.md) sowie
[gemeinsames Bot-Konzept](../AUTODARTS-BOT-CONCEPT.md) ergänzen die Board-Anbindung.

## Gemeinsames Spielgerüst (aus allen Gameplay-Screenshots)

Alle 6 neuen Spiele teilen sich dasselbe HUD-Muster – für einen Nachbau
als Basis verwenden:

- Unterleiste: `Music: On` / `Effects: On` (oder `Sound: On`),
  `Board control`, `Main menu`, `Next`, `Reset`, `Correct dart`
  (Korrektur des letzten Darts).
- Nach jedem Wurf: **Take-Out-Zustand** („WAITING FOR TAKE-OUT" /
  „Remove all darts") – Darts müssen entfernt werden, bevor der nächste
  Spieler wirft (in der API-Anleitung explizit gefordert).
- „Correct dart" / last-dart correction, Reset und Board control sind
  bei Retro Combat und Cannon Clash zusätzlich in den `rules` genannt.

## Datenquelle / Reproduzierbarkeit

- Die 6 neuen Spiele kommen aus `GET https://api.autodarts.com/experiences/v0?platform=web`
  (auth-geschützt; Roh-JSON daher **nicht** committed – die Texte sind
  wörtlich in den Spieldokumenten übernommen).
- Die Detail-Dialoge zeigen dieselben Texte plus das Screenshot-Karussell.
- Klassiker (Shanghai/Gotcha/Bermuda) haben **keine** „Mehr erfahren"-
  Seite; Regeln stehen nur im Lobby-Dialog „Spielregeln".
- Killer erscheint nur als Bild-Karte auf der Startseite (Plus-Teaser),
  nicht in der Spiele-Auswahl und nicht in der `experiences`-API.
  Autodarts-spezifische Killer-Regeln sind daher **nicht verifiziert**
  (siehe [games/killer.md](games/killer.md)).

## Lizenzhinweis

Die Screenshots und Texte gehören Autodarts / Winmau. Sie sind hier nur
als Referenz zum eigenen Nachbau/Design abgelegt, nicht zur
Weiterveröffentlichung.

## Freigabeprüfung xConfig 3.16.0

[Freigabe-Red-Team und Korrekturen](arcade-release-red-team-remediation-20261231.md) · [Performance-Nachprüfung](arcade-r5-performance-remediation.md). Die verlinkten früheren Berichte bleiben historische Prüfbelege. Der [abschließende Freigabebericht](arcade-release-red-team-20270101.md) dokumentiert die finale Bewertung und ihre Grenzen. [Mini-Golf-Grafik-Leistungsmodus](mini-golf-graphics-performance-r6.md).

## Animationsrunde 1 - unveröffentlichter Entwicklungskandidat

[Red-Team-Bewertung und Nachweise](arcade-animation-red-team-r1.md) · [Technikvergleich Anime.js/native](arcade-motion-driver-evaluation.md). Native Browseranimationen und CSS selektiv eingesetzt, keine neue Produktionsbibliothek und keine Veröffentlichung.

## Freigabe-Nachprüfung xConfig 3.16.1

[Unabhängige Freigabe-Nachprüfung](arcade-release-red-team-v3.16.1.md) · [Mediennachweise](arcade-animation-media-v3.16.1.md) · [Historisches Gameplay-Video](media/arcade-animation-v3.16.1.mp4). Die digitale Bewertung von exakt 1,20 ersetzt keine technischen Release-Gates oder realen Hardwaretests.

## Bewegungsprüfung Retro Combat 3.16.3

[Aktuelle Full-HD-Spielaufnahme (61,8 s, stumm)](media/retro-combat-motion-r6-review.mp4) · [R6-Prüfbericht](retro-combat-motion-r6.md) · [Spielanleitung mit Aufnahmen](games/retro-combat.md). Alle acht Fighter und beide Blickrichtungen geprüft; physischer Board-/TV-/Audiotest ausstehend.

## Historische Uppercut-Nachprüfung xConfig 3.16.2

[Digitaler Prüfbericht und Jury](retro-combat-uppercut-r1.md) · [Historisches Uppercut-Spielvideo](media/retro-combat-uppercut-v3.16.2.mp4). Nur Infernos bestehender Triple-Spezialangriff wurde animiert überarbeitet; sämtliche Spielregeln und früheren Nachweise bleiben gültig.
