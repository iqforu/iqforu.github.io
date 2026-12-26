// An older kept copy of the page with this newer code would break: drop that copy and load the page again.
if (!document.getElementById('yt')) (async () => { let n = 9; try { n = +sessionStorage.getItem('again') || 0; sessionStorage.setItem('again', n + 1) } catch {} if (n > 2) return; try { for (const k of await caches.keys()) { const c = await caches.open(k); for (const r of await c.keys()) if (new URL(r.url).pathname.startsWith(location.pathname.replace(/[^/]*$/, ''))) await c.delete(r) } } catch {} location.reload() })(); else
{
const $ = i => document.getElementById(i), FPS = 30, esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const uid = () => Math.random().toString(36).slice(2, 10);
const SAMPLE = [
  { q: 'Which Article is called the "Heart and Soul" of the Indian Constitution by Dr. B. R. Ambedkar?', o: ['Article 14', 'Article 21', 'Article 32', 'Article 370'], a: 2, ex: 'Article 32 lets you go directly to the Supreme Court if your Fundamental Rights are violated. The Court can issue five writs, such as Habeas Corpus and Mandamus.', trap: 'Article 226 also gives writ power, but to the High Courts.', trick: '32 teeth guard your mouth, Article 32 guards your rights.' },
  { q: 'What does Article 21 of the Indian Constitution guarantee?', o: ['Equality before law and equal protection of the laws', 'Protection of life and personal liberty', 'Freedom of speech, assembly, movement and profession', 'Right to move the Supreme Court for enforcing rights'], a: 1, ex: 'No person can be deprived of life or personal liberty except by procedure established by law.', trap: 'Article 21A is different. It gives free education for ages 6 to 14.', trick: 'At 21 you live life freely, so Article 21 is life and liberty.' }];
let S = { title: 'INDIAN POLITY', strip: 'Daily MCQ for SSC, Railway, Banking and PSC exams   |   Subscribe to IQ FOR U   |   Comment your score', theme: 'yellow', custom: '#7b2ff7', border: 'corners', deco: false, confetti: true, size: '16:9', res: '1080', per: '25', think: 10, explain: 12, sn: '3', sthink: 5, ssel: [], sused: [], sfx: true, music: 'soft', mname: '', mvol: 45, vvol: 100, style: 'talk', photos: true, pshow: 'blur', pdef: 1, fx: 'studio', speed: 100, vm: {}, ai: {}, ailang: 'en', aivoice: 'male', aiq: true, aio: true, aie: true, ait: false, sample: true, qs: SAMPLE.map(q => ({ id: uid(), ...q })) };
let cur = 0, tab = 'q', logoImg = null, logoDef = null, musicBuf = null, playing = null, making = false, stop = false, undo = null, part = 'q', recd = null, saver = null;
const AI_URL = ''; // the team's Apps Script link; when set here, nobody has to paste it
const voice = new Map(), raws = new Map(); // "id:q" or "id:e" -> AudioBuffer: ready to use, and as recorded
const pics = new Map(), found = new Map(); // question id -> picture, and the other search results

// ---- storage in this browser: settings, questions, recordings
const DB = new Promise(r => { try { const o = indexedDB.open('iqforu-quiz', 1); o.onupgradeneeded = () => o.result.createObjectStore('kv'); o.onsuccess = () => r(o.result); o.onerror = () => r(null) } catch { r(null) } });
const kv = async (mode, f) => { const d = await DB; if (!d) return; return new Promise(r => { try { const t = d.transaction('kv', mode), q = f(t.objectStore('kv')); t.oncomplete = () => r(q.result); t.onerror = t.onabort = () => r() } catch { r() } }) };
const put = (k, v) => kv('readwrite', s => s.put(v, k)), get = k => kv('readonly', s => s.get(k)), del = k => kv('readwrite', s => s.delete(k));
let st; const save = () => { clearTimeout(st); st = setTimeout(() => put('state', JSON.parse(JSON.stringify(S))), 300) };
addEventListener('pagehide', () => put('state', JSON.parse(JSON.stringify(S))));

let nt; const note = (t, u) => { const n = $('note'); n.hidden = false; n.firstElementChild.textContent = t; n.lastElementChild.hidden = !u; undo = u || null; clearTimeout(nt); nt = setTimeout(() => n.hidden = true, u ? 12000 : 8000) };
$('note').lastElementChild.onclick = () => { if (undo) undo(); $('note').hidden = true };

// ---- timing and drawing
const custom = m => { const [r, g, b] = [1, 3, 5].map(i => parseInt(m.slice(i, i + 2), 16)), L = (r * .299 + g * .587 + b * .114) / 255, k = L > .7 ? .72 : 1, d = '#' + [r, g, b].map(v => Math.round(v * k).toString(16).padStart(2, '0')).join(''); return { m, on: L > .6 ? '#141414' : '#fff', ink: '#141414', ring: d, sub: '#141414', line: '#dddddd', strip: '#141414', son: '#fff', wm: d, wa: .12, pill: L > .35 ? m : '#fff' } };
const more = q => !!(q.ex || q.trap || q.trick);
let SH = false; const think = () => SH ? S.sthink : S.think, asShort = f => { const w = SH; SH = true; try { return f() } finally { SH = w } }; // SH: a Short is being made or measured
function timeline(qs) { let t = 0; return qs.map(q => { const vq = voice.get(q.id + ':q'), ve = voice.get(q.id + ':e'); const intro = Math.max(1.4, vq ? .5 + vq.duration + .4 : 0); let rv = Math.max(more(q) ? S.explain : 3, ve ? 1.9 + ve.duration + 1.7 : 0); const d = Math.round((intro + think() + rv) * FPS) / FPS; const T = { t0: t, intro, think: think(), reveal: d - intro - think(), q: d }; t += d; return T }) }
const scene = qs => ({ safe: SH, title: S.title.toUpperCase(), strip: S.strip.trim() || ' ', theme: S.theme, C: S.theme === 'custom' ? custom(S.custom) : null, border: S.border, deco: S.deco, confetti: S.confetti && S.style === 'quiz', calm: S.style === 'talk', logo: logoImg, total: qs.length, qs: qs.map((q, i) => ({ ...q, q: q.q || ' ', o: q.o.map(x => x || ' '), a: q.a < 0 ? 0 : q.a, n: i + 1, img: S.photos ? pics.get(q.id) : null, pb: q.pb || S.pshow !== 'after', blur: !q.pb && S.pshow === 'blur', credit: q.pc ? 'Photo: ' + q.pc.a + ', ' + q.pc.l : '' })), tl: timeline(qs) });
const dims = () => SH || S.size === '9:16' ? [1080, 1920] : [1920, 1080];
const mixOf = (o, qs, k) => mix(o.tl[k], { sfx: S.sfx, calm: S.style === 'talk', music: S.music === 'soft' ? fx().music : S.music === 'file' ? musicBuf : null, mvol: S.mvol / 100 * (S.music === 'soft' ? 1 : .6), vvol: S.vvol / 100, vq: voice.get(qs[k].id + ':q'), ve: voice.get(qs[k].id + ':e'), more: more(qs[k]), ex: qs[k].ex, trap: qs[k].trap, trick: qs[k].trick, first: k === 0, last: k === qs.length - 1 });
function paint(cv, o, t, W = dims()[0], H = dims()[1]) { const z = cv.width / W, c = cv.getContext('2d'); c.setTransform(z, 0, 0, z, 0, 0); draw(c, W, H, t, o) }
let still = 0;
function show() {
  const [W, H] = dims(), cv = $('cv'); if (cv.width !== W / 2 || cv.height !== H / 2) { cv.width = W / 2; cv.height = H / 2 }
  cur = Math.max(0, Math.min(S.qs.length - 1, cur)); $('pos').textContent = S.qs.length ? (cur + 1) + ' / ' + S.qs.length : '0'; $('prev').disabled = cur <= 0; $('next').disabled = cur >= S.qs.length - 1; $('play').disabled = !S.qs.length || making;
  if (playing || making) return; if (!S.qs.length) { const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); return }
  const o = scene(S.qs), T = o.tl[cur], end = (tab !== 'q' && tab !== 's' && !(tab === 'p' && S.pshow !== 'after')) || still; paint(cv, o, T.t0 + (end || (tab === 's' && part === 'e') ? T.intro + T.think + T.reveal - 2 : T.intro + Math.min(2, T.think / 2)));
}
async function fonts() { const txt = S.title + S.strip + S.qs.map(q => q.q + q.o.join('') + q.ex + q.trap + q.trick).join(''), fam = ['Poppins']; if (/[\u0900-\u097f]/.test(txt)) fam.push('"Noto Sans Devanagari"'); if (/[\u0c00-\u0c7f]/.test(txt)) fam.push('"Noto Sans Telugu"'); if (/[\u0b00-\u0b7f]/.test(txt)) fam.push('"Noto Sans Oriya"'); const all = Promise.all(fam.flatMap(f => [600, 700, 800].map(w => document.fonts.load(`${w} 40px ${f}`, f === 'Poppins' ? 'A' : txt).catch(() => {})))); await Promise.race([all, new Promise(r => setTimeout(r, 6000))]) }
let rt; const refresh = () => { save(); clearTimeout(rt); rt = setTimeout(async () => { show(); await fonts(); show(); sum() }, 60) };

