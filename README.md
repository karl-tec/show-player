# Show Player

[Deutsch](README.de.md)

An audio player for theatre, dance and other live events. It runs in the browser, works without internet, and needs a double tap to start or stop a song, so nothing stops by mistake.

![The player during a show: parts on the left, song buttons, queue, and the audio wave with the time left](docs/player.png)

## Which version do I need?

Both versions use the same player.

| | Local version | Server version |
|---|---|---|
| **For** | One computer, tablet or phone | Several devices in one network |
| **Installation** | None, just open a file | Python 3.8 or newer on one computer |
| **Runs on** | Any device with a current browser | Windows, Raspberry Pi, Debian or Ubuntu (also in an LXC container) |
| **Remote control** | No | Start on the PC, stop on the phone |
| **Shows and songs** | On this device, or in the `music` folder | The same on every device |
| **OBS overlay** | Through the OBS WebSocket | Through a web address, no OBS settings needed |

You can start with the local version and switch later. The server uses the same `music` folder.

**Download:** press **Code > Download ZIP** at the top of this page and unpack it. It contains both versions.

## Features

- **Double tap** to start and to stop
- **Audio wave** of the current song with timestamps, time played and time left
- **Running order:** paste your list, and each line becomes a part of the show with its own songs
- **Notes** for each part, for example "light off, then start the song"
- **Mic lists:** who wears which headset or hand mic in each part, and which mics change hands next
- **Shows side by side**, each with its own folder, parts, songs, queue and switches
- **Queue** with "Start next" and "Fade to next", which blends into the next song over 4 seconds
- **Crop:** set where a song or sound starts and ends, without changing the file
- **Song editor:** cut pieces out, fade in and out, make parts quieter or louder, like in an audio program
- **Channel list:** what is plugged into which socket of an Allen & Heath SQ-6 with AR84 and AR2412 stageboxes
- **Show as a text file:** edit it to change the show, copy it to get a new one (server version)
- **Main volume:** one fader for all songs and sounds, the same on every device
- **Small wave:** fold the wave to a slim line with large times
- **Even volume:** measures the songs and suggests a volume for each
- **Show check:** tests songs, sound device, OBS and phones before the show
- **Sounds** such as a doorbell can play on top of a song
- **Music folder** that you can copy to another device together with the player
- **English and German**
- **Settings** to switch off everything you don't need
- **OBS overlay** with a transparent background: song name, wave, time and countdown

| Running order | On a phone (server version) |
|---|---|
| ![Text editor with one line for each part of the show](docs/running-order.png) | <img src="docs/phone.png" width="260" alt="The same show on a phone"> |

## Local version

You need `show-player.html` and the `music` folder. For OBS you also need `obs-overlay.html` and `obs-mics.html`.

1. Put your songs into the folder `music`.
2. Open `show-player.html` in Chrome or Edge.
3. Press **Set up > More > Music folder** and choose the folder `music`.
4. Press **Set up > Running order**, paste one line for each part of the show and press **Build show**.
5. Open a part and press **Add songs**.

To move to another computer, copy the whole folder and choose the music folder there once.

In Firefox and Safari the songs load from the folder, but changes are not written back to it.

## Server version

One computer runs the server. All other devices open its address in the browser.

### Windows

