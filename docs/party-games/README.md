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

Ab xConfig 3.12.0 ist ein eigenständiges lokales Dart-Duell für zwei Teilnehmer verfügbar: acht Fighter, zwei Arenen (Foundry und Storm Temple), Einzelrunde oder Best-of-3/5/7/9, drei Schwierigkeitsstufen, elf Bot-Stufen und separate Simulation. Lokale Board-Eingabe bleibt ausschließlich lesend; die native Kachel bleibt erhalten. **Dart korrigieren** berechnet nur die aktuelle Aufnahme neu; bei Board-Eingabe bleiben die Pfeile stecken, bis ein frischer, eindeutiger Snapshot die Korrektur bestätigt. Keine Board-Schreibzugriffe. Drei verlangsamte Kontaktbilder (Treffer 200–300 ms, Blocks 240 ms) unterscheiden Berührung, Kompression und Rückstoß. Jeder nicht tödliche Schadenstreffer wirft den Gegner ganz zu Boden, danach steht er auf; Blocks bleiben aufrecht. Die vollständige physische Retro-Board-Partie ist noch nicht abgenommen. [Spielanleitung](games/retro-combat.md) · [Aktuelle Gameplay-Demo (77 s, simulierte Würfe)](media/retro-combat-demo-gameplay.mp4) · [Originalmedien, Lizenz und vollständige Quellen](games/retro-combat-assets.md).

## Eigener lokaler Mini-Golf-Modus

Ab xConfig 3.15.0: 1–8 Menschen und Bots, 5/10/15/20 Löcher, originale Landschaften und optionale Fünf-Welten-Kurvenrunde. Der Ring bestimmt die Kraft, die Zahl die Richtung, der große Zielblock zeigt den empfohlenen exakten Dart. Lokaler Board-Modus ist rein lesend; Simulation getrennt. Originale Spielgeräusche, optionaler autorisierter lokaler Audioimport ohne öffentliche Aufnahmen. Physischer Boardtest noch offen. Ab v3.15.1: abwechslungsreiche Runden, kollisionsgetreue Hindernisse, feste physische Zahlenrose, perspektivische Kamerafahrt und adaptive Nahsicht, Wind/Feuer sowie klare MISS-, Bull- und Aufnahme-Hinweise. [Spielanleitung](games/mini-golf.md) · [Aktuelle Gameplay-Demo (54,76 s)](media/mini-golf-demo-navigation.mp4) · [Historische Demo v3.15.0](media/mini-golf-demo-v3.15.0.mp4) · [Grafikquellen](mini-golf-art-sources.md) · [Audio](mini-golf-audio-sources.md).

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
