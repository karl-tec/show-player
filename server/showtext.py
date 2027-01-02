"""Every show has one folder with its songs and a readable text file: music/Christmas/Christmas.md.
A text or a folder that somebody copies into the music folder becomes a new show with a folder of its own.

The server writes these files and watches them. show-settings.json stays the common state of all devices.
Each text ends with a line that names its version. A saved text is compared with exactly that version, so an
editor that still shows an older text brings only its own changes and never undoes what others did meanwhile.
A text with a mistake changes nothing: the mistake is described in "NAME (please check).txt".
"""
import hashlib, json, os, re, secrets, shutil, tempfile, time, traceback, unicodedata
from pathlib import Path

SETTINGS, STATE, OLD, CHECKS = 'show-settings.json', '.show-texts', 'Old show texts', {'en': ' (please check).txt', 'de': ' (bitte prüfen).txt'}
TEMPLATES, UNNAMED = {'en': '_Template.md', 'de': '_Vorlage.md'}, ('name of the show', 'name der show')      # copies count only once their name no longer starts like this
COLOURS = ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink']      # the order of COLORS in the player
FADES = [0, 1, 3, 5, 10]
COLOURS_DE = ['rot', 'orange', 'gelb', 'grün', 'türkis', 'blau', 'lila', 'rosa']
FIELDS = {'datei': 'File', 'anfang': 'Start', 'ende': 'End', 'lautstärke': 'Volume', 'ausblenden': 'Fade out', 'wiederholen': 'Repeat',
          'farbe': 'Colour', 'typ': 'Type', 'file': 'File', 'start': 'Start', 'end': 'End', 'volume': 'Volume', 'fade out': 'Fade out', 'fade': 'Fade out',
          'repeat': 'Repeat', 'colour': 'Colour', 'color': 'Colour', 'type': 'Type'}
PAD = ['tab', 'name', 'kind', 'color', 'vol', 'fade', 'loop', 'from', 'to']
HELP = """> Change this text and save it. The player follows within a few seconds.
> Copy the folder of this show to get a new show with the same songs.
> Below a part there can be ### Notes, ### Songs and ### Mics. Each line starts with a dash.
> A song needs the line File. These lines are optional: Start: 0:12.5, End: 1:10, Volume: 80,
> Fade out: 3 s (0, 1, 3, 5 or 10), Repeat: yes, Type: sound,
> Colour: red, orange, yellow, green, teal, blue, purple or pink."""
HANDOUT = 'Hand out the mics for'
HELP_DE = """> Ändere diesen Text und speichere ihn. Der Player übernimmt es nach wenigen Sekunden.
> Kopiere den Ordner dieser Show, dann entsteht eine neue Show mit denselben Liedern.
> Unter einem Teil kann ### Notizen, ### Lieder und ### Mikros stehen. Jede Zeile beginnt mit einem Strich.
> Ein Lied braucht die Zeile Datei. Diese Zeilen kannst du weglassen: Anfang: 0:12.5, Ende: 1:10,
> Lautstärke: 80, Ausblenden: 3 s (0, 1, 3, 5 oder 10), Wiederholen: ja, Typ: Geräusch,
> Farbe: rot, orange, gelb, grün, türkis, blau, lila oder rosa."""
SECTIONS = {'note': 'n', 'notes': 'n', 'notiz': 'n', 'notizen': 'n', 'song': 's', 'songs': 's', 'sounds': 's', 'lied': 's', 'lieder': 's',
            'geräusche': 's', 'mic': 'm', 'mics': 'm', 'mic list': 'm', 'mikro': 'm', 'mikros': 'm', 'mikroliste': 'm'}
VALUES = {'Repeat': {'yes': True, 'no': False, 'ja': True, 'nein': False},
          'Type': {'song': 'song', 'sound': 'sound', 'lied': 'song', 'geräusch': 'sound'},
          'Colour': {**{c: i for i, c in enumerate(COLOURS)}, **{c: i for i, c in enumerate(COLOURS_DE)}, 'gruen': 3, 'tuerkis': 4}}