1. Install [Python](https://www.python.org/downloads/).
2. Double click `Start server (Windows).bat` and leave the window open.
3. If Windows asks about the firewall, allow private networks.
4. Open the address shown in the window on your other devices. It looks like `http://192.168.1.20:8080`.

### Raspberry Pi, Debian, Ubuntu or an LXC container

Copy the whole folder to the machine, then run this inside the folder:

```sh
sudo sh install-linux.sh
```

The server then starts by itself after every reboot. Your songs are in `/opt/show-player/music`. To update, see [below](#update).

### Update

1. Close the server window and make a copy of the folder `music` as a backup.
2. Copy everything from the new version **except `music`** into your folder and start the server again. On Linux, copy the new folder over and run `install-linux.sh` again.
3. Reload the page twice on every device before you change anything, and refresh the browser sources in OBS.

At the first start the server sorts shows from older versions into one folder each, and old tabs become parts. To bring in shows from another copy of the player, copy their folders into `music`. If a folder with the same name is there already, rename yours first.

### Where the sound comes from

One device plays the sound. All others show the same song, wave, time and queue, and work as remotes. Press the **Sound** button on any device to pick another one.

![Choosing which device plays the sound](docs/sound.png)

After opening or reloading the page, tap once on the device that plays the sound. Browsers block sound until then.

### Password and safety

Without a password, everyone in your network can open the player, change shows and add songs. Songs can't be deleted or replaced through the player. To set a password (the user name is `show`):

- **Windows:** add `--password YOURPASSWORD` after `server.py` in the `.bat` file. It appears there twice.
- **Linux:** `sudo SHOW_PLAYER_PASSWORD=YOURPASSWORD sh install-linux.sh`

The connection is not encrypted, so use the server only in a network you trust and **never open its port to the internet**.

### Server options

| Option | Meaning |
|---|---|
| `--port 8080` | Port |
| `--bind 0.0.0.0` | Address to listen on. `127.0.0.1` allows only this computer. |
| `--music FOLDER` | Use another music folder |
| `--password PASSWORD` | Ask for a password |
| `--allow-host NAME` | Extra host name the player is opened with |

## Shows and folders

Every show is one folder in `music`, with its songs, its [text file](#shows-as-text-files) and the player's own file `show-settings.json`:

```
music/
  Christmas/
    Christmas.md
    show-settings.json
    waltz.mp3
```

Copy the folder to get a second show, rename it to rename the show. **Set up > All shows** lists all of them. **New show** starts empty, as a copy of another show, or with only its parts and mics. A show can have its own switches in the [settings](#settings).

A show is a list of parts. A part shows 8 buttons. If it has more, turn the page at the bottom right.

## Song editor

![The song editor with the wave of a song, a selected piece and the fades](docs/editor.png)

Open **Set up > Song editor** to prepare a song before it goes into a show. Select a piece on the wave to keep it, cut it out or change its volume. Pull the round handles to fade in and out. **Put in show** adds the result to any show. The song you added is never changed.

Cut and faded songs are saved as new WAV files, about 10 MB a minute in stereo.

## Crop a song or sound

<img src="docs/crop.png" width="460" alt="The crop window with the wave of the whole file and two handles">

Press **Set up**, tap a button and choose **Crop**. Drag the two handles on the wave, move them in steps of 0.1 seconds, or type a time such as `0:12.5`. **Listen** plays from the start, **Last 3 s** plays up to the end.

The song file is never changed, so **Whole file** brings everything back. The wave, the times, the queue, the phone page and OBS all use the cropped length.

## Main volume

The **Volume** fader above the audio wave turns all songs and sounds up or down together. With the server you can move it on any device that has the player open, and it changes the device that plays the sound. Drag it: a single tap beside the handle does nothing, so the volume can't jump by mistake. The level is kept after a restart, and the show check warns you when it is low.

A website can't change the volume of the device itself. Set that high enough first, then use the fader during the show. 100 % is the volume you set for each button.

## Even volume

<img src="docs/level.png" width="460" alt="A list of songs, each with its volume now and the suggested volume">

**Set up > More > Even volume** measures how loud each song sounds and suggests lower volumes for the louder ones. Tick the songs you want to change and press **Use ticked volumes**. Volumes you set yourself and sounds are not ticked. Nothing changes before you press the button, and **Undo** takes it back.

The songs get quieter this way, so set the level at your mixer again afterwards. The files are not changed.

## Show check

<img src="docs/check.png" width="460" alt="The result of a show check with two things to look at">

Press **Set up > Show check** before the event, when all devices are on. It tests:

- **Songs:** each file is there, loads at its start and its end, and has the right length. It doesn't listen to the whole song.
- **Sound:** which device plays the sound, and whether its browser allows it.
- **Other devices:** OBS, the mic screen, phones and other players that are connected.
- **Show:** the live part is the first one, songs are left in the queue, a mic is given to two people or to nobody.

You can start it on any device. It can't hear your speakers, so play a few seconds of a song too.

## Notes

Write down what to do in a part, for example "Light off. Start the song when Kim sits down". Use **Set up** and the pencil next to the part, or a line such as `Note: Light off` below a part in the running order. The note is shown next to the buttons and on the phone page, not in OBS.

## Shows as text files

The server version keeps every show as a readable file in the folder of the show, next to its songs, for example `music/Christmas/Christmas.md`. It holds the parts, notes, songs, crops, volumes, colours and mics. Open it with any text editor, such as Notepad.

```
# Christmas

## 1. Opening speech

Hand out the mics for: Sketch 1

### Notes

- Light off
- Start the song when Kim sits down

### Songs

- Welcome waltz
  - File: waltz.mp3
  - Start: 0:12.5
  - End: 1:10
  - Fade out: 3 s
  - Colour: blue

## 2. Sketch 1

### Mics

#### Announcement

- Hand mic 1: Alex
- Headset 2: Kim

<!-- Please keep this line: show 4f9a2c7b81 -->
```

**To see how it works,** look into the folder [examples](examples). It has a [short guide](examples/How%20to%20write%20a%20show.md) and three sample shows, also in [German](examples/Deutsch). Copy one of them into `music`, and it appears in the player together with its example songs.

**For a new show,** copy `_Template.md` in the folder `music` and give the copy the name of your show. The server puts this file there when it starts.

- **Change the text and save it:** the player follows within a few seconds on every device. A playing song plays on.
- **Change something in the player:** the text file follows. If your editor doesn't reload the file by itself, that is fine. When you save, only your own changes are taken over.
- **Copy the whole folder** of a show: you get a second show with the same songs, named after the copy. Rename a folder, and the show follows. A copied text file alone works too; the player then makes the folder and copies the songs.
- **English and German words both work,** also mixed. The server writes the language chosen in the settings.
- **A mistake in the text changes nothing.** The file `Christmas (please check).txt` next to it names the line and the mistake. It disappears when the text is right.
- Every line below a song except `File` is optional. Remove `Start` and `End` to play the whole song.
- A song can be used once in each show. For a second button, copy the song file under another name.
- Removing a song from the text removes its button. The song file stays.
- Before each change from a text file, the old text is kept in the folder `Old show texts`. Copy one back to restore it.
- Deleting the text file doesn't delete the show. The file comes back. To delete a show, use the player.

The queue and the live part are not in the text, because they change during the show. The local version has no text files.

On a Raspberry Pi the files are in `/opt/show-player/music`. Edit them with `sudo nano`.

## Mic lists

![Songs in the middle, the mics of the current and the next part on the right](docs/mics.png)

Type or paste the mics into the running order, below the part they belong to:

```
1. Opening speech → Sketch 1
2. First dance
3. Sketch 1
   Announcement
   Hand mic 1: Alex
   Actors
   Headset 1: Kim
   Headset 2: Robin
4. Sketch 2
   Headset 1: Sam
```

- An **arrow** means: during this part, hand out the mics for that later part.
- Lines without a mic, such as "Announcement", are headings for a group.
- Number the parts, or indent the lines below them. A table pasted from Word or LibreOffice works too, and a bare number such as `5` means the usual mic of the list, for example "Headset 5".
- You can also fill in a part by hand with **Set up > Mic list**. There you can print the whole list.

The player shows the mics of the part on the screen and the next ones. If somebody else is still wearing a mic, it says from whom to take it and when.

### The live part

One part of the show is **live**. The bar at the top shows it on every device, whatever part you are looking at. OBS and the phone page follow the live part, so you can click through the show freely.

- **Go live with next part** moves on, **Go live with this part** jumps to the part on the screen. Both need a double tap and work on every device. On phones the buttons are called "Next part live" and "Go live".
- **Back to live part** brings you back after looking around.
- Starting a song of another part makes that part live too. A sound effect doesn't.

**On phones:** the [phone page](#phone-page) shows the mics too.

**Mic screen in OBS:** see below.

## Phone page

<img src="docs/phone-play.png" width="300" alt="Sound buttons on a phone with the mics below and the live part at the top">

The server version has a simple page for phones: `http://ADDRESS:8080/play`. The player shows the exact address under **Set up > More > Phone page**.

`http://ADDRESS:8080/view` is the same page only for viewing: it follows the show, but nothing can be started or stopped there.

- The live part is always at the top.
- Each part has its sound buttons and below them its mics: who wears which one now, who gets one next and from whom.
- A double tap starts and stops a song. The sound comes from the chosen device.
- Nothing in the show can be changed there. Looking at another part doesn't move the live part, starting a song does.

## Channel list

![The channel list with the used sockets of the stageboxes and the mixer](docs/channels.png)

**Set up > More > Channel list** notes what is plugged into which socket of an Allen & Heath SQ-6 and the stageboxes AR84 and AR2412. It opens only for viewing. Press **Set up** on it to write, tap the name of a device to close its list, and print the used sockets for the crew. Every show has its own list. Nothing is sent to the mixer.

## Settings

Under **Set up > More > Settings** you choose the **language**, English or German. You can also switch every extra on or off: running order, live part, mic lists, notes, queue, fade buttons, main volume, song editor, crop, even volume, show check, OBS, several shows, music folder button, show files, remote control, channel list, phone page and number keys. **Only the deck** leaves just the song and sound buttons with the audio wave and the time.

<img src="docs/settings.png" width="420" alt="The settings with one switch for each feature">

Switching something off only hides it. Nothing is deleted, and it comes back as it was. With the server, the settings are the same on every device. They are stored in the music folder.

## OBS overlay

![The overlay on top of a coloured background](docs/overlay.png)

Add a **Browser** source, 1200 wide and 240 high.

- **Server version:** use the address `http://ADDRESS:8080/obs-overlay.html`.
- **Local version (OBS 28 or newer):**
  1. In OBS, turn on **Tools > WebSocket Server Settings > Enable WebSocket server** and copy the password under **Show Connect Info**.
  2. In the player, open **Set up > More > OBS stream**, paste the password and press **Connect**.
  3. In the Browser source, tick **Local file** and choose `obs-overlay.html`.

The overlay is invisible while nothing plays.

### Mic list for the crew on stage

![Mic list in OBS with the current part, the next part and the handovers](docs/mics-obs.png)

Add a second **Browser** source, 1920 wide and 1080 high. Use `http://ADDRESS:8080/obs-mics.html`, or the local file `obs-mics.html` with the same WebSocket connection. The text gets as big as the list allows, and the background is transparent. A part without mics shows only what is next.

## Before a show

- Run the [show check](#show-check).
- Open the page some minutes early, tap once and play a few seconds of a song.
- Turn off the automatic screen lock on tablets and phones.
- With the server: don't reload the sound device while the network is down. It keeps its songs and plays on, but it can't load the page again.

## What has been tested

The automatic tests run in Chromium on Linux, with simulated devices for the server version. The overlay was also tried in OBS 32 on Linux.

Not tested yet: the Windows start file on a real Windows PC, a real Raspberry Pi or LXC container, and Safari on Mac, iPhone and iPad.

## For developers

The player is one HTML file and the server is two Python files. Neither has dependencies or a build step.

| Path | Content |
|---|---|
| `show-player.html` | The player, used by both versions |
| `obs-overlay.html`, `obs-mics.html` | The song and the mic list for OBS |
| `play.html` | The phone page, needs the server |
| `server/` | The server, the text files of the shows (`showtext.py`) and the files for installing the page as an app |
| `install-linux.sh`, `Start server (Windows).bat` | Install and start the server |
| `examples/` | Guide, template and sample shows for the text files |
| `music/` | Your songs and shows. Git ignores everything you put here. |
| `tests/` | Browser tests |

Run the tests with Node.js, Python 3 and ffmpeg (Linux or macOS):

```sh
npm install
npx playwright install chromium
npm test                           # all tests
sh tests/run.sh queue              # one test
```

`npm run package` builds a separate zip file for each version in `dist/`.

## License

[MIT](LICENSE). You may use, change and share it. This is a vibe coded tool and comes without any warranty, so try it with your own setup before a show.
