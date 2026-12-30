# Arcade-Audio: Herkunft, Lizenzen und Lautheitsabgleich

Stand: Vorbereitung xConfig 3.12.2. Diese Angaben gehören zum neuen Spielstand, nicht zur unveränderten historischen Demo. Die drei Spiele nutzen eigene Musik- und Effektregler. Neue Musik liegt als getrennte, versionsgebundene Release-Medien vor; die bereits vorhandenen CC0-Titel werden von den dokumentierten HTTPS-Quellen gestreamt. Die Titel und Urheber sind im tatsächlichen Spiel über „Credits“ einsehbar.

## Hintergrundmusik (CC0 1.0)

Das Startstück rotiert bei jeder neuen Partie (Retro Combat auch je neuer Arena/Runde); bei Ausfall werden die weiteren Titel zyklisch in Listenreihenfolge versucht, jeder höchstens einmal. Pause und Fortsetzen behalten den Titel und die Abspielposition. Bei einem Netzwerk-, Wiedergabe- oder Ladefehler folgt der nächste Stream, nach Ausschöpfen der Liste der eingebettete Originalloop. Es werden keine Blob-URLs, Konten, personalisierten URLs oder API-Schlüssel benötigt. Der Browser stellt für diese älteren CC0-Titel die Verbindung zum Streamhost static.3dvalley.com her. Neue Musik verwendet die beim jeweiligen xConfig-Release bereitgestellten Medien. Musik bleibt bei ausgeschaltetem Musikregler deaktiviert.

