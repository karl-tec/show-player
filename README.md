# Show Player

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
- **Separate shows**, each with its own parts, songs and queue
- **Queue** with "Start next" and "Fade to next", which blends into the next song over 4 seconds
- **Sounds** such as a doorbell can play on top of a song
- **Music folder** that you can copy to another device together with the player
- **OBS overlay** with a transparent background: song name, wave, time and countdown

| Running order | On a phone (server version) |
|---|---|
| ![Text editor with one line for each part of the show](docs/running-order.png) | <img src="docs/phone.png" width="260" alt="The same show on a phone"> |

## Local version

You need `show-player.html` and the `music` folder. For OBS you also need `obs-overlay.html`.

1. Put your songs into the folder `music`.
2. Open `show-player.html` in Chrome or Edge.
3. Press **Set up > Music folder** and choose the folder `music`.
4. Press **Set up > Running order**, paste one line for each part of the show and press **Build show**.
5. Press the **+** next to a part to add its songs.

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

The server then starts by itself after every reboot. Your songs are in `/opt/show-player/music`. To update, copy the new folder over and run the same command again. Songs and shows stay.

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

## OBS overlay

![The overlay on top of a coloured background](docs/overlay.png)

Add a **Browser** source, 1200 wide and 240 high.

- **Server version:** use the address `http://ADDRESS:8080/obs-overlay.html`.
- **Local version (OBS 28 or newer):**
  1. In OBS, turn on **Tools > WebSocket Server Settings > Enable WebSocket server** and copy the password under **Show Connect Info**.
  2. In the player, open **Set up > OBS stream**, paste the password and press **Connect**.
  3. In the Browser source, tick **Local file** and choose `obs-overlay.html`.

The overlay is invisible while nothing plays.

## Before a show

- Open the page some minutes early, tap once and play a few seconds of a song.
- Turn off the automatic screen lock on tablets and phones.
- With the server: don't reload the sound device while the network is down. It keeps its songs and plays on, but it can't load the page again.

## What has been tested

The automatic tests run in Chromium on Linux, with simulated devices for the server version. The overlay was also tried in OBS 32 on Linux.

Not tested yet: the Windows start file on a real Windows PC, a real Raspberry Pi or LXC container, and Safari on Mac, iPhone and iPad.

## For developers

The player is one HTML file and the server is one Python file. Neither has dependencies or a build step.

| Path | Content |
|---|---|
| `show-player.html` | The player, used by both versions |
| `obs-overlay.html` | The OBS overlay |
| `server/` | The server and the files for installing the page as an app |
| `install-linux.sh`, `Start server (Windows).bat` | Install and start the server |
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