// ---- preview with sound
let AC; const ac = () => { AC = AC || new AudioContext({ sampleRate: RATE }); AC.resume(); return AC };
function halt() { if (!playing) return; playing.on = false; try { playing.src?.stop() } catch {} playing = null; $('play').textContent = 'Play'; show() }
async function play() {
  if (playing) return halt(); if (!S.qs.length) return; const c = ac(), me = playing = { on: true }, qs = S.qs.slice(); $('play').textContent = 'Stop'; await fonts(); const o = scene(qs);
  for (let k = cur; k < qs.length && me.on; k++) {
    const b = await mixOf(o, qs, k); if (!me.on) return; cur = k; $('pos').textContent = (k + 1) + ' / ' + qs.length;
    const s = me.src = c.createBufferSource(); s.buffer = b; s.connect(c.destination); const t0 = c.currentTime + .05; s.start(t0);
    await new Promise(r => { const f = () => { if (!me.on) return r(); const u = c.currentTime - t0; if (u >= o.tl[k].q) return r(); paint($('cv'), o, o.tl[k].t0 + Math.max(0, u)); requestAnimationFrame(f) }; f() });
  }
  if (me.on) halt();
}
$('play').onclick = () => play().catch(e => { console.error(e); halt() });
const go = d => { halt(); cur += d; still = 0; show(); recUI() }; $('prev').onclick = () => go(-1); $('next').onclick = () => go(1);

// ---- questions
const FIELDS = [['ex', 'Explanation (2-3 lines)', 3], ['trap', 'Exam trap (one line)', 2], ['trick', 'Remember trick (one line)', 2], ['topic', 'Topic (YouTube chapters kosam)', 1], ['vq', 'AI voice text: question (khali ga vadilesthe screen text chaduvutundi)', 2], ['ve', 'AI voice text: explanation', 2]];
const bad = q => !q.q ? 'Question ledu' : q.o.some(x => !x) ? 'Option ledu' : q.a < 0 ? 'Answer?' : '';
function status() { const dup = copies(); $('dup').hidden = !dup; $('dupn').textContent = dup + ' questions rendu sarlu unnayi.'; const n = S.qs.filter(bad).length; $('qh').textContent = S.qs.length + ' questions'; $('qs').textContent = S.sample && S.qs.length ? 'Ivi sample questions. Mee questions add chesthe ivi potayi.' : n ? n + ' questions lo answer leda option ledu. Open chesi fix cheyandi.' : S.qs.length ? 'Anni ready. Marchadaniki question nokkandi.' : 'Paina Excel, PDF leda paste tho start cheyandi.'; }
function list() {
  const open = new Set([...document.querySelectorAll('details.q[open]')].map(d => d.dataset.id)); 
  status();
  $('list').innerHTML = S.qs.map((q, i) => `<details class="q" data-id="${q.id}"${open.has(q.id) ? ' open' : ''}><summary><b>${i + 1}</b><span>${esc(q.q)}</span><i class="${bad(q) ? 'bad' : ''}">${bad(q) || 'ABCD'[q.a]}</i></summary><div class="ed"></div></details>`).join(''); document.querySelectorAll('details.q[open]').forEach(edit); sum();
}
function edit(d) { const box = d.querySelector('.ed'); if (box.firstChild) return; const q = S.qs.find(x => x.id === d.dataset.id), id = q.id;
  box.innerHTML = `<label>Question<textarea id="q-${id}" data-f="q" rows="3">${esc(q.q)}</textarea></label><span>Correct answer letter nokkandi</span>` + q.o.map((o, i) => `<div class="op"><button type="button" data-a="${i}" aria-pressed="${q.a === i}" aria-label="Correct answer ${'ABCD'[i]}">${'ABCD'[i]}</button><textarea id="o${i}-${id}" data-o="${i}" rows="1" aria-label="Option ${'ABCD'[i]}">${esc(o)}</textarea></div>`).join('') + FIELDS.map(([f, l, r]) => `<label>${l}<textarea id="${f}-${id}" data-f="${f}" rows="${r}">${esc(q[f] || '')}</textarea></label>`).join('') + `<div class="row"><button type="button" data-up>Paiki</button><button type="button" data-dn>Kindhaki</button><button type="button" data-del>Delete</button></div>` }
$('list').addEventListener('toggle', e => { if (e.target.open) { edit(e.target); halt(); cur = S.qs.findIndex(q => q.id === e.target.dataset.id); show() } }, true);
$('list').addEventListener('input', e => { const d = e.target.closest('details'), q = S.qs.find(x => x.id === d.dataset.id); if (e.target.dataset.f) q[e.target.dataset.f] = e.target.value.replace(/\s+/g, ' ').trimStart(); else q.o[e.target.dataset.o] = e.target.value.replace(/\s+/g, ' ').trimStart(); still = /^(ex|trap|trick)$/.test(e.target.dataset.f || ''); S.sample = false; mark(d, q); halt(); refresh() });
const mark = (d, q) => { status(); d.querySelector('summary span').textContent = q.q; const i = d.querySelector('summary i'); i.textContent = bad(q) || 'ABCD'[q.a]; i.className = bad(q) ? 'bad' : '' };
$('list').addEventListener('click', e => { const b = e.target.closest('.ed button'); if (!b) return; const d = b.closest('details'), i = S.qs.findIndex(x => x.id === d.dataset.id), q = S.qs[i]; halt();
  if (b.dataset.a) { q.a = +b.dataset.a; S.sample = false; d.querySelectorAll('[data-a]').forEach(x => x.setAttribute('aria-pressed', x === b)); mark(d, q); return refresh() }
  if ('del' in b.dataset) { const old = S.qs.slice(); S.qs.splice(i, 1); note('Question ' + (i + 1) + ' delete ayindi.', () => { S.qs = old; list(); refresh() }) } else { const j = i + ('up' in b.dataset ? -1 : 1); if (j < 0 || j >= S.qs.length) return; S.qs.splice(j, 0, S.qs.splice(i, 1)[0]); cur = j }
  list(); refresh() });
