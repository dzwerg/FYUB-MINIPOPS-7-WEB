# Übergabe

## Stand

App, Quellen und Build-Skript liegen auf main. Mit `sh package.sh` entsteht
das eigenständig lauffähige Hosting-Archiv. Das entpackte Archiv wurde
unter localhost in Chromium mit laufendem AudioWorklet geprüft.

GitHub Pages ist offen. Die GitHub-Integration erhielt auf POST /repos/dzwerg/FYUB-MINIPOPS-7-WEB/pages HTTP 403 (Resource not accessible by integration).
[Settings → Pages](https://github.com/dzwerg/FYUB-MINIPOPS-7-WEB/settings/pages)
auf Deploy from a branch, main, /(root) setzen. Nach dem Build die
[Projekt-URL](https://dzwerg.github.io/FYUB-MINIPOPS-7-WEB/) erneut öffnen,
Start betätigen und Netzwerkstatus für pops.wasm und worklet.js prüfen.
Beim letzten Abruf lieferte die Projekt-URL HTTP 404.

## Geprüft

- Node 24, npm test erfolgreich. 2.046 Auswahlen, Vergleich mit ODER der Noten
  und Schnittmenge der Masken, Stimmen, 64 interne und externe Schritte,
  MIDI-Rundlauf in allen sechs Taktarten und Audio-Exporte.
- Chromium, check.py erfolgreich. Maus und zwei per CDP gleichzeitig
  ausgelöste Touchpunkte, Advanced-Regler aller Stimmen, alle Zeilen,
  Bankwechsel, Speichern und Reload, Würfel mit Undo, MIDI-Learn und
  Transport mit simuliertem Eingang, WAV-Mitschnitt und alle sechs Downloads.
  ZIP-CRC und Signal aller 15 Kit- und Stem-Dateien im Testpattern geprüft.
- Layoutbreiten 390, 820, 1024, 1366, 1440 und 1920 px. Kein horizontaler
  Überlauf in den gemessenen Ansichten. Mobile Ansicht scrollt vertikal.
- Rund 60 FPS in einer Stichprobe über 60 Frames mit vier aktiven Tasten
  in Advanced. Offline im Chromium-Hauptthread benötigte WASM für 3446
  Blöcke à 128 Frames bei 44,1 kHz mit zehn aktivierten Tasten rund 294 ms
  für zehn Sekunden Audio. Beide Werte sind Momentaufnahmen der Cloud-VM.

## Grenzen

Echte Touchgeräte, MIDI-Hardware, Safari und Firefox wurden nicht getestet.
Die Cloud-Prüfung misst Audiodaten und Timing, keine analoge Klangtreue.
MIDI-Ausgang nutzt einen JavaScript-Timer und kann in Hintergrundtabs
gedrosselt werden. Live-Aufnahmen bleiben bis zum Download im Arbeitsspeicher.
Lange Mitschnitte und Stems bei sehr niedrigem Tempo benötigen entsprechend
viel Speicher. Der Editor zeigt jeweils den bearbeiteten Slot, auch wenn
mehrere Tasten hörbar sind.

[Panel](screenshots/panel.png) · [Advanced](screenshots/advanced.png) · [Mobil](screenshots/mobile.png)
