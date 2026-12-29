#!/usr/bin/env python3
"""The rebuild blueprint (owner, 22 December 2026): "if everything were wiped out today, this document must hold
enough to rebuild the whole system overnight by handing it to any AI."

Read OFF THE SOURCE on every build, never typed: tables, clock, engine actions, sheet actions, pages, settings,
constants. scripts/build.py calls build(); by hand: python3 scripts/blueprint.py
Writes  blueprint/blueprint.json                 (the All instructions page reads it)
        blueprint/M98M-rebuild-blueprint.md      (the one file to keep and to hand over)
The hand-written chapters live in docs/REBUILD.md.

This repository is public, so scrub() is the last thing every string passes through: no e-mail address, IP address,
spreadsheet id, Cloudflare id or key may leave here, and leaks() fails the build if one does.
"""
import io, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd = lambda *p: io.open(os.path.join(ROOT, *p), encoding='utf-8').read()

LEAKS = [
    ('e-mail', re.compile(r'(?<![\w.+-])[\w.+-]{1,64}@[A-Za-z0-9-]{1,63}(?:\.[A-Za-z]{2,10}){1,3}\b')),
    ('ip', re.compile(r'(?<![\d.])(?!0\.0\.0\.0|127\.0\.0\.1)(?:\d{1,3}\.){3}\d{1,3}(?![\d.])')),
    ('google id', re.compile(r'(?<![\w-])(?:1[A-Za-z0-9_-]{43}|AKfycb[\w-]{20,}|1M-P4B[\w-]{20,})')),
    ('hex id', re.compile(r'(?<![0-9a-fA-F])(?:[0-9a-f]{32,64}|[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})(?![0-9a-fA-F])')),
    ('key', re.compile(r'sk-ant-[\w-]{8,}|AIza[\w-]{30,}|gh[pousr]_\w{20,}|v\^1\.1#[^\s\'"]{10,}|\d{8,}-[a-z0-9]{20,}\.apps\.googleusercontent\.com')),
]


def scrub(s):
    for name, rx in LEAKS:
        s = rx.sub('[' + name + ']', s)
    return re.sub(r'\bm98m(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|tw[a-z]+|[a-z]+teen)\b', '[staff login]', s, flags=re.I)


def deep(x):
    if isinstance(x, str): return scrub(x)
    if isinstance(x, list): return [deep(i) for i in x]
    if isinstance(x, dict): return {k: deep(v) for k, v in x.items()}
    return x


def leaks(text):
    return ['%s: %s' % (n, m.group(0)[:12]) for n, rx in LEAKS for m in rx.finditer(text)]


def tidy(c, cap=900):
    """A source comment as one readable paragraph."""
    c = re.sub(r'^/\*+|\*+/$', '', c.strip())
    c = re.sub(r'(?m)^\s*(?:\*(?!/)|//)\s?', '', c)
    c = re.sub(r'\s+', ' ', c).strip()
    return c if len(c) <= cap else c[:cap].rsplit(' ', 1)[0] + ' \u2026'


def comment_above(lines, i):
    """The comment block that ends on the line above line i ('' when there is none)."""
    j = i - 1
    if j < 0: return ''
    if lines[j].rstrip().endswith('*/'):
        k = j
        while k > 0 and '/*' not in lines[k]: k -= 1
        return tidy('\n'.join(lines[k:j + 1])) if lines[k].lstrip().startswith('/*') else ''
    k = j
    while k >= 0 and lines[k].lstrip().startswith('//'): k -= 1
    return tidy('\n'.join(lines[k + 1:j + 1])) if k < j else ''


def note_for(lines, i, body=''):
    """The comment above a function, or the first one inside it when the author wrote it there."""
    c = comment_above(lines, i)
    if c: return c
    m = re.search(r'/\*.*?\*/', '\n'.join(body.split('\n')[:45]), re.S)
    return tidy(m.group(0)) if m and len(m.group(0)) > 40 else ''


def join_literals(s):
    p = None
    while p != s:
        p = s
        s = re.sub(r"(?<!\\)['\"]\s*\+\s*['\"]", '', s)
    return s