# Both languages can always be read, also mixed. The language only decides what the server writes.
DE = {
    'File': 'Datei', 'Start': 'Anfang', 'End': 'Ende', 'Volume': 'Lautstärke', 'Fade out': 'Ausblenden', 'Repeat': 'Wiederholen', 'Colour': 'Farbe', 'Type': 'Typ',
    'yes': 'ja', 'sound': 'Geräusch', 'Songs': 'Lieder', 'Mics': 'Mikros', 'Notes': 'Notizen', HANDOUT: 'Mikros austeilen für',
    'Please keep this line': 'Bitte diese Zeile behalten', 'Line {}: ': 'Zeile {}: ',
    'There is a second title. Only the name of the show starts with one #, a part starts with ##.': 'Es gibt eine zweite Überschrift. Nur der Name der Show beginnt mit einem #, ein Teil beginnt mit ##.',
    'The show has no name.': 'Die Show hat keinen Namen.',
    'This stands before the first part. A part starts with ##.': 'Das steht vor dem ersten Teil. Ein Teil beginnt mit ##.',
    '“{}” is not known here. Below a part there can be ### Notes, ### Songs and ### Mics.': '„{}“ ist hier nicht bekannt. Unter einem Teil kann ### Notizen, ### Lieder und ### Mikros stehen.',
    'A line with #### is a group of mics and belongs below ### Mics.': 'Eine Zeile mit #### ist eine Gruppe von Mikros und gehört unter ### Mikros.',
    '“{}” is not understood. Songs and mics start with a dash and a space.': '„{}“ wird nicht verstanden. Lieder und Mikros beginnen mit einem Strich und einem Leerzeichen.',
    'This line belongs to a song, but there is no song above it.': 'Diese Zeile gehört zu einem Lied, aber darüber steht kein Lied.',
    '“{}” is not known. Possible are File, Start, End, Volume, Fade out, Repeat, Colour and Type.': '„{}“ ist nicht bekannt. Möglich sind Datei, Anfang, Ende, Lautstärke, Ausblenden, Wiederholen, Farbe und Typ.',
    '“{}” is not a time. Write for example 0:12.5': '„{}“ ist keine Zeit. Schreibe zum Beispiel 0:12.5',
    'Volume is a number from 0 to 100.': 'Die Lautstärke ist eine Zahl von 0 bis 100.',
    'Fade out can be 0, 1, 3, 5 or 10 seconds.': 'Ausblenden geht mit 0, 1, 3, 5 oder 10 Sekunden.',
    '{} can be {}.': '{} kann das sein: {}.', 'yes or no': 'ja oder nein', 'song or sound': 'Lied oder Geräusch',
    'A mic needs a colon before the name of the person, for example “- Headset 1: Kim”.': 'Bei einem Mikro steht vor dem Namen der Person ein Doppelpunkt, zum Beispiel „- Headset 1: Kim“.',
    'Is this a note, a song or a mic? Write ### Notes, ### Songs or ### Mics above it.': 'Ist das eine Notiz, ein Lied oder ein Mikro? Schreibe ### Notizen, ### Lieder oder ### Mikros darüber.',
    'The name of the show is missing. The first line must look like this: # Christmas': 'Der Name der Show fehlt. Die erste Zeile muss so aussehen: # Weihnachten',
    'There is no part in the text. A part starts with ##, for example: ## 1. Opening': 'Im Text steht kein Teil. Ein Teil beginnt mit ##, zum Beispiel: ## 1. Eröffnung',
    'The file is not a text file.': 'Die Datei ist keine Textdatei.',
    'The song “{}” needs a line below it with its file, for example “  - File: waltz.mp3”.': 'Das Lied „{}“ braucht darunter eine Zeile mit seiner Datei, zum Beispiel „  - Datei: walzer.mp3“.',
    'There is no song file “{}” in the music folder. Put it into the folder of this show, or correct the name.': 'Im Musikordner gibt es keine Datei „{}“. Lege sie in den Ordner dieser Show oder verbessere den Namen.',
    'The file “{}” is used twice in this show (see line {}). For a second button, copy the song file under another name.': 'Die Datei „{}“ kommt in dieser Show zweimal vor (siehe Zeile {}). Kopiere für eine zweite Taste die Datei unter einem anderen Namen.',
    '“{}”: the start must be before the end.': '„{}“: Der Anfang muss vor dem Ende liegen.',
    '“{}” is only {} long, so it can’t start at {}.': '„{}“ ist nur {} lang und kann nicht bei {} anfangen.',
    'The file “{}” appeared in the meantime. Save the text again.': 'Die Datei „{}“ ist inzwischen dazugekommen. Speichere den Text noch einmal.',
    'The player could not use the text “{}”. The show was not changed.': 'Der Player konnte den Text „{}“ nicht übernehmen. Die Show wurde nicht geändert.',
    'Correct it in the .md file and save. This file then disappears by itself.\nTo start again from the show as it is in the player, delete the .md file. A new one appears after a few seconds.':
        'Verbessere es in der .md-Datei und speichere. Diese Datei verschwindet dann von selbst.\nUm wieder mit der Show anzufangen, wie sie im Player ist, lösche die .md-Datei. Nach wenigen Sekunden entsteht eine neue.',
    'The songs or the show could not be stored: {}.': 'Die Lieder oder die Show konnten nicht gespeichert werden: {}.',
    ' ({} more)': ' ({} weitere)', 'New show “{}” from a copied folder.': 'Neue Show „{}“ aus einem kopierten Ordner.', 'New show “{}” from its text file.': 'Neue Show „{}“ aus ihrer Textdatei.', '“{}” was changed in its text file.': '„{}“ wurde in der Textdatei geändert.',
    'The last line of the file is missing, so it may not be complete. If it is complete, write this as the last line: <!-- end -->':
        'Die letzte Zeile der Datei fehlt, vielleicht ist sie nicht vollständig. Wenn sie vollständig ist, schreibe das als letzte Zeile: <!-- end -->',
}
language = 'en'


def tr(text, *values):
    text = DE.get(text, text) if language == 'de' else text
    return text.format(*values) if values else text


STAMP = re.compile(r'<!--[^>]*?\bshow ([0-9a-f]{10})\s*-->')
END = re.compile(r'<!--\s*end\s*-->')


def tidy(value, n):
    return ' '.join(str('' if value is None else value).split())[:n].strip()


def tidy_note(value):
    lines = (tidy(line, 500) for line in re.split(r'[\r\n]+', str(value or '')))
    return '\n'.join(line for line in lines if line)[:500].strip()


def number(value, low, high, default):
    try:
        value = float(value)
    except (TypeError, ValueError):
        return default
    return min(high, max(low, value)) if value == value else default


def digest(text):
    return hashlib.sha256(text.encode()).hexdigest()[:20]


def loose(name):
    return tidy(unicodedata.normalize('NFC', name), 1000).casefold()


# ---------- text <-> data ----------
def show_time(s):
    ms = round(s * 1000)
    return f'{ms // 60000}:{ms // 1000 % 60:02d}' + (f'.{ms % 1000:03d}'.rstrip('0') if ms % 1000 else '')


def read_time(text):
    m = re.fullmatch(r'(?:(\d+):)?(?:(\d+):)?(\d+(?:[.,]\d+)?)\s*s?', text)
    if not m:
        return None
    a, b, s = m.groups()
    s = float(s.replace(',', '.'))
    if (a is not None and s >= 60) or (b is not None and int(b) >= 60):
        return None
    return round(((int(a) * 60 + int(b)) if b is not None else int(a or 0)) * 60 + s, 3)


def render(doc, last):
    out = [f"# {doc['name']}", '', HELP_DE if language == 'de' else HELP, '']
    for i, t in enumerate(doc['tabs']):
        name = f"{i + 1}. {t['name']}" if doc['order'] else re.sub(r'^(\d+)(?=[.)](\s|$))', r'\1\\', t['name'])
        out += [f'## {name}'.rstrip(), '']
        if t['prep']:
            out += [f"{tr(HANDOUT)}: {t['prep']}", '']
        if t['note']:
            out += ['### ' + tr('Notes'), '', *(f'- {line}' for line in t['note'].split('\n')), '']
        pads = [p for p in doc['pads'] if p['tab'] == t['id']]
        if pads:
            out += ['### ' + tr('Songs'), '']
        for p in pads:
            out += [f"- {p['name']}".rstrip(), f"  - {tr('File')}: {p['src']}"]
            if p['from']:
                out.append(f"  - {tr('Start')}: {show_time(p['from'])}")
            if p['to']:
                out.append(f"  - {tr('End')}: {show_time(p['to'])}")
            if p['vol'] != 100:
                out.append(f"  - {tr('Volume')}: {p['vol']:g}")
            if p['fade']:
                out.append(f"  - {tr('Fade out')}: {p['fade']:g} s")
            if p['loop']:
                out.append(f"  - {tr('Repeat')}: {tr('yes')}")
            if p['kind'] == 'sound':
                out.append(f"  - {tr('Type')}: {tr('sound')}")
            out.append(f"  - {tr('Colour')}: {(COLOURS_DE if language == 'de' else COLOURS)[p['color']]}")
        if pads:
            out.append('')
        if t['mics']:
            out += ['### ' + tr('Mics'), '']
        for k, g in enumerate(t['mics']):
            if g['name'] or k:
                out += [f"#### {g['name'] or '-'}", '']
            out += [f"- {m['mic'].replace(':', chr(92) + ':')}: {m['who']}".rstrip() for m in g['list']]
            if g['list']:
                out.append('')
    return '\n'.join(out + [last, ''])


