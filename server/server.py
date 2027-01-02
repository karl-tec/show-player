#!/usr/bin/env python3
"""Show player server: shares the player and its music folder with your network.

Needs only Python 3.8 or newer, no extra packages and no internet.
  python server.py                      start on port 8080
  python server.py --port 9000          use another port
  python server.py --password secret    ask for a password (user name: show)
"""
import argparse, base64, hashlib, hmac, ipaddress, json, os, queue, re, socket, sys, tempfile, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit
from showtext import ShowTexts

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.json': 'application/json',
         '.webmanifest': 'application/manifest+json', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.mp4': 'audio/mp4',
         '.aac': 'audio/aac', '.ogg': 'audio/ogg', '.oga': 'audio/ogg', '.opus': 'audio/ogg', '.flac': 'audio/flac',
         '.aif': 'audio/aiff', '.aiff': 'audio/aiff', '.webm': 'audio/webm'}
AUDIO = {'.mp3', '.wav', '.m4a', '.mp4', '.aac', '.ogg', '.oga', '.opus', '.flac', '.aif', '.aiff', '.webm'}
SETTINGS = 'show-settings.json'
OPTIONS = 'player-settings.json'                        # which features are switched on, the same for all devices
PAGES = {'/': ROOT / 'show-player.html', '/index.html': ROOT / 'show-player.html', '/show-player.html': ROOT / 'show-player.html',
         '/obs-overlay.html': ROOT / 'obs-overlay.html', '/obs-mics.html': ROOT / 'obs-mics.html',
         '/play': ROOT / 'play.html', '/play.html': ROOT / 'play.html', '/view': ROOT / 'play.html', '/sw.js': HERE / 'sw.js', '/manifest.webmanifest': HERE / 'manifest.webmanifest',
         '/icon-180.png': HERE / 'icon-180.png', '/icon-192.png': HERE / 'icon-192.png', '/icon-512.png': HERE / 'icon-512.png'}
PAGE_KINDS = {'/obs-overlay.html': 'song', '/obs-mics.html': 'mics', '/play': 'play', '/play.html': 'play', '/view': 'play'}
MAX_AUDIO, MAX_SETTINGS, MAX_NOW = 2 * 1024**3, 20 * 1024**2, 64 * 1024
BAD_NAME = re.compile(r'[\\/:*?"<>|\x00-\x1f\x7f]|^\.|[. ]$|^(con|prn|aux|nul|com\d|lpt\d)(\.|$)', re.I)
HOME_NAMES = ('.local', '.lan', '.home', '.internal', '.home.arpa', '.box', '.localdomain')