const same = q => (q.q + '|' + q.o.map(x => x || '').slice().sort().join('|')).toLowerCase().replace(/[^\p{L}\p{M}\p{N}|]/gu, '');
const EXTRA = ['ex', 'trap', 'trick', 'photo', 'topic', 'vq', 've'];
// Questions that are already in the list are brought up to date, not added again. Their voice and photo stay.
function take(r) {
  if (!r.length) return note('Questions dorakaledu. "1. Question", "A) option", "Answer: B" format lo undali. Excel ayithe Excel sample chudandi.');
  const old = structuredClone(S.qs), was = S.sample, qs = S.sample ? [] : S.qs, have = new Map(qs.map(q => [same(q), q])); let add = 0, upd = 0;
  for (const x of r) { const n = { ...x, o: [0, 1, 2, 3].map(i => x.o[i] || '') }, h = have.get(same(n)); if (h) { if (n.a >= 0) { h.o = n.o; h.a = n.a } for (const k of EXTRA) if (n[k]) h[k] = n[k]; upd++ } else { const q = { id: uid(), ...n }; qs.push(q); have.set(same(q), q); add++ } }
  S.qs = qs; S.sample = false; cur = add ? qs.length - add : 0; list(); refresh(); recUI(); const n = qs.filter(bad).length;
  note([add && add + ' questions add ayyayi.', upd && upd + ' questions already unnayi, vaatini update chesanu.', n && n + ' questions check cheyali.'].filter(Boolean).join(' '), () => { S.qs = old; S.sample = was; list(); refresh() }); return true;
}
// Merge copies that are already in the list: keep one of each, with whatever voice, photo or text any copy has
const copies = () => S.qs.length - new Set(S.qs.map(same)).size;
$('dedupe').onclick = async () => { halt(); const old = structuredClone(S.qs), by = new Map(), out = []; let n = 0;
  for (const q of S.qs) { const k = same(q), f = by.get(k); if (!f || !q.q) { by.set(k, q); out.push(q); continue } n++; for (const x of EXTRA) if (!f[x] && q[x]) f[x] = q[x]; if (f.a < 0) f.a = q.a;
    if (!pics.has(f.id) && pics.has(q.id)) { pics.set(f.id, pics.get(q.id)); f.pc = q.pc; f.pb = q.pb; const b = await get('p:' + q.id); if (b) await put('p:' + f.id, b) }
    for (const p of 'qe') { const a = q.id + ':' + p, z = f.id + ':' + p; if (raws.has(a) && !raws.has(z)) { raws.set(z, raws.get(a)); voice.set(z, voice.get(a)); if (S.ai[a]) S.ai[z] = 1; if (S.vm[a]) S.vm[z] = S.vm[a]; const b = await get('v:' + a); if (b) await put('v:' + z, b) } } }
  S.qs = out; cur = 0; list(); phUI(); recUI(); refresh(); note(n + ' duplicate questions teesesanu. Voice, photos alage unnayi.', () => { S.qs = old; list(); refresh() }) };
$('add').onclick = () => { halt(); if (!$('paste').value.trim()) return note('Mundu questions paste cheyandi.'); if (take(parseText($('paste').value))) $('paste').value = '' };
const script = src => new Promise((r, j) => { if (document.querySelector(`script[src="${src}"]`)) return r(); const s = document.createElement('script'); s.src = src; s.onload = r; s.onerror = () => { s.remove(); j(Error(src)) }; document.body.append(s) });
$('file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; halt(); note('File chaduvutunnanu…');
  let r; try { const x = f.name.toLowerCase().split('.').pop();
    if (x === 'pdf') { await script('pdf.js'); const t = await pdfText(await f.arrayBuffer()); if (t.replace(/\s/g, '').length < 20) return note('Ee PDF lo text ledu, photo/scan PDF anukuntanu. Excel leda text paste vadandi.'); r = parseText(t); if (!r.length) { $('paste').value = t; return note('Text vachindi kani questions separate avvaledu. Paste box lo text sari chesi Add nokkandi.') } }
    else if (x === 'txt') r = parseText(await f.text()); else { await script('xlsx.js'); r = await parseExcel(await f.arrayBuffer()) } }
  catch (err) { console.error(err); return note('Ee file open avvaledu. Password unda, leda file paadaindha chudandi.') } take(r) };
