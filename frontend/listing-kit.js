/* LISTING KIT (30 Dec 2026): the description builder of the Listing studio. It takes the blocks of a description (headline,
   paragraphs, features, specifications ...), the chosen pictures and the account's own best sellers, and writes the HTML that
   goes into eBay's description box. Written for the phone first and wide on a laptop: no script, no font from
   outside, text of 16 pixels, eBay's own short phone text on top (its mark-up and its 800-character count). Pictures inside the
   description are off unless a person asks for them: eBay's UK Seller Centre advises against them, the gallery carries them. It says only what the blocks say: no fixed promise about delivery, stock, quality
   or buyers is ever added. The facts stand first (30 Dec): key features before the paragraphs, then the questions buyers ask.
   window.LSKIT = { layouts, palettes, build, blank, parse, text }. */
(function () {
  'use strict';
  var LAY = [['clean', 'Clean', 'White, one column, quiet lines'], ['story', 'Story', 'Tinted bands, one thought at a time'], ['panel', 'Panel', 'Coloured head, parts in cards'], ['brief', 'Brief', 'Short and quick, for simple products']];
  /* [key, name, strong, soft, ink] */
  var PAL = [['slate', 'Slate', '#1f2a3a', '#eef2f7', '#ffffff'], ['forest', 'Forest', '#1f5136', '#edf5f0', '#ffffff'], ['sea', 'Sea', '#0d5c75', '#eaf5f8', '#ffffff'], ['royal', 'Royal', '#24408e', '#eef1fb', '#ffffff'],
    ['plum', 'Plum', '#6a2a63', '#f7eef6', '#ffffff'], ['rose', 'Rose', '#a83256', '#fceff3', '#ffffff'], ['clay', 'Clay', '#9a4a24', '#fbf1ea', '#ffffff'], ['amber', 'Amber', '#8a5a00', '#fdf5e3', '#ffffff'],
    ['mint', 'Mint', '#0f6b5c', '#e9f6f3', '#ffffff'], ['coal', 'Coal', '#161616', '#f3f3f3', '#ffffff']];
  var HINT = [[/garden|plant|lawn|grass|outdoor|camp|fish/i, 'forest'], [/baby|kid|child|toy|party/i, 'royal'], [/pet|dog|cat|bird/i, 'clay'], [/kitchen|cook|food|bake/i, 'amber'], [/beauty|hair|nail|make ?up|jewel|dress|women/i, 'rose'], [/bath|water|swim|clean/i, 'sea'], [/car|bike|tool|motor|drill/i, 'coal'], [/light|lamp|led/i, 'slate'], [/health|sport|gym|yoga/i, 'mint'], [/craft|sew|art/i, 'plum']];
  function E(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function U(u) { u = String(u || ''); return /^https:\/\/[^\s"'<>]+$/.test(u) ? u.replace(/\/s-l\d+\./, '/s-l1600.') : ''; }
  function pal(k) { for (var i = 0; i < PAL.length; i++) { if (PAL[i][0] === k) { return PAL[i]; } } return PAL[0]; }
  function suggest(words) { for (var i = 0; i < HINT.length; i++) { if (HINT[i][0].test(words || '')) { return HINT[i][1]; } } return 'slate'; }
  /* what a phone shows before anybody taps "see full description": eBay counts 800 characters, a list line as 3 more */
  function shortText(o) {
    var d = Object.assign(blank(), o.desc || {}), hd = String(d.head || o.title || '').split(/\s*\|\s*/)[0], left = 780 - hd.length, li = '', add = function (t) { if (left - t.length - 3 < 0) { return; } left -= t.length + 3; li += '<li>' + E(t) + '</li>'; };
    d.features.forEach(function (f) { add(f[0] + (f[1] ? ': ' + f[1] : '')); }); d.pack.slice(0, 2).forEach(function (x, i) { add((i ? '' : 'In the box: ') + x); }); d.notes.slice(0, 2).forEach(add);
    return E(hd) + (li ? '<ul>' + li + '</ul>' : '');
  }
  function blank() { return { head: '', paras: [], features: [], specs: [], perfect: [], steps: [], pack: [], faq: [], notes: [] }; }

  function build(o) {
    var d = Object.assign(blank(), o.desc || {}), L = o.layout || 'clean', P = pal(o.palette), C = P[2], S = P[3], K = P[4];
    var pics = (o.inside ? o.pics || [] : []).map(U).filter(Boolean), used = 0, alt = E(o.title || d.head);
    function img(cls) { if (used >= pics.length) { return ''; } return '<img class="' + (cls || 'lw') + '" src="' + pics[used++] + '" alt="' + alt + '" loading="lazy">'; }
    function h(t) { return '<h2>' + E(t) + '</h2>'; }
    function ul(a) { return '<ul>' + a.map(function (x) { return '<li>' + E(x) + '</li>'; }).join('') + '</ul>'; }
    function box(cls, inner) { return inner ? '<div class="s ' + cls + '">' + inner + '</div>' : ''; }
    var css = '.lsd{max-width:980px;margin:0 auto;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;color:#222;background:#fff;-webkit-text-size-adjust:100%}.lsd *{box-sizing:border-box}.lsd img{max-width:100%;height:auto;display:block;border:0}' +
      '.lsd h1{font-size:26px;line-height:1.25;margin:0;color:' + C + '}.lsd h2{font-size:19px;line-height:1.3;margin:0 0 12px;color:' + C + '}.lsd p{margin:0 0 14px}.lsd ul,.lsd ol{margin:0;padding:0 0 0 20px}.lsd li{margin:0 0 7px}' +
      '.lsd .s{padding:22px 18px}.lsd .lw{width:100%;border-radius:10px}.lsd .hd{padding:24px 18px}.lsd .hd p{margin:6px 0 0;color:#555}.lsd .two{display:flex;flex-wrap:wrap;gap:22px;align-items:center}.lsd .two>div{flex:1 1 300px;min-width:0}' +
      '.lsd .ft{display:flex;flex-wrap:wrap;gap:12px}.lsd .ft div{flex:1 1 260px;background:' + S + ';border-radius:10px;padding:13px 15px}.lsd .ft b{display:block;color:' + C + '}.lsd .qa{margin:0 0 12px;padding:12px 15px;border-left:4px solid ' + C + ';background:' + S + ';border-radius:0 10px 10px 0}.lsd .qa b{display:block;margin:0 0 3px}' +
      '.lsd table{width:100%;border-collapse:collapse}.lsd td{padding:10px 12px;border-bottom:1px solid #e3e6ea;vertical-align:top;text-align:left}.lsd td:first-child{width:38%;font-weight:bold;color:#444}.lsd tr:nth-child(odd) td{background:' + S + '}' +
      '.lsd .cd{display:flex;flex-wrap:wrap;gap:12px}.lsd .cd a{flex:1 1 150px;max-width:230px;text-decoration:none;color:#222;border:1px solid #e3e6ea;border-radius:10px;overflow:hidden;font-size:13px;line-height:1.35}.lsd .cd img{width:100%;height:150px;object-fit:contain;background:#fff}.lsd .cd span{display:block;padding:9px 11px}' +
      (L === 'story' && !o.inside ? '.lsd .duo{column-count:2;column-gap:28px}' : '') + (L === 'panel' ? '.lsd{background:' + S + ';padding-bottom:8px}.lsd .hd{background:' + C + '}.lsd .hd h1,.lsd .hd p{color:' + K + '}.lsd .s{background:#fff;margin:12px;border-radius:12px}.lsd .hero{padding:12px}' : L === 'story' ? '.lsd .s.alt{background:' + S + '}.lsd .hd{border-bottom:4px solid ' + C + '}' : '.lsd .s+.s{border-top:1px solid #e3e6ea}.lsd .hd{border-bottom:3px solid ' + C + '}') +
      '@media(max-width:600px){.lsd{font-size:15.5px}.lsd h1{font-size:22px}.lsd .s{padding:18px 14px}.lsd td{padding:9px 10px}.lsd .cd a{flex:1 1 44%}.lsd .cd img{height:120px}}';
    var hd = String(d.head || o.title || ''), cut = hd.split(/\s*\|\s*/);
    var head = '<div class="hd"><h1>' + E(cut[0]) + '</h1>' + (cut[1] ? '<p>' + E(cut.slice(1).join(' | ')) + '</p>' : '') + '</div>';
    var features = d.features.length ? h('Key features') + '<div class="ft">' + d.features.map(function (f) { return '<div><b>' + E(f[0]) + '</b>' + E(f[1]) + '</div>'; }).join('') + '</div>' : '';
    var specs = d.specs.length ? h('Specifications') + '<table>' + d.specs.map(function (f) { return '<tr><td>' + E(f[0]) + '</td><td>' + E(f[1]) + '</td></tr>'; }).join('') + '</table>' : '';
    var steps = d.steps.length ? h('How to use') + '<ol>' + d.steps.map(function (x) { return '<li>' + E(x) + '</li>'; }).join('') + '</ol>' : '';
    var perfect = d.perfect.length ? h('Perfect for') + ul(d.perfect) : '', pack = d.pack.length ? h('In the box') + ul(d.pack) : '', notes = d.notes.length ? h('Please note') + ul(d.notes) : '';
    var faq = d.faq.length ? h('Questions and answers') + d.faq.map(function (f) { return '<p class="qa"><b>' + E(f[0]) + '</b>' + E(f[1]) + '</p>'; }).join('') : '';
    var ps = d.paras.map(function (p) { return '<p>' + E(p) + '</p>'; }), body = '';
    function two(a, b, flip) { return b ? '<div class="two">' + (flip ? '<div>' + b + '</div><div>' + a + '</div>' : '<div>' + a + '</div><div>' + b + '</div>') + '</div>' : a; }
    if (L === 'story') {
      body = box('', two(ps[0] || '', img())) + box('alt', features) + box('', two(ps[1] || '', img(), 1)) + box('alt', two(perfect, img())) + box('', two(ps.slice(2).join(''), img(), 1)) + box('alt', specs) + box('', two(steps, img())) + box('alt', two(pack, '')) + box('', faq) + box('alt', notes);
    } else if (L === 'brief') {
      body = box('', features) + box('', two((ps[0] || ''), img())) + box('', specs) + box('', ps.slice(1).join('')) + box('', perfect) + box('', steps) + box('', pack) + box('', faq) + box('', notes);
    } else {
      body = box('hero', img()) + box('', features) + box('', ps.join('')) + box('', two(perfect, img())) + box('', specs) + box('', two(steps, img())) + box('', pack) + box('', faq) + box('', notes);
    }
    if (L !== 'brief') { var rest = ''; while (used < Math.min(pics.length, 10)) { rest += '<div>' + img() + '</div>'; } if (rest) { body += box('', '<div class="two">' + rest + '</div>'); } }
    var cards = (o.cards || []).filter(function (c) { return U(c.g) && U(c.u); }).slice(0, 4);
    if (cards.length) { body += box('', h('More from our shop') + '<div class="cd">' + cards.map(function (c) { return '<a href="' + U(c.u) + '" target="_blank" rel="noopener"><img src="' + String(c.g).replace(/\/s-l\d+\./, '/s-l500.') + '" alt="' + E(c.t) + '" loading="lazy"><span>' + E(c.t) + '</span></a>'; }).join('') + '</div>'); }
    /* eBay shows this short text first on a phone (its own mark-up, 800 characters at most) */
    var out = shortText(o);
    return '<div vocab="https://schema.org/" typeof="Product" style="display:none"><span property="description">' + out + '</span></div>\n<style>' + css + '</style>\n<div class="lsd">' + head + body + '</div>';
  }

  /* a description somebody already has, as plain text, read into the same blocks: headings in any order, lines or bullets under them */
  var HEADS = [[/^(key |main |product )?features\b|^highlights|^benefits/i, 'features'], [/^(product |technical |item )?(specifications?|specs|details)\b/i, 'specs'], [/^(perfect|ideal|great|suitable) for\b|^uses?$|^where to use/i, 'perfect'], [/^how to (use|install|fit|assemble)\b|^instructions|^(installation|usage)\b/i, 'steps'],
    [/^(package|pack|box|what'?s|in the box|package contents?|contents)\b.*(includ|box|content|$)/i, 'pack'], [/^(important |please )?(notes?|care|safety|disclaimer)\b/i, 'notes'], [/^(faqs?|questions?( and answers?)?|q ?& ?a|common questions)\b/i, 'faq'], [/^(product )?(description|overview|about)\b/i, 'paras']];
  function parse(txt) {
    var d = blank(), now = 'paras', lines = String(txt || '').replace(/\r/g, '').replace(/<\/(p|li|tr|h\d|div)>|<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').split('\n');
    lines.forEach(function (raw) {
      var l = raw.replace(/[*#_`]+/g, '').trim(), bare = l.replace(/^[\s•●▪◦\-–—✓✔➤►]+/, '').replace(/^\d{1,2}[.)]\s+/, '').trim();   /* "1. Fit the hose" loses its number, "1 x Garden hose" keeps its count */ if (!bare) { return; }
      var hd = bare.replace(/[:：\s]+$/, ''), hit = null; if (hd.length <= 42 && bare.split(' ').length <= 6 && !/:\s*\S/.test(bare)) { HEADS.forEach(function (x) { if (!hit && x[0].test(hd)) { hit = x[1]; } }); }
      if (hit) { now = hit; return; }
      if (now === 'paras') { if (!d.head && !d.paras.length && bare.length <= 130 && !/[.]$/.test(bare)) { d.head = bare; } else { d.paras.push(bare); } return; }
      if (now === 'features' || now === 'specs') { var m = bare.match(/^([^:–—]{2,48}?)\s*(?::|\s[-–—]\s)\s*(.+)$/); d[now].push(m ? [m[1].trim(), m[2].trim()] : [bare, '']); return; }
      if (now === 'faq') { var q = bare.indexOf('?'); if (q > 0 && q < bare.length - 1) { d.faq.push([bare.slice(0, q + 1).trim(), bare.slice(q + 1).trim()]); } else if (q < 0 && d.faq.length && !d.faq[d.faq.length - 1][1]) { d.faq[d.faq.length - 1][1] = bare; } else { d.faq.push([bare, '']); } return; }
      d[now].push(bare);
    });
    return d;
  }
  function text(d) {
    d = Object.assign(blank(), d || {}); var out = [d.head, ''].concat(d.paras.map(function (p) { return p + '\n'; }));
    function sec(t, a, j) { if (a.length) { out.push(t.toUpperCase()); a.forEach(function (x) { out.push('- ' + (Array.isArray(x) ? x[0] + (x[1] ? (j || ': ') + x[1] : '') : x)); }); out.push(''); } }
    sec('Key features', d.features); sec('Specifications', d.specs); sec('Perfect for', d.perfect); sec('How to use', d.steps); sec('In the box', d.pack); sec('Questions and answers', d.faq, ' '); sec('Please note', d.notes); return out.join('\n').trim();
  }
  window.LSKIT = { layouts: LAY, palettes: PAL, build: build, short: shortText, blank: blank, parse: parse, text: text, suggest: suggest };
})();