def balanced(s, i):
    d = 0
    for k in range(i, min(len(s), i + 20000)):
        if s[k] == '(': d += 1
        elif s[k] == ')':
            d -= 1
            if not d: return s[i:k + 1]
    return ''


# ---------------------------------------------------------------- the engine
TOP = re.compile(r'^(?:async function|function|const [A-Z]|let [A-Z]|var [A-Z]|export |Object\.assign|for \(const k of)')


def engine():
    src = rd('engine', 'worker.js'); lines = src.split('\n')
    starts = [i for i, l in enumerate(lines) if TOP.match(l)] + [len(lines)]
    fns, consts = {}, []
    for a, b in zip(starts, starts[1:]):
        l = lines[a]
        m = re.match(r'(?:async )?function (\w+)\(', l)
        if m: fns[m.group(1)] = (a, '\n'.join(lines[a:b])); continue
        m = re.match(r'const ([A-Z][A-Z0-9_]+) *= *(.*)', l)
        if not m: continue
        name, val = m.groups()
        if name.startswith('ADTOOL_ACTIONS') or name in ('ROUTES', 'JSON_HEADERS'): continue
        note = ''
        if not re.search(r';\s*(?://.*|/\*.*)?$', l):
            e = a
            while e < b - 1 and not re.match(r'^[\]})]+.*;|.*;\s*$', lines[e]): e += 1
            val = '\n'.join([val] + lines[a + 1:e + 1])
        t = re.search(r';\s*(?://\s?(.*)|/\*(.*?)\*/)\s*$', val)
        if t: note, val = (t.group(1) or t.group(2) or '').strip(), val[:t.start()]
        consts.append({'n': name, 'v': re.sub(r'[ \t]+', ' ', val.rstrip().rstrip(';'))[:80000], 'c': note or comment_above(lines, a)[:420], 'l': a + 1})

    # tables -----------------------------------------------------------
    T = {}
    flat = join_literals(src)
    def add(name, ddl, where):
        T.setdefault(name, {'n': name, 'ddl': ddl, 'from': where, 'idx': [], 'add': []})
    for f in sorted(os.listdir(os.path.join(ROOT, 'engine', 'migrations'))):
        x = rd('engine', 'migrations', f)
        for m in re.finditer(r'CREATE TABLE(?: IF NOT EXISTS)?\s+(\w+)\s*(?=\()', x):
            add(m.group(1), balanced(x, m.end()), 'engine/migrations/' + f)
    for m in re.finditer(r'CREATE TABLE(?: IF NOT EXISTS)?\s+(\w+)\s*(?=\()', flat):
        d = balanced(flat, m.end())
        if d and '${' not in d: add(m.group(1), re.sub(r'\s+', ' ', d.replace("\\'", "'")), 'engine/worker.js')
    allsql = flat + '\n' + '\n'.join(rd('engine', 'migrations', f) for f in sorted(os.listdir(os.path.join(ROOT, 'engine', 'migrations'))))
    known_cols = lambda t: T[t]['ddl'] + ' '.join(T[t]['add'])
    for m in re.finditer(r"ALTER TABLE (\w+) ADD COLUMN\s+(\w+(?:DEFAULT\s+\\?'[^'\n\\]*\\?'|[^'\"`;\n\\])*)", allsql):
        t, c = m.group(1), m.group(2).replace('\\', '').strip()
        if t in T and c.split()[0] not in [x.split()[0] for x in T[t]['add']] and not re.search(r'\b' + c.split()[0] + r'\b', T[t]['ddl']): T[t]['add'].append(c)
    for m in re.finditer(r'CREATE (UNIQUE )?INDEX(?: IF NOT EXISTS)?\s+(\w+)\s+ON\s+(\w+)\s*(?=\()', allsql):
        if m.group(3) in T:
            ix = (m.group(1) or '') + m.group(2) + ' ' + balanced(allsql, m.end())
            if ix not in T[m.group(3)]['idx']: T[m.group(3)]['idx'].append(ix)
    # tables the live database has that no CREATE TABLE in this repository records: columns recovered from the writes
    used = {}
    for m in re.finditer(r'\b(?:FROM|JOIN|INTO|UPDATE)\s+([a-z][a-z0-9_]*)\b', flat): used[m.group(1)] = used.get(m.group(1), 0) + 1
    for m in re.finditer(r'\bINTO\s+([a-z][a-z0-9_]*)\s*\(([a-z0-9_,\s]+)\)\s*(?:VALUES|SELECT)', flat):
        t = m.group(1)
        if t in T and 'cols' not in T[t]: continue
        T.setdefault(t, {'n': t, 'ddl': '', 'from': 'recovered', 'idx': [], 'add': [], 'cols': [], 'keys': []})
        for c in re.split(r'[,\s]+', m.group(2).strip()):
            if c and c not in T[t]['cols']: T[t]['cols'].append(c)
        k = re.match(r"[^;`]{0,900}?ON CONFLICT\s*\(([^)]+)\)", flat[m.end():m.end() + 1000])
        if k and k.group(1) not in T[t]['keys']: T[t]['keys'].append(k.group(1))
    for m in re.finditer(r'\bUPDATE\s+([a-z][a-z0-9_]*)\s+SET\s+(.{0,900}?)\s+WHERE\b', flat):
        t = m.group(1)
        if t in T and T[t]['from'] == 'recovered':
            for c in re.findall(r'(?:^|,)\s*([a-z][a-z0-9_]*)\s*=', m.group(2)):
                if c not in T[t]['cols']: T[t]['cols'].append(c)
    for t in [t for t in T if T[t]['from'] == 'recovered' and used.get(t, 0) < 2]: del T[t]

    # who touches which table, directly or through its helpers ---------
    trx = re.compile(r'\b(?:FROM|JOIN|INTO|UPDATE)\s+([a-z][a-z0-9_]*)\b')
    ebx = re.compile(r'/(?:sell|buy|commerce|post-order|developer|ws)/[\w/{}$.\-]*')
    names = set(fns)
    direct = {}
    for n, (_, body) in fns.items():
        j = join_literals(body)
        tb = set(x for x in trx.findall(j) if x in T); eb = set(x for x in ebx.findall(j) if len(x) > 6)
        eb |= set('Trading ' + x for x in re.findall(r"<(\w+)Request xmlns|tradingCall\([^'\"]*['\"](\w+)", j) for x in x if x)
        calls = set(re.findall(r'\b([A-Za-z_]\w+)\b(?=\s*[(,)])', re.sub(r'/\*.*?\*/', '', body, flags=re.S))) & names - {n}
        direct[n] = (tb, eb, calls)
    skip = {'runJob', 'authorize', 'cronMap', 'queueNotify', 'flushNotifyQueue', 'memo', 'ensureSessionCols'}
    def reach(body_sets, depth=3):
        tb, eb, calls = set(body_sets[0]), set(body_sets[1]), set(body_sets[2]); seen = set()
        for _ in range(depth):
            nxt = set()
            for c in calls - seen - skip:
                seen.add(c); d = direct[c]; tb |= d[0]; eb |= d[1]; nxt |= d[2]
            calls = nxt
        return sorted(tb), sorted(eb)

    # actions ----------------------------------------------------------
    acts = {}
    blocks = [i for i, l in enumerate(lines) if re.match(r'^const (?:ROUTES|ADTOOL_ACTIONS_?\w*) = \{', l)]
    for a in blocks:
        e = a + 1
        while not re.match(r'^\};?', lines[e]): e += 1
        heads = [i for i in range(a + 1, e) if re.match(r'^ {2}(\w+): \{', lines[i])] + [e]
        for h, nx in zip(heads, heads[1:]):
            n = re.match(r'^ {2}(\w+):', lines[h]).group(1); body = '\n'.join(lines[h:nx])
            au = re.search(r"auth: '(\w+)'", body)
            if not au: continue
            j = join_literals(body)
            sets = (set(x for x in trx.findall(j) if x in T), set(x for x in ebx.findall(j) if len(x) > 6),
                    set(re.findall(r'\b([A-Za-z_]\w+)\b(?=\s*[(,)])', re.sub(r'/\*.*?\*/', '', body, flags=re.S))) & names)
            tb, eb = reach(sets)
            inp = sorted(set(re.findall(r'\bp\.([a-zA-Z_]\w*)', body)))[:24]
            acts[n] = {'n': n, 'auth': au.group(1), 'c': note_for(lines, h, body)[:700], 'in': inp, 't': tb, 'e': eb, 'l': h + 1,
                       'roles': sorted(set(re.findall(r"'(Management|Ops Head|Team Lead|Listing Manager|Advertising Manager|CS|Product Hunter|Item Lister|Order Processor|Pricing)'", body)))}

    # clock --------------------------------------------------------------
    cm = re.sub(r'(?<![\'"\d])/\*.*?\*/', '', fns['cronMap'][1], flags=re.S)
    slots = [{'cron': m.group(1), 'jobs': re.findall(r'\w+', m.group(2))} for m in re.finditer(r"'([^']+)':\s*\[([^\]]+)\]", cm)]
    jobs = {}
    for s in slots:
        for jn in s['jobs']:
            if jn in jobs: jobs[jn]['slots'].append(s['cron']); continue
            ln = fns[jn][0] if jn in fns else -1
            tb, eb = reach(direct[jn]) if jn in direct else ([], [])
            jobs[jn] = {'n': jn, 'slots': [s['cron']], 'c': note_for(lines, ln, fns[jn][1]) if ln > 0 else '', 't': tb, 'e': eb, 'l': ln + 1}
    krx = re.compile(r"['\"]((?:adtool|cs|hi|tt|tracking|supplier|orders?|track|traffic|peak)_[a-z0-9_]+)['\"]")
    mrx = re.compile(r'portal_config|adtFlag|[Cc]fg|[Cc]onfig|_KEY\b')
    cfg = sorted(set(k for l in lines if mrx.search(l) for k in krx.findall(l) if k not in T))
    env = sorted(set(re.findall(r'\benv\.([A-Z][A-Z_]+)\b', src)))
    hosts = sorted(set(re.findall(r'https://((?:api|apiz|apim|auth)\.ebay\.com|api\.anthropic\.com|global\.cainiao\.com|www\.aliexpress\.com|oauth2\.googleapis\.com)', src)))
    eb = sorted(set(x for d in direct.values() for x in d[1]))
    bk = re.search(r'backupDump: \{(.*?)const ymd', src, re.S)
    dumpable = set(re.findall(r'FROM (\w+)', bk.group(1))) if bk else set()
    return dict(tables=[T[k] for k in sorted(T)], actions=[acts[k] for k in sorted(acts)], slots=slots, jobs=[jobs[k] for k in sorted(jobs)],
                consts=consts, config=cfg, env=env, hosts=hosts, ebay=eb, dumpable=sorted(dumpable), lines=len(lines), fns=len(fns)), fns


