<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/branding/xconfig-logo.svg">
    <source media="(prefers-color-scheme: light)" srcset="docs/branding/xconfig-logo-on-light.svg">
    <img src="docs/branding/xconfig-logo-on-light.svg" alt="xConfig für Autodarts" width="640">
  </picture>
</p>

# xConfig für Autodarts

> **Inoffizielle Erweiterung für Autodarts.** Visuelle Erweiterungen für bessere Lesbarkeit, klarere Hinweise, Themes und optionale Effekte.  
> Die native Autodarts-Spiellogik bleibt unverändert; eigene lokale Partyspiele sind separat.

## Version 3.0: Migration auf die neue Autodarts-Oberfläche abgeschlossen

Die Migration aller xConfig-Module auf die neue Autodarts-Oberfläche ist abgeschlossen. Die Verwaltung verwendet angepasste Karten und Dialoge; alle Kacheln stehen gemeinsam auf einer Seite und sind nach **Design**, **Alle Modi**, **X01** und **Cricket / Tactics** geordnet.

Noch konnten nicht alle Funktionen in jeder Spielsituation ausführlich getestet werden. Wir freuen uns deshalb über Rückmeldungen und Hinweise auf Fehler. Einen gefundenen Bug kannst du direkt als [GitHub-Issue melden](https://github.com/thomasasen/autodarts-xconfig/issues/new).

Viel Spaß beim Ausprobieren!

Bei einer frischen Installation und beim Anwenden von `Empfohlene Standards` bleiben zunächst alle Module ausgeschaltet. Aktiviere benötigte Module gezielt. Bereits gespeicherte Einstellungen bleiben beim Update erhalten.

## Lokale Arcade-Spiele: visuelle Spielerklärungen

Wähle auf der lokalen Spielkachel **?**, um die zwei Einsteigerkarten zu öffnen. Die unveränderten Regelkarten erklären die lokalen Regeln; frühere Versionen behalten ihre unveränderlichen Karten. [Historische Optimierungsdemo (Full HD, 2:03, ohne Ton)](docs/party-games/media/arcade-optimization-round1-demo.mp4) · [Jurybericht](docs/party-games/arcade-optimization-jury-round1.md).

| Spiel | Karte 1: Ziel | Karte 2: Ergebnis | Regeln |
| --- | --- | --- | --- |
| Cannon Clash | [In drei Schritten zum Spiel](docs/party-games/media/help/cannon-clash-r5-01.png) | [Bonus und Fairness](docs/party-games/media/help/cannon-clash-round1-02.png) | [Spielanleitung](docs/party-games/games/cannon-clash.md#spielererklaerung) |
| Vault Cracker | [Exakten Code treffen](docs/party-games/media/help/vault-cracker-round1-01.png) | [Schlösser und Sieg](docs/party-games/media/help/vault-cracker-round1-02.png) | [Spielanleitung](docs/party-games/games/vault-cracker.md#spielererklaerung) |
| Retro Combat | [Angriff und Heilung](docs/party-games/media/help/retro-combat-round1-01.png) | [Perfect Combo und Antwort](docs/party-games/media/help/retro-combat-round1-02.png) | [Spielanleitung](docs/party-games/games/retro-combat.md#spielererklaerung) |
| Mini Golf | [Richtung und Kraft](docs/party-games/media/help/mini-golf-r5-01.png) | [Schläge und Ergebnis](docs/party-games/media/help/mini-golf-round1-02.png) | [Spielanleitung](docs/party-games/games/mini-golf.md#spielererklaerung) |

## Retro Combat 3.16.3 – überarbeitete Kampfbewegungen
Alle acht Kämpfer wurden in beiden Richtungen geprüft. Tritte besitzen genau eine Extension mit Rückzug; Tempest landet sichtbar. Normale Angriffe sind zügig, nur ein tatsächlich entscheidender Treffer von positiven HP auf 0 erhält eine kurze bewegte Zeitrampe. Der separate Finisher bleibt unverändert. Trefferfolge, Regeln und Schaden ändern sich nicht. [Aktuelle Full-HD-Spielaufnahme (61,8 s, stumm)](docs/party-games/media/retro-combat-motion-r6-review.mp4) · [Spielanleitung](docs/party-games/games/retro-combat.md) · [R6-Prüfbericht](docs/party-games/retro-combat-motion-r6.md). Physischer Board-/TV-/Audiotest ausstehend.
<p><a href="docs/party-games/media/readme/retro-combat-r6-tidal-high.jpg"><img src="docs/party-games/media/readme/retro-combat-r6-tidal-high.jpg" width="350" alt="Tidal: einzelner hoher Tritt"></a> <a href="docs/party-games/media/readme/retro-combat-r6-tempest-contact.jpg"><img src="docs/party-games/media/readme/retro-combat-r6-tempest-contact.jpg" width="350" alt="Tempest: normaler Zyklon-Sprungkick"></a></p>

## Arcade-Animationen in xConfig 3.16.1 – historische Spielaufnahmen

[Gameplay-Demo aller vier Spiele (Full HD, ca. 61 Sekunden, ohne Ton)](docs/party-games/media/arcade-animation-v3.16.1.mp4). Tatsächlich ausgeführte lokale Simulationen in normalem Spieltempo; kein physisches Dartboard und keine Musik. Die Abschnitte beginnen bei 0:00 (Cannon), 0:06 (Vault), 0:18 (Retro) und 0:52 (Mini Golf). Die folgenden Bilder öffnen die Originalaufnahmen; weitere aktuelle Screenshots, Regeln und Erklärungen stehen in den jeweiligen Spielanleitungen oben.

| Cannon Clash · Siegessequenz | Vault Cracker · Schloss geöffnet | Retro Combat · Combo | Mini Golf · Loch geschafft |
| --- | --- | --- | --- |
| [![Cannon Clash: Burg fällt, Sieger eingeblendet](docs/party-games/media/readme/cannon-clash-v3.16.1-winner.jpg)](docs/party-games/media/readme/cannon-clash-v3.16.1-winner.jpg) | [![Vault Cracker: Grün signalisiert das geöffnete Schloss](docs/party-games/media/readme/vault-cracker-v3.16.1-unlock.jpg)](docs/party-games/media/readme/vault-cracker-v3.16.1-unlock.jpg) | [![Retro Combat: Perfect Combo](docs/party-games/media/readme/retro-combat-v3.16.1-combo.jpg)](docs/party-games/media/readme/retro-combat-v3.16.1-combo.jpg) | [![Mini Golf: tatsächliches Einlochen](docs/party-games/media/readme/mini-golf-v3.16.1-hole.jpg)](docs/party-games/media/readme/mini-golf-v3.16.1-hole.jpg) |

Die folgenden älteren Referenzen bleiben zur Dokumentation der früheren Spielstände erhalten.

<a id="retro-combat-gameplay-demo-51-sekunden"></a> <a id="retro-combat-gameplay-vorschau-25-sekunden"></a> <a id="retro-combat-aktuelle-gameplay-demo-50-sekunden"></a> <a id="retro-combat-aktuelle-gameplay-demo-70-sekunden"></a> <a id="retro-combat-aktuelle-gameplay-demo-76-sekunden"></a>

## Retro Combat: Gameplay-Referenz v3.14.0 (55 Sekunden)

**Arcade-Duell · 2 Spieler · 8 Kämpfer.** Lokale Kämpfe mit Angriffs- und Heilungszielen, eigenen Spezialattacken und sichtbarem K.O. Die Details stehen in der [Spielanleitung](docs/party-games/games/retro-combat.md).

<p><a href="docs/party-games/media/readme/retro-combat-v3.14.0-contact.jpg"><img src="docs/party-games/media/readme/retro-combat-v3.14.0-contact.jpg" width="350" alt="Faustkontakt"></a> <a href="docs/party-games/media/readme/retro-combat-v3.14.0-airborne.jpg"><img src="docs/party-games/media/readme/retro-combat-v3.14.0-airborne.jpg" width="350" alt="Rückwärtsflug"></a></p> <p><a href="docs/party-games/media/readme/retro-combat-v3.14.0-prone.jpg"><img src="docs/party-games/media/readme/retro-combat-v3.14.0-prone.jpg" width="350" alt="Regungslos am Boden"></a> <a href="docs/party-games/media/readme/retro-combat-v3.14.0-rise.jpg"><img src="docs/party-games/media/readme/retro-combat-v3.14.0-rise.jpg" width="350" alt="Abgestütztes Aufstehen"></a></p> <p><a href="docs/party-games/media/readme/retro-combat-v3.14.0-block.jpg"><img src="docs/party-games/media/readme/retro-combat-v3.14.0-block.jpg" width="350" alt="Aufrechter Block"></a> <a href="docs/party-games/media/readme/retro-combat-v3.14.0-victory.jpg"><img src="docs/party-games/media/readme/retro-combat-v3.14.0-victory.jpg" width="350" alt="Matchsieger"></a></p>

[Gameplay-Referenz v3.14.0 mit Ton (Full HD, 54,6 s)](docs/party-games/media/retro-combat-demo-v3.14.0.mp4) · [Spielanleitung](docs/party-games/games/retro-combat.md)

<a id="vault-cracker-demo-video-32-sekunden"></a>
## Vault Cracker: historische Gameplay-Vorschau v3.11.0 (25 Sekunden)

**Tresor knacken · 1-8 Spieler · Gemeinsam oder gegeneinander.** Knackt die fünf Schlösser mit exakten Dart-Summen. Die vollständigen Regeln stehen in der [Spielanleitung](docs/party-games/games/vault-cracker.md). [Historische Bedienungsansicht (Optimierungsrunde 1)](docs/party-games/media/readme/vault-cracker-round1-controls.jpg).

<p><a href="docs/party-games/media/readme/vault-cracker-code.jpg"><img src="docs/party-games/media/readme/vault-cracker-code.jpg" width="350" alt="Exakt 1 Punkt fehlt zum nächsten Schloss" title="Exakt 1 Punkt fehlt zum nächsten Schloss"></a> <a href="docs/party-games/media/readme/vault-cracker-open.jpg"><img src="docs/party-games/media/readme/vault-cracker-open.jpg" width="350" alt="Vorzeitiger Sieger mit 1 von 5 Codes" title="Vorzeitiger Sieger mit 1 von 5 Codes"></a></p>
[Historische Gameplay-Vorschau ansehen (25 s)](https://github.com/user-attachments/assets/b7cc9383-b23b-409c-abee-a2885e3f36e5)

[Originalvideo mit Ton ansehen oder herunterladen (32 s)](https://raw.githubusercontent.com/thomasasen/autodarts-xconfig/main/docs/party-games/media/vault-cracker-demo-v3.11.0.mp4) · [Spielanleitung](docs/party-games/games/vault-cracker.md)
Screenshots: mit simulierten Würfen, nicht von einem echten Board. Historisches Video: xConfig 3.11.0 mit dem leisen Originalsoundtrack Code Red. [Musiklizenz und vollständige Quelle (GPL-2.0-only)](docs/party-games/music/code-red/README.md).
<a id="cannon-clash-demo-video-22-sekunden"></a>
## Cannon Clash: historische Gameplay-Vorschau (22 Sekunden)

**Burgen-Duell · 2-8 Spieler · Blau gegen Rot.** Darttreffer lösen sichtbare Kanonenangriffe aus. Die vollständigen Regeln stehen in der [Spielanleitung](docs/party-games/games/cannon-clash.md).

<p><a href="docs/party-games/media/readme/cannon-clash-attack.jpg"><img src="docs/party-games/media/readme/cannon-clash-attack.jpg" width="350" alt="BIG HIT mit T20: 60 Punkte und Burgschaden" title="BIG HIT mit T20: 60 Punkte und Burgschaden"></a> <a href="docs/party-games/media/readme/cannon-clash-victory.jpg"><img src="docs/party-games/media/readme/cannon-clash-victory.jpg" width="350" alt="ON FIRE x3: gegnerische Burg bei 0 XP" title="ON FIRE x3: gegnerische Burg bei 0 XP"></a></p>
[Historische Gameplay-Vorschau ansehen (22 s)](https://github.com/user-attachments/assets/0bbf811c-5c3e-41f0-b0dd-13d2bdef25fc)

[Originalvideo mit Ton ansehen oder herunterladen (22 s)](https://raw.githubusercontent.com/thomasasen/autodarts-xconfig/main/docs/party-games/media/cannon-clash-demo-v3.10.3.mp4) · [Spielanleitung](docs/party-games/games/cannon-clash.md)
Screenshots: mit simulierten Würfen, nicht von einem echten Board. Historisches Video: xConfig 3.10.3 mit originalen Spielgeräuschen.

<a id="mini-golf-gameplay-demo-52-sekunden"></a>
## Mini Golf: Gameplay-Referenz v3.15.1 (55 Sekunden)
**1-8 Spieler · 5/10/15/20 Löcher.** Zahl = Richtung, Ring = Kraft. Ab v3.15.1: feste aufrechte Dartscheiben-Rose, wechselnde perspektivische Bahnansicht, adaptive Nahsicht bis 4,5×, Windspur beim Double und kürzere Feuerspur beim Triple. Drei Darts pro Aufnahme (früher beenden nur bei Loch oder Schlaglimit); MISS zählt einen Schlag, der Ball bleibt liegen. SB/DB sind kurze/sehr kurze Putts direkt Richtung Loch. Gelb empfiehlt, blau bestätigt den tatsächlichen Dart.
<p><a href="docs/party-games/media/readme/mini-golf-navigation-s5.jpg"><img src="docs/party-games/media/readme/mini-golf-navigation-s5.jpg" width="350" alt="Nahsicht: S5 innen, feste Zahlenrose und tatsächlicher Zielweg"></a> <a href="docs/party-games/media/readme/mini-golf-navigation-wind.jpg"><img src="docs/party-games/media/readme/mini-golf-navigation-wind.jpg" width="350" alt="Kamerarückfahrt und tatsächlicher D12-Treffer mit Windspur"></a></p>

[Veröffentlichte Full-HD-Demo v3.15.1 (54,76 s)](docs/party-games/media/mini-golf-demo-navigation.mp4) · [Spielanleitung und alle fünf Welten](docs/party-games/games/mini-golf.md) · [Optionaler Grafik-Leistungsmodus](docs/party-games/games/mini-golf.md#optionale-grafikdarstellung-für-schwächere-geräte) · [Historische Demo v3.15.0 (52,3 s)](docs/party-games/media/mini-golf-demo-v3.15.0.mp4). Auszüge einer echten Browser-Simulation mit 37 gewerteten Darts und zwei Spielern über fünf Löcher; Originaleffekte, keine Musik, kein physischer Boardtest.

## Einheitliche Arcade-Bedienung

Cannon Clash, Vault Cracker, Retro Combat und Mini Golf verwenden dieselbe Spieler-Konfiguration: Name, Mensch oder Bot Stufe 1–11, bei Bots zusätzlich Tempo (realistisch oder schnell). Spielabhängige Auswahl wie Teams, Anzahl der Plätze und Fighter bleibt erhalten. Das echte Board ist vom Simulationsmodus getrennt; die lokalen Spielgrafiken werden nicht als native Dartboards erkannt. Retro Combat nutzt die gesamte Spielfläche, Vault Cracker passt Schrift und Anzeige an die Fensterhöhe an. Beim Schließen wird die unveränderte native Autodarts-Oberfläche wieder sichtbar. Bei Cannon Clash, Vault Cracker und Retro Combat erscheint eine sichtbare Aktivierungshilfe, wenn der Board Manager verbunden ist, aber die Wurferkennung gestoppt wurde, die den lokalen Board Manager in einer neuen Registerkarte öffnet. Dort die Erkennung manuell starten und anschließend die lokale Partie erneut verbinden.

[Gemeinsame Tastenhilfe, sichere Board-Pause, Vollbild und Bildschirm-Wachhaltung](docs/party-games/README.md#einheitliche-bedienung-der-lokalen-arcade-spiele). [Optimierungsrunde 2: Arcade-Abend, Probeturnus und Highlights](docs/party-games/arcade-optimization-round2-plan.md). [Konfigurationsprüfung Runde 3](docs/party-games/arcade-optimization-round3-config-plan.md). [Bot-Strategie und Fairness Runde 4](docs/party-games/arcade-optimization-jury-round4.md). [Bot-Vorausplanung und alle elf Stufen Runde 5](docs/party-games/arcade-optimization-jury-round5.md). [Historische Kandidatenprüfung 3.16.0 (nicht veröffentlicht)](docs/party-games/arcade-release-red-team-20270101.md). [Animationsüberarbeitung 3.16.1](docs/party-games/arcade-animation-red-team-r1.md).

## Installieren

1. Installiere [Tampermonkey](https://www.tampermonkey.net/) in Chrome/Chromium 111 oder neuer beziehungsweise Firefox 121 oder neuer.
2. Öffne die Erweiterungsdetails von Tampermonkey und aktiviere `Nutzerscripts zulassen` sowie `Zugriff auf Datei-URLs zulassen`.
3. Klicke auf den Installationsbutton:

   [![Installieren](https://img.shields.io/badge/Installieren-autodarts--xconfig.user.js-1f6feb?style=for-the-badge)](https://github.com/thomasasen/autodarts-xconfig/releases/latest/download/autodarts-xconfig.user.js)

4. Öffne die heruntergeladene Datei `autodarts-xconfig.user.js` und bestätige die Installation in Tampermonkey.
5. Lade `https://play.autodarts.com/` neu. Öffne rechts oben über dein Profilbild das Benutzermenü und wähle dort direkt unter `Legal` den Eintrag **xConfig**.

**Installiere immer nur die Datei `autodarts-xconfig.user.js`.** Der Button lädt automatisch die neueste stabile Version herunter.

Die ebenfalls bei GitHub Releases angebotene Datei `autodarts-xconfig.meta.js` ist nur für die automatische Update-Prüfung bestimmt und muss nicht heruntergeladen oder installiert werden.

![Tampermonkey Erweiterungseinstellungen](docs/screenshots/Erweiterung_Einstellung_Tempermonkey.png)

Wenn Tampermonkey einen Injection-Hinweis zeigt, aktiviere die dort empfohlene Browser-Einstellung:

![Tampermonkey Injection-Hinweis](docs/screenshots/tempermonkey-injection.png)

Die Screenshots und Bezeichnungen in dieser Anleitung stammen aus einem Chrome-/Chromium-Setup. In anderen Browsern können Menüpunkte und Schalter leicht anders heißen oder an einer etwas anderen Stelle liegen.

[Releases und Downloads](https://github.com/thomasasen/autodarts-xconfig/releases) · [Changelog](CHANGELOG.md)

## Was ist xConfig?

`autodarts-xconfig` ergänzt Autodarts um Themes, Animationen und kleine Komfortfunktionen. Du kannst damit das Spiel übersichtlicher machen und die Oberfläche nach deinem Geschmack anpassen.

Alles wird direkt im Spiel über **xConfig** eingestellt. Du findest den Eintrag rechts oben im Benutzermenü direkt unter `Legal`. Du musst nichts programmieren und keine Dateien ändern.

## Was bringt es mir?

- ein globaler Look aus Hintergrund, Schrift und fertigen Vorlagen
- besser sichtbare Hinweise für Checkouts, Spielerwechsel und Treffer
- Einstellungen direkt im Spiel statt in einzelnen Skripten
- ein eigenes globales Wallpaper sowie unabhängig gestaltbare Wurffeld-Darts

## Im Überblick

- Insgesamt `23` Module: `19` Anzeigen und Komfortfunktionen sowie `4` Designmodule.
- `↺ Zurücksetzen`: Setzt alle Einstellungen vollständig auf Standard zurück, deaktiviert alle Module, schaltet die Diagnose aus und entfernt globales Hintergrundbild sowie Dart-Upload.
- `Empfohlene Standards`: Übernimmt ausgewogene Presets, schaltet alle Module aus und lässt globales Wallpaper sowie Dart-Upload unangetastet.
- `Exportieren` / `Importieren`: Sichert Einstellungen als versioniertes JSON-Backup und übernimmt auch ältere oder teilweise inkompatible Backups fehlertolerant.
- Hintergrundbild: Die Kachel `Hintergrund` verwendet ein gemeinsames Wallpaper oder das Wallpaper der zuletzt angewendeten Vorlage in allen Spielansichten.
- Bildgröße: Für das globale Wallpaper gilt ein empfohlenes Limit von `1,5 MiB`; der separate Dart-Upload wird kompakter gespeichert.

## Was du zuerst lesen solltest

- Neu hier? Starte mit [Installieren](#installieren) und lies danach [Nach der Installation](#nach-der-installation).
- Wenn das Menü da ist, helfen dir [Wo finde ich was?](#wo-finde-ich-was), [So ist eine Kachel aufgebaut](#so-ist-eine-kachel-aufgebaut) und [So sieht das Einstellungsfenster aus](#so-sieht-das-einstellungsfenster-aus).
- Für einzelne Module nutzt du am schnellsten den [Modul-Finder](#modul-finder) oder direkt im Spiel den Button `📖 README`.
- Wenn du Updates verstehen oder neu anstoßen willst, gehe zu [Updates erkennen und installieren](#updates-erkennen-und-installieren).
- Nur wenn du am Repository arbeitest, ist der Abschnitt [Für Entwickler](#für-entwickler) relevant.

## Nach der Installation

Bei einer wirklich frischen Installation ohne vorhandene oder ältere xConfig-Einstellungen wird automatisch das Profil `Empfohlene Standards` angelegt. Dadurch sind ausgewogene Presets vorbereitet; alle Module bleiben zunächst ausgeschaltet. Eine bestehende Konfiguration bleibt dagegen unverändert und wird nicht mit dem empfohlenen Profil überschrieben.

1. Öffne rechts oben über dein Profilbild das Benutzermenü und wähle direkt unter `Legal` den Eintrag **xConfig**.
2. Stelle im Bereich `Design` Hintergrund, Schrift, Farben und das X01-Spiel-Layout ein oder wende eine Designvorlage an. Die übrigen Module findest du direkt darunter nach Spielbereich geordnet.
3. Nutze `↺ Zurücksetzen`, wenn du bewusst mit vollständig deaktivierten Modulen und ohne globales Wallpaper oder Dart-Upload beginnen möchtest.
4. Mit `Empfohlene Standards` kannst du das kuratierte Profil später erneut anwenden; eigenes Wallpaper und Dart-Upload bleiben dabei erhalten.

![Aktuelle AD xConfig Übersicht: Design](docs/screenshots/xconfig-overview-design.webp)

![Aktuelle AD xConfig Übersicht: Alle Modi](docs/screenshots/xconfig-overview-allmodes.webp)

![Aktuelle AD xConfig Übersicht: X01](docs/screenshots/xconfig-overview-x01.webp)

![Aktuelle AD xConfig Übersicht: Cricket / Tactics](docs/screenshots/xconfig-overview-cricket.webp)

![Aktuelle AD xConfig Übersicht: Party-Spiele](docs/screenshots/xconfig-overview-party.webp)

### Wo öffne ich xConfig?

Klicke rechts oben auf dein Profilbild. Im seitlichen Benutzermenü steht **xConfig** direkt unter `Legal` und unmittelbar vor dem Bereich `Tools for Autodarts`.

## Wenn AD xConfig nicht erscheint

1. In Tampermonkey prüfen, ob `autodarts-xconfig` installiert und aktiviert ist.
2. `https://play.autodarts.com/` beziehungsweise die noch verwendete `.io`-Adresse vollständig neu laden.
3. In den Browsererweiterungen bei Tampermonkey `Nutzerscripts zulassen` und `Zugriff auf Datei-URLs zulassen` aktivieren.
4. Falls Tampermonkey beim Installieren oder Aktualisieren einen zusätzlichen Tab geöffnet hat, die Installation dort vollständig bestätigen.
5. Wenn ein Injection-Hinweis erscheint, die empfohlene Browser-Einstellung übernehmen.
6. Danach rechts oben das Benutzermenü über das Profilbild öffnen und direkt unter `Legal` nach **xConfig** suchen.

## Wo finde ich was?

- `Design`: Fertige Designvorlagen, Hintergrund, Schrift, Farben und das X01-Spiel-Layout.
- `Alle Modi`: Anzeigen, Darts, Treffermarkierungen und Komfortfunktionen für alle Spielmodi.
- `X01`: Checkout, Restscore, BUST und Board-Zoom.
- `Cricket / Tactics`: Ziel- und Matrixeffekte für beide Spielmodi.
- `Party-Spiele`: Spezielle Anzeigen für Party-Spiele wie Cannon Clash.
- `⚙ Einstellungen`: Mit diesem Button öffnest du die Einstellungen einer Kachel.
- `📖 README`: Mit diesem Button öffnest du die GitHub-README direkt an der passenden Modulstelle in einem neuen Tab.
- An/Aus-Schalter: Hier schaltest du ein Modul direkt ein oder aus. Die Aktionskachel `Vorlagen` hat bewusst keinen Schalter.

## Der obere Bereich im Menü

- `Zurück`: Schließt xConfig und stellt die zuvor geöffnete Autodarts-Seite einschließlich ihrer Filter in der Adresse wieder her.
- `↺ Zurücksetzen`: Setzt alle Einstellungen vollständig auf Standard zurück. Alle Module werden deaktiviert, die Diagnose wird ausgeschaltet und globales Hintergrundbild sowie Dart-Upload werden entfernt.
- `Empfohlene Standards`: Übernimmt ausgewogene Presets, schaltet alle Module aus und lässt globales Wallpaper sowie Dart-Upload unangetastet.
- `Exportieren`: Erstellt ein lokales JSON-Backup. Eigenes Wallpaper und Dart-Bild sind standardmäßig enthalten, können für eine kleinere Datei aber abgewählt werden.
- `Importieren`: Prüft ein Backup vor dem Speichern und zeigt, welche Einstellungen übernommen, migriert oder ausgelassen werden.
- Versionsstatus: Hier siehst du, ob deine Version aktuell ist, ob ein Update verfügbar ist oder ob die Update-Prüfung fehlgeschlagen ist.
- `Changelog` / `Was ist neu?`: Öffnet direkt die veröffentlichten Änderungen auf GitHub in einem neuen Tab.
- `Neu prüfen`: Startet sofort eine neue Update-Prüfung.
- Die native Autodarts-Kopfzeile bleibt sichtbar; alle fünf xConfig-Bereiche sind gleichzeitig geöffnet.

## Einstellungen exportieren und importieren

Mit `Exportieren` lädst du ein versioniertes Backup aller AD xConfig Einstellungen herunter. Das Backup enthält keine Autodarts-Anmeldedaten und wird nicht an einen externen Dienst übertragen. Wenn `Eigenes Wallpaper und Dart-Bild einschließen` aktiv ist, werden auch lokal gespeicherte Bilder mitgesichert; dadurch kann die Datei deutlich größer werden.

Beim `Importieren` wird die ausgewählte JSON-Datei zuerst vollständig geprüft. Der Prüfbericht zeigt gültige, migrierte und nicht mehr unterstützte Einstellungen einzeln an. Ein veraltetes oder aus einer neueren Version stammendes Feature bricht den Import nicht ab: kompatible Einstellungen werden weiterhin übernommen, unbekannte oder ungültige Werte werden ausgelassen.

- `Sicher zusammenführen`: Überschreibt nur gültige Werte aus dem Backup. Fehlende oder inkompatible Einstellungen behalten ihren aktuellen Stand.
- `Vollständig ersetzen`: Beginnt bei den heutigen Standards und wendet danach alle gültigen Backup-Werte an. Bilddaten, die im Export ausdrücklich nicht enthalten waren, bleiben erhalten.

Erst `Import bestätigen` schreibt die geprüfte Konfiguration. Bei unlesbarem JSON, einer unbekannten Grundstruktur oder einem Speicherfehler bleibt die aktuelle Konfiguration unverändert.

## Updates erkennen und installieren

1. AD xConfig prüft direkt beim Start und danach regelmäßig im Hintergrund, ob auf GitHub eine neuere Version verfügbar ist. Wegen Zwischenspeicherung wird ohne Klick auf `Neu prüfen` höchstens ungefähr einmal pro Stunde wirklich online verglichen.
2. Wenn ein Update verfügbar ist, erscheinen ein orangefarbener Punkt am Menüpunkt **xConfig** im Benutzermenü und die Meldung `Update verfügbar` im geöffneten xConfig-Menü.
3. `Was ist neu?` öffnet den Changelog, damit du die Änderungen vor der Installation prüfen kannst.
4. `Update installieren` öffnet die vollständige Userscript-Datei. Bestätige anschließend die Aktualisierung in Tampermonkey.

Die automatische Versionsprüfung lädt nur die kleine Metadaten-Datei; das vollständige Userscript wird erst bei einer tatsächlichen Installation oder Aktualisierung abgerufen. Bestehende ältere Installationen bleiben über die dauerhafte Raw-Kompatibilitätsadresse updatefähig und können Zwischenversionen überspringen. Für eine manuelle Neuinstallation verwendest du den Abschnitt [Installieren](#installieren).

Alle stabil veröffentlichten Versionen findest du unter [GitHub Releases](https://github.com/thomasasen/autodarts-xconfig/releases). Der [Changelog](CHANGELOG.md) beschreibt die Änderungen der einzelnen Versionen.

## So ist eine Kachel aufgebaut

![Beispiel für eine AD xConfig Kachel](docs/screenshots/xconfig-card-wurfanzeige.webp)

- Oben siehst du eine abgegrenzte Vorschau; darunter steht die Überschrift des Moduls.
- Darunter steht eine kurze Beschreibung, was das Modul macht.
- `Gilt für` zeigt dir, in welchen Spielmodi das Modul gedacht ist.
- Die Zahl bei `Einstellungen` zeigt, wie viele Einstellmöglichkeiten es gibt.
- `⚙ Einstellungen` öffnet das Einstellungsfenster dieser Kachel.
- `📖 README` öffnet die GitHub-README direkt an der passenden Modulstelle.
- Der Hinweis unten zeigt bei `Hintergrund` zum Beispiel an, ob schon ein eigenes Wallpaper gespeichert ist.
- Der An/Aus-Schalter oben rechts aktiviert das jeweilige Modul; `Designvorlagen` ist stattdessen eine reine Aktionskachel ohne Schalter.

## So sieht das Einstellungsfenster aus

![AD xConfig Einstellungsfenster](docs/screenshots/xconfig-settings-wurfanzeige.webp)

- Oben findest du wieder den Button `📖 README`, der die GitHub-README direkt beim gerade geöffneten Modul öffnet.
- Die Einstellungen sind in Gruppen aufgeteilt, damit du nicht alles auf einmal suchen musst.
- Viele Gruppen funktionieren wie eine Einzelauswahl. Meist ist pro Gruppe nur eine Option gleichzeitig aktiv.
- Die aktuell ausgewählte Option ist mit `Aktuell` markiert.
- Manche Einstellungen sind einfache An/Aus-Schalter.
- `Diagnose` ist nur für Entwicklung und Fehlersuche gedacht. Diese Option nur aktivieren, wenn du ausdrücklich dazu aufgefordert wirst. Sonst kann es zu unerwünschten Nebeneffekten kommen.

## Globales Hintergrundbild

![Theme-Hintergrundbild in AD xConfig](docs/screenshots/xconfig-settings-background.webp)

In der Kachel `Hintergrund` kannst du ein eigenes Hintergrundbild hochladen und später wieder entfernen. Das Bild gilt für alle Spielansichten unter `/matches`. Empfohlen ist ein Bild bis `1,5 MiB`, damit Upload und Speicherung im Browser stabil bleiben.

Eine Designvorlage kann das eigene Hintergrundbild durch ihr mitgeliefertes Bild ersetzen und aktiviert dabei `Hintergrund` und `Schrift & Farben`. Die Darts in der Wurfanzeige bleiben von Designvorlagen unverändert.

Den globalen Hintergrund kannst du zusätzlich anpassen:

- `Bildanpassung`: Hier legst du fest, wie das Bild platziert wird.
- `Sichtbarkeit des Hintergrundbilds`: Hier regelst du, wie stark das Bild sichtbar bleibt.
- `Durchsichtigkeit der Spielerfelder`: Hier bestimmst du, wie stark die Spielerfelder den Hintergrund durchlassen.

Hinweis: Die Option `Diagnose` ist in allen Modulen nur für Fehlersuche gedacht. Im normalen Spielbetrieb sollte sie deaktiviert bleiben.

## Bildschirmprofile und Community-Designs

`Spiel-Layout` bietet neben `Bisheriges Layout` die Profile `Automatisch`, `Desktop`, `TV / Fernansicht` und `Hochformat`. Bestehende Einstellungen bleiben beim bisherigen Layout. Automatisch verwendet bei weniger als 900 Pixel verfügbarer Breite oder einem höheren als breiten Fenster das Hochformat. Board-Anteil, Textgröße und Nebenanzeigen sind einstellbar. Die Profile arbeiten mit den gemeinsamen Spieler-/Tabellenflächen der Spielmodi; bei einer unbekannten oder unvollständigen Oberfläche bleibt die native Anordnung erhalten.

`Livebild optimieren` schärft ausschließlich das vorhandene Board-Kamerabild. `Dezent` entspricht Stärke 30, `Deutlich` Stärke 60. Die Darterkennung bleibt unverändert. Stärke 0 lässt das Bild unbearbeitet; hohe Werte können Bildrauschen verstärken. Die tatsächliche Wirkung und Grafikleistung hängen von Kamera, Browser und Hardware ab.

Unter `Schrift & Farben` ergänzt ein optionaler Glow den aktiven Spieler beziehungsweise Cricket-Spaltenkopf. Er kann gleichmäßig leuchten oder sanft pulsieren; bei reduzierter Bewegung bleibt er gleichmäßig. Surrounds werden nicht mehr angezeigt; beim Import einer älteren Konfiguration bleibt eine gespeicherte Surround-Einstellung erhalten, ohne einen Rahmen zu zeigen.

Die Vorlagen enthalten zusätzlich 78 aktuelle öffentliche Designs aus Autodarts Layouts, mit Suche nach Name, Autor und Format. Es sind an xConfig angepasste Vorlagen. Ein Vorlagenwechsel verändert Hintergrund, Schrift und Farben. `Glow übernehmen` ist zunächst ausgeschaltet; ein zugeordnetes Extra wird nur bei ausdrücklicher Auswahl übernommen. Bildschirmprofil, Livebildfilter und Spieleffekte bleiben erhalten. Kontextabhängige Bilder für Cricket und Hochformat werden bei Bedarf geladen; ein Vorlagen-Menübild wird nur mit `Menühintergrund der Vorlage anwenden` aktiviert.

Die Galerie verwendet kleine, mitgelieferte Vorschaubilder und funktioniert sofort offline. Vollständige Hintergrundbilder werden erst beim Aktivieren beziehungsweise beim Wechsel in einen noch nicht gespeicherten Bildkontext geladen. Sie stammen aus dem zur xConfig-Version gehörenden festen GitHub-Release-Tag. Nach erfolgreicher Prüfsummenprüfung und Speicherung im Tampermonkey-Speicher sind geladene Motive auch nach Reload und xConfig-Updates offline verfügbar, solange ihr Bildinhalt unverändert bleibt. Bei Download- oder Speicherfehlern bleibt die bisherige Darstellung erhalten und xConfig zeigt einen Fehler mit erneuter Versuchsmöglichkeit. Der Bildspeicher ist von den Einstellungen getrennt; Einstellungsbackups behalten Bildschlüssel, eigene Uploads werden weiterhin nach der bisherigen Exportoption behandelt. Auf einem neuen Gerät werden die benötigten Bibliotheksbilder erneut geladen.

Herkunft und Importverfahren sind unter [Community-Designs](src/assets/theme-presets/community/README.md) dokumentiert. Alle neuen Effekte sind standardmäßig ausgeschaltet. Die Kompatibilität wird durch gezielte DOM- und Konfigurationstests abgesichert; eine Liveprüfung aller Spielmodi und Hardwarekonfigurationen ist damit nicht ersetzt.

<!-- xconfig-generated:start -->
## Modul-Finder

Wähle den Spielmodus oder den gewünschten sichtbaren Effekt und öffne anschließend die passende Kurzbeschreibung.

| Modul | Bereich | Geeignet für | Kurz erklärt |
| --- | --- | --- | --- |
| [Livebild optimieren](#live-board-enhancement) | Funktion | `alle Modi` | Schärft das vorhandene Board-Livebild mit einstellbarer Stärke. |
| [Browser-Anzeige](#browser-display) | Funktion | `alle Modi` | Stufenloser Browser-Zoom und optionales Vollbild beim Spielstart. |
| [Designvorlagen](#theme-global-presets) | Aktion | `alle Modi` | Fertige Vorlagen für globalen Hintergrund und globale Schrift. |
| [Hintergrund](#theme-global-background) | Design | `alle Modi` | Globales Wallpaper und transparente Spielerfelder für alle Spielansichten. |
| [Schrift & Farben](#template-global-typography) | Design | `alle Modi` | Globale Schrift, Textfarben und eine separate Restscore-Größe für Spielerkarten. |
| [Spiel-Layout](#theme-game-layout) | Design | `alle Modi` | Passt die Spielansicht an Desktop, TV oder Hochformat an und erhält das bisherige X01-Layout. |
| [Dartboard-Design](#bot-board-style) | Funktion | `alle Modi` | Zeigt eines von zehn bekannten Board-Designs entweder nur während Bot-Zügen oder auf allen unterstützten Match-Boards. |
| [X01-Restscore](#animation-autodarts-animate-checkout-score-highlight) | Funktion | `X01` | Gestaltet den X01-Restscore mit Finish-Hervorhebung und einem unabhängig schaltbaren Fortschrittsbalken. |
| [Checkout-Ziele hervorheben](#animation-autodarts-animate-checkout-target-highlights) | Funktion | `X01` | Markiert Checkout-Ziele direkt am Board, statt sie nur im Text zu zeigen. |
| [Automatischer Board-Zoom](#animation-autodarts-animate-tv-board-zoom) | Funktion | `X01` | Zoomt in X01 bei Checkout- und sinnvollen Setup-Zielen TV-artig auf das Board. |
| [Checkout-Vorschlag gestalten](#animation-autodarts-checkout-suggestion-styles) | Funktion | `X01` | Vergrößert die Turn-Felder sofort und hebt Checkout-Hinweise theme-kompatibel hervor. |
| [Überworfen (BUST) hervorheben](#animation-autodarts-x01-bust-active-player-highlight) | Funktion | `X01` | Ersetzt den nativen BUST-Effekt durch eine rote Glasbruch-Markierung auf dem gewählten Bereich oder am Darts-Einschlag. |
| [AVG-Trend anzeigen](#animation-autodarts-animate-avg-trend-arrow) | Funktion | `alle Modi` | Zeigt die AVG-Richtung mit einem kurzen Pfeil direkt an der Anzeige. |
| [Cricket-/Tactics-Tabelle](#cricket-tactics-layout) | Funktion | `Cricket`, `Tactics` | Gestaltet die Cricket-/Tactics-Tabelle mit passendem Layout, Zustandsfarben und Trefferfeedback. |
| [Cricket-Ziele hervorheben](#animation-autodarts-animate-cricket-target-highlighter) | Funktion | `Cricket`, `Tactics` | Zeigt Cricket- und Tactics-Zustände direkt auf dem Board statt nur in der Matrix. |
| [Board-Treffermarkierungen](#animation-autodarts-animate-dartboard-marker-highlight) | Funktion | `alle Modi` | Gestaltet Treffer auf dem Board mit hervorgehobenen Markern und optionalen Dart-Bildern. |
| [Hinweis: Darts entfernen](#animation-autodarts-animate-take-out-darts-alert) | Funktion | `alle Modi` | Macht den Hinweis zum Entfernen der Darts mit einer großen Grafik auffälliger. |
| [Ton bei Single Bull](#animation-autodarts-animate-single-bull-hit-sound) | Funktion | `alle Modi` | Spielt bei Single Bull einen kurzen Ton zur akustischen Rückmeldung ab. |
| [Wurfanzeige](#animation-autodarts-animate-turn-score-counter) | Funktion | `alle Modi` | Gestaltet Dart-Symbole, Trefferfeedback und die animierte Wurfsumme in einer gemeinsamen Kachel. |
| [Cannon Clash (Demo)](#cannon-clash-demo) | Funktion | `alle Modi` | Cannon Clash mit lokalen Spielern, Bots und experimentellem Board-Modus. |
| [Vault Cracker (Lokal)](#vault-cracker-lokal) | Funktion | `alle Modi` | Vault Cracker mit lokalen Spielern, Bots, Battle und Collab. |
| [Retro Combat (Lokal)](#retro-combat-lokal) | Funktion | `alle Modi` | Retro Combat: Arcade-Dart-Duell mit Menschen und Bots. |
| [Mini Golf (Lokal)](#mini-golf-lokal) | Funktion | `alle Modi` | Mini Golf: Richtung durch Zahl, Kraft durch Ring. |

## Empfohlene Standards

Die Aktion `Empfohlene Standards` übernimmt ausgewogene Presets, schaltet alle Module aus und lässt globales Wallpaper sowie Dart-Upload unangetastet.

[Vollständiges Profil der empfohlenen Standards](docs/FEATURES.md#empfohlene-standards)

## Design

<a id="theme-global-presets"></a>

### Designvorlagen

- Gilt für: `alle Modi`
- Was macht es sichtbar? Wendet Hintergrundbild, Schrift und Farben gemeinsam an, ohne die Darts in der Wurfanzeige zu verändern.
- Wann sinnvoll? Wenn du einen vollständigen Look mit einem Klick auswählen möchtest.

[Alle Einstellungen und Optionen in der Feature-Referenz](docs/FEATURES.md#theme-global-presets)

![Designgalerie aus dem aktuellen xConfig-Renderer (Test-Fixture)](docs/screenshots/xconfig-settings-design-gallery.webp)

<a id="theme-global-background"></a>

### Hintergrund

- Gilt für: `alle Modi`
- Was macht es sichtbar? Steuert ein gemeinsames Hintergrundbild und die Transparenz der Spielerfelder unter /matches.
- Wann sinnvoll? Wenn alle Spielvarianten denselben Hintergrund erhalten sollen.

[Alle Einstellungen und Optionen in der Feature-Referenz](docs/FEATURES.md#theme-global-background)

![Globales Hintergrundbild: aktuelle Einstellungen (Test-Fixture)](docs/screenshots/xconfig-settings-background.webp)

<a id="template-global-typography"></a>

### Schrift & Farben

- Gilt für: `alle Modi`
- Was macht es sichtbar? Wendet Schrift und Farben auf ausgewählte Bereiche an, kann aktive Spielerkarten einfärben und skaliert den X01-Restscore unabhängig von Namen und Statistiken.
- Wann sinnvoll? Wenn Scores, Würfe oder Namen einheitlich lesbar sein oder X01-Restscores separat hervorgehoben werden sollen.

[Alle Einstellungen und Optionen in der Feature-Referenz](docs/FEATURES.md#template-global-typography)

![Globale Schrift](docs/screenshots/template-theme-global-typography-xConfig.png)

<a id="theme-game-layout"></a>

### Spiel-Layout

- Gilt für: `alle Modi`
- Was macht es sichtbar? Bildschirmprofile ordnen Spieler oder Tabelle und Board passend zum verfügbaren Platz an. Unklare Oberflächen bleiben unverändert.
- Wann sinnvoll? Wenn das Board im Querformat möglichst groß sein und trotzdem jeder Spieler schnell erfassbar bleiben soll.

[Alle Einstellungen und Optionen in der Feature-Referenz](docs/FEATURES.md#theme-game-layout)

![Bildschirmprofile: aktuelle Einstellungen (Test-Fixture)](docs/screenshots/xconfig-settings-screen-profiles.webp)

## Alle Modi

<a id="live-board-enhancement"></a>

### Livebild optimieren

- Gilt für: `alle Modi`
- Was macht es sichtbar? Verbessert Schärfe und Kontrast des angezeigten Kamerabilds. Die Darterkennung bleibt unverändert.
- Wann sinnvoll? Wenn das Livebild auf dem Spielmonitor zu weich wirkt.

[Alle Einstellungen und Optionen in der Feature-Referenz](docs/FEATURES.md#live-board-enhancement)

![Livebild optimieren: aktuelle Einstellungen (Test-Fixture)](docs/screenshots/xconfig-settings-live-picture.webp)

<a id="browser-display"></a>

### Browser-Anzeige

- Gilt für: `alle Modi`
- Was macht es sichtbar? Der Browser-Zoom passt die gesamte Autodarts-Anzeige an Bildschirmgröße und Auflösung an. Vollbild wird nur beim Öffnen eines Matches angefragt.
- Wann sinnvoll? Wenn die native Anzeige auf deinem Monitor zu klein oder zu groß wirkt.

[Alle Einstellungen und Optionen in der Feature-Referenz](docs/FEATURES.md#browser-display)

<a id="bot-board-style"></a>

### Dartboard-Design

- Gilt für: `alle Modi`
- Was macht es sichtbar? Die native Board-Fläche wird durch ein ausgewähltes, lokal eingebettetes Board-Design ersetzt.
- Wann sinnvoll? Wenn Bot-Partien ein eigenes Board erhalten sollen oder du dasselbe Board-Design in allen unterstützten Matches verwenden möchtest.

[Alle Einstellungen und Optionen in der Feature-Referenz](docs/FEATURES.md#bot-board-style)

![Board-Design: aktuelle Einstellungen (Test-Fixture)](docs/screenshots/xconfig-settings-dartboard-design.webp)

<a id="animation-autodarts-animate-avg-trend-arrow"></a>
<a id="animation-autodarts-animate-average-trend-arrow"></a>

### AVG-Trend anzeigen

- Gilt für: `alle Modi`
- Was macht es sichtbar? Ein kleiner Pfeil direkt am AVG zeigt kurz die Trendrichtung.
- Wann sinnvoll? Wenn du Formwechsel während eines Legs schnell am AVG erkennen möchtest.

[Alle Einstellungen und Optionen in der Feature-Referenz](docs/FEATURES.md#animation-autodarts-animate-avg-trend-arrow)

![AVG-Trend anzeigen](docs/screenshots/animation-average-trend-arrow.png)

<a id="animation-autodarts-animate-dartboard-marker-highlight"></a>
<a id="animation-autodarts-animate-dart-marker-emphasis"></a>
<a id="animation-autodarts-animate-dart-marker-replacer"></a>
<a id="animation-autodarts-animate-dart-marker-darts"></a>

### Board-Treffermarkierungen

- Gilt für: `alle Modi`
- Was macht es sichtbar? Eine gemeinsame Kachel bietet native Treffermarker und Dart-Bilder mit getrennten Schaltern.
- Wann sinnvoll? Wenn die Standardmarker zu klein oder zu unauffällig sind.

[Alle Einstellungen und Optionen in der Feature-Referenz](docs/FEATURES.md#animation-autodarts-animate-dartboard-marker-highlight)

![Board-Treffermarkierungen: zwei unabhängige Schalter (Test-Fixture)](docs/screenshots/xconfig-card-board-markers.webp)

<a id="animation-autodarts-animate-take-out-darts-alert"></a>
<a id="animation-autodarts-animate-remove-darts-notification"></a>

### Hinweis: Darts entfernen

- Gilt für: `alle Modi`
- Was macht es sichtbar? Der Hinweis zum Entfernen der Darts wird als große Grafik deutlich präsenter dargestellt.
- Wann sinnvoll? Wenn der Standardhinweis zu leicht übersehen wird.

[Alle Einstellungen und Optionen in der Feature-Referenz](docs/FEATURES.md#animation-autodarts-animate-take-out-darts-alert)

![Hinweis: Darts entfernen](docs/screenshots/animation-remove-darts-notification.png)

<a id="animation-autodarts-animate-single-bull-hit-sound"></a>
<a id="animation-autodarts-animate-single-bull-sound"></a>

### Ton bei Single Bull

- Gilt für: `alle Modi`
- Was macht es sichtbar? Bei Single Bull hörst du einen kurzen Ton; grafisch bleibt das Spiel unverändert.
- Wann sinnvoll? Wenn du Single Bull akustisch schneller bestätigen möchtest, ohne auf eine zusätzliche Animation zu achten.

[Alle Einstellungen und Optionen in der Feature-Referenz](docs/FEATURES.md#animation-autodarts-animate-single-bull-hit-sound)

<a id="animation-autodarts-animate-turn-score-counter"></a>
<a id="turn-dart-display"></a>
<a id="animation-autodarts-animate-special-hit-highlights"></a>
<a id="animation-autodarts-animate-triple-double-bull-hits"></a>
<a id="animation-autodarts-animate-turn-points-count"></a>

### Wurfanzeige

- Gilt für: `alle Modi`
- Was macht es sichtbar? Dart-Symbole, Trefferfarben und Animationen der Wurfsumme lassen sich unabhängig einstellen.
- Wann sinnvoll? Wenn du Punktwechsel im Spielbild leichter verfolgen möchtest.

[Alle Einstellungen und Optionen in der Feature-Referenz](docs/FEATURES.md#animation-autodarts-animate-turn-score-counter)

![Wurfanzeige: Darts, Treffer und Animation getrennt (Test-Fixture)](docs/screenshots/xconfig-card-wurfanzeige.webp)

## X01

<a id="animation-autodarts-animate-checkout-score-highlight"></a>
<a id="animation-autodarts-animate-checkout-score-pulse"></a>
<a id="animation-autodarts-x01-remaining-score-bar"></a>
<a id="animation-autodarts-x01-score-progress"></a>

### X01-Restscore

- Gilt für: `X01`
- Was macht es sichtbar? Eine gemeinsame Kachel bietet die Hervorhebung der aktiven Restpunktzahl und einen Restscore-Balken je Spieler.
- Wann sinnvoll? Wenn du Checkout-Momente schneller am Score erkennen möchtest.

[Alle Einstellungen und Optionen in der Feature-Referenz](docs/FEATURES.md#animation-autodarts-animate-checkout-score-highlight)

![X01-Restscore: zwei unabhängige Schalter (Test-Fixture)](docs/screenshots/xconfig-card-x01-score.webp)

<a id="animation-autodarts-animate-checkout-target-highlights"></a>
<a id="animation-autodarts-animate-checkout-board-targets"></a>

### Checkout-Ziele hervorheben

- Gilt für: `X01`
- Was macht es sichtbar? Unter `180` wird das nächste sinnvolle Checkout-Ziel direkt am virtuellen Board markiert.
- Wann sinnvoll? Wenn du in der Checkout-Phase immer direkt am Board sehen willst, welches Feld als Nächstes sinnvoll ist.

[Alle Einstellungen und Optionen in der Feature-Referenz](docs/FEATURES.md#animation-autodarts-animate-checkout-target-highlights)

![Checkout-Ziele hervorheben](docs/screenshots/animation-checkout-board-targets.png)

<a id="animation-autodarts-animate-tv-board-zoom"></a>

### Automatischer Board-Zoom

- Gilt für: `X01`
- Was macht es sichtbar? Bei klaren X01-Zielsituationen zoomt die Ansicht auf relevante Board-Bereiche und hält den Fokus in sinnvollen Finish-Momenten stabil. Optional fährt `Cinematic` mit sanftem Anlauf und Abbremsen wie eine Zoomlinse ein und aus.
- Wann sinnvoll? Wenn du bei dritten Darts und Finishes mehr Fokus auf Zielbereiche willst, aber bei Korrekturen schnell wieder die ganze Scheibe brauchst.

[Alle Einstellungen und Optionen in der Feature-Referenz](docs/FEATURES.md#animation-autodarts-animate-tv-board-zoom)

![Automatischer Board-Zoom](docs/screenshots/animation-tv-board-zoom.png)

<a id="animation-autodarts-checkout-suggestion-styles"></a>
<a id="animation-autodarts-style-checkout-suggestions"></a>

### Checkout-Vorschlag gestalten

- Gilt für: `X01`
- Was macht es sichtbar? Die drei Turn-Felder werden bei Aktivierung größer; sichtbare Checkout-Empfehlungen erhalten den gewählten Akzentstil.
- Wann sinnvoll? Wenn du größere Turn-Felder und klar erkennbare Checkout-Routen möchtest, ohne dein Theme zu übergehen.

[Alle Einstellungen und Optionen in der Feature-Referenz](docs/FEATURES.md#animation-autodarts-checkout-suggestion-styles)

![Checkout-Vorschlag gestalten](docs/screenshots/animation-style-checkout-suggestions.png)

<a id="animation-autodarts-x01-bust-active-player-highlight"></a>

### Überworfen (BUST) hervorheben

- Gilt für: `X01`
- Was macht es sichtbar? Bei sichtbarem `BUST` wird der native Animationseffekt in der aktiven X01-Spielerkarte ausgeblendet und durch die xConfig-Markierung auf der Spielerkachel, dem Board oder der gesamten Spielfläche ersetzt. Die Option `Bildschirm – Darts-Einschlag` verwendet zuerst die tatsächlich gerenderte Position des letzten Darts und zeigt dort Einschlagloch und Glasrisse; fehlt der Marker, dienen übermittelte Koordinaten und zuletzt die Boardmitte als Fallback. Board- und Vollbild-Overlay lassen sich mit einem Klick für den aktuellen BUST ausblenden. BUST-Anzeige und roter Rahmen des Zugbereichs bleiben erhalten.
- Wann sinnvoll? Wenn ein Überwurf je nach Bildschirmaufbau lokal oder besonders großflächig auffallen soll.

[Alle Einstellungen und Optionen in der Feature-Referenz](docs/FEATURES.md#animation-autodarts-x01-bust-active-player-highlight)

![Überworfen (BUST) hervorheben](docs/screenshots/x01-bust-active-player-highlight.webp)

## Cricket / Tactics

<a id="cricket-tactics-layout"></a>
<a id="animation-autodarts-animate-cricket-grid-status-effects"></a>
<a id="animation-autodarts-animate-cricket-grid-fx"></a>

### Cricket-/Tactics-Tabelle

- Gilt für: `Cricket`, `Tactics`
- Was macht es sichtbar? Eine gemeinsame Tabellenkachel bietet Layout und Status/Effekte mit getrennten Schaltern.
- Wann sinnvoll? Wenn du die Tabelle besser lesen und Fortschritt sowie Gegnerdruck schneller erkennen möchtest.

[Alle Einstellungen und Optionen in der Feature-Referenz](docs/FEATURES.md#cricket-tactics-layout)

![Cricket-/Tactics-Tabelle: Layout, Zustände und Feedback (Test-Fixture)](docs/screenshots/xconfig-card-cricket-table.webp)

<a id="animation-autodarts-animate-cricket-target-highlighter"></a>
<a id="animation-autodarts-animate-cricket-highlighter"></a>

### Cricket-Ziele hervorheben

- Gilt für: `Cricket`, `Tactics`
- Was macht es sichtbar? Zielzustände und Drucksituationen werden direkt am Board sichtbar.
- Wann sinnvoll? Wenn du in Cricket oder Tactics schneller sehen möchtest, welche Ziele offen, scorable, unter Druck oder bereits erledigt sind.

[Alle Einstellungen und Optionen in der Feature-Referenz](docs/FEATURES.md#animation-autodarts-animate-cricket-target-highlighter)

![Cricket-Ziele hervorheben](docs/screenshots/animation-cricket-target-highlighter.png)

## Party-Spiele

<a id="cannon-clash-demo"></a>

### Cannon Clash (Demo)

- Gilt für: `alle Modi`
- Was macht es sichtbar? Lokale Partien für 2–8 Menschen und Bots: Spieler auswählen, Teams mischen und standardmäßig am echten lokalen Board spielen; die simulierte Demo ist separat.
- Wann sinnvoll? Wenn du Cannon Clash lokal mit Freunden oder Bots spielen oder ein echtes Board experimentell anbinden möchtest.

[Alle Einstellungen und Optionen in der Feature-Referenz](docs/FEATURES.md#cannon-clash-demo)

<a id="vault-cracker-lokal"></a>

### Vault Cracker (Lokal)

- Gilt für: `alle Modi`
- Was macht es sichtbar? Eigenständiges lokales Party-Spiel für 1–8 Teilnehmer: fünf Codes exakt treffen, gemeinsam oder gegeneinander; echtes lokales Board oder separate Simulation.
- Wann sinnvoll? Wenn du auf dem Dartboard oder in der Simulation gemeinsam oder im Wettkampf Zielcodes knacken möchtest.

[Alle Einstellungen und Optionen in der Feature-Referenz](docs/FEATURES.md#vault-cracker-lokal)

<a id="retro-combat-lokal"></a>

### Retro Combat (Lokal)

- Gilt für: `alle Modi`
- Was macht es sichtbar? Zwei Teilnehmer treten mit wechselnden Angriffs- und Erholungszielen gegeneinander an, bis die vereinbarte Rundenzahl gewonnen ist. Echtes lokales Board oder separate Simulation.
- Wann sinnvoll? Wenn du ein lokales, abwechslungsreiches Dart-Duell gegen Freunde oder Bots spielen möchtest.

[Alle Einstellungen und Optionen in der Feature-Referenz](docs/FEATURES.md#retro-combat-lokal)

<a id="mini-golf-lokal"></a>

### Mini Golf (Lokal)

- Gilt für: `alle Modi`
- Was macht es sichtbar? 1–8 Spieler und Bots; 5/10/15/20 Bahnen mit optionaler Fünf-Welten-Kurvenrunde, Abschluss am Flipper. Echtes lokales Board mit eindeutiger Ringzone oder separate Simulation.
- Wann sinnvoll? Für ein taktisches Dart-Minigolfspiel mit wenigen Schlägen.

[Alle Einstellungen und Optionen in der Feature-Referenz](docs/FEATURES.md#mini-golf-lokal)
<!-- xconfig-generated:end -->

## Retro Combat: Dart-Duell im Arcade-Stil

Ab xConfig 3.12.0 findest du die eigene **Retro Combat (Lokal)**-Kachel neben dem nativen Autodarts-Spiel. Aktiviere sie unter **xConfig → Party-Spiele**. Wähle zwei Spieler (Mensch oder Bot Stufe 1–11), acht original gestaltete Kämpfer, Easy/Medium/Hard und eine Einzelrunde oder Best-of-3/5/7/9.

- [Angriff, Heilung, Trefferstufen und Perfect Combo/Heal](docs/party-games/games/retro-combat.md#spielererklaerung): die lokalen Spielregeln und Bildkarten.
- Sichtbare Angriffe, Elementeffekte, Kombos, K.O., optionaler Finisher nur mit Restdart und markierter Zielzahl und klare Runden-/Matchsiege. Das tatsächliche Ergebnis wird sofort verbucht, die HP-Anzeige ändert sich erst beim sichtbaren Einschlag. Hinweise zum Werfen, Bot-Warten und Abziehen stehen getrennt von den Kampfanimationen.
- Echt-Board-Modus mit privater LAN-IPv4 des Board Managers (nur diese IP in Tampermonkey für XHR freigeben, falls erforderlich); bei einem Mensch-Bot-Duell erst nach bestätigtem leeren Board werfen. Getrennte Simulation ohne Board; keine native Cloud-Partie.
- Zwei Arenen: Foundry und Storm Temple. Hintergrundmusik aus 3 neuen lizenzierten Release-Titeln und 3 CC0-Streams mit automatischem Ausfallwechsel, zuletzt eingebettete Originalmusik; neue lokal eingebettete Ansagen und Effekte. Musik und Ton separat einstellbar, **Credits** direkt im Spiel. [Audioquellen und Lizenzen](docs/party-games/audio-sources.md). Browser-Spielablauf, isolierte Board-Snapshots und Bot-Übergabe wurden geprüft. Ein vollständiger physischer Retro-Combat-Board-Test steht aus.

[Spielanleitung und lokal festgelegte Regeln](docs/party-games/games/retro-combat.md) · [Medienherkunft, Lizenz und vollständige Quellen](docs/party-games/games/retro-combat-assets.md) · [Board-API-Vertrag](docs/AUTODARTS-BOARD-API.md).

## Vault Cracker: Fünf Codes, fünf Minuten

Ab xConfig 3.11.0 findest du die eigene **Vault Cracker (Lokal)**-Kachel neben dem nativen Autodarts-Spiel. Aktiviere sie unter **xConfig → Party-Spiele**. Die lokale Partie braucht kein natives Cloud-Match.


- **Collab**: Gemeinsam einen Tresor in fünf Minuten öffnen; **Battle**: Eigener Tresor und eigene aktive Spielzeit je Teilnehmer. Je Aufnahme bis zu drei Darts, exakte Zielsumme öffnet den Code, Überwerfen beendet die Wertung. In Battle wird bei mathematisch eindeutig feststehendem Sieger das Ergebnis eingefroren und nach bestätigter Dartentnahme sicher beendet; Gleichstände und noch mögliche Gegenchancen bleiben offen.
- 1–8 Teilnehmer, drei Schwierigkeitsstufen, Mensch oder lokaler Bot Stufe 1–11, echte Board-Wertung als Standard; Simulation separat. Ab 3.12.0 bleibt der große Startbutton auch bei vielen Spielern sichtbar, die Spielansicht nutzt die verfügbare Bildschirmfläche.
- Fünf sichtbare Schlösser, großer Restcode, Timer und beständige Abzieh-Aufforderung. Lokal eingebettete kurze Effekte und Ansagen, 10 neue lizenzierte Release-Musiktitel und 2 CC0-Streams mit automatischem Ausfallwechsel, originaler „Code Red“-Soundtrack als Offline-Fallback; Musik separat regelbar, **Credits** direkt im Spiel. [Audioquellen und Lizenzen](docs/party-games/audio-sources.md).
- Für das echte Board wird eine private LAN-IPv4-Adresse eingegeben; falls nötig in Tampermonkey ausschließlich diese Adresse für XHR freigeben. Native Lobby oder Match vor Spielbeginn verlassen.
- Ein realer Mensch-Bot-Durchlauf mit tatsächlichen Würfen, Takeout und bestätigter Bot-Übergabe ist geprüft. Die vollständigen Partien und Fehlerpfade wurden synthetisch im Testbrowser geprüft; eine vollständige physische Partie bleibt Praxisprüfung.

[Spielanleitung und lokale Board-Anbindung](docs/party-games/games/vault-cracker.md) · [Code Red: Medienlizenz und vollständige Quelle](docs/party-games/music/code-red/README.md).

**Lizenz:** Der Programmcode bleibt [MIT](LICENSE). Die neuen separaten Musikdateien und Sounds unterliegen ihren jeweiligen Soundimage-, CC BY 4.0- oder CC0-Lizenzen ([Titel, Musiker und Quellen](docs/party-games/audio-sources.md)). Die getrennten Musikdaten (Ogg und eingebettete Audiodaten) von Code Red und Retro Combat werden unter GPL-2.0-only mit vollständigen entsprechenden Quellen angeboten: [Code Red](docs/party-games/music/code-red/Code-Red-Complete-Source.zip), [Retro Combat – Arenen](docs/party-games/games/retro-combat-arena-music-source.zip), [Forge Circuit](docs/party-games/games/retro-combat-forge-circuit-source.zip). Das SoundFont-Instrument ist nur in den Quellarchiven, nicht im Userscript enthalten.

## Cannon Clash: Spielerauswahl und Animationen

Ab xConfig 3.10.4 erkennst du die lokale Cannon-Clash-Kachel am neuen Arcade-Versus-Motiv: zwei Kanonen, blau-rotes Duell und ein integrierter LOKAL-Hinweis. Das Spiel öffnet sich wie bisher.

Ab xConfig 3.10.3 wählst du pro Spielerplatz direkt **Mensch** oder **Bot Stufe 1–11** (20+ bis 120+ PPR). Menschennamen bleiben beim Wechsel zur Bot-Auswahl erhalten; die Team-Zuordnung bleibt unabhängig.

- Fehlwürfe fliegen sichtbar von der aktiven Kanone ins Wasser, ohne der Burg Schaden zuzufügen.
- **BIG HIT!** bei T20, T19, T18 und Bullseye: stärkere Flammen, größere Kugel, kräftigere Einschläge und eigenes Feedback.
- Zehn lebende Burgzustände in 10%-Schadensschritten, wehende Teamflaggen auf intakten Türmen.
- Finale: Die besiegte Burg zerfällt in einzelne Mauerstücke. Die verkohlte Ruine bleibt am Bodenanker stehen und brennt; die besiegte Kanone liegt in Teilen am Boden. Erst nach dem Zerfall folgt die Siegesanzeige.
- Die native Dartboard-Grafik wird ausschließlich in der Partyspiel-Ansicht ausgeblendet. Die Erfassung und die Demo-Eingabe bleiben erhalten.

Alle Effekte bleiben visuell, ohne Änderungen an der Punktelogik. Reduzierte Bewegung und Undo werden berücksichtigt.

## Cannon Clash: Soundeffekte

Ab xConfig 3.10.2 sind eigene kurze Battle-Sounds integriert: Kanonenschuss, Flug, Treffer, Wasserspritzer, Burgeinsturz, ON FIRE, Spielerwechsel und Sieg. Die Effekte sind auf die gezeigten Animationen abgestimmt. In der Lobby und im Spiel kann der Ton ein- oder ausgeschaltet und die Lautstärke angepasst werden. Beide Einstellungen bleiben browserlokal gespeichert. Der Ton wird erst nach einer Nutzerinteraktion für den Browser freigegeben; Die Spielgeräusche werden lokal abgespielt; separat einstellbare Hintergrundmusik aus 7 neuen lizenzierten Release-Titeln und 4 CC0-Streams. Bei Ausfall folgt automatisch der nächste Titel, zuletzt die eingebettete Originalmusik. **Credits** direkt im Spiel. [Audioquellen und Lizenzen](docs/party-games/audio-sources.md).

## Cannon Clash am echten Board einrichten

Ab xConfig 3.10.1 ist das echte lokale Board der Standard. Die zusätzliche **Cannon Clash – LOKAL**-Kachel ist unabhängig vom nativen Autodarts-Spiel. Die simulierte Demo lässt sich separat starten.

1. Starte die Darterkennung auf dem Board-Rechner. Autodarts und der Browser müssen im selben lokalen Netzwerk erreichbar sein.
2. Ermittle die private LAN-IPv4-Adresse des Board-Rechners. Öffne im Spielbrowser zum Test beispielsweise `http://192.168.1.50:3180/api/state` (**Beispieladresse**, durch deine Board-IP ersetzen). Bei laufender Erkennung sollten die JSON-Felder `connected: true`, `running: true` und bei leerem Board `status: "throw"` (älter: `"Throw"`) erscheinen. `127.0.0.1` und `localhost` werden nicht unterstützt; verwende die private LAN-IPv4 des Board-Rechners.
3. **Falls die API direkt im Browser funktioniert, Cannon Clash aber keinen Zugriff erhält:** Öffne das Tampermonkey-Dashboard, wähle das Script `autodarts-xconfig`, wechsle zu **Settings / Einstellungen** und suche **XHR Security**. Trage unter **User domain whitelist** nur die konkrete Board-IPv4-Adresse ein (z. B. `192.168.1.50`, ohne `http://`, Port oder Pfad). Speichere die Script-Einstellungen. Gib niemals per Wildcard alle Domains frei und deaktiviere die Browser-Sicherheit nicht.
4. Lade [play.autodarts.com](https://play.autodarts.com/) vollständig neu. Aktiviere in xConfig das Cannon-Clash-Modul, öffne die zusätzliche LOKAL-Kachel, trage die Board-IP ein und wähle **Am Dartboard starten**. Die Adresse bleibt in diesem Browser gespeichert; sie wird erst beim Start auf Verbindung geprüft. „Ohne Board ausprobieren“ öffnet die getrennte Simulation, „Probeturnus · 3 Darts“ eine Übung ohne Wertung.
5. Leere das Board vor dem Spielstart. Manuelle Demo-Würfe und ein automatischer Wechsel zur Simulation sind im Board-Modus nicht vorgesehen. Bei einem Fehler prüfe Board-Erkennung, LAN-IP, Port und einzelne Tampermonkey-IP-Freigabe.

Die echte Board-Verbindung über diese einzelne XHR-Freigabe wurde am
28.12.2026 nach dem Update auf xConfig 3.10.1 im installierten Browser bestätigt. Eine vollständige gemischte Mensch-Bot-Partie ist noch nicht als Live-End-to-End-Test abgenommen.

Weitere Details: [Board-API-Vertrag](docs/AUTODARTS-BOARD-API.md) und [Spielintegration](docs/party-games/games/cannon-clash.md#lokaler-board-modus-konkrete-spielintegration).

## Weitere Dokumentation

### Für Nutzer

- [Änderungen / Changelog](CHANGELOG.md) · [Feature-Übersicht](docs/FEATURES.md)
- [Cannon Clash: lokale Spieler, Bots und Board-Modus](docs/party-games/games/cannon-clash.md#lokaler-board-modus-konkrete-spielintegration)
- [Vault Cracker: Spielanleitung und Board-Modus](docs/party-games/games/vault-cracker.md)
- [Retro Combat: Spielanleitung und Board-Modus](docs/party-games/games/retro-combat.md)
- [Party-Spiele und gemeinsame Schnittstellen](docs/party-games/README.md)

### Für Entwicklung und Maintenance

- [Technische Architektur](docs/TECHNICAL-ARCHITECTURE.md) · [Runtime-Entrypoints](docs/RUNTIME-ENTRYPOINTS.md)
- [Performance-Audit](docs/PERFORMANCE-AUDIT.md) · [QA-Checkliste](docs/QA-CHECKLIST.md)
- [Dart-Rule-Module](docs/DART-RULE-MODULES.md) · [Dart-Rules-Referenz](docs/DART-RULES-REFERENCE.md)
- [Dart-Rule-Audit](docs/DART-RULE-AUDIT.md) · [Legacy-Konfigurationspfade](docs/LEGACY-CONFIG-DEPRECATION.md)
- [UI-/UX-Finalisierung](docs/UI-UX-FINALIZATION.md) · [Archivierte Migrationsdokumente](docs/archive/README.md)

## Für Entwickler

Wenn du xConfig nur nutzen möchtest, kannst du diesen Abschnitt überspringen. Für Beiträge, lokale Prüfungen und Release-nahes Arbeiten sind diese Befehle relevant:

```bash
npm install
npm run lint
npm run check:syntax
npm run build
npm test
npm run check:changelog
npm run verify
```
