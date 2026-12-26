{
const $ = i => document.getElementById(i), FPS = 30, esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const uid = () => Math.random().toString(36).slice(2, 10);
const SAMPLE = [
  { q: 'Which Article is called the "Heart and Soul" of the Indian Constitution by Dr. B. R. Ambedkar?', o: ['Article 14', 'Article 21', 'Article 32', 'Article 370'], a: 2, ex: 'Article 32 lets you go directly to the Supreme Court if your Fundamental Rights are violated. The Court can issue five writs, such as Habeas Corpus and Mandamus.', trap: 'Article 226 also gives writ power, but to the High Courts.', trick: '32 teeth guard your mouth, Article 32 guards your rights.' },
  { q: 'What does Article 21 of the Indian Constitution guarantee?', o: ['Equality before law and equal protection of the laws', 'Protection of life and personal liberty', 'Freedom of speech, assembly, movement and profession', 'Right to move the Supreme Court for enforcing rights'], a: 1, ex: 'No person can be deprived of life or personal liberty except by procedure established by law.', trap: 'Article 21A is different. It gives free education for ages 6 to 14.', trick: 'At 21 you live life freely, so Article 21 is life and liberty.' }];
let S = { title: 'INDIAN POLITY', strip: 'Daily MCQ for SSC, Railway, Banking and PSC exams   |   Subscribe to IQ FOR U   |   Comment your score', theme: 'yellow', custom: '#7b2ff7', border: 'corners', deco: false, confetti: true, size: '16:9', res: '1080', per: '25', think: 10, explain: 12, sfx: true, music: 'soft', mname: '', mvol: 45, vvol: 100, sample: true, qs: SAMPLE.map(q => ({ id: uid(), ...q })) };
let cur = 0, tab = 'q', logoImg = null, logoDef = null, musicBuf = null, playing = null, making = false, stop = false, undo = null, part = 'q', recd = null, saver = null;
const voice = new Map(); // "id:q" or "id:e" -> AudioBuffer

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
function timeline(qs) { let t = 0; return qs.map(q => { const vq = voice.get(q.id + ':q'), ve = voice.get(q.id + ':e'); const intro = Math.max(1.4, vq ? .5 + vq.duration + .4 : 0); let rv = Math.max(more(q) ? S.explain : 3, ve ? 1.9 + ve.duration + 1.7 : 0); const d = Math.round((intro + S.think + rv) * FPS) / FPS; const T = { t0: t, intro, think: S.think, reveal: d - intro - S.think, q: d }; t += d; return T }) }
const scene = qs => ({ title: S.title.toUpperCase(), strip: S.strip.trim() || ' ', theme: S.theme, C: S.theme === 'custom' ? custom(S.custom) : null, border: S.border, deco: S.deco, confetti: S.confetti, logo: logoImg, total: qs.length, qs: qs.map((q, i) => ({ ...q, q: q.q || ' ', o: q.o.map(x => x || ' '), a: q.a < 0 ? 0 : q.a, n: i + 1 })), tl: timeline(qs) });
const dims = () => S.size === '9:16' ? [1080, 1920] : [1920, 1080];
const mixOf = (o, qs, k) => mix(o.tl[k], { sfx: S.sfx, music: S.music === 'soft' ? fx().music : S.music === 'file' ? musicBuf : null, mvol: S.mvol / 100 * (S.music === 'soft' ? 1 : .6), vvol: S.vvol / 100, vq: voice.get(qs[k].id + ':q'), ve: voice.get(qs[k].id + ':e'), more: more(qs[k]), ex: qs[k].ex, trap: qs[k].trap, trick: qs[k].trick, first: k === 0, last: k === qs.length - 1 });
function paint(cv, o, t) { const [W, H] = dims(), z = cv.width / W, c = cv.getContext('2d'); c.setTransform(z, 0, 0, z, 0, 0); draw(c, W, H, t, o) }
let still = 0;
function show() {
  const [W, H] = dims(), cv = $('cv'); if (cv.width !== W / 2 || cv.height !== H / 2) { cv.width = W / 2; cv.height = H / 2 }
  cur = Math.max(0, Math.min(S.qs.length - 1, cur)); $('pos').textContent = S.qs.length ? (cur + 1) + ' / ' + S.qs.length : '0'; $('prev').disabled = cur <= 0; $('next').disabled = cur >= S.qs.length - 1; $('play').disabled = !S.qs.length || making;
  if (playing || making) return; if (!S.qs.length) { const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); return }
  const o = scene(S.qs), T = o.tl[cur], end = tab !== 'q' && tab !== 's' || still; paint(cv, o, T.t0 + (end || (tab === 's' && part === 'e') ? T.intro + T.think + T.reveal - 2 : T.intro + Math.min(2, T.think / 2)));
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
const FIELDS = [['ex', 'Explanation (2-3 lines)', 3], ['trap', 'Exam trap (one line)', 2], ['trick', 'Remember trick (one line)', 2]];
const bad = q => !q.q ? 'Question ledu' : q.o.some(x => !x) ? 'Option ledu' : q.a < 0 ? 'Answer?' : '';
function status() { const n = S.qs.filter(bad).length; $('qh').textContent = S.qs.length + ' questions'; $('qs').textContent = S.sample && S.qs.length ? 'Ivi sample questions. Mee questions add chesthe ivi potayi.' : n ? n + ' questions lo answer leda option ledu. Open chesi fix cheyandi.' : S.qs.length ? 'Anni ready. Marchadaniki question nokkandi.' : 'Paina Excel, PDF leda paste tho start cheyandi.'; }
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
function take(r) {
  if (!r.length) return note('Questions dorakaledu. "1. Question", "A) option", "Answer: B" format lo undali. Excel ayithe Excel sample chudandi.');
  const old = S.qs, was = S.sample; r = r.map(q => ({ id: uid(), ...q, o: [0, 1, 2, 3].map(i => q.o[i] || '') })); S.qs = S.sample ? r : S.qs.concat(r); S.sample = false; cur = S.qs.length - r.length; list(); refresh(); recUI(); const n = r.filter(bad).length;
  note(r.length + ' questions add ayyayi.' + (n ? ' ' + n + ' questions check cheyali.' : ''), () => { S.qs = old; S.sample = was; list(); refresh() }); return true;
}
$('add').onclick = () => { halt(); if (!$('paste').value.trim()) return note('Mundu questions paste cheyandi.'); if (take(parseText($('paste').value))) $('paste').value = '' };
const script = src => new Promise((r, j) => { if (document.querySelector(`script[src="${src}"]`)) return r(); const s = document.createElement('script'); s.src = src; s.onload = r; s.onerror = () => { s.remove(); j(Error(src)) }; document.body.append(s) });
$('file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; halt(); note('File chaduvutunnanu…');
  try { const x = f.name.toLowerCase().split('.').pop(); let r;
    if (x === 'pdf') { await script('pdf.js'); const t = await pdfText(await f.arrayBuffer()); if (t.replace(/\s/g, '').length < 20) return note('Ee PDF lo text ledu, photo/scan PDF anukuntanu. Excel leda text paste vadandi.'); r = parseText(t); if (!r.length) { $('paste').value = t; return note('Text vachindi kani questions separate avvaledu. Paste box lo text sari chesi Add nokkandi.') } }
    else if (x === 'txt') r = parseText(await f.text()); else { await script('xlsx.js'); r = await parseExcel(await f.arrayBuffer()) } take(r) }
  catch (err) { console.error(err); note('Ee file open avvaledu. Password unda, leda file paadaindha chudandi.') } };
$('one').onclick = () => { halt(); if (S.sample) S.qs = []; S.sample = false; S.qs.push({ id: uid(), q: '', o: ['', '', '', ''], a: -1, ex: '', trap: '', trick: '' }); cur = S.qs.length - 1; list(); const d = $('list').lastElementChild; d.open = true; edit(d); d.querySelector('textarea').focus(); refresh() };
$('clear').onclick = () => { halt(); const old = S.qs; S.qs = []; list(); refresh(); note('Anni questions delete ayyayi.', () => { S.qs = old; list(); refresh() }) };
$('tpl').onclick = async () => { try { await script('xlsx.js'); const h = ['Question', 'A', 'B', 'C', 'D', 'Answer', 'Explanation', 'Exam Trap', 'Remember Trick'], ws = XLSX.utils.aoa_to_sheet([h, ...SAMPLE.map(q => [q.q, ...q.o, 'ABCD'[q.a], q.ex, q.trap, q.trick])]); ws['!cols'] = [50, 22, 22, 22, 22, 9, 60, 40, 40].map(wch => ({ wch })); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Questions'); note(await saveFile('Quiz questions sample.xlsx', new Blob([XLSX.write(wb, { type: 'array', bookType: 'xlsx' })]))) } catch (e) { console.error(e); note('Sample file save avvaledu. Malli try cheyandi.') } };

// ---- choices
const PICK = { size: [['16:9', '16:9 YouTube'], ['9:16', '9:16 Reels']], theme: [['yellow', 'Yellow', '#ffd60a'], ['blue', 'Blue', '#1557d6'], ['green', 'Green', '#0b7a43'], ['red', 'Red', '#d3222a'], ['custom', 'Sontha', '']], border: [['corners', 'Top corners'], ['clean', 'No border'], ['thin', 'Thin line'], ['yellow', 'Colour frame'], ['black', 'Black frame'], ['classic', 'Double line']], music: [['soft', 'Light music'], ['file', 'Mee music'], ['none', 'Music vaddu']], res: [['1080', '1080p HD'], ['720', '720p fast']], per: [['0', 'Anni okate'], ['10', '10'], ['25', '25'], ['50', '50']] };
function picks() { for (const k in PICK) $('p-' + k).innerHTML = PICK[k].map(([v, l, c]) => `<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${S[k] === v}">${c !== undefined ? `<i style="background:${c || S.custom}"></i>` : ''}${l}</button>`).join(''); $('p-part').innerHTML = [['q', 'Question'], ['e', 'Explanation']].map(([v, l]) => `<button type="button" data-k="part" data-v="${v}" aria-pressed="${part === v}">${l}</button>`).join(''); $('cusl').hidden = S.theme !== 'custom' }
document.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b || making) return; const { k, v } = b.dataset; halt(); if (k === 'part') { if (recd) return; part = v; picks(); recUI(); return show() } if (k === 'music' && v === 'file' && !musicBuf) return $('mfile').click(); S[k] = v; picks(); refresh() });
const UNIT = { think: ' sec', explain: ' sec', vvol: '%', mvol: '%' };
function fill() { for (const k of ['title', 'strip', 'custom', 'think', 'explain', 'vvol', 'mvol']) $(k).value = S[k]; for (const k in UNIT) $('o-' + k).textContent = S[k] + UNIT[k]; for (const k of ['confetti', 'deco', 'sfx']) $(k).checked = S[k]; $('mname').textContent = S.mname }
for (const k of ['title', 'strip', 'custom', 'think', 'explain', 'vvol', 'mvol']) $(k).oninput = e => { halt(); S[k] = UNIT[k] ? +e.target.value : e.target.value; if (UNIT[k]) $('o-' + k).textContent = S[k] + UNIT[k]; if (k === 'custom') picks(); refresh() };
for (const k of ['confetti', 'deco', 'sfx']) $(k).onchange = e => { halt(); S[k] = e.target.checked; refresh() };
async function setLogo(b) { const im = await createImageBitmap(b), n = Math.min(im.width, im.height), c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 512); x.drawImage(im, (im.width - n) / 2, (im.height - n) / 2, n, n, 0, 0, 512, 512); logoImg = c }
$('logo').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { await setLogo(f); put('logo', f); refresh() } catch { note('Ee photo open avvaledu. PNG leda JPG try cheyandi.') } }; $('logo0').onclick = () => { logoImg = logoDef; del('logo'); refresh() };
$('mfile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { musicBuf = await new OfflineAudioContext(2, 1, RATE).decodeAudioData(await f.arrayBuffer()); S.music = 'file'; S.mname = f.name; put('music', f); fill(); picks(); refresh() } catch { note('Ee music file open avvaledu. MP3 leda M4A try cheyandi.') } };

// ---- voice
const vkey = () => S.qs[cur] && S.qs[cur].id + ':' + part;
function recUI(m) { const q = S.qs[cur], has = q && voice.has(vkey()); $('rtext').textContent = !q ? 'Mundu questions add cheyandi.' : (cur + 1) + '. ' + (part === 'q' ? q.q : [q.ex, q.trap && 'Exam trap: ' + q.trap, q.trick && 'Remember trick: ' + q.trick].filter(Boolean).join(' ') || 'Explanation khali ga undi. Meeru sontha ga cheppochu.');
  $('rbtn').textContent = recd ? 'Stop' : has ? 'Malli record' : 'Record'; $('rbtn').classList.toggle('on', !!recd); $('rbtn').disabled = !q; $('rplay').disabled = $('rdel').disabled = !has || !!recd; $('rnext').disabled = !!recd || cur >= S.qs.length - 1; $('rmsg').textContent = m ?? (has ? 'Record undi: ' + voice.get(vkey()).duration.toFixed(1) + ' seconds' : ''); const n = p => S.qs.filter(x => voice.has(x.id + ':' + p)).length; $('rcount').textContent = `Record ayinavi: question ${n('q')} / ${S.qs.length}, explanation ${n('e')} / ${S.qs.length}` }
async function keep(k, blob) { voice.set(k, await decodeVoice(blob)); await put('v:' + k, blob) }
$('rbtn').onclick = async () => { if (recd) return recd.stop(); halt(); let s; $('rbtn').disabled = true;
  try { s = await navigator.mediaDevices.getUserMedia({ audio: true }) } catch (e) { console.warn(e); $('rbtn').disabled = false; return recUI(e.name === 'NotFoundError' ? 'Mic dorakaledu.' : 'Mic permission raledu. Chrome lo open chesi mic Allow cheyandi, leda phone recorder lo record chesi Voice files upload vadandi.') }
  const k = vkey(), parts = [], r = recd = new MediaRecorder(s); r.ondataavailable = e => parts.push(e.data); const t0 = Date.now(), iv = setInterval(() => $('rmsg').textContent = 'Record avutundi… ' + Math.round((Date.now() - t0) / 1000) + ' sec', 250);
  r.onstop = async () => { clearInterval(iv); s.getTracks().forEach(t => t.stop()); recd = null; try { await keep(k, new Blob(parts, { type: r.mimeType })); recUI() } catch (e) { recUI(e.message === 'silent' ? 'Voice vinapadaledu. Phone daggara pettukoni malli cheyandi.' : 'Record save avvaledu. Malli try cheyandi.') } refresh() }; r.start(); recUI('Record avutundi…') };
let vs; $('rplay').onclick = () => { halt(); try { vs?.stop() } catch {} const c = ac(); vs = c.createBufferSource(); vs.buffer = voice.get(vkey()); vs.connect(c.destination); vs.start() };
$('rdel').onclick = () => { const k = vkey(); voice.delete(k); del('v:' + k); recUI(); refresh() }; $('rnext').onclick = () => go(1);
$('vfiles').onchange = async e => { const fs = [...e.target.files]; e.target.value = ''; let ok = 0; const no = []; for (const f of fs) { const m = f.name.match(/^\D*?(\d{1,3})\s*[-_ ]*(e)?[^a-z0-9]*(?:\.|$)/i), q = m && S.qs[m[1] - 1]; if (!q) { no.push(f.name); continue } try { await keep(q.id + (m[2] ? ':e' : ':q'), f); ok++ } catch { no.push(f.name) } } recUI(); refresh(); note(ok + ' voice files add ayyayi.' + (no.length ? ' Match avvanivi: ' + no.slice(0, 4).join(', ') : '')) };

// ---- video
const groups = () => { const n = +S.per || S.qs.length || 1, g = []; for (let i = 0; i < S.qs.length; i += n) g.push(S.qs.slice(i, i + n)); return g };
const mins = s => s < 60 ? Math.round(s) + ' sec' : Math.floor(s / 60) + ' min ' + Math.round(s % 60) + ' sec';
const len = g => { const l = timeline(g), z = l[l.length - 1]; return z ? z.t0 + z.q : 0 };
const rate = () => S.res === '720' ? 1.3e6 : 2.4e6;
function sum() { const g = groups(), n = S.qs.filter(bad).length; $('sum').textContent = !S.qs.length ? 'Questions levu.' : g.length === 1 ? `${S.qs.length} questions, ${mins(len(g[0]))}, sumaru ${Math.round(len(g[0]) * (rate() + 128e3) / 8e6)} MB varaku` : `${S.qs.length} questions, ${g.length} videos: ` + g.map(x => mins(len(x))).join(', '); $('warn').textContent = n ? n + ' questions lo answer leda option ledu. Questions tab lo fix cheyandi.' : ''; $('make').disabled = making || !!n || !S.qs.length }
// Collects the file as pieces, so a long video does not need one big block of memory
function sink() { let seg = []; return { stream: new WritableStream({ write({ data, position: p }) { const e = p + data.length, b = new Blob([data]), n = []; for (const s of seg) { const z = s.p + s.b.size; if (z <= p || s.p >= e) n.push(s); else { if (s.p < p) n.push({ p: s.p, b: s.b.slice(0, p - s.p) }); if (z > e) n.push({ p: e, b: s.b.slice(e - s.p) }) } } n.push({ p, b }); seg = n } }), blob: () => new Blob(seg.sort((a, b) => a.p - b.p).map(s => s.b), { type: 'video/mp4' }) } }
async function encode(qs, step) {
  const M = Mediabunny, [W, H] = dims(), z = S.res === '720' ? 2 / 3 : 1, cv = document.createElement('canvas'); cv.width = W * z; cv.height = H * z;
  if (!('VideoEncoder' in window) || !await M.canEncodeVideo('avc', { width: cv.width, height: cv.height, bitrate: rate() })) throw Error('novideo');
  if (!await M.canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: RATE, bitrate: 128e3 })) { await script('aac-encoder.js'); MediabunnyAacEncoder.registerAacEncoder() }
  const o = scene(qs), out = sink(), output = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: false }), target: new M.StreamTarget(out.stream, { chunked: true, chunkSize: 4 << 20 }) });
  const v = new M.CanvasSource(cv, { codec: 'avc', bitrate: rate(), keyFrameInterval: 4 }), a = new M.AudioBufferSource({ codec: 'aac', bitrate: 128e3 }); output.addVideoTrack(v, { frameRate: FPS }); output.addAudioTrack(a); await output.start();
  try { let f = 0; const N = Math.round(len(qs) * FPS);
    for (let k = 0; k < qs.length; k++) { await a.add(await mixOf(o, qs, k)); const end = k < qs.length - 1 ? Math.round(o.tl[k + 1].t0 * FPS) : N; for (; f < end; f++) { if (stop) throw Error('stop'); paint(cv, o, f / FPS); await v.add(f / FPS, 1 / FPS); if (f % 10 === 0) { step(f / N, f / FPS); await new Promise(r => setTimeout(r)) } } }
    await output.finalize(); return out.blob() } catch (e) { try { await output.cancel() } catch {} throw e }
}
$('make').onclick = async () => {
  if (making) return; halt(); making = true; stop = false; const g = groups(), tot = g.reduce((s, x) => s + len(x), 0), t0 = performance.now(); let did = 0, lock; $('outs').querySelectorAll('video').forEach(v => URL.revokeObjectURL(v.src)); $('outs').textContent = ''; $('busy').hidden = false; $('fill').style.width = 0; $('pct').textContent = 'Start avutundi…'; sum(); show();
  try { lock = await navigator.wakeLock?.request('screen') } catch {}
  try { await fonts();
    for (let i = 0; i < g.length; i++) { const blob = await encode(g[i], (_, s) => { const p = (did + s) / tot, e = (performance.now() - t0) / 1000; $('fill').style.width = p * 100 + '%'; $('pct').textContent = (g.length > 1 ? `Video ${i + 1} / ${g.length}, ` : '') + Math.floor(p * 100) + '%' + (e > 4 && p > .01 ? ', inka ' + mins(e / p - e) : '') }); did += len(g[i]); result(blob, (S.title.trim() || 'Quiz').replace(/[^\p{L}\p{M}\p{N} _-]/gu, ' ').replace(/\s+/g, ' ').trim() + (g.length > 1 ? ' part ' + (i + 1) : '') + ' ' + S.size.replace(':', 'x') + '.mp4', len(g[i])) }
    note('Video ready. Save nokkandi.') }
  catch (e) { if (e.message !== 'stop') console.error(e); note(e.message === 'stop' ? 'Cancel ayindi.' : e.message === 'novideo' ? 'Ee browser video create cheyaledu. Latest Chrome lo open cheyandi, leda 720p try cheyandi.' : 'Video create avvaledu. 720p leda takkuva questions tho try cheyandi.') }
  making = false; $('busy').hidden = true; try { lock?.release() } catch {} sum(); show();
};
$('stop').onclick = () => stop = true;
function result(blob, name, s) { const d = document.createElement('div'); d.className = 'out'; d.innerHTML = '<video controls playsinline></video><p></p><button type="button" class="go" style="width:100%">Save video</button>'; d.children[0].src = URL.createObjectURL(blob); d.children[1].textContent = `${name}, ${mins(s)}, ${(blob.size / 1048576).toFixed(1)} MB`; d.children[2].onclick = async () => { d.children[1].textContent = await saveFile(name, blob) }; $('outs').append(d) }
const ready = (async () => { try { saver = window.claude?.use ? await window.claude.use('downloads') : null } catch {} })();
async function saveFile(filename, data) {
  if (window.claude?.use) { if (!saver) await ready; if (!saver) return 'Ikkada save avvadu. Ee page owner account tho Chrome lo open cheyandi, leda website version vadandi.';
    try { await saver.save({ filename, data }); return 'Save ayindi: ' + filename } catch (e) { return e?.code === 'declined' ? 'Save cancel ayindi. Malli nokkachu.' : e?.code === 'rate_limited' ? 'Konchem aagi malli nokkandi.' : e?.code === 'too_large' ? 'File pedda ga undi. 720p leda takkuva questions tho cheyandi.' : 'Ee app lo save avvatledu. Ee page ni Chrome lo open cheyandi.' } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); return 'Download start ayindi: ' + filename;
}

// ---- tabs and start
document.querySelector('nav').onclick = e => { const b = e.target.closest('[data-t]'); if (!b || recd) return; tab = b.dataset.t; tabs() };
function tabs() { document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === tab)); for (const t of 'qdsv') $('t-' + t).hidden = t !== tab; still = 0; if (tab === 's') recUI(); if (tab === 'v') sum(); show() }
(async () => {
  try { const im = new Image(); im.src = 'logo.png'; await im.decode(); logoDef = logoImg = im } catch {}
  const old = await get('state'); if (old?.qs) S = { ...S, ...old };
  fill(); picks(); list(); tabs(); await fonts(); show();
  const lg = await get('logo'); if (lg) await setLogo(lg).catch(() => {});
  const mu = await get('music'); if (mu) try { musicBuf = await new OfflineAudioContext(2, 1, RATE).decodeAudioData(await mu.arrayBuffer()) } catch {} if (S.music === 'file' && !musicBuf) { S.music = 'soft'; picks() }
  for (const q of S.qs) for (const p of 'qe') { const b = await get('v:' + q.id + ':' + p); if (b) try { voice.set(q.id + ':' + p, await decodeVoice(b)) } catch {} }
  recUI(); show(); sum();
})();
}
