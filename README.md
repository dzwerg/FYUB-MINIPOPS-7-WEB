# FYUB – Mini Pops 7 Web

**DATENZWERGS EDELSCHROTT** · 0 € · MIT

Browser-Drumcomputer mit 15 synthetischen Stimmen, ohne Samples, Konto oder Backend.
Eigenständiges Design und 20 eigene Rhythmen. Keine Verbindung zu Korg.

![Instrument und Pattern Card](screenshots/panel.png)

## Starten

Im Projektordner `python3 -m http.server 8000` starten und
[localhost:8000](http://localhost:8000/) öffnen. Das fertige WASM liegt bei.
Für Webhosting den Inhalt von `FYUB-FTP.zip` unter HTTPS entpacken bzw. hochladen.
JavaScript-Module als text/javascript, WASM als application/wasm ausliefern.
AudioWorklet benötigt einen sicheren Kontext. Direktes Öffnen per file:// genügt nicht.

## Spielen

- Die erste Eingabe aktiviert Audio. Leertaste oder Start schaltet den Transport.
  1 bis 0 wählen die zehn Tasten. ASDFGHJKL und QWERTY spielen die Stimmen
  in der angezeigten Reihenfolge. T für Güiro halten. Panic beendet den Klang.
- Drehregler vertikal oder horizontal ziehen, alternativ Mausrad oder Pfeiltasten.
  Balance mischt Bass gegen Hi-Hat und Becken.
- Normal wählt einen Rhythmus. JMJ schaltet einzelne Tasten hinzu oder ab,
  auch mit mehreren Fingern. A/B wechselt die gemeinsame Bank für alle Tasten.
  Save speichert Bank, Modus und Auswahl. Die Kombination wirkt auf die aktuelle Karte.
- Im Editor bestimmt Edit den einzelnen Zielslot. Die Seiten zeigen zusammen
  64 Spalten. Dunkel gesperrte Positionen verbrauchen keine Zeit.
  Bei Kombinationen gilt die Schnittmenge der freigegebenen Spalten.
  Noten und Accent werden pro Spalte per ODER zusammengeführt.
- Änderungen erstellen eine Arbeitskopie. Vor dem Kartenwechsel mit Save as
  benennen. Factory lädt jederzeit die Originale. Browserdaten sind an den
  jeweiligen Ursprung gebunden. JSON-Exporte dienen als Sicherung.
- Advanced zeigt die Parameter des zuletzt gewählten Pads. Accent wirkt
  global auf markierte Spalten außer bei Güiro. Die Würfel für Sound und
  Steps beachten All instruments oder Selected pad. Jeder Würfel hat ein eigenes Undo.

## MIDI und Dateien

Web MIDI erfordert einen kompatiblen Browser und Erlaubnis. MIDI öffnet
alle verfügbaren Eingänge. Learn drücken und eine Note oder einen CC senden.
Die Zuordnung gilt kanalübergreifend. Clock out sendet intern 24 Impulse pro
Viertel. Extern treibt jeder dritte bzw. vierte Impuls libpops an.
Start, Continue und Stop werden empfangen. Stop setzt die Position zurück.
Standardnoten in Pad-Reihenfolge sind 36, 38, 40, 60, 61, 64, 56, 75, 42,
37, 49, 57, 54, 73 und 58.

- REC zweimal drücken für den Live-Mitschnitt als Stereo-WAV.
- Loop rendert einen Zyklus nach einem Vorlaufzyklus. Stems liefert 15
  isolierte Stereo-Spuren als ZIP. Mixer und Hall wirken je Spur separat,
  daher kann ihre Summe vom gemischten Loop abweichen. Kit enthält 15 einzelne
  Schläge mit den aktuellen Einstellungen und je drei Sekunden Länge.
  Externe Clock wird offline durch das angezeigte Tempo ersetzt.
- MIDI exportiert die aktive Kombination als SMF 0 mit 480 PPQ.
  Import liest SMF 0/1 mit PPQ, quantisiert passende Noten aller Kanäle auf
  den aktuellen Slot und übernimmt den ersten Tempowert. Nur ein Zyklus wird gelesen.
  Velocity über 110 markiert Accent. MIDI transportiert keine DSP-Einstellungen.
- Card enthält 20 Slots. Preset enthält zusätzlich Mix, Klang, Tempo und Auswahl.
  Nach Preset-Import ist die Clock intern.

## Entwicklung

Zig 0.13.0 und `sh build.sh` bauen den WASM-Reaktor mit LIBPOPS_EXTRA und
LIBPOPS_FX_REVERB. `ZIG` kann einen abweichenden Programmpfad enthalten.
`npm test` braucht Node 22+ und keine Pakete. Für `python check.py` werden
der lokale Server, Python Playwright und /usr/bin/chromium benötigt.
`sh package.sh` erzeugt und prüft das FTP-Archiv.

[MIT](LICENSE) · [libpops und Änderungen](THIRD-PARTY.md) · [Teststand](HANDOFF.md)
