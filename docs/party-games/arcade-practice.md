# Arcade-Probeturnus

Optional in den Spielerlobbys von **Cannon Clash, Vault Cracker, Retro Combat und Mini Golf**. „Probeturnus · 3 Darts“ öffnet eine eigene Übung, **bevor** eine Partie gestartet wird.

1. In der Probe „Simulation üben“ oder „Am echten Board üben“ wählen. Für die Board-Probe muss die private IPv4-Adresse des Board Managers in der Lobby eingetragen und die Erkennung aktiv sein. Die Probe liest nur den Board-Zustand, sie sendet keine Board-Befehle.
2. Das Beispielziel und die Regel stehen direkt in der Probe. Jeder tatsächlich erkannte Dart (auch ein ausdrücklich erkannter MISS) verbraucht einen der drei Übungswürfe. Der Zähler und die Treffererklärung werden sofort aktualisiert. Auch wenn ein Übungscode früh erreicht wurde, bleiben die drei Übungswürfe verfügbar.
3. Vor der Entnahme können bereits angezeigte Übungswürfe korrigiert werden. Im physischen Modus wird eine manuelle Korrektur erst nach einem frisch abgefragten, unveränderten Board-Snapshot übernommen; eine eindeutige Board-Korrektur am selben physischen Wurfplatz wird erkannt. Widersprüche und unklare Entnahme stoppen die Probe; keine Schätzung von Treffern oder MISS.
4. Nach drei Darts erscheint „PFEILE ENTNEHMEN“. In der Simulation selbst bestätigen, am Board wartet die Probe auf die erkannte Entnahme. Bei zu früher Entnahme wird die Runde beendet und kann neu begonnen werden.
5. „Zur Lobby (ohne Wertung)“ beendet die Probe. **Kein Übungspunkt, Treffer, Highlight, Fortschritt, Spielzustand oder Ergebnis wird in ein Match übernommen.** Erst ein neuer Start aus der Lobby beginnt die eigentliche Partie.

## Was wird erklärt?

| Spiel | Separates Beispiel |
|---|---|
| Cannon Clash | Zahlenwert und hoher Treffer verursachen im Match Grundschaden, MISS keinen. Taktische Bonusziele gehören zum eigentlichen Match. |
| Vault Cracker | Beispielcode 60 exakt erreichen; bei Überwerfen endet im Match die Aufnahme, bei exaktem Öffnen gehen Restdarts zum nächsten Code. In der Probe werden trotzdem drei Darts erklärt. |
| Retro Combat | Festes Übungsbeispiel mit drei Angriffs- und drei Heilungszahlen; Double und Triple verstärken Treffer, falsche Ziele werden blockiert. Alle drei verschiedenen Ziele einer Gruppe lösen einen Bonus aus. Im Match variieren die Zahlen. |
| Mini Golf | Zahl = Richtung, Ring = Kraft (Single innen kurz, Triple mittel, Single außen kräftig, Double stark); Outer Bull / Bullseye sind kurze Putts; MISS lässt den Ball liegen. Die Übung erklärt Würfe, sie simuliert keine Bahn. Striktes Board-Modell benötigt eine eindeutig erkannte Single-Ringzone. |

## Sichere Entnahme am echten Board

Die physische Probe ist eine eigene Board-Lesesitzung und niemals gleichzeitig mit einer Match-Lesesitzung aktiv. Solange das Board nicht freigegeben ist, verhindert eine dokumentweite Schutzbarriere den Start einer lokalen Arcade-Partie, auch beim Wechsel in eine andere Spielelobby. Bei Abbruch/Verbindungsfehler keine imaginären Darts oder Entnahme: falls nötig „Leeres Board prüfen“ verwenden, bis eine frische bestätigte leere/wurfbereite Abfrage erfolgreich ist. Die Barriere besteht im aktuellen Browser-Dokument, nicht als dauerhaftes Board-Schreibrecht. Ein neuer physischer Matchstart wartet unabhängig davon auf ein leeres Board.

Die Hardware-Anbindung nutzt den vorhandenen read-only Board Manager-Adapter. Echte Browser-Tests mit aufgezeichneten/typischen Board-API-Snapshots prüfen MISS, Korrektur, Entnahme, Fehler und Schutzbarriere. Eine reale Wurfrunde am Nutzerboard bleibt der Nachweis vor Ort.
