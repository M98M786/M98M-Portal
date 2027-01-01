/* Terapeak's reading (1 Jan 2027): who goes first, how much is read, and what happens when eBay signs the Chrome out.
   Runs the engine's own source on an in-memory database. node scripts/terapeak-test.js */
const fs = require('fs'), path = require('path'); const { DatabaseSync } = require('node:sqlite');
const src = fs.readFileSync(path.join(__dirname, '..', 'engine', 'worker.js'), 'utf8').replace(/\r\n/g, '\n');
const cut = (a, b) => { const i = src.indexOf(a); if (i < 0) throw new Error('not found: ' + a); const j = src.indexOf(b, i + a.length); if (j < 0) throw new Error('no end: ' + b); return src.slice(i, j); };
const fnOf = name => cut('async function ' + name + '(', '\n}\n') + '\n}\n';
const code = [cut('function hiEbStart(', '\n}\n') + '\n}\n', fnOf('hiMetaSet'), fnOf('hiMetaGet'), cut('const HA_TP_WHERE =', 'const HA_STAGES ='), cut('function haTpKey(', '/* typical duration'), cut('async function haTpWho(', "/* 22 Dec (owner: \"Terapeak graphs for every season")].join('\n');
const qi = src.indexOf('  huntAutofillQueue: {'), qf = src.slice(src.indexOf('fn: async (p, ctx) => {', qi) + 4, src.indexOf('\n    },\n  },', qi) + 6);
const db = new DatabaseSync(':memory:');
db.exec("CREATE TABLE hi_meta (k TEXT PRIMARY KEY, v TEXT, at TEXT); CREATE TABLE ha_jobs (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT, ebay_item TEXT, ali_url TEXT, keyword TEXT, prime_title TEXT, prime_price REAL, prime_desc TEXT, draft_title TEXT, status TEXT, created_at TEXT, done_at TEXT, result_json TEXT, note TEXT, kind TEXT)");
const named = a => { const o = {}; a.forEach((v, i) => { o['?' + (i + 1)] = v === undefined ? null : v; }); return o; };
const stmt = (sql, a) => { const s = db.prepare(sql), used = {}; (sql.match(/\?\d+/g) || []).forEach(k => { used[k] = 1; }); const o = {}; for (const [k, v] of Object.entries(named(a))) if (used[k]) o[k] = v;
  return { bind: (...b) => stmt(sql, b), all: async () => ({ results: s.all(o).map(r => Object.assign({}, r)) }), first: async () => { const r = s.get(o); return r ? Object.assign({}, r) : null; }, run: async () => { const r = s.run(o); return { meta: { last_row_id: Number(r.lastInsertRowid), changes: Number(r.changes) } }; } }; };
const kv = new Map(), env = { DB: { prepare: sql => stmt(sql, []), batch: async l => { for (const x of l) await x.run(); } }, HOT: { get: async k => kv.get(k) || null, put: async (k, v) => { kv.set(k, v); }, delete: async k => { kv.delete(k); } } };
let now = Date.parse('2027-01-02T12:00:10Z'); const RealDate = Date;
class FakeDate extends RealDate { constructor(...a) { if (a.length) super(...a); else super(now); } static now() { return now; } }
const HOTMEM = new Map(), rang = [];
const api = new Function('Date', 'HOTMEM', 'haSchema', 'ensureHiSchema', 'ukHourAt', 'notifyRole', 'haRandKey', 'haJobCopy', code + '\nconst queue = ' + qf.replace(/,\s*$/, '') + ';\nreturn { haTpRoom, haTpOut, haTpBack, haTpCheck, haTpWho, haTpQueue, haTpKept, haLanes, haLaneText, haLaneSay, haTpKeep, haTpKey, queue, max: [HI_TP_HOUR, HI_TP_BG_HOUR, HI_TP_BG_DAY] };')(
  FakeDate, HOTMEM, async () => {}, async () => {}, t => new RealDate(t).getUTCHours(), async (e, r, t, m) => { rang.push(m); }, () => 'k'.repeat(24), async () => ({ tp: null, rec: null }));