$('one').onclick = () => { halt(); if (S.sample) S.qs = []; S.sample = false; S.qs.push({ id: uid(), q: '', o: ['', '', '', ''], a: -1, ex: '', trap: '', trick: '' }); cur = S.qs.length - 1; list(); const d = $('list').lastElementChild; d.open = true; edit(d); d.querySelector('textarea').focus(); refresh() };
$('clear').onclick = () => { halt(); const old = S.qs; S.qs = []; list(); refresh(); note('Anni questions delete ayyayi.', () => { S.qs = old; list(); refresh() }) };
$('tpl').onclick = async () => { try { await script('xlsx.js'); const h = ['Question', 'A', 'B', 'C', 'D', 'Answer', 'Explanation', 'Exam Trap', 'Remember Trick', 'Photo', 'Topic', 'Voice Question', 'Voice Explanation'], ws = XLSX.utils.aoa_to_sheet([h, ...SAMPLE.map(q => [q.q, ...q.o, 'ABCD'[q.a], q.ex, q.trap, q.trick, 'Supreme Court of India', 'Fundamental Rights', '', ''])]); ws['!cols'] = [50, 22, 22, 22, 22, 9, 60, 40, 40, 26, 22, 30, 30].map(wch => ({ wch })); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Questions'); note(await saveFile('Quiz questions sample.xlsx', new Blob([XLSX.write(wb, { type: 'array', bookType: 'xlsx' })]))) } catch (e) { console.error(e); note('Sample file save avvaledu. Malli try cheyandi.') } };

// ---- choices
const PICK = { sn: [['2', '2 questions'], ['3', '3 questions'], ['5', '5 questions']], pshow: [['after', 'Answer tarvata'], ['blur', 'Blur, tarvata clear'], ['ask', 'Question tho']], style: [['talk', 'Discussion'], ['quiz', 'Quiz']], fx: [['studio', 'Studio'], ['deep', 'Deep'], ['energetic', 'Energetic'], ['none', 'Original']], ailang: [['en', 'English'], ['hi', 'Hindi'], ['hin', 'Hinglish'], ['te', 'Telugu'], ['or', 'Odia']], aivoice: [['male', 'Male'], ['female', 'Female']], size: [['16:9', '16:9 YouTube'], ['9:16', '9:16 Reels']], theme: [['yellow', 'Yellow', '#ffd60a'], ['blue', 'Blue', '#1557d6'], ['green', 'Green', '#0b7a43'], ['red', 'Red', '#d3222a'], ['custom', 'Sontha', '']], border: [['corners', 'Top corners'], ['clean', 'No border'], ['thin', 'Thin line'], ['yellow', 'Colour frame'], ['black', 'Black frame'], ['classic', 'Double line']], music: [['soft', 'Light music'], ['file', 'Mee music'], ['none', 'Music vaddu']], res: [['1080', '1080p HD'], ['720', '720p fast']], per: [['0', 'Anni okate'], ['10', '10'], ['25', '25'], ['50', '50']] };
function picks() { for (const k in PICK) $('p-' + k).innerHTML = PICK[k].map(([v, l, c]) => `<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${S[k] === v}">${c !== undefined ? `<i style="background:${c || S.custom}"></i>` : ''}${l}</button>`).join(''); $('p-part').innerHTML = [['q', 'Question'], ['e', 'Explanation']].map(([v, l]) => `<button type="button" data-k="part" data-v="${v}" aria-pressed="${part === v}">${l}</button>`).join(''); $('cusl').hidden = S.theme !== 'custom' }
document.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b || making) return; const { k, v } = b.dataset; halt(); if (k === 'part') { if (recd) return; part = v; picks(); recUI(); return show() } if (k === 'music' && v === 'file' && !musicBuf) return $('mfile').click(); S[k] = v; if (k === 'pshow') still = 0; if (k === 'sn') pickNext(); picks(); if (k === 'fx') redo(); if (k === 'aivoice' || k === 'ailang') { aiUI(); aiHint() } refresh() });
const UNIT = { speed: '%', think: ' sec', explain: ' sec', sthink: ' sec', vvol: '%', mvol: '%' };
function fill() { for (const k of ['title', 'strip', 'custom', 'think', 'explain', 'sthink', 'speed', 'vvol', 'mvol']) $(k).value = S[k]; for (const k in UNIT) $('o-' + k).textContent = S[k] + UNIT[k]; for (const k of ['confetti', 'deco', 'sfx', 'photos', 'aiq', 'aio', 'aie', 'ait']) $(k).checked = S[k]; $('mname').textContent = S.mname }
for (const k of ['title', 'strip', 'custom', 'think', 'explain', 'sthink', 'speed', 'vvol', 'mvol']) $(k).oninput = e => { halt(); S[k] = UNIT[k] ? +e.target.value : e.target.value; if (UNIT[k]) $('o-' + k).textContent = S[k] + UNIT[k]; if (k === 'custom') picks(); if (k === 'speed') { clearTimeout(rs); rs = setTimeout(redo, 500) } refresh() };
let rs;
for (const k of ['confetti', 'deco', 'sfx', 'photos', 'aiq', 'aio', 'aie', 'ait']) $(k).onchange = e => { halt(); S[k] = e.target.checked; refresh() };
async function setLogo(b) { const im = await createImageBitmap(b), n = Math.min(im.width, im.height), c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 512); x.drawImage(im, (im.width - n) / 2, (im.height - n) / 2, n, n, 0, 0, 512, 512); logoImg = c }
$('logo').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { await setLogo(f); put('logo', f); refresh() } catch { note('Ee photo open avvaledu. PNG leda JPG try cheyandi.') } }; $('logo0').onclick = () => { logoImg = logoDef; del('logo'); refresh() };
$('mfile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { musicBuf = await new OfflineAudioContext(2, 1, RATE).decodeAudioData(await f.arrayBuffer()); S.music = 'file'; S.mname = f.name; put('music', f); fill(); picks(); refresh() } catch { note('Ee music file open avvaledu. MP3 leda M4A try cheyandi.') } };

// ---- voice
const vkey = () => S.qs[cur] && S.qs[cur].id + ':' + part;
function recUI(m) { const q = S.qs[cur], has = q && voice.has(vkey()); $('rtext').textContent = !q ? 'Mundu questions add cheyandi.' : (cur + 1) + '. ' + (part === 'q' ? q.q : [q.ex, q.trap && 'Exam trap: ' + q.trap, q.trick && 'Remember trick: ' + q.trick].filter(Boolean).join(' ') || 'Explanation khali ga undi. Meeru sontha ga cheppochu.');
  $('rbtn').textContent = recd ? 'Stop' : has ? 'Malli record' : 'Record'; $('rbtn').classList.toggle('on', !!recd); $('rbtn').disabled = !q; $('rplay').disabled = $('rdel').disabled = !has || !!recd; $('rnext').disabled = !!recd || cur >= S.qs.length - 1; edUI(); $('rmsg').textContent = m ?? (has ? (S.ai[vkey()] ? 'AI voice undi: ' : 'Record undi: ') + voice.get(vkey()).duration.toFixed(1) + ' seconds' : ''); const n = p => S.qs.filter(x => voice.has(x.id + ':' + p)).length; $('rcount').textContent = `Record ayinavi: question ${n('q')} / ${S.qs.length}, explanation ${n('e')} / ${S.qs.length}` }
async function cook(k) { voice.set(k, await voiceFx(raws.get(k), S.ai[k] ? 'none' : S.fx, S.speed / 100, S.vm[k])) }
async function keep(k, blob, ai) { raws.set(k, await decodeRaw(blob)); delete S.vm[k]; if (ai) S.ai[k] = 1; else delete S.ai[k]; await cook(k); await put('v:' + k, blob); save() }
let job = 0; async function redo() { const me = ++job; halt(); if (!raws.size) return; $('rmsg').textContent = 'Effect vestunnanu…'; for (const k of raws.keys()) { if (me !== job) return; await cook(k) } recUI(); show(); sum() }
// cut and volume for one recording
function edUI() { const k = vkey(), b = raws.get(k), m = S.vm[k] || {}; $('edit').hidden = !b; if (!b) return; for (const x of ['cuta', 'cutz']) { $(x).max = Math.max(0, b.duration - .4).toFixed(1); $(x).value = m[x === 'cuta' ? 'a' : 'z'] || 0; $('o-' + x).textContent = (+$(x).value).toFixed(1) + ' sec' } $('cutv').value = m.vol ?? 100; $('o-cutv').textContent = $('cutv').value + '%' }
let ct; for (const x of ['cuta', 'cutz', 'cutv']) $(x).oninput = () => { const k = vkey(), b = raws.get(k); if (!b) return; let a = +$('cuta').value, z = +$('cutz').value; if (a + z > b.duration - .3) { if (x === 'cuta') z = Math.max(0, b.duration - .3 - a); else a = Math.max(0, b.duration - .3 - z) } S.vm[k] = { a, z, vol: +$('cutv').value }; edUI(); clearTimeout(ct); ct = setTimeout(async () => { await cook(k); recUI(); refresh() }, 250) };
$('rbtn').onclick = async () => { if (recd) return recd.stop(); halt(); let s; $('rbtn').disabled = true;
  try { s = await navigator.mediaDevices.getUserMedia({ audio: true }) } catch (e) { console.warn(e); $('rbtn').disabled = false; return recUI(e.name === 'NotFoundError' ? 'Mic dorakaledu.' : 'Mic permission raledu. Chrome lo open chesi mic Allow cheyandi, leda phone recorder lo record chesi Voice files upload vadandi.') }
  const k = vkey(), parts = [], r = recd = new MediaRecorder(s); r.ondataavailable = e => parts.push(e.data); const t0 = Date.now(), iv = setInterval(() => $('rmsg').textContent = 'Record avutundi… ' + Math.round((Date.now() - t0) / 1000) + ' sec', 250);
  r.onstop = async () => { clearInterval(iv); s.getTracks().forEach(t => t.stop()); recd = null; try { await keep(k, new Blob(parts, { type: r.mimeType })); recUI() } catch (e) { recUI(e.message === 'silent' ? 'Voice vinapadaledu. Phone daggara pettukoni malli cheyandi.' : 'Record save avvaledu. Malli try cheyandi.') } refresh() }; r.start(); recUI('Record avutundi…') };
let vs; $('rplay').onclick = () => { halt(); try { vs?.stop() } catch {} const c = ac(); vs = c.createBufferSource(); vs.buffer = voice.get(vkey()); vs.connect(c.destination); vs.start() };
$('rdel').onclick = () => { const k = vkey(); voice.delete(k); raws.delete(k); delete S.ai[k]; delete S.vm[k]; del('v:' + k); recUI(); refresh() }; $('rnext').onclick = () => go(1);
$('vfiles').onchange = async e => { const fs = [...e.target.files]; e.target.value = ''; let ok = 0; const no = []; for (const f of fs) { const m = f.name.match(/^\D*?(\d{1,3})\s*[-_ ]*(e)?[^a-z0-9]*(?:\.|$)/i), q = m && S.qs[m[1] - 1]; if (!q) { no.push(f.name); continue } try { await keep(q.id + (m[2] ? ':e' : ':q'), f); ok++ } catch { no.push(f.name) } } recUI(); refresh(); note(ok + ' voice files add ayyayi.' + (no.length ? ' Match avvanivi: ' + no.slice(0, 4).join(', ') : '')) };

// ---- video
const groups = () => { const n = +S.per || S.qs.length || 1, g = []; for (let i = 0; i < S.qs.length; i += n) g.push(S.qs.slice(i, i + n)); return g };
const mins = s => s < 60 ? Math.round(s) + ' sec' : Math.floor(s / 60) + ' min ' + Math.round(s % 60) + ' sec';
const len = g => { const l = timeline(g), z = l[l.length - 1]; return z ? z.t0 + z.q : 0 };
const rate = () => S.res === '720' ? 1.3e6 : 2.4e6;
function sum() { const g = groups(), n = S.qs.filter(bad).length; $('sum').textContent = !S.qs.length ? 'Questions levu.' : g.length === 1 ? `${S.qs.length} questions, ${mins(len(g[0]))}, sumaru ${Math.round(len(g[0]) * (rate() + 128e3) / 8e6)} MB varaku` : `${S.qs.length} questions, ${g.length} videos: ` + g.map(x => mins(len(x))).join(', '); $('warn').textContent = n ? n + ' questions lo answer leda option ledu. Questions tab lo fix cheyandi.' : ''; $('make').disabled = making || !!n || !S.qs.length; ytUI(); shUI() }
// Collects the file as pieces, so a long video does not need one big block of memory
function sink() { let seg = []; return { stream: new WritableStream({ write({ data, position: p }) { const e = p + data.length, b = new Blob([data]), n = []; for (const s of seg) { const z = s.p + s.b.size; if (z <= p || s.p >= e) n.push(s); else { if (s.p < p) n.push({ p: s.p, b: s.b.slice(0, p - s.p) }); if (z > e) n.push({ p: e, b: s.b.slice(e - s.p) }) } } n.push({ p, b }); seg = n } }), blob: () => new Blob(seg.sort((a, b) => a.p - b.p).map(s => s.b), { type: 'video/mp4' }) } }
async function encode(qs, step, sh) {
  const M = Mediabunny, [W, H] = sh ? asShort(dims) : dims(), z = S.res === '720' ? 2 / 3 : 1, cv = document.createElement('canvas'); cv.width = W * z; cv.height = H * z;
  if (!('VideoEncoder' in window) || !await M.canEncodeVideo('avc', { width: cv.width, height: cv.height, bitrate: rate() })) throw Error('novideo');
  if (!await M.canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: RATE, bitrate: 128e3 })) { await script('aac-encoder.js'); MediabunnyAacEncoder.registerAacEncoder() }
  const o = sh ? asShort(() => scene(qs)) : scene(qs), out = sink(), output = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: false }), target: new M.StreamTarget(out.stream, { chunked: true, chunkSize: 4 << 20 }) });
  const v = new M.CanvasSource(cv, { codec: 'avc', bitrate: rate(), keyFrameInterval: 4 }), a = new M.AudioBufferSource({ codec: 'aac', bitrate: 128e3 }); output.addVideoTrack(v, { frameRate: FPS }); output.addAudioTrack(a); await output.start();
  try { let f = 0; const N = Math.round((sh ? asShort(() => len(qs)) : len(qs)) * FPS);
    for (let k = 0; k < qs.length; k++) { await a.add(await mixOf(o, qs, k)); const end = k < qs.length - 1 ? Math.round(o.tl[k + 1].t0 * FPS) : N; for (; f < end; f++) { if (stop) throw Error('stop'); paint(cv, o, f / FPS, W, H); await v.add(f / FPS, 1 / FPS); if (f % 10 === 0) { step(f / N, f / FPS); await new Promise(r => setTimeout(r)) } } }
    await output.finalize(); return out.blob() } catch (e) { try { await output.cancel() } catch {} throw e }
}
const clean = t => (t.trim() || 'Quiz').replace(/[^\p{L}\p{M}\p{N} _-]/gu, ' ').replace(/\s+/g, ' ').trim();
async function create(g, box, name) {
  if (making) return false; halt(); making = true; stop = false; const sh = box === 'souts', L = x => sh ? asShort(() => len(x)) : len(x), tot = g.reduce((s, x) => s + L(x), 0), t0 = performance.now(); let did = 0, lock, ok = false;
  if (!sh) { $(box).querySelectorAll('video').forEach(v => URL.revokeObjectURL(v.src)); $(box).textContent = '' } $(box).before($('busy')); $('busy').hidden = false; $('fill').style.width = 0; $('pct').textContent = 'Start avutundi…'; sum(); show();
  try { lock = await navigator.wakeLock?.request('screen') } catch {}
  try { await fonts();
    for (let i = 0; i < g.length; i++) { const blob = await encode(g[i], (_, s) => { const p = (did + s) / tot, e = (performance.now() - t0) / 1000; $('fill').style.width = p * 100 + '%'; $('pct').textContent = (g.length > 1 ? `Video ${i + 1} / ${g.length}, ` : '') + Math.floor(p * 100) + '%' + (e > 4 && p > .01 ? ', inka ' + mins(e / p - e) : '') }, sh); did += L(g[i]); result(blob, name(i) + '.mp4', L(g[i]), box, sh && g[i]) }
    ok = true; note((sh ? 'Short' : 'Video') + ' ready. Save nokkandi.') }
  catch (e) { if (e.message !== 'stop') console.error(e); note(e.message === 'stop' ? 'Cancel ayindi.' : e.message === 'novideo' ? 'Ee browser video create cheyaledu. Latest Chrome lo open cheyandi, leda 720p try cheyandi.' : 'Video create avvaledu. 720p leda takkuva questions tho try cheyandi.') }
  making = false; $('busy').hidden = true; try { lock?.release() } catch {} sum(); show(); return ok;
}
$('make').onclick = () => { const g = groups(); create(g, 'outs', i => clean(S.title) + (g.length > 1 ? ' part ' + (i + 1) : '') + ' ' + S.size.replace(':', 'x')) };
$('stop').onclick = () => stop = true;
function result(blob, name, s, box, sh) { const d = document.createElement('div'); d.className = 'out'; d.innerHTML = '<video controls playsinline></video><p></p><button type="button" class="go" style="width:100%">Save video</button>'; d.children[0].src = URL.createObjectURL(blob); d.children[1].textContent = `${name}, ${mins(s)}, ${(blob.size / 1048576).toFixed(1)} MB`; d.children[2].onclick = async () => { d.children[1].textContent = await saveFile(name, blob) }; if (sh) { const id = 'sc' + uid(); d.insertAdjacentHTML('beforeend', `<div class="cp"><label for="${id}">Caption (Reels, Shorts)</label><button type="button" data-c="${id}">Copy</button></div><textarea id="${id}" rows="6">${esc(caption(sh))}</textarea>`); $(box).prepend(d) } else $(box).append(d) }
const ready = (async () => { try { saver = window.claude?.use ? await window.claude.use('downloads') : null } catch {} })();
async function saveFile(filename, data) {
  if (window.claude?.use) { if (!saver) await ready; if (!saver) return 'Ikkada save avvadu. Ee page owner account tho Chrome lo open cheyandi, leda website version vadandi.';
    try { await saver.save({ filename, data }); return 'Save ayindi: ' + filename } catch (e) { return e?.code === 'declined' ? 'Save cancel ayindi. Malli nokkachu.' : e?.code === 'rate_limited' ? 'Konchem aagi malli nokkandi.' : e?.code === 'too_large' ? 'File pedda ga undi. 720p leda takkuva questions tho cheyandi.' : 'Ee app lo save avvatledu. Ee page ni Chrome lo open cheyandi.' } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); return 'Download start ayindi: ' + filename;
}