class Live:
    """Connects the open pages: one device makes the sound, the others show the same and send it commands."""
    def __init__(self):
        self.lock, self.data, self.at, self.clients = threading.Lock(), {'on': False}, 0.0, {}
        self.pages = {}                                 # open pages for OBS and phones: queue -> kind
        self.options, self.options_file = {}, None
        self.text = {}                                  # mistakes in the text files of the shows
        self.cue = None                                 # the mic list of the part on stage
        self.main = None                                # {'who', 'name', 'at'}: the device the sound comes from
        self.born = time.monotonic()

    # ---- everything below runs with the lock held
    def _send(self, event, data, who=None):
        for q, dev in self.clients.items():
            if who is None or (dev and dev['who'] == who):
                try:
                    q.put_nowait((event, data))
                except queue.Full:                      # a page that stopped reading: it asks again when it is back
                    pass

    def _online(self, who):
        return any(d and d['who'] == who for d in self.clients.values())

    def _role(self):
        devices = {d['who']: d for d in self.clients.values() if d}
        main = dict(self.main, online=self._online(self.main['who'])) if self.main else None
        pages = {k: sum(p == k for p in self.pages.values()) for k in set(PAGE_KINDS.values())}
        self._send('role', {'main': main, 'devices': list(devices.values()), 'pages': pages, 'now': int(time.time() * 1000)})

    def _first(self):
        """To begin with, the sound comes from the first computer. After a restart, the device that had it may come back first."""
        dev = next((d for d in self.clients.values() if d and d['desk']), None)
        if self.main or not dev or time.monotonic() - self.born < 6:
            return False
        self.main = {'who': dev['who'], 'name': dev['name'], 'at': int(time.time() * 1000)}
        return True

    def _silence(self):
        self.data = {'on': False}
        self._send('', self.data)

    # ---- called by requests
    def join(self, dev, page=None):
        q = queue.Queue(200)
        with self.lock:
            self.clients[q] = dev
            q.put(('', self.data))
            if self.options:
                q.put(('options', self.options))
            if self.text.get('problems'):
                q.put(('texts', self.text))
            if self.cue:
                q.put(('cue', self.cue))
            if page:
                self.pages[q] = page
            if dev:
                self._first()
            if dev or page:
                self._role()
        return q

    def leave(self, q):
        with self.lock:
            dev, page = self.clients.pop(q, None), self.pages.pop(q, None)
            if dev or page:
                self._role()

    def bye(self, who):
        with self.lock:
            gone = [q for q, d in self.clients.items() if d and d['who'] == who]
            for q in gone:
                del self.clients[q]
                try:
                    q.put_nowait(('end', None))
                except queue.Full:
                    pass
            if self.main and self.main['who'] == who:
                self._silence()
            if gone:
                self._role()

    def ready(self, who, ready):
        with self.lock:
            hit = [d for d in self.clients.values() if d and d['who'] == who and d['ready'] != ready]
            for d in hit:
                d['ready'] = ready
            if hit:
                self._role()

    def choose(self, who, at, name):
        """The newest choice counts. A page that comes back gets its place only if nobody else has it."""
        with self.lock:
            m = self.main
            if m and m['who'] != who and not (at > m['at'] or (at == m['at'] and not self._online(m['who']))):
                return
            name = next((d['name'] for d in self.clients.values() if d and d['who'] == who), name)
            self.main = {'who': who, 'name': name, 'at': at}
            self._role()

    def put(self, who, data):
        with self.lock:
            if self.main and self.main['who'] == who:
                self.data, self.at = data, time.monotonic()
                self._send('', data)

    def put_cue(self, who, data):
        with self.lock:
            if self.main and self.main['who'] == who:
                self.cue = data
                self._send('cue', data)

    @staticmethod
    def clean_options(raw):
        out = {}
        for k, v in list(raw.items())[:50]:
            if isinstance(v.get('on'), bool):
                out[str(k)[:20]] = o = {'on': v['on'], 'at': min(int(v['at']), int(time.time() * 1000) + 5000)}
                if 'v' in v:                                # the main volume
                    o['v'] = max(0, min(100, int(v['v'])))
        return out

    def load_options(self, path):
        self.options_file = path
        try:
            self.options = self.clean_options(json.loads(path.read_text(encoding='utf-8')))
        except (OSError, ValueError, AttributeError, KeyError, TypeError):
            pass

    def set_options(self, new):
        """The newest change of each switch counts, whichever device sends it first."""
        new = self.clean_options(new)
        with self.lock:
            fresh = {k: v for k, v in new.items() if k not in self.options or v['at'] > self.options[k]['at']}
            if fresh:
                self.options = {**self.options, **fresh}
                try:
                    temp = self.options_file.with_name('.' + OPTIONS)
                    temp.write_text(json.dumps(self.options), encoding='utf-8')
                    os.replace(temp, self.options_file)
                except OSError as e:
                    print('Could not write', self.options_file, '-', e, flush=True)
            if fresh or new != self.options:
                self._send('options', self.options)

    def command(self, cmd):
        with self.lock:
            if not self.main or not self._online(self.main['who']):
                return False
            self._send('do', dict(cmd, at=int(time.time() * 1000)), self.main['who'])
            return True

    def check(self, who, data):
        with self.lock:
            if self.main and self.main['who'] == who:
                self._send('check', data)

    def say(self, who, text):
        with self.lock:
            if self.main and self.main['who'] == who:
                self._send('say', text)

    def texts(self, data):
        with self.lock:
            self.text = {'problems': data['problems']}
            self._send('texts', data)

    def changed(self):
        with self.lock:
            self._send('change', 1)

    def expire(self):
        with self.lock:                                 # the playing device vanished without a word
            if (self.data.get('on') or self.data.get('all')) and time.monotonic() - self.at > 15:
                self._silence()
            if self._first():
                self._role()


class Refused(Exception):
    pass


def music_path(root, rel, reading=False):
    """Turn a path from the network into a file inside the music folder, or refuse it."""
    parts = rel.split('/')
    if not 1 <= len(parts) <= 6 or any(not p or p.startswith('.') or '\0' in p for p in parts):
        raise Refused('name')
    # Files that somebody put here may have any name the disk allows; new ones must work on every system.
    if not reading and any(len(p.encode()) > 240 or BAD_NAME.search(p) for p in parts):
        raise Refused('name')
    if parts[-1] != SETTINGS and Path(parts[-1]).suffix.lower() not in AUDIO:
        raise Refused('type')
    path = root.joinpath(*parts)
    if root not in path.resolve().parents:              # also catches links that lead outside
        raise Refused('outside')
    return path