# ---------------------------------------------------------------- the sheet side
def sheets():
    d = os.path.join(ROOT, 'apps-script'); mods, acts = [], {}
    props, trig = set(), []
    for f in sorted(x for x in os.listdir(d) if x.endswith('.gs')):
        s = rd('apps-script', f); ls = s.split('\n')
        m = re.match(r'\s*(/\*.*?\*/)', s, re.S)
        mods.append({'f': f, 'c': tidy(m.group(1), 1400) if m else '', 'lines': len(ls)})
        props |= set(re.findall(r"(?:getProperty|setProperty)\('([A-Za-z0-9_]+)'", s))
        trig += [{'fn': a, 'every': b + ' ' + c} for a, c, b in re.findall(r"newTrigger\('(\w+)'\)\.timeBased\(\)\.every(\w+)\((\d+)\)", s)]
        for m in re.finditer(r"^\s{2,4}(\w+):\s*\[(action\w+),\s*'(\w+)'\]", s, re.M):
            fn = re.search(r'^function ' + re.escape(m.group(2)) + r'\(', s, re.M)
            ln = s[:fn.start()].count('\n') if fn else -1
            acts[m.group(1)] = {'n': m.group(1), 'auth': m.group(3), 'f': f, 'c': comment_above(ls, ln)[:420] if ln > 0 else ''}
    c = rd('apps-script', 'Config.gs')
    tabs = [{'n': m.group(1), 'cols': re.findall(r"'([^']+)'", m.group(2))} for m in re.finditer(r"^  ([A-Z0-9_]+): \[([^\]]+)\]", c, re.M)]
    hunt = re.findall(r"'([^']+)'", re.search(r'HUNTING_COLS = \[(.*?)\];', c, re.S).group(1))
    for t in tabs:
        if t['n'] == 'HUNTING_DB': t['cols'] += hunt
    defs = [{'k': k, 'v': v} for k, v in re.findall(r"^  (\w+): '([^']*)'", re.search(r'CONFIG_DEFAULTS = \{(.*?)\n\};', c, re.S).group(1), re.M)]
    nb = rd('apps-script', 'NightBackup.gs'); nf = re.search(r'NB_FILES = \{(.*?)\n\};', nb, re.S).group(1)
    backed = sorted(set(x for m in re.finditer(r'\btables: \[([^\]]*)\]', nf) for x in re.findall(r"'(\w+)'", m.group(1))))
    ptabs = sorted(set(re.findall(r"'(\w+)'", re.search(r'portalTabs: \[(.*?)\]', nf, re.S).group(1))))
    roles = re.findall(r"'([^']+)'", re.search(r'const ROLES = \[(.*?)\]', c).group(1))
    return dict(modules=mods, actions=[acts[k] for k in sorted(acts)], db_tabs=tabs, defaults=defs, props=sorted(props), triggers=trig,
                backed=backed, backed_tabs=ptabs, roles=roles, profit_roles=re.findall(r"'([^']+)'", re.search(r'const PROFIT_ROLES = \[(.*?)\]', c).group(1)))