// ---- Shorts and Reels: a few chosen questions, 9:16, with the same voices and photos
const good = () => S.qs.filter(q => !bad(q)), chosen = () => S.qs.filter(q => S.ssel.includes(q.id) && !bad(q));
function pickNext() { const n = +S.sn, all = good(); let p = all.filter(q => !S.sused.includes(q.id)).slice(0, n); if (!p.length) S.sused = []; if (p.length < n) p = p.concat(all.filter(q => !p.includes(q)).slice(0, n - p.length)); S.ssel = p.map(q => q.id) }
let shk = ''; function shUI() {
  if (!chosen().length) pickNext(); const sel = chosen(), need = Math.min(+S.sn, good().length), sec = sel.length ? asShort(() => len(sel)) : 0;
  const k = JSON.stringify([S.qs.map(q => [q.id, q.q, bad(q)]), S.sused]); if (k !== shk) { shk = k; $('slist').innerHTML = S.qs.map((q, i) => `<label class="chk sq"><input type="checkbox" value="${q.id}"${bad(q) ? ' disabled' : ''}><span>${i + 1}. ${esc(q.q)}${S.sused.includes(q.id) ? ' <small>Short ayindi</small>' : ''}</span></label>`).join('') }
  $('slist').querySelectorAll('input').forEach(x => x.checked = S.ssel.includes(x.value));
  $('ssum').textContent = !sel.length ? 'Questions levu.' : `Questions ${sel.map(q => S.qs.indexOf(q) + 1).join(', ')} select ayyayi (${sel.length} / ${need}). ${mins(sec)}.`; $('swarn').textContent = sec > 179 ? 'Idi 3 nimishalu daatindi. YouTube dinni Short ga teesukodu. Takkuva questions select cheyandi.' : '';
  $('smake').disabled = $('snext').disabled = making || !sel.length; $('smake').disabled ||= sel.length !== need }