class Problem(Exception):
    """The text cannot be used. args[0] is a list of sentences."""


def parse(text):
    """Returns (doc, stamp). Tabs have no id yet: pads name their tab by position. A missing colour is None."""
    bad, tabs, pads, title, stamp, tab, part, song = [], [], [], None, '', None, None, None
    numbers = []
    for no, raw in enumerate(text.splitlines(), 1):
        line, say = raw.strip(), lambda s, *v: bad.append(tr('Line {}: ', no) + tr(s, *v))
        if not line:
            continue
        if STAMP.search(line) or END.search(line):
            stamp = STAMP.search(line).group(1) if STAMP.search(line) else 'end'
            continue
        head = re.match(r'(#{1,4})(?:\s+(.*))?$', line)
        if head:
            level, name, song = len(head[1]), (head[2] or '').strip(), None
            if level == 1:
                if title is not None:
                    say('There is a second title. Only the name of the show starts with one #, a part starts with ##.')
                title = tidy(name, 60)
                if not title:
                    say('The show has no name.')
            elif level == 2:
                m = re.match(r'(\d+)[.)](?:\s+(.*))?$', name)
                numbers.append(int(m[1]) if m else None)
                name = (m[2] or '') if m else re.sub(r'^(\d+)\\(?=[.)])', r'\1', name)
                tab, part = {'name': tidy(name, 80), 'prep': '', 'note': '', 'mics': []}, None
                tabs.append(tab)
            elif tab is None:
                say('This stands before the first part. A part starts with ##.')
            elif level == 3:
                part = SECTIONS.get(name.lower().rstrip(':'))
                if not part:
                    say('“{}” is not known here. Below a part there can be ### Notes, ### Songs and ### Mics.', name)
                    part = '?'
            elif part == 'm':
                tab['mics'].append({'name': '' if name == '-' else tidy(name, 80), 'list': []})
            elif part != '?':
                say('A line with #### is a group of mics and belongs below ### Mics.')
            continue
        if tab is None:
            if not line.startswith('>'):
                say('This stands before the first part. A part starts with ##.')
            continue
        item = re.match(r'[-*+](?:\s+(.*))?$', line)
        if part == 'n':
            tab['note'] = tidy_note(tab['note'] + '\n' + ((item[1] or '') if item else line))
            continue
        if not item:
            m = re.match(f'(?:{re.escape(HANDOUT)}|{re.escape(DE[HANDOUT])})' + r'\s*:\s*(.*)$', line, re.I)
            if m and part is None:
                tab['prep'] = tidy(m[1], 80)
            else:
                say('“{}” is not understood. Songs and mics start with a dash and a space.', line[:60])
            continue
        value = (item[1] or '').strip()
        if part == 's':
            if len(raw.expandtabs(4)) - len(raw.expandtabs(4).lstrip()) < 2:
                song = {'src': '', 'tab': len(tabs) - 1, 'name': tidy(value, 80), 'kind': 'song', 'color': None, 'vol': 100, 'fade': 0, 'loop': False, 'from': 0, 'to': 0, 'line': no}
                pads.append(song)
                continue
            if not song:
                say('This line belongs to a song, but there is no song above it.')
                continue
            key, _, value = value.partition(':')
            key, value = FIELDS.get(tidy(key, 80).lower()), value.strip()
            low = value.lower()
            if not key:
                say('“{}” is not known. Possible are File, Start, End, Volume, Fade out, Repeat, Colour and Type.', line[1:].strip()[:60])
            elif key == 'File':
                song['src'] = value.replace('\\', '/')
            elif key in ('Start', 'End'):
                t = read_time(low) if low not in ('', 'end', 'ende') else 0
                if t is None:
                    say('“{}” is not a time. Write for example 0:12.5', value)
                else:
                    song['from' if key == 'Start' else 'to'] = t
            elif key == 'Volume':
                m = re.fullmatch(r'(\d{1,3})\s*%?', low)
                if m and int(m[1]) <= 100:
                    song['vol'] = int(m[1])
                else:
                    say('Volume is a number from 0 to 100.')
            elif key == 'Fade out':
                m = re.fullmatch(r'(\d+)\s*(?:s|sec|seconds?|sek|sekunden?)?', low)
                if m and int(m[1]) in FADES:
                    song['fade'] = int(m[1])
                else:
                    say('Fade out can be 0, 1, 3, 5 or 10 seconds.')
            elif low in VALUES[key]:
                song[{'Repeat': 'loop', 'Type': 'kind', 'Colour': 'color'}[key]] = VALUES[key][low]
            else:
                say('{} can be {}.', tr(key), tr('yes or no') if key == 'Repeat' else tr('song or sound') if key == 'Type' else ', '.join(COLOURS_DE if language == 'de' else COLOURS))
        elif part == 'm':
            m = re.match(r'((?:\\:|[^:])*?)\s*:\s*(.*)$', value)
            if not m:
                say('A mic needs a colon before the name of the person, for example “- Headset 1: Kim”.')
                continue
            mic = {'mic': tidy(m[1].replace('\\:', ':'), 40), 'who': tidy(m[2], 60)}
            if mic['mic'] or mic['who']:
                if not tab['mics']:
                    tab['mics'].append({'name': '', 'list': []})
                tab['mics'][-1]['list'].append(mic)
        elif part is None:
            say('Is this a note, a song or a mic? Write ### Notes, ### Songs or ### Mics above it.')
    if title is None:
        bad.insert(0, tr('The name of the show is missing. The first line must look like this: # Christmas'))
    if not tabs:
        bad.append(tr('There is no part in the text. A part starts with ##, for example: ## 1. Opening'))
    if bad:
        raise Problem(bad)
    for t in tabs:
        t['mics'] = [dict(g, list=g['list'][:60]) for g in t['mics'] if g['name'] or g['list']][:30]
    return {'name': title, 'order': True, 'tabs': tabs, 'pads': pads, 'straight': numbers == list(range(1, len(tabs) + 1))}, stamp


def part_name(name, j):
    """Shows from the time of the tabs: their tabs are parts now, as in the player."""
    if j.get('order'):
        return name
    return re.sub(r'^Tab( \d+)?$', r'Part\1', re.sub(r'^\d+[.)]\s+(?=\S)', '', str(name or '')))