# ---------------------------------------------------------------- the pages
def pages(eng, sh):
    en, an = {a['n'] for a in eng['actions']}, {a['n'] for a in sh['actions']}
    out, d = {}, os.path.join(ROOT, 'frontend')
    shell = rd('src', 'shell.html')
    engine_list = set(re.findall(r"'(\w+)'", re.search(r'var ENGINE_ACTIONS = \[(.*?)\];', shell, re.S).group(1)))
    for f in sorted(x for x in os.listdir(d) if x.endswith('.js')):
        s = rd('frontend', f)
        head = re.match(r'\s*(/\*.*?\*/)', s, re.S)
        code = re.sub(r'(?<![\'":])/\*.*?\*/', '', s, flags=re.S)
        calls = sorted(w for w in set(re.findall(r"['\"]([a-z]\w{3,})['\"]", code)) if (w in en or w in an) and
                       re.search(r"(?<!getElementById)(?<!indexOf)(?<!Listener)(?<!Selector)(?<!\bgo)(?<!Attribute)\(\s*['\"]" + w + r"['\"]|['\"]?(?:action|act|a)['\"]?\s*[:=]\s*['\"]" + w + r"['\"]|\?\s*['\"]" + w + r"['\"]|:\s*['\"]" + w + r"['\"]", code))
        if 'truthPage(' in code: calls = sorted(set(calls) | {'pageMetrics'})   # the shell's shared reader
        for m in re.finditer(r'\bVIEWS\.(\w+) *= *\{', code):
            b = code[m.end():m.end() + 1400]
            lab = re.search(r"label:\s*(?:'((?:[^'\\]|\\.)*)'|\"([^\"]*)\")", b); rl = re.search(r"roles:\s*(\[[^\]]*\]|'\*'|[A-Za-z_]\w*)", b)
            r = rl.group(1) if rl else ''
            if re.match(r'^[A-Za-z_]', r):
                v = re.search(r'\b' + r + r"\s*=\s*(\[[^\]]*\]|'\*')", code); r = v.group(1) if v else r
            r = ['everyone'] if r == "'*'" else re.findall(r"'([^']+)'", r) or ([r] if r else [])
            out[m.group(1)] = {'k': m.group(1), 'label': (lab.group(1) or lab.group(2) or '').replace("\\'", "'") if lab else m.group(1), 'roles': r, 'f': 'frontend/' + f,
                               'hidden': bool(re.search(r'hidden:\s*true', b[:600])), 'c': tidy(head.group(1), 1800) if head else '',
                               'eng': [w for w in calls if w in en and (w in engine_list or w not in an)], 'gs': [w for w in calls if w in an and not (w in en and w in engine_list)],
                               'shared': len(re.findall(r'\bVIEWS\.(\w+) *= *\{', code))}
    root = re.search(r':root\{(.*?)\n\}', shell, re.S).group(1)
    toks = re.findall(r'(--[\w-]+)\s*:\s*([^;]+);', root)
    return [out[k] for k in sorted(out)], toks