$('slist').onchange = e => { const id = e.target.value; S.ssel = S.ssel.filter(x => x !== id && S.qs.some(q => q.id === x)); if (e.target.checked) { S.ssel.push(id); while (S.ssel.length > +S.sn) S.ssel.shift() } save(); shUI() };
$('snext').onclick = () => { S.sused = [...new Set([...S.sused, ...S.ssel])]; pickNext(); save(); shUI() };
$('smake').onclick = async () => { const q = chosen(); if (await create([q], 'souts', () => clean(S.title) + ' Short Q' + q.map(x => S.qs.indexOf(x) + 1).join('-'))) { S.sused = [...new Set([...S.sused, ...q.map(x => x.id)])]; save(); shUI() } };
function caption(g) { const T = caps(S.title) || 'GK', cr = S.photos ? [...new Set(g.filter(q => pics.has(q.id) && q.pc).map(q => `${q.pc.t}: ${q.pc.a}, ${q.pc.l}`))] : []; return [`${T}: ${g.length} questions, kitne sahi hue? Comment mein score batayein!`, 'Full video YouTube par: IQ FOR U\nFree mocks: iqforu.in', `#${T.replace(/[^\p{L}\p{M}\p{N}]/gu, '')} #SSC #Railway #GK #IQFORU #Shorts`, cr.length ? 'Photos (Wikimedia Commons):\n' + cr.join('\n') : ''].filter(Boolean).join('\n\n').replace(/[<>]/g, '') }

// ---- photos from Wikimedia Commons, free to use with the photographer's name
const COMMONS = 'https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=12&prop=imageinfo&iiprop=url%7Cextmetadata%7Cmime%7Csize&iiextmetadatafilter=LicenseShortName%7CArtist&iiurlwidth=960&format=json&origin=*&gsrsearch=';
const plain = h => new DOMParser().parseFromString(h || '', 'text/html').body.textContent.replace(/\s+/g, ' ').trim();
async function search(words) { const r = await fetch(COMMONS + encodeURIComponent('filetype:bitmap ' + words)); if (!r.ok) throw Error('net'); const j = await r.json();
  return Object.values(j.query?.pages || {}).sort((a, b) => a.index - b.index).map(p => { const i = p.imageinfo?.[0], m = i?.extmetadata || {}; return i && { t: p.title.replace(/^File:|\.\w+$/g, ''), src: i.thumburl || i.url, page: i.descriptionurl, w: i.width, h: i.height, a: (plain(m.Artist?.value) || 'Unknown').slice(0, 60), l: plain(m.LicenseShortName?.value), mime: i.mime } }).filter(x => x && /jpeg|png|webp/.test(x.mime) && x.w >= 400 && x.w / x.h < 3 && x.h / x.w < 2.2 && /^(cc0|cc by|public domain|pd|no restrictions|attribution)/i.test(x.l) && !/\b(nc|nd)\b/i.test(x.l)) }
async function usePic(q, blob, pc) { pics.set(q.id, await createImageBitmap(blob)); q.pc = pc || null; await put('p:' + q.id, blob); save() }
const drop = q => { pics.delete(q.id); q.pc = null; del('p:' + q.id); save() };
async function findPic(q, next) { let f = found.get(q.id);
  if (!f || f.w !== q.photo) { let list = await search(q.photo); const w = q.photo.split(' '); if (!list.length && w.length > 2) list = await search(w.slice(0, 2).join(' ')); f = { w: q.photo, list, i: -1 }; found.set(q.id, f); if (next && q.pc) f.i = list.findIndex(x => x.page === q.pc.u) }
  for (let n = 0; n < f.list.length; n++) { f.i = (f.i + 1) % f.list.length; const c = f.list[f.i]; try { const r = await fetch(c.src); if (!r.ok) continue; await usePic(q, await r.blob(), { a: c.a, l: c.l, t: c.t, u: c.page }); return true } catch (e) { console.warn(e) } } return false }
const NONET = 'Ikkada bayata photos raavu. iqforu.in version lo ee button pani chestundi. Ippatiki phone nundi photo pettandi.';
let hunting = false;
$('pget').onclick = async () => { if (hunting) { hunting = false; return } if (!S.qs.length) return note('Mundu questions add cheyandi.'); const todo = S.qs.filter(q => q.photo && !pics.has(q.id)); if (!todo.length) return note(S.qs.some(q => q.photo) ? 'Anni photos already unnayi.' : 'Photo perlu levu. Kindha okko question ki photo peru raayandi, leda Excel lo Photo column pettandi.');
  hunting = true; halt(); $('pget').textContent = 'Aapandi'; let ok = 0, i = 0, fail = false; for (const q of todo) { if (!hunting) break; $('pmsg').textContent = `Photo ${++i} / ${todo.length}…`; try { if (await findPic(q)) ok++ } catch (e) { console.warn(e); fail = true; break } phUI(); show(); await new Promise(r => setTimeout(r, 250)) }
  hunting = false; $('pget').textContent = 'Photos teesuko'; $('pmsg').textContent = fail && !ok ? NONET : `${ok} photos vachayi. Prati photo correct aa kaada chudandi.`; phUI(); show(); sum() };
