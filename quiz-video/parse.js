// Turns pasted text, Excel rows or a PDF into questions:
// {q, o:[4], a:0-3 or -1, ex, trap, trick}
const clean = s => String(s ?? '').replace(/[\u200b\ufeff]/g, '').replace(/\s+/g, ' ').trim();
const TAIL = [
  ['ans', /^(?:correct\s*)?(?:ans(?:wer)?|उत्तर|జవాబు|ଉତ୍ତର)\.?\s*(?:is|key)?\s*[:.\-–=)]*\s*(?=\S|$)/i],
  ['trap', /^(?:exam\s*)?trap\s*[:.\-–]+\s*/i],
  ['trick', /^(?:remember(?:ing)?\s*|memory\s*)?trick\s*[:.\-–]+\s*/i],
  ['ex', /^(?:explanation|explain|exp|solution|sol|reason|व्याख्या|వివరణ)\.?\s*[:.\-–]+\s*/i],
];
const NUM = /^(?:q(?:uestion|ues)?\s*[.:\-]?\s*)?(\d{1,3})\s*[.):\-]\s*(?=\D)/i;
const LINEOPT = /^[([]?\s*([A-Da-d])\s*[)\].:]\s*(?=\S)/;

function answerIndex(v, opts) {
  const s = clean(v); if (!s) return -1;
  const full = s.length > 1 ? opts.findIndex(o => o && o.toLowerCase() === s.toLowerCase()) : -1; if (full >= 0) return full; // "B. R. Ambedkar" is a name, not option B
  let m = s.match(/^(?:option\s*)?[([]?\s*([A-Da-d])\s*(?:[)\].:,\-–]|$)/);
  if (m) return 'abcd'.indexOf(m[1].toLowerCase());
  const k = opts.findIndex(o => o && o.toLowerCase() === s.toLowerCase()); if (k >= 0) return k;
  m = s.match(/^(?:option\s*)?[([]?([1-4])[)\].]?$/); if (m) return m[1] - 1;
  m = s.match(/^([A-Da-d])\s+/); if (m) return 'abcd'.indexOf(m[1].toLowerCase());
  return -1;
}
// Options written on one line, in any of these styles: (A) x  A) x  A. x
function inline(text) {
  for (const mk of [l => `\\(\\s*${l}\\s*\\)`, l => `(?<![A-Za-z(])${l}\\s*\\)`, l => `(?<![A-Za-z])${l}\\s*[.:](?=\\s)`]) for (const set of ['ABCD', 'abcd']) {
    const at = []; let from = 0;
    for (const l of set) { const re = new RegExp(mk(l), 'g'); re.lastIndex = from; const m = re.exec(text); if (!m) break; at.push([m.index, re.lastIndex]); from = re.lastIndex }
    if (at.length === 4) return { q: clean(text.slice(0, at[0][0])), o: at.map((p, i) => clean(text.slice(p[1], i < 3 ? at[i + 1][0] : undefined))) };
  }
  return null;
}
function fromBlock(lines) {
  const body = [], tail = {}; let cur = null;
  for (const l of lines) {
    // an answer can sit at the end of the last option line
    const cut = TAIL.some(x => x[1].test(l.trim())) ? -1 : l.search(/\s[([]?(?:correct\s+)?ans(?:wer)?\s*[:.\-–=]/i), bits = cut > 0 ? [l.slice(0, cut), l.slice(cut).replace(/^\s*[([]/, '')] : [l];
    for (const b of bits) {
      const t = TAIL.find(x => x[1].test(b.trim()));
      if (t && (t[0] !== 'ans' || body.length > 1 || cur)) { cur = t[0]; tail[cur] = b.trim().replace(t[1], '').replace(cur === 'ans' ? /[)\]]$/ : /$^/, '') }
      else if (cur) { if (cur === 'ans' && tail.ans) { cur = 'ex'; tail.ex = (tail.ex ? tail.ex + ' ' : '') + b } else tail[cur] += ' ' + b }
      else body.push(b);
    }
  }
  if (!body.length) return null;
  body[0] = body[0].replace(NUM, '');
  let q = [], o = [], n = -1, ok = true;
  for (const l of body) { const m = l.match(LINEOPT), k = m ? 'abcd'.indexOf(m[1].toLowerCase()) : -1; if (k >= 0 && k === n + 1) { n = k; o[k] = l.slice(m[0].length) } else if (n < 0) q.push(l); else o[n] += ' ' + l }
  if (n < 3) ok = false;
  let r = ok ? { q: clean(q.join(' ')), o: o.map(clean) } : inline(body.join(' '));
  if (!r && body.length === 5) r = { q: clean(body[0]), o: body.slice(1).map(clean) };
  if (!r) { r = { q: clean(n >= 0 ? q.join(' ') : body.join(' ')), o: [0, 1, 2, 3].map(i => clean(o[i])) }; if (!r.o.some(Boolean)) r.weak = true }
  // a * or ✓ marks the right option
  let a = answerIndex(tail.ans, r.o);
  r.o = r.o.map((v, i) => { const w = v.replace(/\s*(?:\*+|✓|✔|✅)\s*/g, ' ').trim(); if (a < 0 && w !== v) a = i; return w });
  return { ...r, a, ex: clean(tail.ex), trap: clean(tail.trap), trick: clean(tail.trick) };
}
function parseText(text) {
  const raw = text.replace(/\r/g, '').split('\n');
  const tabs = raw.filter(l => l.split('\t').length >= 5);
  if (tabs.length && tabs.length >= raw.filter(l => l.trim()).length * .6) return parseRows(raw.filter(l => l.trim()).map(l => l.split('\t')));
  // answer key at the end: "Answer key" then 1-C 2-B ...
  const key = {}; let end = raw.length;
  for (let i = 0; i < raw.length; i++) if (/^\s*(?:answer\s*key|answers?\s*:?\s*$|answers\s*:)/i.test(raw[i])) {
    const rest = raw.slice(i).join(' '), hits = [...rest.matchAll(/(\d{1,3})\s*[-–.):=]*\s*[([]?([A-Da-d])[)\]]?(?=[\s,;|]|$)/g)];
    if (hits.length >= 2) { for (const h of hits) key[+h[1]] = 'abcd'.indexOf(h[2].toLowerCase()); end = i; break }
  }
  const lines = raw.slice(0, end), numbered = lines.filter(l => NUM.test(l.trim())).length >= 1 && NUM.test((lines.find(l => l.trim() && !/^(?:page|\W)/i.test(l.trim())) || '').trim()) || lines.filter(l => NUM.test(l.trim())).length >= 2;
  const blocks = []; let b = null, gap = false;
  const done = x => { const j = x.lines.join('\n'); return x.lines.some(l => /^[([]?\s*d\s*[)\].:]/i.test(l)) || /(?:\(|\s)d\s*[)]/i.test(j) || x.lines.some(l => TAIL[0][1].test(l) && l.length < 60) };
  for (const l0 of lines) {
    const l = l0.trim(); if (!l) { gap = true; continue }
    const m = l.match(NUM);
    const fresh = !b || (numbered ? m && (done(b) || !b.num) : gap && done(b) && !TAIL.some(t => t[1].test(l)) && !LINEOPT.test(l));
    if (fresh) { b = { n: m ? +m[1] : blocks.length + 1, num: !!m, lines: [] }; blocks.push(b) }
    b.lines.push(l); gap = false;
  }
  return blocks.map(x => { const r = fromBlock(x.lines); if (r && r.a < 0 && key[x.n] >= 0) r.a = key[x.n]; return r }).filter(r => r && r.q && !r.weak).map(({ weak, ...r }) => r);
}
// One-liners, one on each line: "Question = Answer", "Question? Answer", "Question - Answer", or two columns
function parseOne(text) {
  const out = [], tidy = q => clean(q).replace(NUM, '').replace(/^q\s*[:.]\s*/i, '').replace(/[\s.…]*_{2,}[\s.]*$/, '').trim();
  for (const l0 of text.replace(/\r/g, '').split('\n')) {
    const l = l0.trim(), p = out[out.length - 1]; if (!l) continue;
    const t = l.match(/^(?:correct\s*)?(?:a|ans|answer|उत्तर|జవాబు|ଉତ୍ତର)\s*[:.\-–=)]+\s*(.+)$/i); if (t && p && !p.o[0]) { p.o[0] = clean(t[1]); continue }
    let c = /\t|\|/.test(l) ? l.split(/\t|\|/).map(x => x.trim()) : null; if (c && /^\d{1,3}\.?$/.test(c[0]) && c.length > 2) c.shift();
    if (!c) { const b = l.replace(NUM, ''), m = b.match(/^(.*?\S)\s*(?:=+>?|→|➜|➡️?)\s*(.+)$/) || b.match(/^(.+?\?)\s*[([]?\s*(?:ans(?:wer)?\s*[:.\-–]+)?\s*[-–—:]*\s*([^\s\-–—:([].*?)[)\]]?$/i) || (/_{2,}/.test(b) && b.match(/^(.+?)\s*[([]([^()[\]]+)[)\]]\s*\.?$/)) || b.match(/^(.+\S)\s+[-–—]+\s+(.+)$/) || b.match(/^(.+\S)\s*:\s+(.+)$/); c = m ? [m[1], m[2]] : [b, ''] }
    const q = tidy(c[0]); if (!q || /^(question|one.?liner)s?$/i.test(q)) continue; out.push({ q, o: [clean(c[1])], a: 0, one: true, photo: clean(c[2]), topic: clean(c[3]) });
  }
  return out.some(x => x.o[0]) ? out : [];
}
// Text in a one-liner project: full MCQs are fine too, their right option becomes the answer
const readText = (t, line) => !line || t.split('\n').filter(l => LINEOPT.test(l.trim())).length >= 3 || inline(t.slice(0, 3000)) ? parseText(t) : parseOne(t);
const HEAD = [
  ['q', /^(one.?liners?|fact|statement|q|ques|question|questions|question text|mcq|प्रश्न|ప్రశ్న)$/], ['o0', /^(a|opt(ion)?[\s_.-]*(a|1))$/], ['o1', /^(b|opt(ion)?[\s_.-]*(b|2))$/], ['o2', /^(c|opt(ion)?[\s_.-]*(c|3))$/], ['o3', /^(d|opt(ion)?[\s_.-]*(d|4))$/],
  ['a', /^(ans|answer|correct|correct (answer|option|ans)|key|answer key|right answer|उत्तर)$/], ['ex', /^(exp|explain|explanation|solution|reason)$/], ['trap', /^(exam )?trap$/], ['trick', /^((remember|memory) )?trick$/], ['photo', /^(photo|image|picture)( name| search| keyword)?$/], ['topic', /^(topic|chapter|section)$/], ['vq', /^voice( text)?( question)?$/], ['ve', /^voice( text)? (explanation|answer)$/],
];
function parseRows(rows, line) {
  rows = rows.map(r => Array.from(r, clean)).filter(r => r.some(Boolean));
  let map = null, start = 0;
  for (let i = 0; i < Math.min(8, rows.length); i++) {
    const m = {}; rows[i].forEach((c, k) => { const h = HEAD.find(x => x[1].test(c.toLowerCase().replace(/[:*]/g, '').trim())); if (h && m[h[0]] === undefined) m[h[0]] = k });
    if (m.q !== undefined && m.o0 !== undefined && m.o1 !== undefined) { map = m; start = i + 1; break }
  }
  // only a question and an answer: one-liners
  if (!map) for (let i = 0; i < Math.min(8, rows.length); i++) { const m = {}; let rest = 0; rows[i].forEach((c, k) => { const h = HEAD.find(x => x[1].test(c.toLowerCase().replace(/[:*]/g, '').trim())); if (h && m[h[0]] === undefined) m[h[0]] = k; else if (c && !/^(s\.?\s*(no|l)|sl|no|#)/i.test(c)) rest++ }); if (m.q !== undefined && m.a !== undefined && rest < 3) { map = m; start = i + 1; line = true; break } }
  else line = false;
  if (!map && line && Math.max(...rows.map(x => x.filter(Boolean).length)) < 2) return parseOne(rows.map(r => r.filter(Boolean).join(' ')).join('\n'));
  if (!map && line) { const s = rows.every(r => /^(\d{1,4}\.?|s\.?\s*(no|l).*|)$/i.test(r[0] || '')) ? 1 : 0; map = { q: s, a: s + 1, photo: s + 2, topic: s + 3 } }
  if (!map) { const r = rows.find(x => x.length >= 5) || [], s = /^\d{1,4}\.?$/.test(r[0] || '') ? 1 : 0; map = { q: s, o0: s + 1, o1: s + 2, o2: s + 3, o3: s + 4, a: s + 5, ex: s + 6, trap: s + 7, trick: s + 8 } }
  const g = (r, k) => map[k] === undefined ? '' : r[map[k]] || '';
  if (line) return rows.slice(start).map(r => ({ q: g(r, 'q').replace(NUM, '').replace(/[\s.…]*_{2,}[\s.]*$/, '').trim(), o: [g(r, 'a')], a: 0, one: true, photo: g(r, 'photo'), topic: g(r, 'topic'), vq: g(r, 'vq'), ve: g(r, 've') })).filter(x => x.q);
  // "A)" is taken off only when every option has its own letter: "B. R. Ambedkar" must stay whole
  const out = rows.slice(start).map(r => { const o0 = [0, 1, 2, 3].map(i => g(r, 'o' + i)), own = o0.every((x, i) => !x || x.match(LINEOPT)?.[1].toLowerCase() === 'abcd'[i]), o = own ? o0.map(x => x.replace(LINEOPT, '')) : o0; return { q: g(r, 'q').replace(NUM, ''), o, a: answerIndex(g(r, 'a'), o), ex: g(r, 'ex'), trap: g(r, 'trap'), trick: g(r, 'trick'), photo: g(r, 'photo'), topic: g(r, 'topic'), vq: g(r, 'vq'), ve: g(r, 've') } }).filter(x => x.q && x.o.filter(Boolean).length >= 2);
  // one column holding whole questions
  return out.length ? out : rows.every(r => r.filter(Boolean).length <= 2) ? parseText(rows.map(r => r.filter(Boolean).join(' ')).join('\n')) : out;
}
async function parseExcel(buf, line) { // slides of the class format are known by their Type and Points columns
  const wb = XLSX.read(buf, { type: 'array' });
  for (const n of wb.SheetNames) { const k = parseClass(XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: false, defval: '' })); if (k.length) return k }
  for (const n of wb.SheetNames) { const r = parseRows(XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: false, defval: '' }), line); if (r.length) return r }
  return [];
}
async function pdfText(buf) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'pdf-worker.js';
  const doc = await pdfjsLib.getDocument({ data: buf, isEvalSupported: false }).promise, out = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p), w = page.getViewport({ scale: 1 }).width;
    const it = (await page.getTextContent()).items.filter(i => i.str.trim()).map(i => ({ s: i.str, x: i.transform[4], y: i.transform[5], w: i.width, h: i.height || 10 }));
    if (!it.length) continue;
    // two columns when almost nothing crosses the middle of the page
    const mid = w / 2, cross = it.filter(i => i.x < mid - 6 && i.x + i.w > mid + 6).length, right = it.filter(i => i.x >= mid - 6).length;
    const starts = it.filter(i => i.x >= mid - 6 && /^\s*(?:q\s*\.?\s*)?\d{1,3}\s*[.)]/i.test(i.s)).length;
    const cols = cross <= it.length * .04 && right > it.length * .25 && starts >= 2 ? [it.filter(i => i.x < mid - 6), it.filter(i => i.x >= mid - 6)] : [it];
    for (const c of cols) {
      c.sort((a, b) => b.y - a.y || a.x - b.x); const L = [];
      for (const i of c) { const l = L[L.length - 1]; if (l && Math.abs(l.y - i.y) < Math.max(3, i.h * .45)) l.i.push(i); else L.push({ y: i.y, i: [i] }) }
      for (const l of L) { l.i.sort((a, b) => a.x - b.x); let s = '', e = null; for (const i of l.i) { if (e !== null && i.x - e > i.h * .18 && !/\s$/.test(s)) s += ' '; s += i.s; e = i.x + i.w } out.push(s) }
    }
  }
  return out.filter(l => !/^\s*(?:page\s*)?\d+\s*(?:of\s*\d+)?\s*$/i.test(l)).join('\n');
}