# ---------------------------------------------------------------- the page-by-page rules (view-instructions.js)
def js_value(s, i=0):
    """Just enough of a JS literal reader for SECTIONS and DEPTS: arrays, objects, strings, numbers."""
    ws = re.compile(r'(?:\s|/\*.*?\*/|//[^\n]*)*', re.S)
    esc = {'n': '\n', 't': '\t'}
    def sk(i): return ws.match(s, i).end()
    def val(i):
        i = sk(i); c = s[i]
        if c in '\'"':
            o, i = [], i + 1
            while s[i] != c:
                if s[i] == '\\':
                    if s[i + 1] == 'u': o.append(chr(int(s[i + 2:i + 6], 16))); i += 6
                    else: o.append(esc.get(s[i + 1], s[i + 1])); i += 2
                else: o.append(s[i]); i += 1
            i = sk(i + 1)
            if s[i] == '+': r, i = val(i + 1); return ''.join(o) + r, i
            return ''.join(o), i
        if c == '[':
            o, i = [], sk(i + 1)
            while s[i] != ']':
                v, i = val(i); o.append(v); i = sk(i)
                if s[i] == ',': i = sk(i + 1)
            return o, sk(i + 1)
        if c == '{':
            o, i = {}, sk(i + 1)
            while s[i] != '}':
                m = re.compile(r"'([^']*)'|(\w+)").match(s, i); i = sk(m.end()); assert s[i] == ':', s[i - 40:i + 20]
                v, i = val(i + 1); o[m.group(1) or m.group(2)] = v; i = sk(i)
                if s[i] == ',': i = sk(i + 1)
            return o, sk(i + 1)
        m = re.compile(r'[-\w.]+').match(s, i); return m.group(0), sk(m.end())
    return val(i)[0]