| Spiel | Titel / Urheber | Originalquelle | Gemessen (LUFS-I) | Gain vor Spielregler |
|---|---|---|---:|---:|
| Retro Combat | Level 1 / Juhani Junkala | [5 Chiptunes (Action)](https://opengameart.org/content/5-chiptunes-action) | -7,1 | 0,285 |
| Retro Combat | Bamboo Battle – Loop 1 / Blue Lava | [Melodic Autumn](https://blue-lava.itch.io/melodic-autumn-free-music-pack) | -10,0 | 0,398 |
| Retro Combat | Battle Theme II full / HydroGene | [High Quality 16-bit RPG Music](https://hydrogene.itch.io/high-quality-16-bit-music) | -15,0 | 0,708 |
| Cannon Clash | Firefly Stream – Loop 1 / Blue Lava | [Melodic Autumn](https://blue-lava.itch.io/melodic-autumn-free-music-pack) | -14,2 | 0,646 |
| Cannon Clash | Royal Castle / HydroGene | [High Quality 16-bit RPG Music](https://hydrogene.itch.io/high-quality-16-bit-music) | -14,6 | 0,676 |
| Cannon Clash | Minstrel Dance – Loop / RandomMind | [Originale Veröffentlichung](https://www.youtube.com/watch?v=seA8VXl9mn4) | -12,5 | 0,531 |
| Cannon Clash | Falling Leaf Path / Autumnly Town – Loop 2 / Blue Lava | [Melodic Autumn](https://blue-lava.itch.io/melodic-autumn-free-music-pack) | -9,8 | 0,389 |
| Vault Cracker | Peaceful Sleepless / Spring Spring | [Originalquelle](https://opengameart.org/content/peaceful-sleepless) | -13,9 | 0,624 |
| Vault Cracker | Exploration 2 – Military Base / Juhani Junkala | [JRPG Pack 1 Exploration](https://opengameart.org/content/jrpg-pack-1) | -11,7 | 0,484 |

Die neun konkreten Start- und Ersatzstreams wurden am 29.12.2026 auf dem Dell vollständig per FFmpeg bis zum Ende dekodiert und mit EBU R128 gemessen. Die Faktoren gleichen die integrierte Lautheit näherungsweise auf -18 LUFS-I vor der gemeinsamen Musiklautstärke ab. Sie sind reine Absenkungen, die gemessenen Spitzenpegel liegen danach unter 0 dBFS. Die individuelle Spiel-Musiklautstärke und Ducking bleiben zusätzlich wirksam. Track-Master und Lizenzen bleiben unverändert.

Der Offline-Notfallmodus verwendet die bereits vorhandenen Originalaufnahmen, ebenfalls auf -18 LUFS-I vor dem Spielregler kalibriert: Retro – Foundry (Forge Circuit, -16,7 LUFS-I, Gain 0,861) bzw. Storm Temple (-17,9 LUFS-I, Gain 0,989); Vault – Code Red (-17,8 LUFS-I, Gain 0,977); Cannon – Forge Circuit (Gain 0,861). Zu deren getrennt lizenzierter GPL-2.0-only-Musik siehe [Retro Combat Medien](games/retro-combat-assets.md) und [Code Red](music/code-red/README.md).

## Lokal eingebettete Soundeffekte und Sprachaufnahmen

Die folgenden Dateien wurden von den angegebenen Quellen bezogen, für die lokale Verwendung in Ogg/Opus konvertiert und im Pegel angepasst. Sie benötigen während der Partie keine Netzverbindung. Der Code bleibt MIT; die Audiodaten behalten ihre jeweiligen Lizenzen. CC0: [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/); CC BY: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

| Spiel | Ereignisse | Urheber, Quelle und Lizenz |
|---|---|---|
| Retro Combat | Begin, Combo, Flawless Victory, Game Over | Kenney – [Voiceover Pack](https://kenney.nl/assets/voiceover-pack), CC0; Wiedergabedateien [Good Game Sounds](https://goodgamesounds.com/) |
| Retro Combat | Heal 1 | maximilianfeix / plinkfx 0.3.0 – [CC0-Sounds](https://github.com/maximilianfeix/plinkfx), CC0; Wiedergabedatei Good Game Sounds |
| Retro Combat | Kill Him, Kill Her (Finisher-Ansagen) | Kenney – [Voiceover Pack (Fighter)](https://kenney.nl/assets/voiceover-pack-fighter), CC0; Wiedergabedateien 3D Valley |
| Vault Cracker | Ready, Mission Completed, Hurry Up | Kenney – [Voiceover Pack](https://kenney.nl/assets/voiceover-pack), CC0; Wiedergabedateien Good Game Sounds |
| Vault Cracker | Treffer | heyheytheree – [Access granted (Sci-Fi UI SFX Free)](https://freesound.org/s/872701/), CC BY 4.0; MP3-Vorschau, transkodiert und pegelangepasst |
| Vault Cracker | Fehlwurf | LilMati – [Access Denied.wav](https://freesound.org/s/489486/), CC0 |
| Vault Cracker | Tresoröffnung | JohnnyRaySounds – [Access Granted.flac](https://freesound.org/s/502221/), CC0 |
| Cannon Clash | Kanonenschuss | RubberDuck – [25 CC0 bang / firework SFX](https://opengameart.org/content/25-cc0-bang-firework-sfx), cannon_02, CC0; Wiedergabedatei 3D Valley |
| Cannon Clash | ON FIRE | silver887 – [8 Bit Flame or Lava.wav](https://freesound.org/s/573117/), CC BY 4.0; MP3-Vorschau, transkodiert und pegelangepasst |

Bestehende nicht ersetzte Effekte bleiben erhalten. Die drei nicht mehr verwendeten Retro-Arenen sind nicht mehr in der aktuellen Implementierung enthalten, ihre historischen Quelldateien bleiben verfügbar.

## Weitere Musik aus bereitgestellten Originaldateien (v3.12.2)

Die folgenden 20 von Thomas Asen bereitgestellten Originaldateien wurden ohne externen Musikdownload als Ogg/Opus für die Wiedergabe vorbereitet. Die Release-Dateien sind getrennte Medien, nicht Teil des Userscript-Bundles; die unveränderten Originale bleiben erhalten. Die Lautheit wird pro Titel per Zweipass-Verfahren auf rund −18 LUFS-I normalisiert; die True-Peak-Grenze wird berücksichtigt (gemessen −18,15 bis −17,97 LUFS-I, maximal −1,21 dBTP). Soweit nötig, glätten sehr kurze Fades die Dateigrenzen. Messwerte, Quell- und Zielprüfsummen, Laufzeiten und die eindeutige Release-Asset-Liste stehen im [Audio-Release-Manifest v3.12.2](audio-release-v3.12.2.json). Die neun bereits lizenzierten CC0-Streams bleiben zusätzlich aktiv; bei Ausfall erfolgt der Wechsel innerhalb der jeweiligen Spielliste, zuletzt zur eingebetteten Originalmusik. Die historischen Demo-Videos werden nicht neu vertont.

**Music by Eric Matyas — [soundimage.org](https://soundimage.org/).** Diese 19 Kompositionen stehen unter der [Soundimage International Public License](https://soundimage.org/sample-page/), nicht CC0. Die vom Urheber verlangte [Attribution im tatsächlichen Spiel](https://soundimage.org/attribution-info/) ist über „Credits“ direkt in jedem Spiel und seiner Lobby erreichbar. Die Änderung an jeder bereitgestellten Aufnahme beschränkt sich auf Transkodierung nach Ogg/Opus, Lautheitsnormalisierung und bei Bedarf kurze Datei-Fades zur Klickunterdrückung. Die Tracknamen bleiben eindeutig zugeordnet; der Programmcode bleibt MIT.

| Spiel | Titel | Urheber | Bereitgestellte Originaldatei | Ogg-Release-Asset |
|---|---|---|---|---|
| Retro Combat | Pixel City Cruising | Eric Matyas | `Pixel-City-Cruising.mp3` | `retro-pixel-city-cruising.ogg` |
| Retro Combat | Street Chaos | Eric Matyas | `Street-Chaos.mp3` | `retro-street-chaos.ogg` |
| Retro Combat | Ninja Game Intro | Eric Matyas | `Ninja-Game-Intro.mp3` | `retro-ninja-game-intro.ogg` |
| Cannon Clash | Quirky Platformer | Eric Matyas | `Quirky-Platformer.mp3` | `cannon-quirky-platformer.ogg` |
| Cannon Clash | The Battle Begins | Eric Matyas | `The-Battle-Begins.ogg` | `cannon-the-battle-begins.ogg` |
| Cannon Clash | High Seas Adventures | Eric Matyas | `High-Seas-Adventures.mp3` | `cannon-high-seas-adventures.ogg` |
| Cannon Clash | The Key to the Kingdom | Eric Matyas | `The-Key-to-the-Kingdom.mp3` | `cannon-the-key-to-the-kingdom.ogg` |
| Cannon Clash | Move It Out | Eric Matyas | `Move-it-Out.mp3` | `cannon-move-it-out.ogg` |
| Cannon Clash | Tower Defense | Eric Matyas | `Tower-Defense.mp3` | `cannon-tower-defense.ogg` |
| Cannon Clash | Fantasy Forest Battle | Eric Matyas | `Fantasy-Forest-Battle.mp3` | `cannon-fantasy-forest-battle.ogg` |
| Vault Cracker | Nighttime Escape | Eric Matyas | `Nighttime-Escape_v001.mp3` | `vault-nighttime-escape-v001.ogg` |
| Vault Cracker | Endless Cyber Runner 2 | Eric Matyas | `Endless-Cyber-Runner-2.mp3` | `vault-endless-cyber-runner-2.ogg` |
| Vault Cracker | Desert Heist | Eric Matyas | `Desert-Heist.mp3` | `vault-desert-heist.ogg` |
| Vault Cracker | Starting Line | Eric Matyas | `Starting-Line.mp3` | `vault-starting-line.ogg` |
| Vault Cracker | Friendly Machines | Eric Matyas | `Friendly-Machines.mp3` | `vault-friendly-machines.ogg` |
| Vault Cracker | The Triumph of Technology | Eric Matyas | `The-Triumph-of-Technology_v001.mp3` | `vault-the-triumph-of-technology-v001.ogg` |
| Vault Cracker | Network | Eric Matyas | `Network.mp3` | `vault-network.ogg` |
| Vault Cracker | Corporate Espionage | Eric Matyas | `Corporate-Espionage.mp3` | `vault-corporate-espionage.ogg` |
| Vault Cracker | High-Tech City | Eric Matyas | `High-Tech-City.mp3` | `vault-high-tech-city.ogg` |
| Vault Cracker | [Loop Percussion Music](https://freesound.org/s/760881/) | CorentinGazon · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | `760881_15653718-lq.mp3` | `vault-760881-15653718-lq.ogg` |

Zusätzlicher Siegeseffekt für Cannon Clash: [Triumphant success](https://freesound.org/s/810330/) von **mokasza**, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Bereitgestellte Datei `810330_17437502-lq.mp3`, nach Ogg/Opus transkodiert und im Pegel angepasst. Dieser Effekt bleibt wie die 15 übrigen lizenzierten SFX lokal im Userscript eingebettet und benötigt keinen Stream oder separates Release-Asset. Die Credit-Angabe ist direkt im Cannon-Clash-Spiel hinterlegt; Medienformat und exakte Prüfsummen stehen im Audio-Release-Manifest.
