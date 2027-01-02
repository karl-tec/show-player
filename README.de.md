# Show Player

[English](README.md)

Ein Audioplayer für Theater, Tanz und andere Veranstaltungen. Er läuft im Browser und ohne Internet. Lieder starten und stoppen nur mit einem Doppeltippen, damit nichts aus Versehen aufhört.

![Der Player während einer Show, hier auf Englisch](docs/player.png)

Die Sprache stellst du unter **Set up > More > Settings > Language / Sprache** ein. Mit dem Server gilt sie für alle Geräte.

## Welche Version brauche ich?

| | Lokale Version | Server-Version |
|---|---|---|
| **Für** | Einen Computer, ein Tablet oder ein Handy | Mehrere Geräte in einem Netzwerk |
| **Installation** | Keine, nur eine Datei öffnen | Python ab 3.8 auf einem Computer |
| **Läuft auf** | Jedem Gerät mit aktuellem Browser | Windows, Raspberry Pi, Debian oder Ubuntu (auch im LXC-Container) |
| **Fernbedienung** | Nein | Am PC starten, am Handy stoppen |
| **Shows als Textdateien** | Nein | Ja |

**Herunterladen:** Drücke oben auf dieser Seite **Code > Download ZIP** und entpacke die Datei. Sie enthält beide Versionen.

## Was er kann

- **Doppeltippen** zum Starten und Stoppen
- **Audiowelle** des aktuellen Lieds mit Zeitmarken und Restzeit
- **Ablauf:** Liste einfügen, jede Zeile wird ein Teil der Show mit eigenen Liedern
- **Notizen** und **Mikrolisten** für jeden Teil, mit Übergaben zwischen den Teilen
- **Mehrere Shows** nebeneinander, jede mit eigenem Ordner, **Warteschlange** und **Überblenden**
- **Zuschneiden**, ohne die Datei zu verändern
- **Lied-Editor** zum Herausschneiden, Ein- und Ausblenden
- **Kanalliste** für ein Allen & Heath SQ-6 mit den Stageboxen AR84 und AR2412
- **Gesamtlautstärke:** ein Regler für alle Lieder und Geräusche, auf jedem Gerät gleich
- **Lautstärke angleichen:** misst die Lieder und schlägt Lautstärken vor
- **Show-Check** für Lieder, Tongerät, OBS und Handys
- **Shows als Textdateien**, die du bearbeiten und kopieren kannst
- **Handyseite** mit Liedern und Mikros, auch als Seite nur zum Ansehen
- **OBS:** Lied mit Welle und Countdown, dazu eine Mikroliste für die Helfer
- **Einstellungen**, um alles auszuschalten, was du nicht brauchst

## Schnellstart

**Lokal:** Lege deine Lieder in den Ordner `music`, öffne `show-player.html` in Chrome oder Edge und wähle unter **Einrichten > Mehr > Musikordner** den Ordner aus.

**Server unter Windows:** Installiere [Python](https://www.python.org/downloads/), starte `Start server (Windows).bat` und öffne auf den anderen Geräten die Adresse, die im Fenster steht.

**Server auf Raspberry Pi, Debian oder Ubuntu:** Kopiere den Ordner dorthin und führe darin `sudo sh install-linux.sh` aus.

Alles Weitere steht in der ausführlichen [Anleitung](Anleitung.txt). Wie du eine Show als Text schreibst, zeigen die [Anleitung und die Beispiele](examples/Deutsch/So%20schreibst%20du%20eine%20Show.md).

## Sicherheit

Ohne Passwort kann jeder in deinem Netzwerk den Player öffnen und Shows ändern. Wie du ein Passwort einstellst, steht in der Anleitung. Die Verbindung ist nicht verschlüsselt, **öffne den Port deshalb niemals ins Internet**.

## Getestet

Die automatischen Tests laufen in Chromium unter Linux mit simulierten Geräten. Noch nicht getestet: die Startdatei auf einem echten Windows-PC, ein echter Raspberry Pi oder LXC-Container und Safari auf Mac, iPhone und iPad.

## Lizenz

[MIT](LICENSE). Du darfst den Player benutzen, ändern und weitergeben. Er ist mit KI-Hilfe entstanden (vibe coded) und kommt ohne Garantie. Probiere ihn vor einer Show mit deinem Aufbau aus.