def rules():
    s = rd('frontend', 'view-instructions.js')
    g = lambda n: js_value(s, re.search(r'\bvar ' + n + r' = (?=\[)', s).end())
    return g('DEPTS'), g('SECTIONS')


plain = lambda h: re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', h or '')).replace('&amp;', '&').replace('&lt;', '<').replace('&gt;', '>').strip()


# ---------------------------------------------------------------- the one file
def markdown(B, depts, secs, chapters, contract):
    E, S, o = B['engine'], B['sheets'], []
    w = o.append
    cell = lambda x: str(x).replace('|', '\\|').replace('\n', ' ')
    w('# M98M \u2014 the rebuild blueprint\n')
    w('Generated from the source on build %s. Nothing in Parts B to H is typed by hand.\n' % B['stamp'])
    w('**Contents** \u2014 A. Read first, and the rebuild order \u00b7 B. Database \u00b7 C. The clock \u00b7 D. Engine actions \u00b7 E. Google side \u00b7 F. Pages \u00b7 G. Settings and constants \u00b7 H. Page-by-page rules \u00b7 I. Sheet contract\n')
    w('\n# Part A \u2014 Read first\n'); w(chapters)
    w('\n# Part B \u2014 The database (Cloudflare D1), %d tables\n' % len(E['tables']))
    for t in E['tables']:
        w('## `%s`' % t['n'])
        if t['from'] == 'recovered':
            w('*No CREATE TABLE for this one exists in the repository. The columns below are recovered from the statements that write to it; types are not recorded.*')
            w('Columns: `%s`%s' % ('`, `'.join(t['cols']), (' \u00b7 unique on `' + '`; `'.join(t['keys']) + '`') if t['keys'] else ''))
        else:
            w('```sql\nCREATE TABLE IF NOT EXISTS %s %s;' % (t['n'], t['ddl']))
            for c in t['add']: w('ALTER TABLE %s ADD COLUMN %s;' % (t['n'], c))
            for x in t['idx']:
                u = x.startswith('UNIQUE '); x = x[7:] if u else x; n, r = x.split(' ', 1)
                w('CREATE %sINDEX IF NOT EXISTS %s ON %s %s;' % ('UNIQUE ' if u else '', n, t['n'], r))
            w('```')
        w('Night copy to Google Sheets: **%s**\n' % ('yes' if t['n'] in S['backed'] else 'no'))
    w('\n# Part C \u2014 The clock, %d slots (UTC)\n' % len(E['slots']))
    for s in E['slots']: w('- `%s` \u2192 %s' % (s['cron'], ', '.join(s['jobs'])))
    w('\n## Every job\n')
    for j in E['jobs']:
        w('### %s\nSlots (UTC): `%s` \u00b7 engine/worker.js:%d\n\n%s' % (j['n'], '`, `'.join(j['slots']), j['l'], j['c'] or '(no note in the source)'))
        if j['t']: w('\nTables: ' + ', '.join(j['t']))
        if j['e']: w('\neBay: `' + '`, `'.join(j['e'][:14]) + '`')
        w('')
    w('\n# Part D \u2014 The engine\u2019s %d actions\n' % len(E['actions']))
    w('Every call is `POST {action, payload, idToken|session|key}`. Who may call: **any** = an approved, signed-in person (many then check the role inside) \u00b7 **mgmt** = Management or Ops Head \u00b7 **sync** = the sync key \u00b7 **splkey / cskey / tracking / sheet / aekey** = that one helper\u2019s own key \u00b7 **public** = nobody checked.\n')
    for a in E['actions']:
        w('### %s\nWho: **%s**%s \u00b7 line %d%s' % (a['n'], a['auth'], (' (roles named in it: ' + ', '.join(a['roles']) + ')') if a['roles'] else '', a['l'], (' \u00b7 takes `' + '`, `'.join(a['in']) + '`') if a['in'] else ''))
        if a['c']: w('\n' + a['c'])
        if a['t']: w('\nTables: ' + ', '.join(a['t'][:40]))
        if a['e']: w('\neBay: `' + '`, `'.join(a['e'][:14]) + '`')
        w('')
    w('\n# Part E \u2014 The Google side (Apps Script)\n\n## Triggers written in code')
    for t in S['triggers']: w('- `%s` every %s' % (t['fn'], t['every']))
    w('\n## Script Properties it uses (names only)\n`' + '`, `'.join(S['props']) + '`')
    w('\n## The Portal DB spreadsheet \u2014 every tab and its header row')
    for t in S['db_tabs']: w('- **%s**: %s' % (t['n'], ' \u00b7 '.join('`%s`' % c for c in t['cols'])))
    w('\n## CONFIG defaults')
    for d in S['defaults']: w('- `%s` = `%s`' % (d['k'], d['v']))
    w('\n## Modules')
    for m in S['modules']: w('### %s (%d lines)\n%s\n' % (m['f'], m['lines'], m['c']))
    w('\n## Its %d actions' % len(S['actions']))
    for a in S['actions']: w('- **%s** (%s, %s) %s' % (a['n'], a['auth'], a['f'], a['c']))
    w('\n# Part F \u2014 Every page of the portal, %d views\n' % len(B['pages']))
    for p in B['pages']:
        w('### %s \u2014 `%s`%s\nFile: `%s` \u00b7 Who: %s\n\n%s\n' % (p['label'], p['k'], ' (not listed in the sidebar)' if p['hidden'] else '', p['f'], ', '.join(p['roles']) or 'see the file', p['c']))
        if p['eng']: w('Engine actions: ' + ', '.join(p['eng']))
        if p['gs']: w('\nGoogle-side actions: ' + ', '.join(p['gs']))
        w('')
    w('\n## Look and feel \u2014 the design tokens\n```css\n:root{\n' + '\n'.join('  %s:%s;' % tuple(t) for t in B['tokens']) + '\n}\n```')
    w('\n# Part G \u2014 Settings and constants\n\n## Environment bindings the engine reads (names only)\n`' + '`, `'.join(E['env']) + '`')
    w('\n## Switches and settings kept in the portal_config table (names)\n`' + '`, `'.join(E['config']) + '`')
    w('\n## Every constant in the engine')
    for c in E['consts']: w('- `%s` = %s%s' % (c['n'], ('`' + c['v'] + '`') if '\n' not in c['v'] else '\n```js\n' + c['v'] + '\n```\n', (' \u2014 ' + c['c']) if c['c'] else ''))
    w('\n# Part H \u2014 Page by page: the rules people work by\n')
    by = {s['key']: s for s in secs}
    for d in depts:
        if not any(k in by for k in d['keys']): continue
        w('\n## ' + d['name'])
        for k in d['keys']:
            s = by.get(k)
            if not s: continue
            w('\n### %s\n%s\n\n*Who: %s \u00b7 Figures from: %s \u00b7 Checked %s*\n' % (s['label'], plain(s['what']), plain(s.get('who')), plain(s.get('source')), s['checked']))
            for i, f in enumerate(s['flow'], 1):
                w('%d. **%s** \u2014 %s%s' % (i, plain(f['t']), plain(f.get('d')), ''.join('\n   - %s \u2192 %s' % (plain(a['a'] if isinstance(a, dict) else a[0]), plain(a['b'] if isinstance(a, dict) else a[1])) for a in f.get('outs', []))))
            for b in s['bullets'] + s.get('detail', []):
                w('\n**%s**' % plain(b['h']))
                for r in b.get('rows', []): w('- %s: %s' % (plain(r[0]), plain(r[1])))
                for it in b.get('items', []):
                    if isinstance(it, dict): w('- ' + plain(it['t'])); [w('  - ' + plain(x)) for x in it.get('sub', [])]
                    else: w('- ' + plain(it))
    w('\n# Part I \u2014 The sheet contract\n'); w(re.sub(r'(?m)^#', '##', contract))
    return '\n'.join(o) + '\n'


