# So schreibst du eine Show

Das ist eine Anleitung, keine Show. Du brauchst dafür die Server-Version des Players.

## Ausprobieren

1. Starte den Server und öffne den Player über seine Adresse.
2. Kopiere eine der Beispieldateien, zum Beispiel `2 Theaterabend.md`, in den Ordner `music`. Lege sie direkt hinein, nicht in einen Ordner darin.
3. Nach wenigen Sekunden erscheint die Show im Player. Die Beispiellieder kommen gleich mit.
4. Der Player macht einen Ordner für die Show und verschiebt die Datei hinein. Öffne sie **dort** mit dem Editor von Windows, ändere etwas und speichere. Der Player übernimmt es.

Um ein Beispiel wieder zu entfernen, lösche die Show im Player unter **Einrichten > Mehr > Umbenennen oder löschen**.

## Eigene Show anfangen

Kopiere `_Vorlage.md` im Ordner `music` und gib der Kopie den Namen deiner Show, zum Beispiel `Weihnachten.md`. Die Vorlage liegt dort, sobald im Player Deutsch eingestellt ist. Du kannst auch den ganzen Ordner einer vorhandenen Show kopieren. Die Kopie ist eine eigene Show mit denselben Liedern.

## Was die Zeilen bedeuten

| Zeile | Bedeutung |
|---|---|
| `# Weihnachten` | Name der Show, einmal ganz oben |
| `## 1. Eröffnung` | Ein Teil der Show. Die Nummer ist freiwillig. |
| `Mikros austeilen für: Sketch 1` | Direkt unter einem Teil: jetzt schon die Mikros für diesen späteren Teil austeilen |
| `### Notizen` | Darunter ist jede Zeile mit einem Strich eine Notiz |
| `### Lieder` | Darunter stehen die Lieder und Geräusche des Teils |
| `- Walzer` | Name auf der Taste |
| `  - Datei: walzer.mp3` | Die Audiodatei, mit zwei Leerzeichen davor |
| `### Mikros` | Darunter stehen die Mikros des Teils |
| `- Headset 1: Kim` | Ein Mikro und wer es trägt |
| `#### Schauspieler` | Überschrift für eine Gruppe von Mikros |
| `> Text` | Eine Bemerkung vor dem ersten Teil. Der Player beachtet sie nicht und ersetzt sie vielleicht später. |

## Angaben zu einem Lied

Schreibe sie unter das Lied, jeweils mit zwei Leerzeichen und einem Strich davor. Alle außer `Datei` kannst du weglassen.

| Angabe | Beispiel | Wenn sie fehlt |
|---|---|---|
| `Datei` | `Datei: walzer.mp3` | Wird immer gebraucht |
| `Anfang` | `Anfang: 0:12.5` | Von Beginn an |
| `Ende` | `Ende: 1:10` | Bis zum Schluss |
| `Lautstärke` | `Lautstärke: 80` (0 bis 100) | 100 |
| `Ausblenden` | `Ausblenden: 3 s` (0, 1, 3, 5 oder 10) | Stoppt sofort |
| `Wiederholen` | `Wiederholen: ja` | Läuft einmal |
| `Typ` | `Typ: Geräusch` (läuft zusätzlich zu einem Lied) | Lied |
| `Farbe` | rot, orange, gelb, grün, türkis, blau, lila, rosa | Sucht der Player aus |

Die englischen Wörter wie `File`, `### Songs` oder `Colour: blue` gehen auch, sogar gemischt.

## Wohin die Lieder gehören

Jede Show hat ihren eigenen Ordner in `music`, zum Beispiel `music/Weihnachten`. Darin liegen die Lieder und die `.md`-Datei zusammen. Der Player findet ein Lied auch im Ordner einer anderen Show und kopiert es. Jede Datei kann in einer Show nur einmal vorkommen.

## Wenn nichts passiert

- Schau im Ordner der Show nach einer Datei, die mit `(bitte prüfen).txt` endet. Sie nennt die Zeile und den Fehler. Bis er verbessert ist, bleibt die Show, wie sie war.
- Der Player schreibt eine letzte Zeile wie `<!-- Bitte diese Zeile behalten: show 4f9a2c7b81 -->`. Lass sie in der Datei stehen.
- **Show-Datei öffnen** im Player ist nur für `.show`-Dateien. Eine `.md`-Datei öffnest du nicht im Player, du legst sie in den Ordner `music`.