let bad = 0; const t = (n, ok, more) => { if (!ok) bad++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok || more == null ? '' : '  ' + JSON.stringify(more))); };
const add = (email, kw, d, status) => Number(db.prepare("INSERT INTO ha_jobs (email, ebay_item, ali_url, keyword, prime_title, prime_price, prime_desc, draft_title, status, created_at, done_at, result_json, note, kind) VALUES (?, '', '', ?, '', 0, ?, '', ?, ?, '', '', '', 'tp')").run(email, kw, d || '', status || 'pending', new RealDate(now).toISOString()).lastInsertRowid);
const take = async () => { now += 20000; const r = await api.queue({ claim: true, kind: 'tp', limit: 1 }, { env }); return r.jobs.length ? r.jobs[0] : r; };
const row = id => db.prepare('SELECT * FROM ha_jobs WHERE id = ?').get(id);
(async () => {
  const [HOUR, BGH, BGD] = api.max;
  t('the ceilings: everybody ' + HOUR + ' an hour, the portal\u2019s own ' + BGH + ' an hour and ' + BGD + ' a day', HOUR === 30 && BGH === 6 && BGD === 100);
  /* people first, then the ones kept for later, then the machine's own in turns */
  add('the background', 'b1'); add('auto', 'a1', 'night'); add('auto', 'later', 'asked'); add('x@y.z', 'person'); add('studio', 's1');
  const o1 = []; for (let i = 0; i < 5; i++) o1.push((await take()).keyword);
  t('a person\u2019s read first, one kept for later next, then the portal\u2019s own, finished products and studio in turns', o1[0] === 'person' && o1[1] === 'later' && o1[2] === 'a1' && /^(s1|b1)$/.test(o1[3]) && o1.length === 5, o1);
  t('no address leaves with a job', !('email' in (await (async () => { add('x@y.z', 'p2'); return take(); })())));
  for (let i = 0; i < 10; i++) add('studio', 'bulk' + i);
  let got = 0; for (let i = 0; i < 10; i++) { const r = await take(); if (r.keyword) got++; }
  t('the portal\u2019s own stop at ' + BGH + ' in the hour', got === BGH - 3, got);
  add('x@y.z', 'p3'); t('a person is still served', (await take()).keyword === 'p3');
  /* everybody's ceiling */
  for (let i = 0; i < 40; i++) add('x@y.z', 'many' + i);
  got = 0; for (let i = 0; i < 40; i++) { const r = await take(); if (r.keyword) got++; }
  const all = Number(JSON.parse(db.prepare("SELECT v FROM hi_meta WHERE k = 'tp:n'").get().v).all);
  t('nobody reads more than ' + HOUR + ' in an hour', all === HOUR, all);
  t('the page is told that this hour is used up, and a new ask is kept for later', (await api.haLanes(env)).tp.busy === 1 && (await api.haTpWho(env, 'x@y.z')) === 'auto');
  db.exec("DELETE FROM ha_jobs"); now = Date.parse('2027-01-02T14:00:10Z'); HOTMEM.clear();
  /* the day's ceiling for the portal's own */
  let bg = 0; for (let h = 0; h < 17; h++) { now = Date.parse('2027-01-02T14:00:10Z') + h * 3600000; HOTMEM.clear(); for (let i = 0; i < 8; i++) add('studio', 'd' + h + '-' + i); for (let i = 0; i < 8; i++) { const r = await take(); if (r.keyword) bg++; } }
  t('the portal\u2019s own stay under ' + BGD + ' in eBay\u2019s day', bg + 6 <= BGD && bg >= 90, bg);
  /* signed out */
  db.exec("DELETE FROM ha_jobs"); now = Date.parse('2027-01-03T12:00:10Z'); HOTMEM.clear();
  const pj = add('x@y.z', 'leather phone case'), bj = add('studio', 'waits'); const j = await take();
  await api.haLaneSay(env, { kind: 'tp', state: 'out', why: 'signedout', id: j.id });
  t('signed out: the person\u2019s job goes back and is kept for later', j.id === pj && row(pj).status === 'pending' && row(pj).email === 'auto' && row(pj).prime_desc === 'asked');
  let given = 0; for (let i = 0; i < 100; i++) { const r = await take(); if (r.keyword) given++; else if (r.why !== 'signedout') given += 1000; }
  t('signed out: nothing is handed out for the next half hour and more', given === 0, given);
  const L = (await api.haLanes(env)).tp;
  t('the page knows: off, signed out, since when, next look within the hour', L.off && L.why === 'signedout' && !!L.since && Date.parse(L.until) > now && Date.parse(L.until) - now <= 3600000, L);
  t('the words say what to do once', /Stay signed in/.test(api.haLaneText('tp', L)) && /I have signed in/.test(api.haLaneText('tp', L)) && rang.length === 1, rang.length);
  now += 2000000; HOTMEM.clear(); const look = await take(); const again = await take();
  t('after the hour ONE job goes out as a look, and the next waits', look.keyword === 'leather phone case' && !again.keyword, [look, again]);
  await api.haLaneSay(env, { kind: 'tp', state: 'out', why: 'check', id: look.id });
  const L2 = (await api.haLanes(env)).tp;
  t('a check instead: named, "since" kept, looked at again in 3 hours', L2.why === 'check' && L2.since === L.since && L2.tries === 2 && Date.parse(L2.until) - now > 2.9 * 3600000, L2);
  const c = await api.haTpCheck(env); const now1 = await take();
  t('\u201cI have signed in\u201d: the reader gets a job at once', c.out === true && now1.keyword === 'leather phone case', now1);
  await api.haTpBack(env); HOTMEM.delete('ha:lanes'); HOTMEM.delete('ha:tproom');
  await api.queue({ claim: true, kind: 'tp', limit: 1 }, { env });
  t('a read that lands ends it', !(await api.haLanes(env)).tp.off && (await api.haTpRoom(env)).until === '');
  t('pressed when nothing is wrong: nothing happens', (await api.haTpCheck(env)).out === false);
  /* kept readings */
  const keep = d => JSON.stringify({ at: new RealDate(now - d * 86400000).toISOString(), r30: { sold: 5 }, s90: [1], s730: [1], ladder: [1] });
  kv.set(api.haTpKeep('sink strainer'), keep(3)); kv.set(api.haTpKeep('old one'), keep(20));
  db.exec('DELETE FROM ha_jobs'); const k1 = await api.haTpQueue(env, 'x@y.z', '', 'sink strainer', '');
  t('a reading of this week serves again: no read on eBay', k1 && k1.r30.sold === 5 && db.prepare('SELECT COUNT(*) AS n FROM ha_jobs').get().n === 0);
  t('an older one is read again', (await api.haTpQueue(env, 'x@y.z', '', 'old one', '')) === null && db.prepare('SELECT COUNT(*) AS n FROM ha_jobs').get().n === 1);
  await api.haTpOut(env, 'signedout', 0); db.exec('DELETE FROM ha_jobs');
  const k2 = await api.haTpQueue(env, await api.haTpWho(env, 'x@y.z'), '', 'old one', ''), r2 = db.prepare('SELECT * FROM ha_jobs').get();
  t('while signed out the older one is shown, and a fresh read is kept for later', k2 && k2.r30.sold === 5 && r2 && r2.email === 'auto' && r2.prime_desc === 'asked');
  console.log(bad ? bad + ' FAILED' : 'ALL PASS'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('STOPPED ' + (e && e.stack || e)); process.exit(1); });