function phUI() { const n = S.qs.filter(q => pics.has(q.id)).length; $('pcount').textContent = `${n} / ${S.qs.length} questions ki photo undi`;
  if ($('plist').contains(document.activeElement) && document.activeElement.tagName === 'INPUT' && hunting) return;
  $('plist').innerHTML = S.qs.map((q, i) => `<div class="ph" data-id="${q.id}"><div class="im"></div><div><p><b>${i + 1}.</b> ${esc(q.q)}${q.a >= 0 ? ` <b>(${esc(q.o[q.a])})</b>` : ''}</p><input type="text" id="ph-${q.id}" value="${esc(q.photo || '')}" placeholder="Photo peru, English lo" aria-label="Question ${i + 1} photo peru"><div class="row"><button type="button" data-p="next">${pics.has(q.id) ? 'Vere photo' : 'Vethuku'}</button><label class="btn">Phone nundi<input type="file" accept="image/*" data-up="1"></label>${pics.has(q.id) ? '<button type="button" data-p="del">Teesey</button>' : ''}</div>${pics.has(q.id) ? `<label class="chk"><input type="checkbox" data-pb="1"${q.pb ? ' checked' : ''}> Question tho ne chupinchu</label>${q.pc ? `<small>${esc(q.pc.t)}. ${esc(q.pc.a)}, ${esc(q.pc.l)}</small>` : ''}` : ''}</div></div>`).join('');
  S.qs.forEach(q => { const p = pics.get(q.id); if (!p) return; const c = document.createElement('canvas'), k = 260 / p.width; c.width = 260; c.height = Math.round(p.height * k); c.getContext('2d').drawImage(p, 0, 0, c.width, c.height); $('plist').querySelector(`[data-id="${q.id}"] .im`).append(c) }) }
const phq = e => S.qs.find(q => q.id === e.target.closest('.ph').dataset.id);
$('plist').addEventListener('input', e => { if (e.target.type === 'text') { phq(e).photo = e.target.value.trim(); save() } });
$('plist').addEventListener('change', async e => { const q = phq(e); if (e.target.dataset.pb) { q.pb = e.target.checked; cur = S.qs.indexOf(q); halt(); refresh() } else if (e.target.dataset.up) { const f = e.target.files[0]; if (!f) return; try { const im = await createImageBitmap(f), k = Math.min(1, 1200 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); await usePic(q, await new Promise(r => c.toBlob(r, 'image/jpeg', .9))); cur = S.qs.indexOf(q); halt(); phUI(); show() } catch { note('Ee photo open avvaledu. JPG leda PNG try cheyandi.') } } });
$('plist').addEventListener('click', async e => { const b = e.target.closest('[data-p]'); if (!b) return; const q = phq(e); cur = S.qs.indexOf(q); halt(); if (b.dataset.p === 'del') { drop(q); phUI(); return show() } if (!q.photo) return note('Mundu photo peru raayandi. Example: Sarnath Dhamek Stupa'); b.disabled = true; b.textContent = '…'; try { if (!await findPic(q, true)) note('Ee peru tho photo dorakaledu. Vere peru try cheyandi.') } catch { note(NONET) } phUI(); show() });