def prove(tables):
    """Build a real database from the definitions: a line that would not run on the night must stop the build."""
    import sqlite3
    db, bad = sqlite3.connect(':memory:'), []
    for t in tables:
        if t['from'] == 'recovered': continue
        q = ['CREATE TABLE IF NOT EXISTS %s %s' % (t['n'], t['ddl'])] + ['ALTER TABLE %s ADD COLUMN %s' % (t['n'], c) for c in t['add']]
        for x in t['idx']:
            u = x.startswith('UNIQUE '); n, r = (x[7:] if u else x).split(' ', 1)
            q.append('CREATE %sINDEX IF NOT EXISTS %s ON %s %s' % ('UNIQUE ' if u else '', n, t['n'], r))
        for z in q:
            try: db.execute(z)
            except sqlite3.Error as e: bad.append('%s: %s' % (z[:120], e))
    if bad: sys.exit('ERROR: %d database line(s) in the blueprint do not run:\n  %s' % (len(bad), '\n  '.join(bad[:20])))


def build(stamp='by hand'):
    eng, _ = engine(); prove(eng['tables']); sh = sheets(); pg, toks = pages(eng, sh); depts, secs = rules()
    ch = rd('docs', 'REBUILD.md')
    B = deep(dict(stamp=stamp, engine=eng, sheets=sh, pages=pg, tokens=toks, chapters=ch, contract=rd('docs', 'SHEET-CONTRACT.md')))
    md = scrub(markdown(B, depts, secs, B['chapters'], rd('docs', 'SHEET-CONTRACT.md')))
    out = os.path.join(ROOT, 'blueprint'); os.makedirs(out, exist_ok=True)
    js = json.dumps(B, ensure_ascii=False, separators=(',', ':'))
    bad = leaks(js) + leaks(md)
    if bad: sys.exit('ERROR: the blueprint would publish %d private value(s): %s' % (len(bad), bad[:5]))
    io.open(os.path.join(out, 'blueprint.json'), 'w', encoding='utf-8', newline='\n').write(js)
    io.open(os.path.join(out, 'M98M-rebuild-blueprint.md'), 'w', encoding='utf-8', newline='\n').write(md)
    print('blueprint -> %d tables (%d recovered), %d engine actions, %d slots, %d jobs, %d sheet actions, %d pages, %d constants; json %d KB, md %d KB' % (
        len(eng['tables']), sum(t['from'] == 'recovered' for t in eng['tables']), len(eng['actions']), len(eng['slots']), len(eng['jobs']),
        len(sh['actions']), len(pg), len(eng['consts']), len(js.encode()) // 1024, len(md.encode()) // 1024))
    return B


if __name__ == '__main__':
    build()
