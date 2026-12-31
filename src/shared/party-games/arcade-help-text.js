// Local semantic equivalents of the visual help cards; no remote resource needed.
export const ARCADE_HELP_TEXT = Object.freeze({
  "cannon-clash": [
    { title: "In drei Schritten zum Spiel", alt: "Cannon Clash Lobby: Spieler und Teams, Regeln und Dauer, drei Startmöglichkeiten.",
      steps: [
        ["Spieler und Teams", "2 bis 8 Personen, Mensch oder Bot. Die beiden Teams müssen gleich groß sein."],
        ["Regeln und Dauer", "Classic: Sofort-K.O. oder Fair. Taktik-Zielbonus benötigt Fair. Dauer wählen; Niveau und Aufnahmezeit unter Erweitert."],
        ["Start auswählen", "Private LAN-IP eintragen und Am Dartboard starten wählen. Oder Ohne Board ausprobieren oder Probeturnus: drei Darts ohne Wertung."]
      ], note: "Drei Darts pro Aufnahme. Punkte beschädigen die gegnerische Burg. Die Board-Verbindung wird erst beim Start geprüft." },
    { title: "Bonusziele und faire Antwortaufnahme", alt: "Cannon Clash Spiel: beschädigte Burg, drei gewertete Treffer und vorläufiges Fair-Ergebnis.",
      steps: [
        ["Drei Treffer", "Jeder Dart zählt seine normalen Punkte. Taktik belohnt das Ziel zusätzlich."],
        ["Bonus voll", "15 zusätzliche Punkte je Treffer auf das Ziel, maximal 30 pro Aufnahme."],
        ["Gegner antwortet", "Bei null Burgpunkten ist das Ergebnis im Fair-Modus vorläufig. Gleich viele Aufnahmen, bei Gleichstand Stechen."]
      ], note: "Pfeile abziehen. Erst danach beginnt die nächste Aufnahme." }
  ],
  "vault-cracker": [
    { title: "Knacke den Code ganz genau", alt: "Vault Cracker Spiel: Restcode 21 in der Mitte, drei Darts, fünf Schlösser oben.",
      steps: [
        ["Restcode ablesen", "Genau 21 Punkte fehlen. Triple 7 oder Double 10 und Single 1 öffnen das Schloss."],
        ["Bis zu drei Darts", "Restsumme nach jedem Dart beachten. Übrige Darts zählen beim nächsten Code."],
        ["Nicht überwerfen", "Teilpunkte verfallen beim Überwerfen oder wenn die Aufnahme endet, bevor der Code exakt erreicht ist. Der ursprüngliche Code gilt wieder. Offene Schlösser bleiben offen."]
      ], note: "Genau treffen, nicht überwerfen. Fünf Schlösser öffnen." },
    { title: "Öffne fünf Schlösser", alt: "Vault Cracker Ergebnis: ein geöffnetes Schloss und persönliche Restzeit.",
      steps: [
        ["Schloss offen", "Treffer exakt? Das Schloss öffnet sich. Übrige Darts zählen schon für den nächsten Code."],
        ["Gemeinsam spielen", "Öffnet zusammen alle fünf Schlösser in fünf Minuten Wertungszeit. Die Uhr läuft gemeinsam."],
        ["Gegeneinander", "Jeder hat fünf Minuten Wertungszeit. Wer alle fünf Schlösser schneller öffnet, gewinnt. Sonst zählen die meisten offenen Schlösser."]
      ], note: "Nach jeder Aufnahme Pfeile abziehen. Bot-Zeit: 8 Sekunden pro Wurf, 6 Sekunden zum Abziehen bei aktivem Tresor. Bot-Tempo verändert nur die Darstellung." }
  ],
  "retro-combat": [
    { title: "Angreifen oder heilen – drei Darts", alt: "Retro Combat Kampf: Lebenspunkte oben, drei Angriffs- und drei Heilungszahlen unten.",
      steps: [
        ["Angriff", "Triff eine der drei Angriffszahlen. Single, Double und Triple ergeben 7, 12 oder 20 Basis-Schadenspunkte."],
        ["Heilung", "Triff Zahlen im grünen Heilungsfeld. Bei voller Gesundheit ist keine Heilung nötig."],
        ["Fair oder Classic", "Fair: dieselben Ziele für beide. Classic: sofortiges K.O. ohne Antwort. Eine falsche Zielzahl wird geblockt."]
      ], note: "Drei Darts je Aufnahme; danach alle Pfeile abziehen." },
    { title: "Perfect Combo und faire Gegenrunde", alt: "Retro Combat Kampf: Perfect Combo mit Spezialeffekt und drei getroffenen Angriffszahlen.",
      steps: [
        ["Alle drei Ziele", "Drei verschiedene Angriffszahlen ergeben einen Perfect-Bonus. Heilung funktioniert entsprechend."],
        ["Spezialaktion", "Classic: 10 zusätzliche HP. Taktische Wertung: 12 zusätzliche HP. Keine vierte Dart-Eingabe."],
        ["Erst Antwort abwarten", "Fair: HP bleiben vorläufig, bis beide Aufnahmen beendet sind. Classic entscheidet sofort."]
      ], note: "Angriff und Heilung getrennt. Beide Perfect-Ziele bleiben sichtbar." }
  ],
  "mini-golf": [
    { title: "Ziele wie am echten Dartboard", alt: "Mini Golf Bahn: Dartrose, gelbe Ziellinie und hervorgehobene Empfehlung Double 2.",
      steps: [
        ["Wähle die Zielhilfe", "Voll: genauer Dart, Ballweg optional. Richtung: grobe Richtung und Kraft. Aus: frei zielen."],
        ["Zahl = Richtung", "Die Rose bleibt fest: 20 oben, 6 rechts, 3 unten, 11 links. Die Bahnansicht wechselt."],
        ["Ring = Schlagkraft", "Im 4-Zonen-Modell: Single innen kurz, Triple mittel, Single außen kräftig, Double stark. Im kompatiblen 3-Zonen-Modell zählen beide Singles als kurz. Bull: kurzer Putt."]
      ], note: "Jeder Dart ist ein Schlag. Die Zielhilfe ist unabhängig von der Schwierigkeit." },
    { title: "Drei Darts, dann Pfeile entnehmen", alt: "Mini Golf Bahn: Spieler- und Schlaganzeige links, Seehindernisse, Pfeile-entnehmen-Hinweis unten.",
      steps: [
        ["Spieler und Schläge", "Die farbige Zeile zeigt, wer gerade spielt. Wenige Schläge sind das Ziel."],
        ["Fehlwurf und Bull", "MISS: ein zusätzlicher Schlag, Ball bleibt liegen. Outer Bull: kurzer Putt. Bullseye: sehr kurzer Putt."],
        ["Entnahme abwarten", "Nach drei Darts, Einlochen oder neun Schlägen: Pfeile ziehen. Erst dann wechselt der Spieler."]
      ], note: "Wer über alle Bahnen die wenigsten Schläge braucht, gewinnt." }
  ]
});