// ---- AI voice through the person's own Apps Script
let AI = { url: AI_URL, password: '' }, talking = false;
const AIERR = { password: 'Password tappu.', locked: 'Chala sarlu tappu password. 30 nimishalu aagandi.', nopass: 'Apps Script lo APP_PASSWORD pettaledu.', nokey: 'Apps Script lo TTS_KEY pettaledu.', nogemini: 'Odia kosam Apps Script lo GEMINI_KEY pettali.', limit: 'Ee nela limit ayipoyindi. AI voice aagipoyindi, kabatti extra bill raadu.', long: 'Text chala pedda ga undi. Chinna ga cheyandi.' };
async function aiCall(o) { if (!/^https:\/\/script\.google(usercontent)?\.com\//.test(AI.url)) throw Error('Apps Script link pettandi. Adi https://script.google.com/ tho start avutundi.'); let r; try { r = await (await fetch(AI.url, { method: 'POST', body: JSON.stringify({ ...o, password: AI.password }) })).json() } catch { throw Error('Apps Script connect avvaledu. iqforu.in version lo try cheyandi, link mariyu "Anyone" access check cheyandi.') } if (r.error) throw Error(AIERR[r.error] || 'Google: ' + (r.message || r.error)); return r }
function aiUI() { $('aiall').hidden = !aiOld().length; $('aiurl').value = AI.url; $('aiurlbox').hidden = !!AI_URL; $('aipass').value = AI.password; const w = { hi: /[\u0900-\u097f]/, te: /[\u0c00-\u0c7f]/, or: /[\u0b00-\u0b7f]/ }[S.ailang]; $('aihint').textContent = w && S.qs.length && !S.qs.some(q => w.test(q.vq || q.q)) ? 'AI voice translate cheyadu. Ee language lo chadavali ante Excel lo Voice Question, Voice Explanation columns lo aa language text undali.' : S.ailang === 'hinglish' ? '' : '' }
const RIGHT = { en: (l, o) => `The correct answer is option ${l}, ${o}. `, hi: (l, o) => `सही उत्तर है विकल्प ${l}, ${o}। `, hin: (l, o) => `Sahi answer hai option ${l}, ${o}. `, te: (l, o) => `సరైన సమాధానం ఆప్షన్ ${l}, ${o}. `, or: (l, o) => `ସଠିକ ଉତ୍ତର ହେଉଛି ବିକଳ୍ପ ${l}, ${o}। ` };
const OPT = { en: 'Option', hi: 'विकल्प', hin: 'Option', te: 'ఆప్షన్', or: 'ବିକଳ୍ପ' }, end = x => /[.?!।:]$/.test(x.trim()) ? x.trim() : x.trim() + '.';
// The person's own voice text may already say the options: then they are not said twice
const says = (t, q) => /option|विकल्प|ऑप्शन|ఆప్షన్|ବିକଳ୍ପ/i.test(t) || q.o.filter(x => x && t.toLowerCase().includes(x.toLowerCase())).length > 1;
const aiText = (q, p) => p === 'q' ? end(q.vq || q.q) + (S.aio && !(q.vq && says(q.vq, q)) ? ' ' + q.o.map((x, i) => x && `${OPT[S.ailang]} ${'ABCD'[i]}, ${end(x)}`).filter(Boolean).join(' ') : '') : q.ve || RIGHT[S.ailang]('ABCD'[q.a] || 'A', q.o[Math.max(0, q.a)]) + [q.ex, S.ait && q.trap && 'Exam trap. ' + q.trap, S.ait && q.trick && 'Remember. ' + q.trick].filter(Boolean).join(' ');
const b64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Blob([u]) };
let aiOn = false; // true once the kept link and password are in the boxes; before that the boxes are empty and must not be saved
const aiSave = () => { if (!aiOn) return; AI = { url: AI_URL || $('aiurl').value.trim() || AI.url, password: $('aipass').value }; $('aiurl').value = AI.url; put('ai', AI) }; $('aiurl').onchange = $('aipass').onchange = aiSave;
$('aitest').onclick = async () => { aiSave(); $('aimsg').textContent = 'Check chestunnanu…'; try { const r = await aiCall({ action: 'check' }); $('aimsg').textContent = `Connect ayindi. Ee nela ${r.used.toLocaleString('en-IN')} / ${r.limit.toLocaleString('en-IN')} characters vadaru.` } catch (e) { $('aimsg').textContent = e.message } };
async function aiRun(jobs) { if (talking) { talking = false; return } aiSave(); if (!jobs.length) return $('aimsg').textContent = 'Anni questions ki voice undi. Kotha AI voice kavali ante mundu Delete cheyandi.'; talking = true; halt(); $('aigo').textContent = 'Aapandi'; let n = 0, last;
  try { for (const [q, p] of jobs) { if (!talking) break; $('aimsg').textContent = `AI voice ${n + 1} / ${jobs.length}…`; last = await aiCall({ action: 'speak', lang: S.ailang, voice: S.aivoice, text: aiText(q, p) }); await keep(q.id + ':' + p, b64(last.audio), true); n++; recUI() } $('aimsg').textContent = `${n} AI voices ready.` + (last ? ` Ee nela ${last.used.toLocaleString('en-IN')} / ${last.limit.toLocaleString('en-IN')} characters.` : '') } catch (e) { $('aimsg').textContent = (n ? n + ' ready. ' : '') + e.message } talking = false; $('aigo').textContent = 'Khali vaatiki AI voice'; recUI(); aiUI(); refresh() }
$('aigo').onclick = () => aiRun(S.qs.flatMap(q => [['q', S.aiq], ['e', S.aie && more(q)]].filter(x => x[1] && !voice.has(q.id + ':' + x[0])).map(x => [q, x[0]])));
$('aione').onclick = () => { const q = S.qs[cur]; if (q && !talking) aiRun([[q, part]]) };
const aiOld = () => S.qs.flatMap(q => ['q', 'e'].filter(p => S.ai[q.id + ':' + p] && voice.has(q.id + ':' + p) && (p === 'q' || more(q))).map(p => [q, p]));
let sure = 0; $('aiall').onclick = () => { if (talking) return; const j = aiOld(), n = j.reduce((a, [q, p]) => a + aiText(q, p).length, 0); if (Date.now() - sure > 8000) { sure = Date.now(); $('aimsg').textContent = `${j.length} AI voices ${S.aivoice === 'male' ? 'Male' : 'Female'}, ${PICK.ailang.find(x => x[0] === S.ailang)[1]} ki marutayi. Sumaru ${n.toLocaleString('en-IN')} characters avutayi. Sare ante malli nokkandi.`; return } sure = 0; aiRun(j) };
const aiHint = () => { if (!talking && aiOld().length) $('aimsg').textContent = 'Ready ayina voices maaravu. Vaatini marchalante "AI voices anni marchu" nokkandi.' };
for (const k of ['aio', 'ait']) $(k).addEventListener('change', aiHint);
$('aicode').onclick = async () => { try { const t = await (await fetch('apps-script.txt')).text(); await navigator.clipboard.writeText(t); $('aimsg').textContent = 'Apps Script code copy ayindi.' } catch { $('aimsg').textContent = 'Code copy avvaledu. Malli nokkandi.' } };

// ---- YouTube title, description, tags
const clock = t => { t = Math.floor(t); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = String(t % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}` };
const caps = s => s.trim().toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase());
function chapters(g) { const tl = timeline(g), make = f => { const c = []; g.forEach((q, i) => { const n = f(q, i); if (!c.length || c[c.length - 1].n !== n) c.push({ n, t: tl[i].t0 }) }); return c }, fits = c => c.length >= 3 && c.every((x, i) => (c[i + 1]?.t ?? len(g)) - x.t >= 10); let c = g.every(q => q.topic) ? make(q => q.topic) : []; if (!fits(c)) { const k = g.length > 60 ? 10 : 5; c = make((_, i) => { const a = Math.floor(i / k) * k; return `Questions ${a + 1} - ${Math.min(g.length, a + k)}` }) } return fits(c) ? c : [] }
function yt(g, i, all) { const T = caps(S.title) || 'GK', pt = all > 1 ? ` Part ${i + 1}` : '', n = g.length; let title = `Top ${n} ${T} MCQ${pt} | SSC, Railway, PSC | Tricks ke Saath`; if (title.length > 100) title = `Top ${n} ${T} MCQ${pt} | SSC Railway PSC`; title = title.slice(0, 100);
  const cr = S.photos ? [...new Set(g.filter(q => pics.has(q.id) && q.pc).map(q => `${q.pc.t}: ${q.pc.a}, ${q.pc.l}, ${q.pc.u}`))] : [], ch = chapters(g), tag = T.replace(/[^\p{L}\p{M}\p{N}]/gu, '');
  const cut = (a, max) => { let o = ''; for (const x of a) { if ((o + x + '\n').length > max) break; o += x + '\n' } return o.trim() };
  const desc = [`${T} ke Top ${n} MCQ${pt}, explanation, exam trap aur memory trick ke saath. ${n} mein se kitne sahi hue? Comment mein apna score batayein!`, ch.map(c => clock(c.t) + ' ' + c.n).join('\n'), 'Free mocks and notes: https://iqforu.in\nInstagram: @iq_for_u_01', cr.length ? 'Photo credits (Wikimedia Commons):\n' + cut(cr, 3200) : '', `#${tag} #SSC #Railway #GKQuiz #IQFORU`].filter(Boolean).join('\n\n').replace(/[<>]/g, '');
  const l = T.toLowerCase(); return [title, desc, cut([`${l} mcq`, `${l} questions`, `${l} gk`, `${l} quiz`, `ssc ${l}`, `railway ${l}`, `psc ${l}`, ...new Set(g.map(q => (q.topic || '').toLowerCase()).filter(Boolean)), 'gk mcq', 'gk tricks', 'ssc cgl gk', 'railway gk', 'iq for u'], 460).split('\n').join(', ')] }
let ytk = ''; function ytUI() { const g = S.qs.length ? groups() : [], d = g.map((x, i) => yt(x, i, g.length)), k = JSON.stringify(d); if (k === ytk) return; ytk = k; $('yt').innerHTML = d.map((x, i) => (g.length > 1 ? `<h3>Video ${i + 1}</h3>` : '') + ['Title', 'Description', 'Tags'].map((n, j) => `<div class="cp"><label for="yt${i}-${j}">${n}</label><button type="button" data-c="yt${i}-${j}">Copy</button></div><textarea id="yt${i}-${j}" rows="${[2, 9, 3][j]}">${esc(x[j])}</textarea>`).join('')).join('') }
$('yt').onclick = $('souts').onclick = async e => { const b = e.target.closest('[data-c]'); if (!b) return; const t = $(b.dataset.c); try { await navigator.clipboard.writeText(t.value) } catch { t.select(); document.execCommand('copy') } b.textContent = 'Copied'; setTimeout(() => b.textContent = 'Copy', 1500) };

// ---- tabs and start
document.querySelector('nav').onclick = e => { const b = e.target.closest('[data-t]'); if (!b || recd) return; tab = b.dataset.t; tabs() };
function tabs() { document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === tab)); for (const t of 'qpdsv') $('t-' + t).hidden = t !== tab; still = 0; if (tab === 's') recUI(); if (tab === 'v') sum(); if (tab === 'p') phUI(); if (tab === 's') aiUI(); show(); scrollTo({ top: 0 }) }
(async () => {
  try { const im = new Image(); im.src = 'logo.png'; await im.decode(); logoDef = logoImg = im } catch {}
  const old = await get('state'); if (old?.qs) { S = { ...S, ...old }; if (!old.pdef && old.pshow === 'after') S.pshow = 'blur' } const oa = await get('ai'); if (oa) AI = { url: AI_URL || oa.url, password: oa.password || '' }; aiUI(); aiOn = true;
  fill(); picks(); list(); tabs(); await fonts(); show();
  const lg = await get('logo'); if (lg) await setLogo(lg).catch(() => {});
  const mu = await get('music'); if (mu) try { musicBuf = await new OfflineAudioContext(2, 1, RATE).decodeAudioData(await mu.arrayBuffer()) } catch {} if (S.music === 'file' && !musicBuf) { S.music = 'soft'; picks() }
  for (const q of S.qs) for (const p of 'qe') { const b = await get('v:' + q.id + ':' + p); if (b) try { const k = q.id + ':' + p; raws.set(k, await decodeRaw(b)); await cook(k) } catch {} }
  for (const q of S.qs) { const b = await get('p:' + q.id); if (b) try { pics.set(q.id, await createImageBitmap(b)) } catch {} } phUI(); aiUI();

  recUI(); show(); sum();
})();
}
