# How to write a show

This is a guide, not a show. It needs the server version of the player.

## Try it

1. Start the server and open the player at its address.
2. Copy one of the example files, such as `2 Theatre evening.md`, into the folder `music`. Put it directly in there, not into a folder inside it.
3. After a few seconds the show appears in the player. The example songs come with it.
4. The player makes a folder for the show and moves the file into it. Open the file **there** with Notepad, change something and save. The player follows.

To remove an example again, delete the show in the player under **Set up > More > Rename or delete**.

## Start your own show

Copy `_Template.md` in the folder `music` and give the copy the name of your show, for example `Christmas.md`. You can also copy the whole folder of a show you already have. The copy is a show of its own, with the same songs.

## What the lines mean

| Line | Meaning |
|---|---|
| `# Christmas` | Name of the show, once at the top |
| `## 1. Opening` | A part of the show. The number is optional. |
| `Hand out the mics for: Sketch 1` | Directly below a part: hand out the mics for that later part now |
| `### Notes` | Below it, each line starting with a dash is a note |
| `### Songs` | Below it are the songs and sounds of the part |
| `- Waltz` | Name on the button |
| `  - File: waltz.mp3` | The song file, with two spaces in front |
| `### Mics` | Below it are the mics of the part |
| `- Headset 1: Kim` | A mic and who wears it |
| `#### Actors` | Heading for a group of mics |
| `> Text` | A remark before the first part. The player ignores it and may replace it later. |

## Options of a song

Write them below the song, each with two spaces and a dash in front. All except `File` can be left out.

| Option | Example | Without it |
|---|---|---|
| `File` | `File: waltz.mp3` | Always needed |
| `Start` | `Start: 0:12.5` | From the beginning |
| `End` | `End: 1:10` | To the end |
| `Volume` | `Volume: 80` (0 to 100) | 100 |
| `Fade out` | `Fade out: 3 s` (0, 1, 3, 5 or 10) | Stops at once |
| `Repeat` | `Repeat: yes` | Plays once |
| `Type` | `Type: sound` (plays on top of a song) | Song |
| `Colour` | red, orange, yellow, green, teal, blue, purple, pink | Chosen by the player |

## Where the songs belong

Every show has its own folder in `music`, for example `music/Christmas`. The songs and the `.md` file are in there together. The player also finds a song in the folder of another show and copies it. Each file can be used once in a show.

## If nothing happens

- Look in the folder of the show for a file ending in `(please check).txt`. It names the line and the mistake. Until it is corrected, the show stays as it was.
- The player writes a last line such as `<!-- Please keep this line: show 4f9a2c7b81 -->`. Leave it in the file.
- **Open show file** in the player is for `.show` files only. You don't open an `.md` file in the player, you put it into the folder `music`.