class Versions:
    """A fingerprint for each settings file, so nobody saves over a change they have not seen."""
    def __init__(self):
        self.seen = {}

    @staticmethod
    def of(body):
        return hashlib.sha256(body).hexdigest()[:20]

    def get(self, path, st):
        key = (st.st_mtime_ns, st.st_size)
        old = self.seen.get(path)
        if not old or old[0] != key:
            with open(path, 'rb') as f:
                old = self.seen[path] = (key, self.of(f.read()))
        return old[1]


def listing(srv):
    root, out, now = srv.music, [], time.monotonic()
    old = (root / SETTINGS).exists()                    # a show without a folder: only until the server could move it
    for folder, dirs, files in os.walk(root):
        rel = Path(folder).relative_to(root)
        dirs[:] = sorted(d for d in dirs if not d.startswith('.')) if len(rel.parts) < 5 else []
        for name in files:
            if name.startswith('.') or (name != SETTINGS and Path(name).suffix.lower() not in AUDIO):
                continue
            if not rel.parts and not old:               # loose songs get a folder first
                continue
            try:
                st = os.stat(os.path.join(folder, name))
            except OSError:
                continue
            full, item = (rel / name).as_posix(), [st.st_size, st.st_mtime_ns // 1000000]
            if name == SETTINGS:
                try:
                    item.append(srv.versions.get(os.path.join(folder, name), st))
                except OSError:
                    continue
            elif now - srv.uploads.get(full, -999) < 60:    # its button is on the way from the device that added it
                item.append('new')
            out.append([full, *item])
    return out


class Handler(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    server_version, sys_version = 'ShowPlayer', ''
    timeout = 60

    def log_message(self, *a):
        pass

    def answer(self, code, body=b'', kind='application/json', extra=()):
        if not isinstance(body, bytes):
            body = json.dumps(body).encode()
        self.send_response(code)
        self.send_header('Content-Type', kind)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-cache')
        self.send_header('X-Content-Type-Options', 'nosniff')
        for k, v in extra:
            self.send_header(k, v)
        self.end_headers()
        if self.command != 'HEAD':
            self.wfile.write(body)

    def fail(self, code, text, extra=()):
        self.close_connection = True
        self.answer(code, (text + '\n').encode(), 'text/plain; charset=utf-8', (('Connection', 'close'), *extra))

    def allowed(self):
        """Only local names, so a web site cannot reach this server through a borrowed name."""
        try:
            host = (urlsplit('//' + self.headers.get('Host', '')).hostname or '').rstrip('.').lower()
        except ValueError:
            host = ''
        ok = host in self.server.names or ('.' not in host and host != '') or host.endswith(HOME_NAMES)
        if not ok:
            try:
                ipaddress.ip_address(host)
                ok = True
            except ValueError:
                pass
        if not ok:
            self.fail(403, f'To use the name "{host}", start the server with --allow-host {host}')
            return False
        if self.server.password:
            try:
                given = base64.b64decode(self.headers.get('Authorization', '').split(' ', 1)[1])
            except (IndexError, ValueError):
                given = b''
            if not hmac.compare_digest(given, b'show:' + self.server.password.encode()):
                self.fail(401, 'Password needed', (('WWW-Authenticate', 'Basic realm="Show player", charset="UTF-8"'),))
                return False
        return True

    def do_GET(self):
        if not self.allowed():
            return
        path = unquote(urlsplit(self.path).path)
        if path in PAGES:
            try:
                return self.answer(200, PAGES[path].read_bytes(), TYPES[PAGES[path].suffix])
            except OSError:
                return self.fail(404, 'File missing next to the server')
        if path == '/api/info':
            return self.answer(200, {'showPlayer': 1, 'now': int(time.time() * 1000), 'lan': next(iter(addresses()), '')})
        if path == '/api/files':
            return self.answer(200, listing(self.server))
        if path == '/api/live':
            return self.live(parse_qs(urlsplit(self.path).query))
        if path.startswith('/music/'):
            return self.song(path[7:])
        self.fail(404, 'Not found')

    do_HEAD = do_GET

    def song(self, rel):
        try:
            path = music_path(self.server.music, rel, True)
            f = open(path, 'rb')
        except (Refused, OSError):
            return self.fail(404, 'Not found')
        if path.name == SETTINGS:
            with f:
                body = f.read()
            return self.answer(200, body, 'application/json', (('X-Version', Versions.of(body)),))
        with f:
            size = left = os.fstat(f.fileno()).st_size
            start, part = 0, re.fullmatch(r'bytes=(\d*)-(\d*)', self.headers.get('Range', '').strip())
            if part and any(part.groups()):             # phones ask for songs piece by piece
                a, b = part.groups()
                start = int(a) if a else max(0, size - int(b))
                end = min(int(b), size - 1) if a and b else size - 1
                if start > end:
                    return self.fail(416, 'No such part', (('Content-Range', f'bytes */{size}'),))
                left = end - start + 1
                f.seek(start)
                self.send_response(206)
                self.send_header('Content-Range', f'bytes {start}-{end}/{size}')
            else:
                self.send_response(200)
            self.send_header('Accept-Ranges', 'bytes')
            self.send_header('Content-Type', TYPES.get(path.suffix.lower(), 'application/octet-stream'))
            self.send_header('Content-Length', str(left))
            self.send_header('Cache-Control', 'no-cache')
            self.send_header('X-Content-Type-Options', 'nosniff')
            self.end_headers()
            while left and self.command != 'HEAD':
                part = f.read(min(left, 262144))
                if not part:
                    self.close_connection = True
                    break
                self.wfile.write(part)
                left -= len(part)

    def live(self, args):
        who, name = (args.get(k, [''])[0][:40] for k in ('who', 'name'))
        dev = {'who': who, 'name': name or 'Device', 'desk': 'desk' in args, 'ready': False} if who else None
        self.send_response(200)
        self.send_header('Content-Type', 'text/event-stream')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Connection', 'close')
        self.end_headers()
        self.close_connection = True
        self.wfile.write(b'retry: 1000\n\n')
        self.server.live.expire()
        q = self.server.live.join(dev, PAGE_KINDS.get(urlsplit(self.headers.get('Referer', '')).path))
        try:
            while True:
                try:
                    event, data = q.get(timeout=2)
                    if event == 'end':
                        break
                    text = (f'event: {event}\n' if event else '') + 'data: ' + json.dumps(data) + '\n\n'
                except queue.Empty:
                    self.server.live.expire()
                    text = ': still here\n\n'
                self.wfile.write(text.encode())
                self.wfile.flush()
        finally:
            self.server.live.leave(q)

    def length(self, limit):
        """Changes need this header; browsers do not let other web sites send it."""
        if self.headers.get('X-Show-Player') != '1':
            self.fail(403, 'Only the player may do this')
            return None
        try:
            n = int(self.headers.get('Content-Length', ''))
        except ValueError:
            n = -1
        if not 0 <= n <= limit:
            self.fail(413 if n > limit else 411, 'Size not accepted')
            return None
        return n

    def do_POST(self):
        if not self.allowed():
            return
        path, live = urlsplit(self.path).path, self.server.live
        if path not in ('/api/now', '/api/cue', '/api/options', '/api/do', '/api/main', '/api/ready', '/api/check', '/api/say', '/api/bye'):
            return self.fail(404, 'Not found')
        n = self.length(MAX_NOW)
        if n is None:
            return
        try:
            msg = json.loads(self.rfile.read(n))
            who = str(msg['who'])[:40]
            if path == '/api/now':
                live.put(who, dict(msg['data']))
            elif path == '/api/cue':
                live.put_cue(who, dict(msg['data']))
            elif path == '/api/options':
                live.set_options(dict(msg['options']))
            elif path == '/api/do':
                if not live.command(dict(msg['cmd'])):
                    return self.answer(409, {})         # the sound device is not there
            elif path == '/api/main':
                live.choose(who, int(msg['at']), str(msg.get('name') or 'Device')[:40])
            elif path == '/api/ready':
                live.ready(who, bool(msg['ready']))
            elif path == '/api/check':
                live.check(who, dict(msg['data']))
            elif path == '/api/say':
                live.say(who, str(msg['text'])[:300])
            else:
                live.bye(who)
        except (ValueError, KeyError, TypeError, AttributeError):
            return self.fail(400, 'Not understood')
        self.answer(200, {})

    def do_PUT(self):
        if not self.allowed():
            return
        path = unquote(urlsplit(self.path).path)
        if not path.startswith('/music/'):
            return self.fail(404, 'Not found')
        try:
            target = music_path(self.server.music, path[7:])
        except Refused:
            return self.fail(400, 'File name not accepted')
        settings = target.name == SETTINGS
        n = self.length(MAX_SETTINGS if settings else MAX_AUDIO)
        if n is None:
            return
        temp = None
        try:
            target.parent.mkdir(parents=True, exist_ok=True)
            fd, temp = tempfile.mkstemp(prefix='.upload-', dir=target.parent)
            with os.fdopen(fd, 'wb') as f:
                left = n
                while left:
                    part = self.rfile.read(min(left, 262144))
                    if not part:
                        raise ConnectionError
                    f.write(part)
                    left -= len(part)
                f.flush()
                os.fsync(f.fileno())
            if settings:
                with open(temp, encoding='utf-8') as f:
                    if not isinstance(json.load(f).get('tabs'), list):
                        raise ValueError
            with self.server.write_lock:
                if settings:
                    try:
                        now = self.server.versions.get(str(target), target.stat())
                    except OSError:
                        now = 'none'
                    if self.headers.get('X-Base') != now:
                        self.close_connection = True
                        return self.fail(409, 'Changed by another device')      # the player combines both and tries again
                    with open(temp, 'rb') as f:
                        version = Versions.of(f.read())
                if not settings and target.exists():
                    self.close_connection = True
                    return self.fail(409, 'This song exists already')     # never overwrite music
                os.chmod(temp, 0o644)
                os.replace(temp, target)
                temp = None
                st = target.stat()
                if settings:
                    self.server.versions.seen[str(target)] = ((st.st_mtime_ns, st.st_size), version)
                else:
                    self.server.uploads[path[7:]] = time.monotonic()
            self.answer(200, {'size': st.st_size, 'mtime': st.st_mtime_ns // 1000000, 'version': version if settings else ''})
            self.server.live.changed()
        except (ValueError, AttributeError):
            self.fail(400, 'Not understood')
        except ConnectionError:
            self.close_connection = True
        except OSError as e:
            print('Could not write', target, '-', e, flush=True)
            self.fail(507, 'The server could not store the file')
        finally:
            if temp:
                try:
                    os.unlink(temp)
                except OSError:
                    pass


class Server(ThreadingHTTPServer):
    daemon_threads = True
    # On Windows this option would let two servers share one port without a warning.
    allow_reuse_address = os.name != 'nt'

    def handle_error(self, request, client_address):
        if not isinstance(sys.exc_info()[1], (ConnectionError, TimeoutError, socket.timeout)):
            super().handle_error(request, client_address)


def addresses():
    found = []
    try:                                                # no packet is sent, this only asks for the route
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(('192.0.2.1', 9))
            found.append(s.getsockname()[0])
    except OSError:
        pass
    try:
        found += socket.gethostbyname_ex(socket.gethostname())[2]
    except OSError:
        pass
    return [a for a in dict.fromkeys(found) if not a.startswith('127.')]


def main():
    ap = argparse.ArgumentParser(description='Shares the show player with your network.')
    ap.add_argument('--port', type=int, default=8080)
    ap.add_argument('--bind', default='0.0.0.0', help='address to listen on (default: the whole network)')
    ap.add_argument('--music', type=Path, default=ROOT / 'music', help='the music folder')
    ap.add_argument('--password', default=os.environ.get('SHOW_PLAYER_PASSWORD', ''))
    ap.add_argument('--allow-host', action='append', default=[], metavar='NAME', help='extra name the player is opened with')
    a = ap.parse_args()
    a.music.mkdir(parents=True, exist_ok=True)
    try:
        srv = Server((a.bind, a.port), Handler)
    except OSError as e:
        sys.exit(f'Port {a.port} cannot be used ({e.strerror}). Is the server running already? Otherwise try --port 8091')
    srv.music, srv.password, srv.live, srv.write_lock = a.music.resolve(), a.password, Live(), threading.Lock()
    srv.live.load_options(srv.music / OPTIONS)
    srv.versions, srv.uploads = Versions(), {}
    srv.names = {n.lower() for n in a.allow_host}
    de = srv.live.options.get('de', {}).get('on')
    say = lambda en, german: german if de else en
    texts = ShowTexts(srv, listing, music_path, ROOT / 'examples', AUDIO)
    texts.loose(True)                                   # before anybody can open a song
    threading.Thread(target=texts.run, daemon=True).start()
    print(say('Show player is running. Keep this window open.', 'Der Show Player läuft. Lass dieses Fenster offen.') + '\n')
    print(say('  On this computer:   ', '  Auf diesem Computer: ') + f'http://localhost:{a.port}')
    for ip in addresses():
        print(say('  On your network:    ', '  In deinem Netzwerk:  ') + f'http://{ip}:{a.port}')
    print(say('\n  Music folder:       ', '\n  Musikordner:         ') + str(srv.music))
    print(say('  Password:           ', '  Passwort:            ') + (say('on (user name: show)', 'an (Benutzername: show)') if a.password else
          say('off, anyone on your network can open it', 'aus, jeder in deinem Netzwerk kann ihn öffnen')), flush=True)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print(say('\nStopped.', '\nBeendet.'))


if __name__ == '__main__':
    main()