def project(j):
    """The part of show-settings.json that is in the text, with exactly the values that reading the text would give."""
    pads = []
    for t in j['tabs']:
        for p in t.get('pads') or []:
            if isinstance(p.get('src'), str):
                pads.append({'src': p['src'], 'tab': t['id'], 'name': tidy(p.get('name'), 80), 'kind': 'sound' if p.get('kind') == 'sound' else 'song',
                             'color': int(number(p.get('color'), 0, len(COLOURS) - 1, 0)), 'vol': round(number(p.get('vol'), 0, 100, 100)),
                             'fade': min(FADES, key=lambda f: abs(f - number(p.get('fade'), 0, 10, 0))), 'loop': bool(p.get('loop')),
                             'from': round(number(p.get('from'), 0, 1e6, 0), 3), 'to': round(number(p.get('to'), 0, 1e6, 0), 3)})
    tabs = []
    for t in j['tabs']:
        mics = [{'name': tidy(g.get('name'), 80), 'list': [m for m in ({'mic': tidy(m.get('mic'), 40), 'who': tidy(m.get('who'), 60)} for m in g.get('list') or []) if m['mic'] or m['who']]}
                for g in t.get('mics') or []]
        mics = [dict(g, name='' if g['name'] == '-' else g['name']) for g in mics if g['name'] not in ('', '-') or g['list']]
        tabs.append({'id': t['id'], 'name': tidy(part_name(t.get('name'), j), 80), 'prep': tidy(t.get('prep'), 80), 'note': tidy_note(t.get('note')), 'mics': mics})
    return {'name': tidy(j.get('name'), 60) or 'My show', 'order': True, 'tabs': tabs, 'pads': pads}


# ---------- combine two sides, the same rules as in the player ----------
def merge_keys(b, m, t):
    keep = lambda k: (k in t or k not in b) if k in m else (k in t and k not in b)
    both = lambda k: k in b and k in m and k in t
    main, other = (m, t) if [k for k in m if both(k)] != [k for k in b if both(k)] else (t, m)
    out = [k for k in main if keep(k)]
    for i, k in enumerate(other):
        if keep(k) and k not in out:
            before = next((o for o in reversed(other[:i]) if o in out), None)
            out.insert(out.index(before) + 1 if before is not None else 0, k)
    return out


def merge(base, mine, theirs):
    def pick(k, b, m, t):
        return m[k] if m[k] != b[k] else t[k]

    def rows(name, key, fields):
        at = [{x[key]: x for x in d[name]} for d in (base, mine, theirs)]
        out = []
        for k in merge_keys(*[[x[key] for x in d[name]] for d in (base, mine, theirs)]):
            b, m, t = (d.get(k) for d in at)
            out.append(dict(m or t) if not (m and t) else dict(m) if not b else {**t, **{f: pick(f, b, m, t) for f in fields}})
        return out
    tabs, pads = rows('tabs', 'id', ['name', 'prep', 'note', 'mics']), rows('pads', 'src', PAD)
    for p in pads:                                      # a song never vanishes together with its part
        if not any(t['id'] == p['tab'] for t in tabs):
            tabs.append(next(t for d in (mine, theirs, base) for t in d['tabs'] if t['id'] == p['tab']))
    return {'name': pick('name', base, mine, theirs), 'order': pick('order', base, mine, theirs), 'tabs': tabs,
            'pads': [p for t in tabs for p in pads if p['tab'] == t['id']]}


def identify(doc, base):
    """Find out which part of the text is which part of the show, also after renaming and moving."""
    old, new, to, used = base['tabs'], doc['tabs'], {}, set()

    def take(i, j):
        to[i] = j
        used.add(j)
    for i, t in enumerate(new):
        j = next((j for j, o in enumerate(old) if j not in used and o['name'].casefold() == t['name'].casefold()), None)
        if j is not None:
            take(i, j)
    home = {p['src']: p['tab'] for p in base['pads']}
    for i, t in enumerate(new):
        if i not in to:
            ids = [home.get(p['src']) for p in doc['pads'] if p['tab'] == i]
            j = next((j for j, o in enumerate(old) if j not in used and o['id'] in ids), None)
            if j is not None:
                take(i, j)
    for i, t in enumerate(new):                         # renamed in place, between the same neighbours
        if i not in to:
            j = to[i - 1] + 1 if i and i - 1 in to else 0 if not i else None
            if j is not None and j < len(old) and j not in used and len(new) == len(old):
                take(i, j)
    ids = [old[to[i]]['id'] if i in to else secrets.token_hex(8) for i in range(len(new))]
    return {'name': doc['name'], 'order': doc['order'], 'tabs': [{'id': ids[i], 'name': t['name'], 'prep': t['prep'], 'note': t['note'], 'mics': t['mics']} for i, t in enumerate(new)],
            'pads': [{**{k: v for k, v in p.items() if k != 'line'}, 'tab': ids[p['tab']]} for p in doc['pads']]}


