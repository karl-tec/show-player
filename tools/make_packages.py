#!/usr/bin/env python3
"""Builds the two downloads into dist/: the local version and the server version."""
from pathlib import Path
import zipfile

ROOT = Path(__file__).resolve().parent.parent
LOCAL = ['show-player.html', 'obs-overlay.html', 'obs-mics.html', 'How to use.txt', 'Anleitung.txt', 'music/Put your songs here.txt']
SERVER = LOCAL + ['play.html', 'Start server (Windows).bat', 'install-linux.sh', 'server/server.py', 'server/showtext.py', 'server/sw.js',
                  'server/manifest.webmanifest', 'server/icon-180.png', 'server/icon-192.png', 'server/icon-512.png',
                  *sorted(str(f.relative_to(ROOT).as_posix()) for f in (ROOT / 'examples').rglob('*') if f.is_file())]

(ROOT / 'dist').mkdir(exist_ok=True)
for name, files in (('show-player-local', LOCAL), ('show-player-server', SERVER)):
    target = ROOT / 'dist' / f'{name}.zip'
    with zipfile.ZipFile(target, 'w', zipfile.ZIP_DEFLATED) as z:
        for f in files:                     # an explicit list, so your own songs never end up in a download
            z.write(ROOT / f, f'show-player/{f}')
    print(target.relative_to(ROOT), f'{target.stat().st_size // 1024} KB')