# ---------- the files ----------
class ShowTexts:
    def __init__(self, srv, listing, allowed, examples=None, audio=()):
        self.audio = audio
        self.spoken, self.examples = False, examples                        # the folder with sample shows and their songs
        self.srv, self.root, self.listing, self.allowed = srv, srv.music, listing, allowed
        self.state = self.root / STATE
        self.links, self.problems, self.told = {}, {}, None         # links: file name -> {dir, id, hash, doc, time}
        self.seen, self.jseen, self.missing, self.waiting, self.trouble, self.lying = {}, {}, {}, {}, '', None
        try:
            links = json.loads((self.state / 'index.json').read_text(encoding='utf-8'))
            self.links = {n: self.renew(k) for n, k in links.items() if {'dir', 'id', 'hash', 'doc', 'time'} <= set(k)}
        except (OSError, ValueError, AttributeError, TypeError):
            pass
        self.saved = json.dumps(self.links)
        for f in [f for end in CHECKS.values() for at in ('*', '*/*') for f in self.root.glob(at + end)]:       # written again if they are still needed
            try:
                f.unlink()
            except OSError:
                pass

    def run(self):
        while True:
            try:
                self.tick()
                self.trouble = ''
            except Exception as e:                      # texts are an extra: the show must go on
                if str(e) != self.trouble:
                    self.trouble = str(e)
                    print('Show texts:', ascii(''.join(traceback.format_exception_only(type(e), e)).strip()), flush=True)
            time.sleep(1)

    # ---- small helpers
    @staticmethod
    def put(path, text):
        fd, temp = tempfile.mkstemp(prefix='.upload-', dir=path.parent)
        try:
            with os.fdopen(fd, 'w', encoding='utf-8', newline='') as f:
                f.write(text.replace('\n', os.linesep) if path.suffix != '.json' else text)
                f.flush()
                os.fsync(f.fileno())
            os.chmod(temp, 0o644)
            os.replace(temp, path)
        except BaseException:
            os.unlink(temp)
            raise

    @staticmethod
    def text_of(path):
        raw = path.read_bytes()
        for code in ('utf-16',) if raw[:2] in (b'\xff\xfe', b'\xfe\xff') else ('utf-8-sig', 'cp1252'):
            try:
                return raw.decode(code)
            except UnicodeDecodeError:
                pass
        raise Problem([tr('The file is not a text file.')])

    @staticmethod
    def renew(link):
        """Texts from the time before the notes."""
        for t in link['doc']['tabs'] if link['doc'] else ():
            t.setdefault('note', '')
        return link

    def version(self, stamp):
        try:
            return self.renew(json.loads((self.state / f'{stamp}.json').read_text(encoding='utf-8')))
        except (OSError, ValueError):
            return None

    def keep(self, stamp, link):
        self.state.mkdir(exist_ok=True)
        self.put(self.state / f'{stamp}.json', json.dumps({'id': link['id'], 'dir': link['dir'], 'doc': link['doc']}))
        if secrets.randbelow(50) == 0:
            old = sorted((f for f in self.state.glob('*.json') if f.name != 'index.json'), key=lambda f: f.stat().st_mtime)
            for f in old[:-3000]:
                f.unlink()

    def backup(self, name, text):
        folder, stem = self.root / OLD, Path(name).stem
        folder.mkdir(exist_ok=True)
        text = re.sub(STAMP, '<!-- end -->', text)
        at = time.strftime('%Y-%m-%d %H-%M-%S')
        self.put(next(p for p in (folder / f'{stem} {at}{x}.md' for x in ('', *(f' ({n})' for n in range(2, 99)))) if not p.exists()), text)
        for f in sorted(folder.glob(f'{glob_safe(stem)} [0-9][0-9][0-9][0-9]-*.md'))[:-50]:
            f.unlink()

    def json_of(self, d):
        path = self.root / d / SETTINGS
        body = path.read_bytes()
        j = json.loads(body)
        ids = set()
        for t in j['tabs']:                             # the same names for parts without an id as in the player
            i = str(t.get('id') or 'n:' + str(t.get('name')))[:100]
            while i in ids:
                i += '+'
            t['id'] = i
            ids.add(i)
        j['id'] = str(j.get('id') or 'n:' + d)[:100]
        j.setdefault('name', d or 'My show')
        return j

    def json_put(self, d, j):
        j['edited'] = max(int(time.time() * 1000), int(number(j.get('edited'), 0, 8e15, 0)) + 1)
        self.put(self.root / d / SETTINGS, json.dumps(j, ensure_ascii=False, separators=(',', ':')))

    def shows(self):
        out = {}
        for d in [''] + sorted(e.name for e in os.scandir(self.root) if e.is_dir() and not e.name.startswith('.') and e.name != OLD):
            path = self.root / d / SETTINGS
            try:
                version = self.srv.versions.get(str(path), path.stat())
            except OSError:
                continue
            old = self.jseen.get(d)
            if not old or old['version'] != version:
                try:
                    j = self.json_of(d)
                    old = self.jseen[d] = {'version': version, 'at': time.monotonic(), 'id': j['id'], 'name': tidy(j['name'], 60), 'removed': bool(j.get('removed'))}
                except (OSError, ValueError, KeyError, TypeError, AttributeError):
                    continue
            out[d] = old
        return out

    def find(self, wanted, d, donor):
        """Look for a song: first in the folder of the show, then in the others. Returns (folder, path) or None."""
        songs = {}
        for item in self.listing(self.srv):
            if item[0].endswith(SETTINGS):
                continue
            folder, _, rel = item[0].partition('/') if '/' in item[0] else ('', '', item[0])
            songs.setdefault(folder, []).append(rel)
        for folder in dict.fromkeys([x for x in (d, donor) if x is not None] + list(songs)):
            for rel in songs.get(folder, []):
                if rel == wanted:
                    return folder, rel
            for rel in songs.get(folder, []):
                if loose(rel) == loose(wanted):
                    return folder, rel
        if self.examples and '/' not in wanted:         # the songs of the sample shows
            try:
                hit = next((e.name for e in os.scandir(self.examples / 'songs') if loose(e.name) == loose(wanted) and e.is_file()), None)
            except OSError:
                hit = None
            if hit:
                return self.examples / 'songs', hit
        return None

    def check(self, doc, j, d, donor):
        """Names real files for all songs. Returns {src: folder it has to be copied from}."""
        bad, copies, seen = [], {}, {}
        have = {loose(p['src']): p['src'] for t in j['tabs'] for p in t.get('pads') or [] if isinstance(p.get('src'), str)} if j else {}
        lengths = {p['src']: number(p.get('dur'), 0, 1e6, 0) for t in j['tabs'] for p in t.get('pads') or [] if p.get('src')} if j else {}
        for p in doc['pads']:
            say = lambda s, *v: bad.append(tr('Line {}: ', p['line']) + tr(s, *v))
            wanted = p['src'] or p['name']
            src = wanted if wanted in have.values() else have.get(loose(wanted))
            if src is None:
                hit = self.find(wanted, d, donor)
                if not hit:
                    say('There is no song file “{}” in the music folder. Put it into the folder of this show, or correct the name.' if p['src'] else
                        'The song “{}” needs a line below it with its file, for example “  - File: waltz.mp3”.', wanted)
                    continue
                src = hit[1]
                if hit[0] != d:
                    copies[src] = hit[0]
            if src in seen:
                say('The file “{}” is used twice in this show (see line {}). For a second button, copy the song file under another name.', src, seen[src])
            seen[src], p['src'] = p['line'], src
            if p['to'] and p['from'] >= p['to']:
                say('“{}”: the start must be before the end.', p['name'])
            elif lengths.get(src) and p['from'] >= lengths[src]:
                say('“{}” is only {} long, so it can’t start at {}.', p['name'], show_time(lengths[src]), show_time(p['from']))
        if bad:
            raise Problem(bad)
        return copies

    def copy(self, copies, target, d=None):
        for src, folder in copies.items():
            if not isinstance(folder, Path):
                self.allowed(self.root, (folder + '/' if folder else '') + src, True)
            goal = target / src
            goal.parent.mkdir(parents=True, exist_ok=True)
            fd, temp = tempfile.mkstemp(prefix='.upload-', dir=goal.parent)
            os.close(fd)
            try:
                shutil.copyfile(self.root / folder / src, temp)
                os.chmod(temp, 0o644)
                if d is not None:                       # its button is on the way
                    self.srv.uploads[(d + '/' if d else '') + src] = time.monotonic()
                if goal.exists():
                    raise Problem([tr('The file “{}” appeared in the meantime. Save the text again.', src)])
                os.replace(temp, goal)
            except BaseException:
                os.unlink(temp)
                raise

    def fill(self, j, doc, copies):
        """Put the text into show-settings.json and keep everything that is not in the text."""
        old, known = {p['src']: p for t in j['tabs'] for p in t.get('pads') or [] if isinstance(p.get('src'), str)}, {}
        for src, folder in copies.items():              # wave and length are known already
            if isinstance(folder, Path):
                continue
            try:
                known[src] = next(p for t in self.json_of(folder)['tabs'] for p in t['pads'] if p.get('src') == src)
            except (OSError, ValueError, KeyError, TypeError, StopIteration):
                pass
        was = {p['src']: p for p in project(j)['pads']}
        tabs, before = [], {t['id']: t for t in project(j)['tabs']}
        rest = {t['id']: t for t in j['tabs']}
        for t in doc['tabs']:
            pads = []
            for p in doc['pads']:
                if p['tab'] != t['id']:
                    continue
                src = p['src']
                new = dict(old.get(src) or {**{k: known.get(src, {}).get(k) for k in ('dur', 'fsize', 'peaks')}, 'src': src, 'found': False})
                new = {k: v for k, v in new.items() if v is not None or k == 'peaks'}
                for k in PAD[1:]:
                    if src not in was or was[src][k] != p[k]:
                        new[k] = p[k]
                pads.append(new)
            new = dict(rest.get(t['id'], {}), id=t['id'], pads=pads)
            for k in ('name', 'prep', 'note', 'mics'):
                if k == 'name' or t['id'] not in before or before[t['id']][k] != t[k]:
                    new[k] = t[k]
            tabs.append(new)
        now = {p['src'] for p in doc['pads']}
        if project(j)['name'] != doc['name'] or not j.get('name'):
            j['name'] = doc['name']
        j.update(order=doc['order'], tabs=tabs, hidden=sorted((set(map(str, j.get('hidden') or [])) | set(old)) - now),
                 queue=[e for e in j.get('queue') or [] if isinstance(e, dict) and e.get('src') in now])
        return j

    def speak(self):
        """Use the language from the settings of the player."""
        global language
        now = 'de' if self.srv.live.options.get('de', {}).get('on') else 'en'
        if now == language and self.spoken:
            return
        language, self.spoken = now, True
        self.waiting.clear()                            # describe mistakes again
        try:                                            # also reaches installations that keep their music folder
            if not (self.root / TEMPLATES[now]).exists():
                self.put(self.root / TEMPLATES[now], self.text_of(self.examples / ('Deutsch/Vorlage.md' if now == 'de' else 'Template.md')))
        except (OSError, TypeError):
            pass

    # ---- one round
    def tick(self):
        self.speak()
        files = {}
        for e in os.scandir(self.root):
            if e.is_dir() and not e.name.startswith('.') and e.name != OLD:
                try:
                    inside = [(e.name + '/' + f.name, f) for f in os.scandir(e.path)]
                except OSError:
                    continue
            else:
                inside = [(e.name, e)]
            for name, f in inside:
                if f.name.lower().endswith('.md') and not f.name.startswith('.') and not f.name.lower().startswith(('readme.md', '_template', '_vorlage')) and f.is_file():
                    st = f.stat()
                    files[name] = (st.st_mtime_ns, st.st_size)
        still = {n: s for n, s in files.items() if self.seen.get(n) == s}       # nobody is writing it at the moment
        self.seen = files
        shows = self.shows()
        live = {d: s for d, s in shows.items() if not s['removed']}
        self.loose()
        if not shows and not files:                     # an empty or missing music folder
            return
        if self.twins(live):
            return
        for name, link in list(self.links.items()):
            if link['dir'] in live and link['id'] != live[link['dir']]['id']:
                link['id'] = live[link['dir']]['id']
            if link['dir'] in live:
                continue
            taken = {k['dir'] for k in self.links.values()}
            moved = next((d for d, s in live.items() if s['id'] == link['id'] and d not in taken), None)
            if moved is not None:                       # its folder was renamed
                was, link['dir'] = link['dir'], moved
                if live[moved]['name'] == was:
                    with self.srv.write_lock:           # the show is called like its folder, so it follows
                        j = self.json_of(moved)
                        j['name'] = tidy(moved, 60)
                        self.json_put(moved, j)
                    self.srv.live.changed()
                    file = Path(name).name
                    if file == f'{was}.md' and (self.root / moved / file).is_file() and not (self.root / moved / f'{moved}.md').exists():
                        os.rename(self.root / moved / file, self.root / moved / f'{moved}.md')
                        file = f'{moved}.md'
                    self.links[f'{moved}/{file}'] = self.links.pop(name)
                    return                              # the rest in the next round
            elif link['dir'] in shows or not (self.root / link['dir']).exists():     # the show was deleted
                if name in files and name not in still:
                    continue
                if name in files:
                    self.backup(name, self.text_of(self.root / name))
                    (self.root / name).unlink()
                    files.pop(name)
                    still.pop(name, None)
                del self.links[name]
        for name in [n for n in still if n in self.links and self.links[n]['dir'] in live and self.home(n)]:
            files.pop(name)
            still.pop(name)
        for name in sorted(still):
            if name not in self.links:
                self.attempt(name, still[name], lambda: self.meet(name, live, files))
        for name, link in list(self.links.items()):
            if link['dir'] not in live or self.links.get(name) is not link:
                continue
            if name not in files:                       # never delete a show because its text is gone
                self.missing[name] = self.missing.get(name, 0) + 1
                if self.missing[name] > 6:
                    self.write(name, link, True)
                continue
            self.missing.pop(name, None)
            if name in still:
                self.attempt(name, still[name], lambda: self.take(name, link, still[name]))
                if name not in self.problems:
                    self.follow(name, link, live[link['dir']])
        for d, s in live.items():
            if not any(k['dir'] == d for k in self.links.values()) and time.monotonic() - s['at'] > 2 and d and not any(n.startswith(d + '/') for n in files):
                self.begin(d, s, files)
        for name in [n for n in self.problems if n not in files]:
            self.solve(name)
        self.tell()
        now = json.dumps(self.links)
        if now != self.saved:
            self.state.mkdir(exist_ok=True)
            self.put(self.state / 'index.json', now)
            self.saved = now

    def home(self, name):
        """A text lies in the folder of its show. Texts from older versions lay next to the folders."""
        link = self.links[name]
        if not link['dir'] or name.rpartition('/')[0] == link['dir']:
            return False
        stem, there = Path(name).stem, self.root / link['dir']
        goal = next(g for g in (f'{stem}{x}.md' for x in ('', *(f' ({n})' for n in range(2, 99)))) if not (there / g).exists())
        try:
            os.rename(self.root / name, there / goal)
        except OSError:                                 # open in an editor: later
            return False
        self.solve(name)
        self.links[link['dir'] + '/' + goal] = self.links.pop(name)
        return True

    def twins(self, live):
        """Somebody copied the folder of a show: the copy becomes a show of its own."""
        linked, seen, new = {k['dir'] for k in self.links.values()}, {}, False
        for d in sorted(live, key=lambda d: (d not in linked, len(d), d)):
            s = live[d]
            if s['id'] not in seen:
                seen[s['id']] = d
                continue
            names = {x['name'].casefold() for e, x in live.items() if e != d}
            with self.srv.write_lock:
                j = self.json_of(d)
                j['id'] = secrets.token_hex(8)
                j['name'] = next(n for n in (j['name'], tidy(d, 60), *(f'{tidy(d, 55)} ({n})' for n in range(2, 999))) if str(n).casefold() not in names)
                self.json_put(d, j)
            new = True
            self.tell(tr('New show “{}” from a copied folder.', j['name']))
        if new:
            self.srv.live.changed()
        return new

    def loose(self, now=False):
        """Songs directly in the music folder, or a whole show from an older version: they get a folder too."""
        songs = {}
        for e in os.scandir(self.root):
            if e.is_file() and not e.name.startswith('.') and (e.name == SETTINGS or Path(e.name).suffix.lower() in self.audio):
                st = e.stat()
                songs[e.name] = (st.st_size, st.st_mtime_ns)
        if not songs:
            self.lying = None
            return
        if not now and (not self.lying or self.lying[0] != songs):      # still being copied
            self.lying = (songs, time.monotonic())
            return
        if not now and time.monotonic() - self.lying[1] < 4:
            return
        name = 'My show'
        if SETTINGS in songs:
            try:
                j = self.json_of('')
                name = self.stem_for('', {'name': tidy(j['name'], 60)})
                if not json.loads((self.root / SETTINGS).read_bytes()).get('id'):
                    self.json_put('', j)                # it keeps the name under which the devices know it
            except (OSError, ValueError, KeyError, TypeError, AttributeError):
                return
        name = name if self.usable(name) else 'My show'
        there = {e.name.casefold() for e in os.scandir(self.root)}
        if SETTINGS in songs or not (self.root / name).is_dir():
            name = next(n for n in (name, *(f'{name} ({k})' for k in range(2, 999))) if n.casefold() not in there)
        goal, done = self.root / name, []
        with self.srv.write_lock:
            goal.mkdir(exist_ok=True)
            try:
                for n in sorted(songs, key=lambda n: n == SETTINGS):        # the settings last, so nobody sees half a show
                    p = Path(n)
                    to = next(t for t in (goal / f'{p.stem}{x}{p.suffix}' for x in ('', *(f' ({k})' for k in range(2, 999)))) if not t.exists())
                    os.rename(self.root / n, to)
                    done.append((to, self.root / n))
            except OSError:                             # a file is open: put all back and try again later
                for a, b in reversed(done):
                    os.rename(a, b)
                if not any(goal.iterdir()):
                    goal.rmdir()
                self.lying = None
                return
        self.lying = None
        self.srv.live.changed()

    def attempt(self, name, sig, job):
        old = self.waiting.get(name)
        if old and old[0] == sig and time.monotonic() < old[1]:
            return
        try:
            job()
            self.solve(name)
        except Problem as e:
            self.waiting[name] = (sig, time.monotonic() + 3)        # a missing song may arrive later
            if self.problems.get(name) != e.args[0]:
                self.problems[name] = e.args[0]
                self.unreport(name)
                self.put((self.root / name).with_name(Path(name).stem + CHECKS[language]), '\n\n'.join([
                    tr('The player could not use the text “{}”. The show was not changed.', Path(name).name), '\n'.join(e.args[0]),
                    tr('Correct it in the .md file and save. This file then disappears by itself.\nTo start again from the show as it is in the player, delete the .md file. A new one appears after a few seconds.')]) + '\n')
        except PermissionError:
            raise
        except OSError as e:
            self.waiting[name] = (sig, time.monotonic() + 10)
            self.problems[name] = [tr('The songs or the show could not be stored: {}.', e.strerror)]

    def solve(self, name):
        self.waiting.pop(name, None)
        if self.problems.pop(name, None):
            self.unreport(name)

    def unreport(self, name):
        for end in CHECKS.values():
            try:
                (self.root / name).with_name(Path(name).stem + end).unlink()
            except OSError:
                pass

    def tell(self, done=None):
        now = [{'file': Path(n).name, 'text': p[0] + (tr(' ({} more)', len(p) - 1) if len(p) > 1 else '')} for n, p in sorted(self.problems.items())]
        if done or now != self.told:
            self.told = now
            self.srv.live.texts({'problems': now, **({'done': done} if done else {})})

    def link(self, name, d, s):
        self.links[name] = {'dir': d, 'id': s['id'], 'hash': None, 'doc': None, 'time': 0}

    def meet(self, name, live, files):
        """A text file that was not here before."""
        text = self.text_of(self.root / name)
        found = STAMP.search(text)
        version, stem = self.version(found[1]) if found else None, Path(name).stem
        free = {d: s for d, s in live.items() if not any(k['dir'] == d and n in files for n, k in self.links.items())}
        here = name.rpartition('/')[0]
        d = next((d for d, s in free.items() if version and s['id'] == version['id'] and here in ('', d)), None)
        if d is not None:                               # the text file was renamed
            old = next((n for n, k in self.links.items() if k['dir'] == d), None)
            if old and old != name:
                self.links[name] = self.links.pop(old)
                was = Path(old).stem
                if live[d]['name'] == was != stem:              # the show was called like the file, so it follows
                    with self.srv.write_lock:
                        j = self.json_of(d)
                        j['name'] = tidy(stem, 60)
                        self.json_put(d, j)
                    if d == was and self.usable(stem) and not (self.root / stem).exists():
                        try:
                            os.rename(self.root / d, self.root / stem)
                            self.links[name]['dir'] = stem
                            if '/' in name:
                                self.links[stem + '/' + Path(name).name] = self.links.pop(name)
                            live[stem] = live.pop(d)
                        except OSError:                 # a song in it is open
                            pass
                    self.srv.live.changed()
                self.solve(old)
            else:
                self.link(name, d, live[d])
            return
        if here in free:                                # the text of this show, or one that replaces it
            if version and version['id'] != live[here]['id'] and not (self.root / here / f'{here}.md').exists():
                os.rename(self.root / name, self.root / here / f'{here}.md')      # the text in a copied folder
                name = f'{here}/{here}.md'
            return self.link(name, here, live[here])
        d = next((d for d in free if not here and (d or self.stem_for(d, live[d])).casefold() == stem.casefold()), None)
        if d is not None and not (version and version['id'] != live[d]['id']):
            return self.link(name, d, live[d])
        self.create(name, here if here and here not in live else stem, text, version, live)

    def usable(self, name):
        try:
            self.allowed(self.root, name + '/x.mp3', False)
            return name != OLD
        except Exception:
            return False

    def create(self, name, stem, text, version, live):
        doc, _ = parse(text)
        donor = version['dir'] if version and (self.root / version['dir']).is_dir() else None
        base = stem if self.usable(stem) else 'Show'
        for d in (base if n == 1 else f'{base} ({n})' for n in range(1, 999)):
            there = next((e.name for e in os.scandir(self.root) if e.name.casefold() == d.casefold()), None)
            if there is None or (there not in live and (self.root / there).is_dir()):
                break
        d = there or d
        copies = self.check(doc, None, d, donor)
        names = {s['name'].casefold() for s in live.values()}
        for title in (*([] if doc['name'].casefold() in UNNAMED else [doc['name']]), tidy(stem, 60), *(f'{tidy(stem, 55)} ({n})' for n in range(2, 999))):
            if title.casefold() not in names:
                doc['name'] = title
                break
        j = {'id': secrets.token_hex(8), 'removed': False, 'auto': True, 'tabs': [], 'hidden': [], 'queue': []}
        try:                                            # a copied text takes the switches of its show along
            own = self.json_of(donor).get('own') if donor is not None else None
            if isinstance(own, dict):
                j['own'] = own
            patch = self.json_of(donor).get('patch') if donor is not None else None       # and its channel list
            if isinstance(patch, dict):
                j['patch'] = patch
        except (OSError, ValueError, AttributeError):
            pass
        try:                                            # the folder of a deleted show: do not bring all its songs back
            old = self.json_of(there) if there else None
            j['hidden'] = [*map(str, old.get('hidden') or []), *(p['src'] for t in old['tabs'] for p in t['pads'])]
        except (OSError, ValueError, KeyError, TypeError, AttributeError):
            pass
        doc = identify(doc, {'tabs': [], 'pads': []})
        for i, p in enumerate(doc['pads']):
            p['color'] = i % len(COLOURS) if p['color'] is None else p['color']
        j = self.fill(j, doc, copies)
        if there:
            self.copy(copies, self.root / d, d)
            with self.srv.write_lock:
                self.json_put(d, j)
        else:                                           # complete before anybody can see it
            temp = Path(tempfile.mkdtemp(prefix='.new-', dir=self.root))
            try:
                self.copy(copies, temp)
                self.json_put(temp.name, j)
                os.chmod(temp, 0o755)
                os.rename(temp, self.root / d)
            except BaseException:
                shutil.rmtree(temp, ignore_errors=True)
                raise
        self.links[name] = {'dir': d, 'id': j['id'], 'hash': digest(text), 'doc': None, 'time': 0}
        live[d] = {'version': '', 'at': 0, 'id': j['id'], 'name': j['name'], 'removed': False}
        self.write(name, self.links[name])
        self.home(name)
        self.srv.live.changed()
        self.tell(tr('New show “{}” from its text file.', j['name']))

    def take(self, name, link, sig):
        """Somebody saved the text: bring its changes into the show."""
        path, start = self.root / name, time.time_ns()
        text = self.text_of(path)
        if digest(text) == link['hash']:
            return
        doc, stamp = parse(text)
        if not stamp and link['doc']:
            raise Problem([tr('The last line of the file is missing, so it may not be complete. If it is complete, write this as the last line: <!-- end -->')])
        version, d, straight = self.version(stamp) if stamp != 'end' else None, link['dir'], doc['straight']
        for _ in range(5):
            j = self.json_of(d)
            now = project(j)
            base = version['doc'] if version and version['id'] == link['id'] else None
            copies = self.check(doc, j, d, version and version['dir'])
            mine = identify(doc, base or now)
            colours = {p['src']: p['color'] for p in [*now['pads'], *(base['pads'] if base else [])]}
            for i, p in enumerate(mine['pads']):
                p['color'] = colours.get(p['src'], i % len(COLOURS)) if p['color'] is None else p['color']
            if base and sig[0] < link['time']:          # an older copy was put back on purpose
                base = None
            elif not base and stamp not in ('', 'end') and sig[0] < (self.root / d / SETTINGS).stat().st_mtime_ns and mine != now:
                if {**mine, 'name': ''} != {**now, 'name': ''}:
                    self.backup(name, text)             # came from another computer and is older than the show
                link.update(hash=digest(text), doc=None)
                return self.write(name, link)
            new = merge(base or now, mine, now)
            if new == now:
                break
            self.copy(copies, self.root / d, d)
            with self.srv.write_lock:
                if project(self.json_of(d)) != now:     # changed on a device in this moment
                    continue
                self.backup(name, render(now, '<!-- end -->'))
                self.json_put(d, self.fill(self.json_of(d), new, copies))
            self.srv.live.changed()
            self.tell(tr('“{}” was changed in its text file.', new['name']))
            break
        link.update(hash=digest(text), doc=new, time=start)
        if version:                                     # what the open editor holds now
            self.keep(stamp, {**link, 'doc': mine})
        if new != mine or not version or not straight:
            self.write(name, link)

    def follow(self, name, link, s):
        """Bring changes of the devices into the text, once they have settled."""
        if time.monotonic() - s['at'] < 2 or (link.get('version'), link.get('language', 'en')) == (s['version'], language):
            return
        if (project(self.json_of(link['dir'])) != link['doc'] or link.get('language', 'en') != language) and not self.write(name, link):
            return
        link['version'] = s['version']

    def write(self, name, link, gone=False):
        path, stamp = self.root / name, secrets.token_hex(5)
        doc = project(self.json_of(link['dir']))
        if not doc['tabs']:
            return False
        try:
            if digest(self.text_of(path)) != link['hash']:              # just saved by somebody: read that first
                return False
        except FileNotFoundError:
            if not gone:
                return False
        text = render(doc, f"<!-- {tr('Please keep this line')}: show {stamp} -->")
        link['doc'] = doc
        self.keep(stamp, link)
        self.put(path, text)
        link.update(hash=digest(self.text_of(path)), time=time.time_ns(), language=language)
        return True

    def stem_for(self, d, s):
        return d or re.sub(r'[\\/:*?"<>|\x00-\x1f]', '_', s['name']).strip('. ') or 'My show'

    def begin(self, d, s, files):
        """The first text of a show."""
        stem, taken = re.sub(r'^_(?=template|vorlage)', '', self.stem_for(d, s), flags=re.I), {n.casefold() for n in [*files, *self.links]}
        name = d + '/' + next(n for n in (f'{stem}{x}.md' for x in ('', *(f' ({k})' for k in range(2, 999)))) if n.casefold() not in taken)
        self.link(name, d, s)
        if (self.root / name).exists() or not self.write(name, self.links[name], True):
            del self.links[name]


def glob_safe(text):
    return re.sub(r'([\[*?])', r'[\1]', text)
