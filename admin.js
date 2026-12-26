// =====================================================================
//  IQ FOR U – Admin Panel (loaded only when "Admin login" is opened)
//  Upload this file to GitHub next to index.html. Do not rename it.
// =====================================================================
import { GoogleAuthProvider, signInWithPopup, signOut }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, where, writeBatch, addDoc, orderBy, limit,
         serverTimestamp, Timestamp, getCountFromServer, onSnapshot, deleteField }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

let C, db, auth, $, $$, esc, ms, fmtDT, fmtD, r2, toast;
let EX = [];
let ROLE = 'owner', TEAMDOC = {};   // 'owner' (admin Gmail in Rules) or 'editor' (team member)
// ---- phone Back button: every admin screen gets its own history step
let POP = false, REPL = false, QE = null;
const VIEWS = {};
// ---- live listeners (auto-update screens). Stopped whenever the admin moves to another screen.
let UNSUB = [];
function stopLive() { UNSUB.forEach(f => { try { f(); } catch (e) {} }); UNSUB = []; }
function mark(name, args) {
  stopLive();
  if (POP) return;
  const st = { adm: name, args: args || [] };
  try { if (REPL || !(history.state && history.state.adm)) history.replaceState(st, '', '#/admin'); else history.pushState(st, '', '#/admin'); } catch (e) {}
  REPL = false;
}
const replace = f => { REPL = true; f(); };
window.addEventListener('popstate', e => {
  if (QE) { const q = QE; QE = null; q.close(); return; }   // Back button closes the question editor (changes are kept)
  if (!C || !e.state || !e.state.adm || !location.hash.startsWith('#/admin')) { stopLive(); return; }
  try { C.stopExam(); } catch (er) {}
  document.querySelectorAll('.ov').forEach(o => o.remove());
  let ok = false; try { ok = !!sessionStorage.getItem(SESS) && !!auth.currentUser; } catch (er) {}
  if (!ok) return gate();
  const f = VIEWS[e.state.adm]; if (!f) return;
  POP = true; try { f(...(e.state.args || [])); } finally { POP = false; }
});
const LOCK = 'iq_adm_lock', SESS = 'iq_adm_ok';

export function openAdmin(ctx) {
  C = ctx; db = ctx.db; auth = ctx.auth; $ = ctx.$; $$ = ctx.$$; esc = ctx.esc; ms = ctx.ms; fmtDT = ctx.fmtDT; fmtD = ctx.fmtD; r2 = ctx.r2; toast = ctx.toast;
  css(); gate();
}

// ------------------------------------------------------------------ look
function css() {
  if (document.getElementById('admcss')) return;
  const s = document.createElement('style'); s.id = 'admcss';
  s.textContent = `.aw{max-width:1000px;margin:auto;padding:12px 14px 60px}
  .ast{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
  .ast div{background:#fff;border:1px solid var(--line);border-radius:12px;padding:10px;text-align:center}
  .ast b{display:block;font-size:22px;font-weight:900} .ast small{font-size:11.5px;color:var(--mut);font-weight:600}
  .at{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:10px}
  @media(min-width:700px){.at{grid-template-columns:repeat(8,1fr)}}
  .acts{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:10px}
  @media(min-width:700px){.acts{grid-template-columns:repeat(4,1fr)}}
  .tbl{overflow-x:auto;background:#fff;border:1px solid var(--line);border-radius:12px}
  .tbl table{width:100%;border-collapse:collapse;font-size:13px}
  .tbl th{background:var(--ink);color:var(--y);text-align:left;padding:8px 7px;font-size:12px;white-space:nowrap}
  .tbl td{padding:7px;border-bottom:1px solid var(--line);vertical-align:top}
  .tbl .n{text-align:right}
  .g2{display:grid;grid-template-columns:1fr 1fr;gap:8px} .g3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}
  textarea.tsv{min-height:170px;font-family:ui-monospace,Consolas,monospace;font-size:12px;white-space:pre}
  .code{letter-spacing:12px;font-size:24px;text-align:center;font-weight:900}
  .bar2{height:10px;border-radius:5px;overflow:hidden;display:flex;background:#EEF0F3;margin-top:5px}
  .bar2 i{display:block;height:100%}
  .sw{display:flex;align-items:center;gap:10px;font-weight:700;margin-top:12px}
  .sw input{width:22px;height:22px}
  .ast.six{grid-template-columns:repeat(3,minmax(0,1fr))} .ast .up{color:var(--ok)} .ast button{font:inherit;color:inherit;cursor:pointer;background:#fff;border:1px solid var(--line);border-radius:12px;padding:10px;text-align:center;min-width:0} .ast button:active{background:var(--y2)} .ast small{overflow-wrap:anywhere}
  .at{grid-template-columns:repeat(3,1fr)} @media(min-width:700px){.at{grid-template-columns:repeat(6,1fr)}}
  .livepill{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:800;color:#15803D;background:var(--ok2);border-radius:20px;padding:2px 9px}
  .livepill i{width:7px;height:7px;border-radius:50%;background:#16A34A;animation:pl 1.3s infinite}
  .impb{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:6px 0 8px} @media(max-width:520px){.impb{grid-template-columns:1fr 1fr}}
  .qe{align-items:stretch!important;justify-content:stretch!important;background:var(--bg)!important;z-index:70!important;overflow:auto;display:block!important}
  .qe .hd{position:sticky;top:0;z-index:2;background:var(--ink);color:#fff;padding:9px 12px;display:flex;flex-wrap:wrap;gap:6px;align-items:center}
  .qe .hd b{color:var(--y)}
  .qe .bd{max-width:900px;margin:auto;padding:10px 12px 80px}
  .qc{background:#fff;border:1.5px solid var(--line);border-radius:13px;padding:10px;margin-bottom:10px}
  .qc.bad{border-color:var(--no);background:#FFF5F5}
  .qc .r1{display:flex;gap:6px;align-items:center;margin-bottom:6px}
  .qc .r1 b{font-size:14px;min-width:34px}
  .qc input,.qc textarea,.qc select{width:100%;border:1.5px solid var(--line);border-radius:9px;padding:7px 9px;font-size:14px;background:#fff;outline:0}
  .qc textarea{min-height:54px;resize:vertical;font-weight:600}
  .qc .op4{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px}
  .qc .op4 label{display:flex;gap:5px;align-items:center;font-weight:800;font-size:13px}
  .qc .op4 label.ok input{border-color:var(--ok);background:#F0FDF4}
  .qc .pr{font-size:12px;color:var(--no);font-weight:700;margin-top:5px}
  @media(max-width:520px){.qc .op4{grid-template-columns:1fr}}`;
  document.head.appendChild(s);
}
function top(title, back, right) {
  $('#top').classList.remove('hide'); $('#bn').classList.add('hide'); document.body.classList.remove('inexam'); document.body.classList.add('adm');
  $('#topin').innerHTML = `${back ? '<button class="back" id="ab" type="button" aria-label="Back">←</button>' : '<img src="logo-s.png" alt="">'}
    <div style="min-width:0"><div class="${back ? 'ttl' : 't1'}">${esc(title)}</div>${back ? '' : '<div class="t2">IQ FOR U · Admin</div>'}</div><div class="sp"></div>${right || ''}`;
  if (back) $('#ab').onclick = () => history.back();
}
function page(html) { $('#app').innerHTML = `<div class="aw fade">${html}</div>`; window.scrollTo(0, 0); }
const loading = t => page(`<div class="card center mut">${esc(t || 'Loading…')}</div>`);
const msg = (el, t, k) => { el.innerHTML = `<div class="msg ${k || 'err'}">${t}</div>`; };
const errText = e => { const c = (e && e.code) || ''; if (c.includes('permission-denied')) return 'Permission denied. Login with the admin Gmail (the one in Firestore Rules).'; return C.errText(e); };

// ------------------------------------------------------------------ gate: Google + 8-digit code
async function sha(code) {
  const u = auth.currentUser, b = new TextEncoder().encode('iqforu|' + u.uid + '|' + code);
  const h = await crypto.subtle.digest('SHA-256', b);
  return Array.from(new Uint8Array(h)).map(x => x.toString(16).padStart(2, '0')).join('');
}
function lockInfo() { try { return JSON.parse(localStorage.getItem(LOCK) || '{}'); } catch (e) { return {}; } }
function setLock(v) { try { localStorage.setItem(LOCK, JSON.stringify(v)); } catch (e) {} }

function loginShell(inner) {
  $('#top').classList.add('hide'); $('#bn').classList.add('hide');
  $('#app').innerHTML = `<div class="auth fade"><img class="lg" src="logo.png" alt="" style="width:84px;height:84px"><h1 style="font-size:21px">Admin Login</h1><div class="tg">Only for IQ FOR U team</div>
    <div class="box">${inner}</div><a href="#/home" style="color:#fff;font-weight:700;margin-top:16px;font-size:13px">← Back to student app</a></div>`;
}
async function gate() {
  const u = auth.currentUser;
  const isGoogle = u && (u.providerData || []).some(p => p.providerId === 'google.com');
  let adminDoc = null, allowed = false;
  if (u && isGoogle) {
    loginShell('<div class="center mut">Checking…</div>');
    try { const s = await getDoc(doc(db, 'settings', 'admin')); allowed = true; adminDoc = s.exists() ? s.data() : null; ROLE = 'owner'; }
    catch (e) {
      allowed = false;
      try { const t = await getDoc(doc(db, 'team', (u.email || '').toLowerCase())); if (t.exists()) { allowed = true; ROLE = 'editor'; TEAMDOC = t.data(); adminDoc = t.data().hash ? { hash: t.data().hash } : null; } } catch (e2) {}
    }
  }
  if (!allowed) {
    loginShell(`<div class="tiny mut" style="font-weight:800">STEP 1 · ADMIN GMAIL</div>
      <button class="gbtn" id="g" type="button" style="margin-top:6px"><b>G</b> Continue with Google</button>
      ${u ? `<div class="msg err">${esc(u.email || 'This account')} is ${isGoogle ? 'not an admin / team Gmail' : 'a student login'}. Tap the button above and choose the <b>admin Gmail</b>.</div>` : ''}
      <div class="tiny mut" style="font-weight:800;margin-top:14px">STEP 2 · 8-DIGIT SECURITY CODE</div><div class="tiny mut">Comes after Step 1.</div><div id="gm"></div>`);
    $('#g').onclick = async () => {
      try { if (u) await signOut(auth); await signInWithPopup(auth, new GoogleAuthProvider()); }
      catch (e) { msg($('#gm'), esc(C.errText(e))); }
    };
    return;
  }
  // session already unlocked?
  try { if (adminDoc && sessionStorage.getItem(SESS) === adminDoc.hash.slice(0, 16) + u.uid) return dash(); } catch (e) {}
  if (!adminDoc) {   // first time: set the code
    loginShell(`<div class="msg ok" style="margin:0 0 10px">✓ ${esc(u.email)}</div>
      <div style="font-weight:900;font-size:17px">Set your 8-digit security code</div><div class="small mut">First time only. Do not share it with anyone. Do not use your birth date or mobile number.</div>
      <label class="l" for="c1">New code</label><input class="inp code" id="c1" type="password" inputmode="numeric" maxlength="8" autocomplete="new-password">
      <label class="l" for="c2">Re-enter code</label><input class="inp code" id="c2" type="password" inputmode="numeric" maxlength="8" autocomplete="new-password">
      <button class="btn dk block" id="cs" type="button" style="margin-top:14px">💾 Save code &amp; open panel</button><div id="cm"></div>`);
    ['#c1', '#c2'].forEach(s => $(s).oninput = e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 8); });
    $('#cs').onclick = async () => {
      const a = $('#c1').value, b = $('#c2').value;
      if (!/^\d{8}$/.test(a)) return msg($('#cm'), 'Code must be exactly 8 digits.');
      if (/^(\d)\1{7}$/.test(a) || a === '12345678' || a === '87654321') return msg($('#cm'), 'Too easy to guess. Choose another code.');
      if (a !== b) return msg($('#cm'), 'Both codes must match.');
      try { const h = await sha(a);
        if (ROLE === 'owner') await setDoc(doc(db, 'settings', 'admin'), { hash: h, setAt: serverTimestamp() });
        else await updateDoc(doc(db, 'team', (u.email || '').toLowerCase()), { hash: h, setAt: serverTimestamp() });
        sessionStorage.setItem(SESS, h.slice(0, 16) + u.uid); toast('Security code saved ✓', 'ok'); dash(); }
      catch (e) { msg($('#cm'), esc(errText(e))); }
    };
    return;
  }
  loginShell(`<div class="tiny mut" style="font-weight:800">STEP 1 · ADMIN GMAIL</div><div class="msg ok" style="margin:6px 0 0">✓ ${esc(u.email)}</div>
    <div class="tiny mut" style="font-weight:800;margin-top:14px">STEP 2 · 8-DIGIT SECURITY CODE</div>
    <input class="inp code" id="cc" type="password" inputmode="numeric" maxlength="8" autocomplete="off" style="margin-top:6px" placeholder="••••••••">
    <button class="btn dk block" id="co" type="button" style="margin-top:12px">🔓 Open Admin Panel</button><div id="cm"></div>
    <div class="tiny mut center" style="margin-top:8px">3 wrong codes → wait 15 minutes · <button class="link tiny" id="cx" type="button">Use another Gmail</button></div>`);
  $('#cc').oninput = e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 8); };
  $('#cx').onclick = async () => { await signOut(auth); gate(); };
  const tryCode = async () => {
    const L = lockInfo();
    if (L.until && Date.now() < L.until) return msg($('#cm'), `Too many wrong codes. Try again after ${Math.ceil((L.until - Date.now()) / 60000)} min.`);
    const v = $('#cc').value; if (v.length !== 8) return msg($('#cm'), 'Enter all 8 digits.');
    const h = await sha(v);
    if (h === adminDoc.hash) { setLock({}); try { sessionStorage.setItem(SESS, h.slice(0, 16) + u.uid); } catch (e) {} dash(); }
    else { const n = (L.n || 0) + 1; setLock(n >= 3 ? { n: 0, until: Date.now() + 15 * 60000 } : { n }); $('#cc').value = ''; msg($('#cm'), n >= 3 ? 'Wrong code 3 times. Locked for 15 minutes.' : `Wrong code. ${3 - n} tries left.`); }
  };
  $('#co').onclick = tryCode; $('#cc').onkeydown = e => { if (e.key === 'Enter') tryCode(); };
}
async function logout() { try { sessionStorage.removeItem(SESS); } catch (e) {} await signOut(auth); C.go('home'); }

// ------------------------------------------------------------------ dashboard
async function loadEx() {
  const s = await getDocs(collection(db, 'exams'));
  EX = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => ms(b.startAt) - ms(a.startAt));
}
const resOpen = x => !x.resultsHold && (x.resultsOut || (x.resultAt && Date.now() >= ms(x.resultAt)));
function stChip(x) {
  const t = Date.now();
  if (!x.published) return '<span class="chip">DRAFT (hidden)</span>';
  if (t < ms(x.startAt)) return '<span class="chip">UPCOMING</span>';
  if (t <= ms(x.endAt)) return '<span class="chip c-live"><span class="dot"></span>LIVE</span>';
  if (resOpen(x)) return x.calcAt ? '<span class="chip c-done">RESULT OUT</span>' : '<span class="chip c-live">RESULT TIME – NOT CALCULATED</span>';
  return x.calcAt ? '<span class="chip c-paid">CALCULATED · opens at result time</span>' : '<span class="chip c-paid">CLOSED – calculate result</span>';
}
const needsPass = x => x.access === 'pass' || (x.access !== 'free' && (x.price || 0) > 0);
const accChip = x => needsPass(x) ? '<span class="chip c-pass">🎟 PASS</span>' : '<span class="chip c-free">FREE</span>';
const dayStart = d => { const t = new Date(d || Date.now()); t.setHours(0, 0, 0, 0); return t; };
const fmtJ = t => t ? new Date(ms(t)).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true }) : '—';
async function edDash() {
  top('Team Panel', null, '<button class="btn gh sm" id="sv" type="button" style="box-shadow:none">Student view</button><button class="btn gh sm" id="lo" type="button" style="box-shadow:none">Logout</button>');
  $('#sv').onclick = () => C.go('home'); $('#lo').onclick = logout;
  loading('Loading mocks…');
  try { await loadEx(); } catch (e) { page(`<div class="msg err">${esc(errText(e))}</div>`); return; }
  page(`<div class="card small">👋 <b>${esc(auth.currentUser.email)}</b> · ✏️ Editor<br>${pubOK() ? 'You can add, edit and <b>🚀 publish</b> mocks (the owner gave you publish rights).' : 'You can add &amp; edit <b>draft</b> mocks. The owner checks and publishes them.'}</div>
    <div class="at" style="grid-template-columns:repeat(4,1fr)"><button class="tl" type="button" data-a="new"><span>＋</span>New Live Mock</button><button class="tl" type="button" data-a="practice"><span>📚</span>Practice Library</button><button class="tl" type="button" data-a="drafts"><span>📝</span>Drafts</button><button class="tl" type="button" data-a="rep"><span>🔁</span>Repeated</button></div>
    <a class="tl" href="quiz-video/" target="_blank" rel="noopener" style="display:block;margin-top:8px;color:inherit"><span>🎬</span>Quiz Video Maker</a>
    ${TEAMDOC.canNotes ? `<div class="at" style="grid-template-columns:repeat(2,1fr);margin-top:8px"><button class="tl" type="button" data-a="fnotes"><span>📗</span>Free Notes</button><button class="tl" type="button" data-a="pdft"><span>🗜</span>PDF Compressor</button></div>` : ''}
    ${TEAMDOC.canPublish ? '<div class="card small">✅ The owner allowed you to <b>publish results</b>. The server calculates them – students\' mobile / Gmail stay hidden from you.</div>' : ''}
    <div class="sec">Live mocks (${EX.length})</div>
    ${EX.map(x => `<div class="xc"><div style="display:flex;gap:5px;flex-wrap:wrap">${x.published ? '<span class="chip c-free">Published</span>' : '<span class="chip c-paid">Draft</span>'}<span class="chip c-cat">${esc(x.category || 'Other')}</span>${x.resultsOut ? '<span class="chip c-free">RESULT OUT</span>' : ''}</div>
      <h3>${esc(x.title)}</h3><div class="meta"><span>${x.count} Q · ${x.duration} min</span><span>📅 Result: ${x.resultAt ? esc(fmtDT(x.resultAt)) : 'not set'}</span>${x.createdBy ? `<span>✏️ ${esc(x.createdBy)}</span>` : ''}</div>
      ${x.published && TEAMDOC.canPublish ? `<div class="acts"><button class="btn sm" type="button" data-cr="${esc(x.id)}" ${Date.now() < ms(x.endAt) ? 'disabled title="Mock is still open"' : ''}>🧮 Calculate &amp; Publish now</button>
        <button class="btn ${x.autoCalc ? 'dk' : 'gh'} sm" type="button" data-ac="${esc(x.id)}">⏰ Publish on time: ${x.autoCalc ? 'ON' : 'OFF'}</button></div>
        ${x.calcReq && !x.calcReq.done ? '<div class="tiny" style="color:var(--or);font-weight:700;margin-top:6px">⏳ Requested – the server publishes within ~5 minutes.</div>' : ''}` : ''}
      <div class="acts">${x.published && !pubOK() ? '<span class="tiny mut">Published – only the owner can change it</span>' : `<button class="btn gh sm" type="button" data-edit="${esc(x.id)}">✏️ ${x.published ? 'Edit' : 'Edit draft'}</button>`}</div></div>`).join('') || '<div class="card mut">No mocks yet.</div>'}`);
  $$('[data-a]').forEach(b => b.onclick = () => ({ new: () => editMock(null), practice: () => practiceAdmin(), drafts: draftsView, rep: () => repView(), fnotes: teamNotes, pdft: pdfTool })[b.dataset.a]());
  $$('[data-edit]').forEach(b => b.onclick = () => editMock(b.dataset.edit));
  $$('[data-cr]').forEach(b => b.onclick = async () => { const x = EX.find(e => e.id === b.dataset.cr);
    if (!await C.confirmBox(`<h3 style="margin:0 0 6px">Publish result of ${esc(x.title)}?</h3><p class="small">The server calculates ranks and opens the result for students within ~5 minutes, with a notification.</p>`, 'Publish')) return;
    try { await updateDoc(doc(db, 'exams', x.id), { calcReq: { publish: true, by: auth.currentUser.email, at: Timestamp.now(), done: false } }); toast('✓ Requested – result in ~5 minutes', 'ok'); edDash(); } catch (e) { toast(errText(e), 'err'); } });
  $$('[data-ac]').forEach(b => b.onclick = async () => { const x = EX.find(e => e.id === b.dataset.ac);
    try { await updateDoc(doc(db, 'exams', x.id), { autoCalc: !x.autoCalc }); toast(!x.autoCalc ? '⏰ ON – result publishes automatically at the result time' : 'Auto publish OFF', 'ok'); edDash(); } catch (e) { toast(errText(e), 'err'); } });
}
async function dash() {
  mark('dash');
  if (ROLE !== 'owner') return edDash();
  top('Admin Panel', null, '<button class="btn gh sm" id="sv" type="button" style="box-shadow:none">Student view</button><button class="btn gh sm" id="lo" type="button" style="box-shadow:none">Logout</button>');
  $('#sv').onclick = () => C.go('home'); $('#lo').onclick = logout;
  loading('Loading mocks…');
  try { await loadEx(); } catch (e) { page(`<div class="msg err">${esc(errText(e))}</div>`); return; }
  const live = EX.filter(x => x.published && Date.now() >= ms(x.startAt) && Date.now() <= ms(x.endAt));
  const latest = live[0] || EX.find(x => Date.now() >= ms(x.startAt));
  const box = (id, l) => `<button type="button" id="${id}"><b>…</b><small>${l}</small></button>`;
  page(`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><b class="small">📈 Registrations</b><span class="livepill"><i></i>auto-updates every minute</span></div>
    <div class="ast six">${box('k1', 'Registered')}${box('k2', '🎟 Pass students')}${box('k3', 'Last 7 days')}</div>
    <div class="ast six" style="margin-top:8px">${box('k6', '⏳ Pass ends in 3 days')}${box('k7', '📚 Practice today')}${box('k4', 'Latest mock')}</div>
    ${latest ? `<div class="tiny mut" style="margin-top:4px">Latest mock: <b>${esc(latest.title)}</b>${live.length ? ` · <b style="color:var(--no)">${live.length} live now</b>` : ''} · <button class="link tiny" id="la" type="button">👥 Live attempts ›</button></div>` : ''}
    <div class="tiny mut" style="margin-top:2px">Tap a box to see the students.</div>
    <div class="at">
      <button class="tl" type="button" data-a="new"><span>＋</span>New Mock</button>
      <button class="tl" type="button" data-a="practice"><span>🗂</span>Practice<em id="pdc" class="hide">0</em></button>
      <button class="tl" type="button" data-a="students"><span>👥</span>Students</button>
      <button class="tl" type="button" data-a="passes"><span>🎟</span>Passes</button>
      <button class="tl" type="button" data-a="feedback"><span>💬</span>Feedback</button>
      <button class="tl" type="button" data-a="rtab"><span>📊</span>Results</button>
      <button class="tl" type="button" data-a="drafts"><span>📝</span>Drafts<em id="ddc" class="hide">0</em></button>
      <button class="tl" type="button" data-a="notes"><span>📚</span>Notes<em id="nac" class="hide">0</em></button>
      <button class="tl" type="button" data-a="rep"><span>🔁</span>Repeated</button>
      <button class="tl" type="button" data-a="reports"><span>🚩</span>Reports</button>
      <button class="tl" type="button" data-a="notify"><span>🔔</span>Notify</button>
      <button class="tl" type="button" data-a="notice"><span>📢</span>Notice · Strip</button>
      <button class="tl" type="button" data-a="reviews"><span>⭐</span>Reviews</button>
      <button class="tl" type="button" data-a="backup"><span>💾</span>Backup</button>
      <button class="tl" type="button" data-a="payments"><span>💳</span>Payments<em id="pyc" class="hide">0</em></button>
      <button class="tl" type="button" data-a="team"><span>🧑‍🤝‍🧑</span>Team</button>
      <button class="tl" type="button" data-a="settings"><span>⚙️</span>Settings</button>
      <a class="tl" href="quiz-video/" target="_blank" rel="noopener" style="color:inherit"><span>🎬</span>Quiz Video</a>
    </div>
    ${EX.some(x => !x.published && x.createdBy) ? `<div class="msg info">📝 <b>${EX.filter(x => !x.published && x.createdBy).length}</b> live mock draft(s) from your team are waiting – check below and publish.</div>` : ''}
    <div class="sec">My mocks (${EX.length})</div>
    ${EX.map(x => `<div class="xc"><div style="display:flex;gap:5px;flex-wrap:wrap">${stChip(x)}<span class="chip c-cat">${esc(x.category || 'Other')}</span>${accChip(x)}</div>
      <h3>${esc(x.title)}</h3><div class="meta"><span>🗓 ${esc(fmtDT(x.startAt))} → ${esc(fmtDT(x.endAt))}</span><span>${x.count} Q · ${x.duration} min · −${x.neg}</span><span>📅 Result: ${x.resultAt ? esc(fmtDT(x.resultAt)) : 'not set'}</span></div>
      <div class="acts"><button class="btn sm" type="button" data-res="${esc(x.id)}">🧮 Calculate &amp; Publish</button><button class="btn gh sm" type="button" data-res="${esc(x.id)}">🏆 Merit list · CSV</button>
        <button class="btn gh sm" type="button" data-edit="${esc(x.id)}">✏️ Edit</button><button class="btn gh sm" type="button" data-tools="${esc(x.id)}">🧰 Tools · Attempts</button></div></div>`).join('') || '<div class="card mut">No mocks yet. Tap <b>＋ New Mock</b>.</div>'}`);
  getCountFromServer(query(collection(db, 'pexams'), where('published', '==', false))).then(c => { const n = c.data().count, el = $('#pdc'); if (el && n) { el.textContent = n + ' draft'; el.classList.remove('hide'); } }).catch(() => {});
  $$('[data-a]').forEach(b => b.onclick = () => ({ new: () => editMock(null), practice: () => practiceAdmin(), team: teamView, students, passes: passesView, feedback: () => pick('feedback'), analysis: () => pick('analysis'),
    reports: () => pick('reports'), notice, reviews: reviewsView, backup: backupView, notify: notifyView, payments, settings, rtab: () => resultsTab(), drafts: draftsView, notes: notesAdmin, rep: () => repView() })[b.dataset.a]());
  payReview().then(L => { const el = $('#pyc'); if (el && L.length) { el.textContent = '⚠️ ' + L.length; el.classList.remove('hide'); } }).catch(() => {});
  getCountFromServer(query(collection(db, 'notes'), where('pend', '==', true))).then(c => { const n = c.data().count, el = $('#nac'); if (el && n) { el.textContent = n; el.classList.remove('hide'); } }).catch(() => {});
  Promise.all([getCountFromServer(query(collection(db, 'pexams'), where('published', '==', false))).catch(() => null)]).then(([c]) => { const n = (c ? c.data().count : 0) + EX.filter(x => !x.published).length, el = $('#ddc'); if (el && n) { el.textContent = n; el.classList.remove('hide'); } });
  $$('[data-res]').forEach(b => b.onclick = () => resultsPage(b.dataset.res));
  $$('[data-edit]').forEach(b => b.onclick = () => editMock(b.dataset.edit));
  $$('[data-tools]').forEach(b => b.onclick = () => tools(b.dataset.tools));
  if ($('#la')) $('#la').onclick = () => attempts(latest.id);
  const set = (id, v, l) => { const el = $('#' + id); if (el) el.innerHTML = `<b>${v}</b><small>${l}</small>`; };
  const refresh = async () => {
    if (!$('#k1')) return;
    try {
      const users = collection(db, 'users'), wk = dayStart(); wk.setDate(wk.getDate() - 6);
      const [u, ps, w, a, s, stt] = await Promise.all([getCountFromServer(users),
        getDocs(collection(db, 'passes')),
        getCountFromServer(query(users, where('createdAt', '>=', Timestamp.fromDate(wk)))),
        latest ? getCountFromServer(collection(db, 'attempts', latest.id, 'u')) : null,
        latest ? getCountFromServer(query(collection(db, 'attempts', latest.id, 'u'), where('submitted', '==', true))) : null,
        getDoc(doc(db, 'settings', 'stats')).catch(() => null)]);
      const N = u.data().count, A = a ? a.data().count : 0, S = s ? s.data().count : 0, PS = ps.docs.map(d => d.data());
      const soon = PS.filter(p => passOn(p) && p.until != null && ms(p.until) - Date.now() < 3 * 86400000).length;
      const today = new Date().toLocaleDateString('en-CA'), sd = stt && stt.exists() ? stt.data() : {};
      set('k1', N.toLocaleString('en-IN'), 'Registered');
      set('k2', PS.filter(passOn).length, '🎟 Pass students');
      set('k3', '<span class="up">+' + w.data().count + '</span>', 'Last 7 days');
      set('k6', soon ? `<span style="color:var(--or)">${soon}</span>` : '0', '⏳ Pass ends in 3 days');
      set('k7', sd.pday === today ? sd.pcount || 0 : 0, '📚 Practice today');
      set('k4', latest ? `${A}${N ? ` <span class="tiny mut">· ${Math.round(A / N * 100)}%</span>` : ''}` : '–', latest ? `wrote · ${S} submitted` : 'Latest mock');
      // keep the Home badge count fresh (written only when it changes)
      const p = C.getPub() || {};
      if (p.regCount !== N) { try { await savePub({ regCount: N }); } catch (e) {} }
    } catch (e) {}
  };
  refresh();
  $('#k1').onclick = () => allStudents(); $('#k2').onclick = () => passesView('on'); $('#k3').onclick = () => allStudents('week');
  $('#k6').onclick = () => passesView('soon'); $('#k7').onclick = () => practiceAdmin(); $('#k4').onclick = () => latest ? attempts(latest.id) : toast('No mock yet', 'info');
  const iv = setInterval(() => { if (!$('#k1')) return stopLive(); refresh(); }, 60000);
  UNSUB.push(() => clearInterval(iv));
}
function pick(kind) {
  mark('pick', [kind]);
  const title = { feedback: 'Feedback', analysis: 'Question analysis', reports: 'Reported questions' }[kind];
  const fn = { feedback: feedbackView, analysis: analysisView, reports: reportsView }[kind];
  top(title, dash);
  page(`<div class="small mut" style="margin-bottom:8px">Choose a mock:</div>${EX.map(x => `<button class="xc" type="button" data-p="${esc(x.id)}" style="width:100%;text-align:left">${stChip(x)}<h3>${esc(x.title)}</h3><div class="meta">${esc(fmtD(x.startAt))} · ${x.count} Q</div></button>`).join('') || '<div class="card mut">No mocks yet.</div>'}`);
  $$('[data-p]').forEach(b => b.onclick = () => fn(b.dataset.p));
}

// ------------------------------------------------------------------ Excel paste parser
function parseTSV(text) {
  const rows = []; let row = [], f = '', q = false;
  text = text.replace(/\r\n?/g, '\n');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"' && f === '') q = true;
    else if (c === '\t') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f !== '' || row.length) { row.push(f); rows.push(row); }
  return rows.filter(r => r.some(x => String(x).trim() !== ''));
}
function toQuestions(text) {
  const rows = parseTSV(text), out = [], errs = [];
  rows.forEach((r, i) => {
    const c = r.map(x => String(x).trim());
    if (i === 0 && /section/i.test(c[0]) && c.some(v => /answer/i.test(v))) return;
    if (c.length < 8) { errs.push(`Row ${i + 1}: needs 8 columns (Section, Topic, Question, A, B, C, D, Answer) – found ${c.length}`); return; }
    let ans = c[7].toUpperCase().replace(/[^A-D1-4]/g, '');
    if (/^[1-4]$/.test(ans)) ans = 'ABCD'[+ans - 1];
    if (!/^[A-D]$/.test(ans)) { errs.push(`Row ${i + 1}: Answer must be A, B, C or D – found "${c[7]}"`); return; }
    if (!c[2]) { errs.push(`Row ${i + 1}: Question is empty`); return; }
    if (c.slice(3, 7).some(o => o === '')) { errs.push(`Row ${i + 1}: an option is empty`); return; }
    out.push({ sec: c[0] || 'General', topic: c[1], q: c[2], o: c.slice(3, 7), ans, exp: (c[8] || '').slice(0, 600) });
  });
  return { qs: out, errs };
}
function toTSV(qs, key, exp) {
  const cell = v => { v = String(v ?? ''); return /[\t\n"]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  const E = exp && Object.values(exp).some(Boolean);
  return ['Section\tTopic\tQuestion\tA\tB\tC\tD\tAnswer' + (E ? '\tExplanation' : '')].concat(qs.map(q => [q.sec, q.topic, q.q, ...q.o, key[q.id] || ''].concat(E ? [exp[q.id] || ''] : []).map(cell).join('\t'))).join('\n');
}
const toLocal = t => { const d = new Date(ms(t)); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };

// ------------------------------------------------------------------ create / edit mock
async function editMock(id, copy) {
  mark('edit', [id, copy || null]);
  const x = id ? EX.find(e => e.id === id) : (copy || null);
  top(id ? 'Edit Mock' : 'New Mock', id && ROLE === 'owner' ? () => tools(id) : dash);
  if (id && !pubOK() && x && x.published) { toast('Only the owner (or a team member with 🚀 Publish rights) can edit a published mock.', 'info'); return dash(); }
  loading();
  let tsv = '';
  const srcId = id || (copy && copy.srcId);
  if (srcId) {
    try { const [p, k] = await Promise.all([getDoc(doc(db, 'exams', srcId, 'paper', 'main')), getDoc(doc(db, 'keys', srcId))]); tsv = toTSV(p.exists() ? p.data().questions : [], k.exists() ? k.data().ans : {}); }
    catch (e) { toast(errText(e), 'err'); }
  }
  const d = new Date(); d.setDate(d.getDate() + ((7 - d.getDay()) % 7 || 7)); d.setHours(10, 0, 0, 0);
  const e2 = new Date(d); e2.setHours(22, 0, 0, 0); const r0 = new Date(d); r0.setDate(r0.getDate() + 1); r0.setHours(18, 0, 0, 0);
  const sA = x ? x.startAt : d, eA = x ? x.endAt : e2, rA = x && x.resultAt ? x.resultAt : (x ? new Date(ms(x.endAt) + 20 * 3600000) : r0);
  const cancelled = (x && !copy && x.cancelled) || [];
  page(`<div class="card">
    <label class="l" for="ti">Title</label><input class="inp" id="ti" maxlength="90" value="${esc(x ? x.title : 'IQ FOR U Mock – ')}">
    <label class="l" for="de">Short description (optional)</label><input class="inp" id="de" maxlength="160" value="${esc(x ? x.desc || '' : '')}" placeholder="Maths · Reasoning · Computer · previous papers">
    <label class="l" for="ca">Exam category</label><select class="inp" id="ca">${(x && x.category && !C.CATS.includes(x.category) ? [x.category] : []).concat(C.CATS).map(c => `<option ${(x ? x.category || 'Other' : C.CATS[0]) === c ? 'selected' : ''}>${c}</option>`).join('')}</select>
    <div class="g2"><div><label class="l" for="sa">Opens</label><input class="inp" id="sa" type="datetime-local" value="${toLocal(sA)}"></div><div><label class="l" for="ea">Closes</label><input class="inp" id="ea" type="datetime-local" value="${toLocal(eA)}"></div></div>
    <div class="g3"><div><label class="l" for="du">Minutes</label><input class="inp" id="du" type="number" min="5" max="300" value="${x ? x.duration : 60}"></div><div><label class="l" for="mk">+ Mark</label><input class="inp" id="mk" type="number" step="0.25" min="0.25" value="${x ? x.mark : 1}"></div><div><label class="l" for="ng">− Neg</label><input class="inp" id="ng" type="number" step="0.05" min="0" value="${x ? x.neg : 0.25}"></div></div>
    <label class="l" for="ra">Result date &amp; time</label><input class="inp" id="ra" type="datetime-local" value="${toLocal(rA)}" style="background:var(--y2)">
    <label class="sw"><input type="checkbox" id="aco" ${!x || x.autoCalc ? 'checked' : ''}> ⏰ Calculate &amp; publish the result <b>automatically</b> at this time</label>
    <div class="tiny mut">The server (Apps Script) does it within ~5 minutes after the result time and sends the “Result out” notification. You can still calculate yourself any time.</div>
    <div><label class="l" for="ac">Who can write this mock?</label><select class="inp" id="ac" style="font-weight:700"><option value="free" ${x && needsPass(x) ? '' : 'selected'}>🆓 Free for all</option><option value="pass" ${x && needsPass(x) ? 'selected' : ''}>🎟 Monthly Pass required</option></select></div>
    <div class="g2"><div><label class="l" for="qset">Question paper sets</label><select class="inp" id="qset"><option value="1">Only 1 set (same order for all)</option><option value="2" ${x && x.sets === 2 ? 'selected' : ''}>2 sets – A, B</option><option value="4" ${x && x.sets === 4 ? 'selected' : ''}>4 sets – A, B, C, D</option></select></div>
      <div><label class="l">&nbsp;</label><label class="sw" style="margin-top:0"><input type="checkbox" id="qso" ${x && x.shuffleOpts ? 'checked' : ''}> Also mix options (A–D)</label></div></div>
    <div class="tiny mut" style="margin-top:4px">📑 Sets: every student automatically gets one set – same questions, different order (sections stay together). You keep ONE answer key; results, merit list and response sheets are correct for every set. Options with “All / None / Both …” are never moved.</div>
    <div class="tiny mut" style="margin-top:4px">Students can start any time between Opens and Closes; each gets the full minutes but the test always ends at Closes. <b>Free</b> mocks also show in the students' <b>🆓 Free</b> tab. <b>Pass</b> mocks open only for students with a Monthly Pass (give it in Students → 🎁 Give Pass).</div>
    ${id ? `<label class="l" for="cx">Cancel questions (bonus +mark to everyone) – question numbers</label><input class="inp" id="cx" placeholder="Example: 23, 47" value="${esc(cancelled.map(q => q.replace('q', '')).join(', '))}">` : ''}
    <label class="l">Add questions</label>
    <div class="impb"><button class="btn gh sm" type="button" id="ipdf">📄 Import PDF</button><button class="btn gh sm" type="button" id="ixl">📊 Import Excel</button><button class="btn gh sm" type="button" id="itx">📋 Paste text</button><button class="btn sm" type="button" id="ied">👁 Preview &amp; edit</button></div>
    <input type="file" id="fpdf" accept="application/pdf,.pdf" class="hide"><input type="file" id="fxl" accept=".xlsx,.xls,.csv" class="hide">
    <label class="l" for="qs">Questions (Excel format · 8 columns: Section | Topic | Question | A | B | C | D | Answer) – you can also copy from Excel &amp; paste here</label>
    <textarea class="inp tsv" id="qs" spellcheck="false" placeholder="Maths\tRatio\tThe ratio of ...\t10\t20\t30\t40\tB">${esc(tsv)}</textarea><div id="pv"></div>
    ${!pubOK() ? '<div class="tiny mut" style="margin-top:8px">💾 Saved as <b>Draft</b> – the owner will check and publish.</div><input type="checkbox" id="pb" class="hide">' : `<label class="sw"><input type="checkbox" id="pb" ${x && x.published && !copy ? 'checked' : ''}> Published (students can see it)</label>
    ${x && x.notifiedAt && !copy ? '<div class="tiny mut" style="margin-top:4px">🔔 Students were already told about this mock.</div>' : `<label class="sw"><input type="checkbox" id="ntf" checked> 🔔 Tell students when published (“New mock” now + “LIVE now” at open time)</label>`}`}
    ${x && x.createdBy ? `<div class="tiny mut" style="margin-top:4px">✏️ Added by ${esc(x.createdBy)}</div>` : ''}
    <button class="btn dk block" id="sv" type="button" style="margin-top:14px">💾 Save Mock</button><div id="sm"></div></div>`);
  const preview = () => {
    const { qs, errs } = toQuestions($('#qs').value), secs = {}, ans = { A: 0, B: 0, C: 0, D: 0 };
    qs.forEach(q => { secs[q.sec] = (secs[q.sec] || 0) + 1; ans[q.ans]++; });
    $('#pv').innerHTML = `<div class="msg ${errs.length ? 'err' : (qs.length ? 'ok' : 'info')}">${qs.length ? '✓ ' : ''}<b>${qs.length}</b> questions detected · ${Object.keys(secs).map(k => `${esc(k)} ${secs[k]}`).join(' · ') || '—'} · Answers A${ans.A} B${ans.B} C${ans.C} D${ans.D}
      ${errs.length ? '<br>' + errs.slice(0, 8).map(esc).join('<br>') + (errs.length > 8 ? `<br>… ${errs.length - 8} more` : '') : ''}</div>`;
    return { qs, errs };
  };
  $('#qs').oninput = preview; preview();
  importButtons(preview);
  // show every date in Indian format below the box (the box itself follows the computer's language setting)
  const IN = v => { const d = new Date(v); return isNaN(d) ? '' : '🇮🇳 ' + d.toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true }); };
  ['#sa', '#ea', '#ra'].forEach(id => { const el = $(id), h = document.createElement('div'); h.className = 'tiny'; h.style.cssText = 'margin-top:4px;font-weight:700;color:var(--ink2)';
    el.after(h); const f = () => { h.textContent = IN(el.value); }; el.addEventListener('input', f); el.addEventListener('change', f); f(); });
  $('#sv').onclick = async () => {
    const { qs, errs } = preview(), m = $('#sm');
    const title = $('#ti').value.trim(), sa = new Date($('#sa').value), ea = new Date($('#ea').value), ra = new Date($('#ra').value);
    const duration = parseInt($('#du').value, 10), mark = Number($('#mk').value), neg = Number($('#ng').value), access = $('#ac').value === 'pass' ? 'pass' : 'free', price = 0;
    if (!title) return msg(m, 'Enter a title.');
    if (isNaN(sa) || isNaN(ea) || ea <= sa) return msg(m, 'Closes must be after Opens.');
    if (isNaN(ra)) return msg(m, 'Set the result date & time.');
    if (ra < ea && !confirm('Result time is BEFORE the test closes. Students who write late will see answers early. Save anyway?')) return;
    if (!(duration >= 5)) return msg(m, 'Minutes must be at least 5.');
    if (!(mark > 0) || neg < 0) return msg(m, 'Check + Mark and − Neg.');
    if (!qs.length || errs.length) return msg(m, 'Fix the questions first (see the red box).');
    if (id && Date.now() >= ms(x.startAt) && !confirm('This mock has already started. Changing questions now can confuse students. Save anyway?')) return;
    const eid = id || 'mock-' + sa.toISOString().slice(0, 10) + '-' + Math.random().toString(36).slice(2, 6);
    const secs = [], cnt = {}; qs.forEach(q => { if (!secs.includes(q.sec)) secs.push(q.sec); cnt[q.sec] = (cnt[q.sec] || 0) + 1; });
    const paper = qs.map((q, i) => ({ id: 'q' + (i + 1), sec: q.sec, topic: q.topic, q: q.q, o: q.o }));
    const key = {}; qs.forEach((q, i) => key['q' + (i + 1)] = q.ans);
    let can = [];
    if (id && $('#cx')) can = $('#cx').value.split(/[^0-9]+/).filter(Boolean).map(n => +n).filter(n => n >= 1 && n <= qs.length).map(n => 'q' + n);
    $('#sv').disabled = true;
    try {
      const b = writeBatch(db);
      b.set(doc(db, 'exams', eid), { title, desc: $('#de').value.trim(), category: $('#ca').value, startAt: Timestamp.fromDate(sa), endAt: Timestamp.fromDate(ea), resultAt: Timestamp.fromDate(ra),
        duration, mark, neg, price, access, count: qs.length, total: r2(qs.length * mark), sections: secs, secs: secs.map(s => ({ name: s, count: cnt[s] })), cancelled: [...new Set(can)],
        published: $('#pb').checked, resultsOut: id ? !!x.resultsOut : false, resultsHold: id ? !!x.resultsHold : false, calcAt: id && x.calcAt ? x.calcAt : null, updatedAt: serverTimestamp(),
        sets: +$('#qset').value > 1 ? +$('#qset').value : 1, shuffleOpts: +$('#qset').value > 1 && $('#qso').checked, autoCalc: $('#aco').checked,
        notifiedAt: id && x.notifiedAt ? x.notifiedAt : null, liveNote: id && x.liveNote ? x.liveNote : null, resultNote: id && x.resultNote ? x.resultNote : null,
        createdBy: x && x.createdBy && !copy ? x.createdBy : (ROLE === 'owner' ? '' : auth.currentUser.email),
        ...($('#pb').checked && !(x && x.published && !copy) ? { pubBy: auth.currentUser.email, pubAt: serverTimestamp() } : {}) });
      b.set(doc(db, 'exams', eid, 'paper', 'main'), { questions: paper });
      b.set(doc(db, 'keys', eid), { ans: key });
      await b.commit();
      if (pubOK()) try {
        const ex2 = { id: eid, title, startAt: Timestamp.fromDate(sa), count: qs.length, duration, access, liveNote: id && x.liveNote, soonNote: id && x.soonNote };
        if ($('#pb').checked && $('#ntf') && $('#ntf').checked) await announceMock(ex2);
        else if (id && x.liveNote && ms(x.startAt) !== sa.getTime()) {   // open time changed → move "LIVE now" + "30 min" reminders
          await updateDoc(doc(db, 'notices', x.liveNote), { at: Timestamp.fromDate(sa), pushed: false });
          if (x.soonNote) await updateDoc(doc(db, 'notices', x.soonNote), { at: Timestamp.fromMillis(sa.getTime() - 30 * 60000), pushed: sa.getTime() - 30 * 60000 < Date.now() });
        }
      } catch (e) { toast('Saved, but notification failed: ' + errText(e), 'err'); }
      msg(m, 'Saved ✓' + (id && x.calcAt ? ' Answer key / cancelled questions changed? Go to Results → Re-calculate.' : ''), 'ok');
      await loadEx(); setTimeout(() => { if (ROLE !== 'owner') return replace(dash); if (id && history.state && history.state.adm === 'edit') history.back(); else replace(() => tools(eid)); }, 700);
    } catch (e) { $('#sv').disabled = false; msg(m, esc(errText(e))); }
  };
}

// ------------------------------------------------------------------ 📄 PDF · 📊 Excel · 📋 Paste import + 👁 editable preview
// One question = { sec, topic, q, o: [A, B, C, D], ans: 'A'..'D' or '' }
// readers are loaded only when you press Import (cdnjs first, jsDelivr as a backup)
const LIBS = {
  xlsx: [['https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'], 'XLSX'],
  pdf: [['https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js', 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js'], 'pdfjsLib']
};
const LOADED = {};
function loadLib([urls, name]) {
  if (window[name]) return Promise.resolve(window[name]);
  const one = url => new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = url; s.async = true;
    s.onload = () => { if (window[name]) { LOADED[name] = url; res(window[name]); } else rej(new Error('x')); };
    s.onerror = () => { s.remove(); rej(new Error('x')); };
    document.head.appendChild(s);
  });
  return urls.reduce((p, u) => p.catch(() => one(u)), Promise.reject(new Error('start')))
    .catch(() => { throw new Error('Could not load the reader. Check your internet and try again.'); });
}
const normA = v => String(v ?? '').replace(/\s+/g, ' ').trim();
// answer cell → 'A'..'D' (accepts: b, (B), 2, Option B, Ans: c, or the option text itself)
function ansOf(v, opts) {
  const t = normA(v); if (!t) return '';
  let m = t.match(/^(?:ans(?:wer)?\s*[:.\-–]?\s*)?(?:option\s*)?\(?([a-dA-D1-4])\)?\.?$/i);
  if (m) return /[1-4]/.test(m[1]) ? 'ABCD'[+m[1] - 1] : m[1].toUpperCase();
  const low = t.toLowerCase().replace(/^(?:ans(?:wer)?\s*[:.\-–]?\s*)/, '');
  const i = (opts || []).findIndex(o => normA(o).toLowerCase() === low);
  return i >= 0 && i < 4 ? 'ABCD'[i] : '';
}
function problems(q) {
  const p = [];
  if (!normA(q.q)) p.push('Question is empty');
  if (q.extra) p.push(`Found ${q.extra} options – only 4 kept, please check`);
  const e = [0, 1, 2, 3].filter(i => !normA(q.o[i])).map(i => 'ABCD'[i]);
  if (e.length) p.push('Option ' + e.join(', ') + ' empty');
  if (!/^[A-D]$/.test(q.ans || '')) p.push('Answer missing');
  return p;
}
const fix4 = o => { o = (o || []).map(normA); while (o.length < 4) o.push(''); return o.slice(0, 4); };

// ---- Excel rows (first sheet) → questions. Works with or without a header row.
function fromRows(rows) {
  rows = rows.map(r => (r || []).map(v => normA(v))).filter(r => r.some(Boolean));
  if (!rows.length) return [];
  const h = rows[0].map(v => v.toLowerCase());
  const find = (...res) => h.findIndex(c => res.some(re => re.test(c)));
  let C2;
  const qi = find(/question|^ques|^q\.?$/);
  if (qi >= 0) {
    C2 = { sec: find(/section|subject/), topic: find(/topic|chapter/), q: qi,
      a: find(/^\(?a\)?$/, /option\s*\(?a\)?$/, /opt\.?\s*\(?a\)?$/, /option\s*1$/, /^\(?1\)?$/),
      b: find(/^\(?b\)?$/, /option\s*\(?b\)?$/, /opt\.?\s*\(?b\)?$/, /option\s*2$/, /^\(?2\)?$/),
      c: find(/^\(?c\)?$/, /option\s*\(?c\)?$/, /opt\.?\s*\(?c\)?$/, /option\s*3$/, /^\(?3\)?$/),
      d: find(/^\(?d\)?$/, /option\s*\(?d\)?$/, /opt\.?\s*\(?d\)?$/, /option\s*4$/, /^\(?4\)?$/),
      ans: find(/answer|^ans|correct|^key/) };
    if (C2.a < 0) { C2.a = qi + 1; C2.b = qi + 2; C2.c = qi + 3; C2.d = qi + 4; }
    rows = rows.slice(1);
  } else {
    if (rows.every(r => /^\d+\.?$/.test(r[0] || ''))) rows = rows.map(r => r.slice(1));   // first column is just S.No
    const n = Math.max(...rows.map(r => r.length));
    C2 = n >= 8 ? { sec: 0, topic: 1, q: 2, a: 3, b: 4, c: 5, d: 6, ans: 7 } : n === 7 ? { sec: 0, topic: -1, q: 1, a: 2, b: 3, c: 4, d: 5, ans: 6 } : { sec: -1, topic: -1, q: 0, a: 1, b: 2, c: 3, d: 4, ans: 5 };
  }
  const g = (r, i) => i >= 0 ? (r[i] || '') : '';
  return rows.map(r => { const o = fix4([g(r, C2.a), g(r, C2.b), g(r, C2.c), g(r, C2.d)]);
    return { sec: g(r, C2.sec) || 'General', topic: g(r, C2.topic), q: g(r, C2.q), o, ans: ansOf(g(r, C2.ans), o) }; })
    .filter(q => q.q || q.o.some(Boolean));
}
// the TSV box (Excel paste) → questions, keeping rows that still have problems so they can be fixed
function tsvModel(text) {
  return parseTSV(text).filter((r, i) => !(i === 0 && /section/i.test(r[0] || '') && r.some(v => /answer/i.test(v || ''))))
    .map(r => { const c = r.map(v => String(v ?? '').trim()), o = fix4(c.slice(3, 7)); return { sec: c[0] || 'General', topic: c[1] || '', q: c[2] || '', o, ans: ansOf(c[7], o), exp: c[8] || '' }; });
}
const modelTSV = L => toTSV(L.map((q, i) => ({ id: 'm' + i, sec: q.sec || 'General', topic: q.topic || '', q: q.q, o: fix4(q.o) })), Object.fromEntries(L.map((q, i) => ['m' + i, q.ans || ''])), Object.fromEntries(L.map((q, i) => ['m' + i, q.exp || ''])));

// ---- text copied from a PDF / Word → questions
const SUBJ = /\b(general\s*knowledge|general\s*awareness|general\s*studies|general\s*science|g\.?\s?k|g\.?\s?s|static\s*gk|reasoning|mental\s*ability|logical|maths?|mathematics|quantitative|aptitude|arithmetic|numerical|computer|current\s*affairs|english|science|history|geography|polity|economy)\b/i;
function cleanSec(t) {
  t = t.replace(/^\s*(section|part|subject|sec\.?)\s*[-–:.]?\s*(?:\(?([A-Z0-9]{1,2}|[IVX]{1,4})\)?(?=[\s:\-–.)]|$))?\s*[-–:.)]?\s*/i, '').replace(/[\s:\-–.]+$/, '').trim();
  if (t && t === t.toUpperCase()) t = t.split(/\s+/).map(w => w.length <= 3 && !/^(AND|OF|THE)$/.test(w) ? w : w[0] + w.slice(1).toLowerCase()).join(' ').replace(/\b(And|Of|The)\b/g, m => m.toLowerCase());
  return t.slice(0, 40) || 'General';
}
const Q_RE1 = /^(?:Q(?:uestion)?\s*\.?\s*(?:No\.?\s*)?)(\d{1,3})\s*[.):\]\-–]?\s*(.*)$/i;
const Q_RE2 = /^(\d{1,3})\s*(?:[.):\]]\s+|[.):\]](?=\D)|[.):\]]$)(.*)$/;
const OPT_RE = /^(?:\(([a-dA-D1-4])\)|\[([a-dA-D])\]|([a-dA-D])[.)](?=\s|$))\s*/;
const ANS_RE = /^(?:ans(?:wer)?|correct\s*(?:answer|option)|right\s*answer)\s*(?:is)?\s*[:.\-–=)]*\s*(.*)$/i;
const KEYPAIR = /(\d{1,3})\s*[.\-:)=]?\s*\(?([a-dA-D])\)?(?![a-zA-Z])/g;
const JUNK = /^(page\s*\d+(\s*of\s*\d+)?|\d{1,4}|[-–_=*•.]{3,})$|www\.|https?:\/\/|t\.me\/|telegram|whatsapp|join\s+us|download\s+(the\s+)?app|youtube/i;
// split "(a) 10 (b) 20 (c) 30 (d) 40" that are on one line
function splitOpts(rest, k, upper, num) {
  const out = []; let cur = rest;
  while (k < 3) {
    const L = num ? String(k + 2) : (upper ? 'ABCD' : 'abcd')[k + 1];
    const D = String(k + 2);   // also accept "2) 3) 4)" mixed with letters, and "C)1023" without a space
    const re = num ? new RegExp('\\s\\(' + L + '\\)\\s*') : new RegExp('\\s(?:\\(' + L + '\\)|\\[' + L + '\\]|' + L + '\\)|' + L + '\\.(?=\\s)|\\(' + D + '\\)|' + D + '\\))\\s*');
    const m = cur.match(re); if (!m) break;
    out.push(cur.slice(0, m.index).trim()); cur = cur.slice(m.index + m[0].length); k++;
  }
  out.push(cur.trim()); return out;
}
function parseText(text) {
  const lines = String(text || '').replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ').split('\n').map(l => l.replace(/\s+/g, ' ').trim());
  const Qs = [], key = []; let cur = null, sec = 'General', keyMode = false, skip = false, dir = null, prev = '';
  const startQ = (n, t) => { cur = { n, sec, topic: '', q: '', o: [], ans: '', ansText: '' }; Qs.push(cur); skip = false;
    if (dir && dir.to && (n < dir.from || n > dir.to)) dir = null;
    if (dir) cur.q = dir.text + '\n'; if (dir && (!dir.to || n >= dir.to)) dir = null; addQ(t); };
  const addQ = t => { if (!t) return; inlineOpts(t) || (cur.q += (cur.q && !cur.q.endsWith('\n') ? (/^(\(?[ivx]+[.)]|statement|assertion|reason|conclusion|\d+[.)])/i.test(t) || /[:?]$/.test(prev) ? '\n' : ' ') : '') + t); };
  // question text that also contains the options: "What is 2+2? (a) 3 (b) 4 (c) 5 (d) 6"
  const inlineOpts = t => {
    const m = t.match(/(?:^|\s)(?:\((a|A|1)\)|(a|A)\))\s+/); if (!m) return false;
    const L = m[1] || m[2], num = L === '1', up = L === 'A';
    const nx = num ? /\s\(2\)\s*/ : up ? /\s(?:\(B\)|B\))\s*/ : /\s(?:\(b\)|b\))\s*/;
    const rest = t.slice(m.index + m[0].length); if (!nx.test(rest)) return false;
    const before = t.slice(0, m.index).trim(); if (before) cur.q += (cur.q && !cur.q.endsWith('\n') ? ' ' : '') + before;
    cur.o.push(...splitOpts(rest, 0, up, num)); return true;
  };
  for (const ln of lines) {
    if (!ln || JUNK.test(ln)) continue;
    // option line
    const om = ln.match(OPT_RE);
    if (om && cur && !keyMode && cur.o.length < 4) {
      const raw = om[1] || om[2] || om[3], num = /[1-4]/.test(raw), idx = num ? +raw - 1 : 'abcd'.indexOf(raw.toLowerCase());
      if (idx === cur.o.length) { cur.up = raw === raw.toUpperCase() && !num; cur.num = num; cur.o.push(...splitOpts(ln.slice(om[0].length), idx, cur.up, num)); skip = false; prev = ln; continue; }
    }
    // answer key section
    if (/^(answer\s*key|answers?|answer\s*sheet|key\s*answers?|solutions?\s*key)\s*[:\-–]?\s*$/i.test(ln)) { keyMode = true; cur = null; continue; }
    const lnK = ln.replace(/^(answer\s*key|answers?|key)\s*[:\-–]\s*/i, ''), pairs = [...lnK.matchAll(KEYPAIR)];
    if (pairs.length && (keyMode || (pairs.length >= 3 && lnK.replace(KEYPAIR, '').replace(/[\s,;|.\-]/g, '').length <= 3))) {
      keyMode = true; pairs.forEach(p => key.push([+p[1], p[2].toUpperCase()])); continue;
    }
    if (keyMode && !Q_RE1.test(ln)) continue;
    // answer line
    const am = ln.match(ANS_RE);
    if (am && cur) { const a = ansOf(am[1].replace(/^\(?([a-dA-D1-4])\)?(?=[\s.,)]|$).*/, '$1'), cur.o); if (a) cur.ans = a; else cur.ansText = am[1]; skip = true; prev = ln; continue; }
    // explanation → ignore till next question
    if (/^(explanation|solution|sol\.|sol:|exp\.|exp:|hint)\b/i.test(ln)) { skip = true; continue; }
    // directions for a group of questions
    const dm = ln.match(/^directions?\b.*?(?:(\d{1,3})\s*(?:-|–|to)\s*(\d{1,3}))?/i);
    if (dm && /^directions?\s*[(:\-–.]/i.test(ln)) { const r = ln.match(/(\d{1,3})\s*(?:-|–|to)\s*(\d{1,3})/); dir = { text: ln, from: r ? +r[1] : 0, to: r ? +r[2] : 0 }; cur = null; skip = false; prev = ln; continue; }
    // numbered line: question, or "1) 2) 3) 4)" options
    const qm = ln.match(Q_RE1) || ln.match(Q_RE2);
    if (qm) {
      const n = +qm[1];
      if (cur && !Q_RE1.test(ln) && cur.o.length < 4 && cur.q && n === cur.o.length + 1 && (cur.o.length > 0 || n !== cur.n + 1)) { cur.o.push(qm[2].trim()); prev = ln; continue; }
      keyMode = false; startQ(n, qm[2].trim()); prev = ln; continue;
    }
    // section heading
    const short = ln.length <= 45 && !/[?]/.test(ln) && ln.split(' ').length <= 6;
    if (short && (/^(section|part|subject)\b/i.test(ln) || (SUBJ.test(ln) && (!cur || cur.o.length >= 4)))) { sec = cleanSec(ln); cur = null; dir = null; skip = false; prev = ln; continue; }
    if (skip) continue;
    if (dir && !cur) { dir.text += ' ' + ln; prev = ln; continue; }
    if (!cur) { prev = ln; continue; }
    if (!cur.o.length) {
      const nA = splitOpts(ln, 0, true, false);
      if (cur.q && nA.length === 4 && nA.every(Boolean)) { cur.up = true; cur.o.push(...nA); }
      else addQ(ln);
    }
    else if (cur.o.length < 4) { const last = cur.o.pop() + ' ' + ln, k = cur.o.length; cur.o.push(...splitOpts(last, k, cur.up !== false, !!cur.num)); }
    else cur.o[3] += ' ' + ln;
    prev = ln;
  }
  // answer key at the end: by question number (or by order if numbers repeat in every section)
  if (key.length) {
    const nums = Qs.map(q => q.n), unique = new Set(nums).size === nums.length;
    if (unique) { const K = new Map(key); Qs.forEach(q => { if (!q.ans && K.has(q.n)) q.ans = K.get(q.n); }); }
    else if (key.length === Qs.length) Qs.forEach((q, i) => { if (!q.ans) q.ans = key[i][1]; });
  }
  return Qs.map(q => { const extra = q.o.length > 4 ? q.o.length : 0, o = fix4(q.o); return { sec: q.sec, topic: '', q: q.q.trim(), o, ans: q.ans || ansOf(q.ansText, o), extra }; });
}

// ---- PDF → text (text PDFs only; scanned/photo PDFs have no text). Handles 2-column pages.
async function pdfText(file) {
  const lib = await loadLib(LIBS.pdf); if (!lib.GlobalWorkerOptions.workerSrc) lib.GlobalWorkerOptions.workerSrc = (LOADED.pdfjsLib || LIBS.pdf[0][0]).replace(/pdf\.min\.js$/, 'pdf.worker.min.js');
  const pdf = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const out = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const pg = await pdf.getPage(p), W = pg.getViewport({ scale: 1 }).width, tc = await pg.getTextContent();
    const items = tc.items.filter(it => it.str && it.str.trim()).map(it => ({ x: it.transform[4], y: it.transform[5], h: it.height || Math.abs(it.transform[3]) || 10, w: it.width || 0, s: it.str }));
    const group = B => { const rows = []; B.forEach(it => { let r = rows.find(r => Math.abs(r.y - it.y) < Math.max(2, it.h * 0.45)); if (!r) rows.push(r = { y: it.y, it: [] }); r.it.push(it); }); return rows; };
    // two-column page? → many rows have a left part and a separate right part, and questions start in the right half too
    const mid = W / 2, all = group(items), isQ = t => /^\s*(?:Q(?:uestion)?\s*\.?\s*)?\d{1,3}\s*[.):]/i.test(t);
    const split = all.filter(r => r.it.some(i => i.x >= mid - 2) && r.it.some(i => i.x < mid - 2 && i.x + i.w < mid + 5)).length;
    const twoCol = items.filter(i => i.x >= mid - 2 && isQ(i.s)).length >= 2 && split >= Math.max(3, all.length * 0.3);
    const blocks = twoCol ? [items.filter(i => i.x < mid - 2), items.filter(i => i.x >= mid - 2)] : [items];
    blocks.forEach(B => {
      const rows = group(B);
      rows.sort((a, b) => b.y - a.y).forEach(r => { r.it.sort((a, b) => a.x - b.x); let s = '', end = null;
        r.it.forEach(t => { if (end != null && t.x - end > 1 && !/\s$/.test(s) && !/^\s/.test(t.s)) s += ' '; s += t.s; end = t.x + t.w; }); out.push(s); });
    });
    out.push('');
  }
  return out.join('\n');
}
async function excelRows(file) {
  const X = await loadLib(LIBS.xlsx), wb = X.read(new Uint8Array(await file.arrayBuffer()), { type: 'array' });
  return X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: false, defval: '' });
}

// ---- Add or Replace when questions already exist
function addOrReplace(n, have) {
  if (!have) return Promise.resolve('replace');
  return new Promise(res => {
    const o = C.sheet(`<h3 style="margin:0 0 6px">${n} questions found</h3><p class="small">The mock already has <b>${have}</b> questions. What do you want?</p>
      <div style="display:grid;gap:8px"><button class="btn dk" data-m="add" type="button">➕ Add at the end (total ${have + n})</button><button class="btn red" data-m="replace" type="button">♻ Replace all with the new ${n}</button><button class="btn gh" data-m="" type="button">Cancel</button></div>`, true);
    o.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) { o.remove(); res(b.dataset.m || null); } else if (e.target === o) res(null); });
  });
}
function importButtons(preview) {
  const box = $('#qs');
  const take = async (list, from) => {
    if (!list.length) { C.sheet(`<h3 style="margin:0 0 6px">No questions found</h3><p class="small">Could not find questions in this ${from}.</p><div class="note">Works best when questions look like <b>1. Question…</b> with options <b>(a) (b) (c) (d)</b> or <b>A. B. C. D.</b>, and answers as <b>Ans: b</b> or an answer key like <b>1-b, 2-c</b>.${from === 'PDF' ? ' Scanned (photo) PDFs have no text – they cannot be read.' : ''}</div><button class="btn gh block" style="margin-top:10px" type="button" onclick="this.closest('.ov').remove()">OK</button>`); return; }
    if (list.length > 100 && $('#pno')) return C.sheet(`<h3 style="margin:0 0 6px">${list.length} questions found</h3><p class="small">One practice mock should have 30 / 50 / 100 questions. To split this into many mocks automatically, go back and use <b>🗂 Question Bank</b> → <b>📄 PDF file</b>.</p><button class="btn dk block" type="button" onclick="this.closest('.ov').remove()">OK</button>`);
    const old = tsvModel(box.value), mode = await addOrReplace(list.length, old.length); if (!mode) return;
    const L = mode === 'add' ? old.concat(list) : list;
    const bad = list.filter(q => problems(q).length).length;
    toast(`✓ ${list.length} questions read from ${from}${bad ? ` · ${bad} need checking (red)` : ''}`, bad ? 'info' : 'ok');
    editor(L, preview);
  };
  const busy = (b, on) => { b.disabled = on; b.dataset.t = b.dataset.t || b.innerHTML; b.innerHTML = on ? '⏳ Reading…' : b.dataset.t; };
  $('#ipdf').onclick = () => $('#fpdf').click();
  $('#ixl').onclick = () => $('#fxl').click();
  $('#fpdf').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const b = $('#ipdf'); busy(b, true);
    try { const t = await pdfText(f); if (t.replace(/\s/g, '').length < 30) { busy(b, false); return C.sheet('<h3 style="margin:0 0 6px">This PDF has no text</h3><p class="small">It looks like a scanned / photo PDF. Only PDFs where you can select and copy text can be imported. Type the questions in Excel instead.</p><button class="btn gh block" type="button" onclick="this.closest(\'.ov\').remove()">OK</button>'); }
      busy(b, false); await take(parseText(t), 'PDF'); } catch (er) { busy(b, false); toast(er.message || String(er), 'err'); } };
  $('#fxl').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const b = $('#ixl'); busy(b, true);
    try { const rows = await excelRows(f); busy(b, false); await take(fromRows(rows), 'Excel'); } catch (er) { busy(b, false); toast(er.message || String(er), 'err'); } };
  $('#itx').onclick = () => {
    const o = C.sheet(`<h3 style="margin:0 0 4px">📋 Paste questions</h3><div class="small mut">Copy questions from a PDF or Word file and paste below. Options (a)(b)(c)(d), answers like “Ans: b” and an answer key at the end (1-b, 2-c…) are detected automatically.</div>
      <textarea class="inp" id="ptx" rows="10" style="margin-top:8px;font-size:13px" placeholder="1. Who is known as the Father of the Indian Constitution?\n(a) Mahatma Gandhi (b) B. R. Ambedkar\n(c) Jawaharlal Nehru (d) Rajendra Prasad\nAns: b"></textarea>
      <button class="btn dk block" id="pgo" type="button" style="margin-top:10px">🔍 Find questions</button>`);
    o.querySelector('#pgo').onclick = async () => { const t = o.querySelector('#ptx').value; o.remove(); await take(parseText(t), 'pasted text'); };
  };
  $('#ied').onclick = () => { const L = tsvModel(box.value); if (!L.length) return toast('No questions yet. Import a PDF / Excel or paste first.', 'info'); editor(L, preview); };
}

// ---- 👁 editable preview (rows with problems are red). Apply → goes into the questions box.
function editor(list, preview) {
  const L = list.map(q => ({ sec: q.sec || 'General', topic: q.topic || '', q: q.q || '', o: fix4(q.o), ans: q.ans || '', exp: q.exp || '', extra: q.extra || 0 }));
  let only = false;
  const o = document.createElement('div'); o.className = 'ov qe'; document.body.appendChild(o);
  try { history.pushState({ adm: 'qe' }, '', '#/admin'); } catch (e) {}
  const apply = () => { $('#qs').value = modelTSV(L.filter(q => q.q || q.o.some(Boolean))); preview(); };
  QE = { close: () => { apply(); o.remove(); toast('Questions updated in the mock ✓ (not saved yet – press 💾 Save Mock)', 'ok'); } };
  const card = (q, i) => { const pr = problems(q);
    return `<div class="qc ${pr.length ? 'bad' : ''}" data-i="${i}"><div class="r1"><b>#${i + 1}</b><input data-f="sec" value="${esc(q.sec)}" placeholder="Section" style="max-width:220px"><span style="flex:1"></span><button class="btn red sm" type="button" data-del="${i}">🗑</button></div>
      <textarea data-f="q" placeholder="Question">${esc(q.q)}</textarea>
      <div class="op4">${q.o.map((v, j) => `<label class="${q.ans === 'ABCD'[j] ? 'ok' : ''}">${'ABCD'[j]}<input data-f="o${j}" value="${esc(v)}" placeholder="Option ${'ABCD'[j]}"></label>`).join('')}</div>
      <div class="r1" style="margin:6px 0 0"><span class="small" style="font-weight:800">Answer</span><select data-f="ans" style="max-width:90px">${['', 'A', 'B', 'C', 'D'].map(a => `<option ${q.ans === a ? 'selected' : ''} value="${a}">${a || '–'}</option>`).join('')}</select></div>
      <div class="pr">${pr.map(esc).join(' · ')}</div></div>`; };
  const head = () => { const bad = L.filter(q => problems(q).length).length, secs = {}; L.forEach(q => secs[q.sec] = (secs[q.sec] || 0) + 1);
    return `<span><b>${L.length}</b> questions · ${bad ? `<b style="color:#FCA5A5">${bad} need fixing</b>` : '✓ all OK'}<br><span class="tiny" style="color:#BFC3CC">${Object.keys(secs).map(k => esc(k) + ' ' + secs[k]).join(' · ')}</span></span>`; };
  const draw = () => {
    o.innerHTML = `<div class="hd"><div id="qh" style="flex:1;min-width:150px">${head()}</div>
        <label class="small" style="display:flex;gap:5px;align-items:center;color:#fff"><input type="checkbox" id="qo" ${only ? 'checked' : ''}> Only problems</label>
        <button class="btn gh sm" id="qsct" type="button">Set section…</button><button class="btn sm" id="qok" type="button">✓ Done</button></div>
      <div class="bd"><div class="tiny mut" style="margin-bottom:8px">Fix the red ones, delete junk rows, set sections, then press <b>✓ Done</b>. Total questions, minutes and marks are set on the mock form.</div>
        ${L.map((q, i) => only && !problems(q).length ? '' : card(q, i)).join('') || '<div class="card center mut">Nothing to show.</div>'}</div>`;
    o.querySelector('#qo').onchange = e => { only = e.target.checked; draw(); };
    o.querySelector('#qok').onclick = () => history.back();
    o.querySelector('#qsct').onclick = () => {
      const s2 = C.sheet(`<h3 style="margin:0 0 6px">Set section for a range</h3><div class="g3"><div><label class="l">From #</label><input class="inp" id="sf" type="number" min="1" value="1"></div><div><label class="l">To #</label><input class="inp" id="st2" type="number" min="1" value="${L.length}"></div><div><label class="l">Section</label><input class="inp" id="sn" placeholder="Reasoning"></div></div><button class="btn dk block" id="sok" type="button" style="margin-top:10px">Apply</button>`, true);
      s2.querySelector('#sok').onclick = () => { const a = Math.max(1, +s2.querySelector('#sf').value || 1), b = Math.min(L.length, +s2.querySelector('#st2').value || L.length), n = s2.querySelector('#sn').value.trim().slice(0, 40);
        if (!n) return; for (let i = a - 1; i < b; i++) L[i].sec = n; s2.remove(); draw(); };
    };
    o.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { L.splice(+b.dataset.del, 1); draw(); });
    o.querySelectorAll('.qc').forEach(el => {
      const i = +el.dataset.i, q = L[i];
      el.querySelectorAll('[data-f]').forEach(inp => inp[inp.tagName === 'SELECT' ? 'onchange' : 'oninput'] = () => {
        const f = inp.dataset.f, v = inp.value;
        if (f === 'sec') q.sec = v.trim().slice(0, 40) || 'General'; else if (f === 'q') q.q = v; else if (f === 'ans') q.ans = v; else q.o[+f.slice(1)] = v;
        if (f === 'ans' || f.startsWith('o')) q.extra = 0;
        const pr = problems(q); el.classList.toggle('bad', !!pr.length); el.querySelector('.pr').textContent = pr.join(' · ');
        el.querySelectorAll('.op4 label').forEach((lb, j) => lb.classList.toggle('ok', q.ans === 'ABCD'[j]));
        o.querySelector('#qh').innerHTML = head();
      });
    });
  };
  draw(); o.scrollTop = 0;
}

// ------------------------------------------------------------------ tools page (one mock)
async function tools(id) {
  mark('tools', [id]);
  if (!EX.length) { try { await loadEx(); } catch (e) {} }
  const x = EX.find(e => e.id === id); if (!x) return dash();
  top(x.title, dash);
  page(`<div class="xc">${stChip(x)}<h3>${esc(x.title)}</h3><div class="meta"><span>${esc(x.category || 'Other')}</span><span>🗓 ${esc(fmtDT(x.startAt))} → ${esc(fmtDT(x.endAt))}</span><span>📅 Result ${x.resultAt ? esc(fmtDT(x.resultAt)) : '—'}</span></div></div>
    <div class="menu">
      <button type="button" data-t="pre">👁 Preview as student<span class="ar">›</span></button>
      <button type="button" data-t="edit">✏️ Edit mock / questions / cancel Qs<span class="ar">›</span></button>
      <button type="button" data-t="dup">📋 Duplicate mock<span class="ar">›</span></button>
      <button type="button" data-t="att">👥 Attempts · Reset attempt<span class="ar" id="ac">›</span></button>
      <button type="button" data-t="res">🧮 Results · Calculate &amp; Publish · CSV<span class="ar">›</span></button>
      <button type="button" data-t="fb">💬 Feedback<span class="ar">›</span></button>
      <button type="button" data-t="rep">🚩 Reported questions<span class="ar">›</span></button>
      <button type="button" data-t="ana">📊 Question analysis<span class="ar">›</span></button>
      <button type="button" data-t="pub">${x.published ? '🙈 Unpublish (hide from students)' : '📢 Publish (show to students)'}<span class="ar">›</span></button>
      <button type="button" data-t="del" style="color:var(--no)">🗑 Delete mock<span class="ar">›</span></button>
    </div>`);
  const A = { pre: () => previewMock(id), edit: () => editMock(id), dup: () => duplicate(x), att: () => attempts(id), res: () => resultsPage(id),
    fb: () => feedbackView(id), rep: () => reportsView(id), ana: () => analysisView(id),
    pub: async () => {
      let tell = false;
      if (!x.published && !x.notifiedAt) tell = await C.confirmBox('<h3 style="margin:0 0 6px">📢 Publish this mock</h3><p class="small">Also send a 🔔 notification to students (“New mock” now + “LIVE now” at open time)?</p>', 'Publish + Notify', 'Publish only');
      try { await updateDoc(doc(db, 'exams', id), { published: !x.published }); x.published = !x.published; if (tell) await announceMock(x); toast(x.published ? 'Published ✓' + (tell ? ' · students notified 🔔' : '') : 'Hidden ✓', 'ok'); replace(() => tools(id)); } catch (e) { toast(errText(e), 'err'); } },
    del: async () => {
      if (!await C.confirmBox(`<h3 style="margin:0 0 6px">Delete “${esc(x.title)}”?</h3><p class="small">Questions, answer key and the mock will be deleted. This cannot be undone.</p>`, 'Delete')) return;
      try { await deleteDoc(doc(db, 'exams', id, 'paper', 'main')); await deleteDoc(doc(db, 'keys', id)); await deleteDoc(doc(db, 'exams', id)); toast('Deleted', 'ok'); await loadEx(); replace(dash); } catch (e) { toast(errText(e), 'err'); }
    } };
  $$('[data-t]').forEach(b => b.onclick = A[b.dataset.t]);
}
async function previewMock(id) {
  mark('preview', [id]);
  if (!EX.length) { try { await loadEx(); } catch (e) {} }
  const x = EX.find(e => e.id === id); if (!x) return;
  try {
    const [p, k] = await Promise.all([getDoc(doc(db, 'exams', x.id, 'paper', 'main')), getDoc(doc(db, 'keys', x.id))]);
    const qs = p.exists() ? p.data().questions : [];
    if (!qs.length) return toast('No questions.', 'err');
    C.runExam({ x, qs, ans: {}, marked: new Set(), visited: new Set(), preview: true, key: k.exists() ? k.data().ans : {}, startedAt: Date.now(), end: Date.now() + 3600000, back: () => history.back() });
  } catch (e) { toast(errText(e), 'err'); }
}
async function duplicate(x) {
  const wk = 7 * 86400000;
  const copy = Object.assign({}, x, { srcId: x.id, title: x.title + ' (copy)', published: false,
    startAt: new Date(ms(x.startAt) + wk), endAt: new Date(ms(x.endAt) + wk), resultAt: x.resultAt ? new Date(ms(x.resultAt) + wk) : null });
  editMock(null, copy);
  toast('Copy loaded – change title, dates & questions, then Save.', 'info');
}

// ------------------------------------------------------------------ attempts
async function attempts(id) {
  mark('attempts', [id]);
  if (!EX.length) { try { await loadEx(); } catch (e) {} }
  const x = EX.find(e => e.id === id); if (!x) return dash();
  top('Attempts', () => tools(id));
  page(`<div class="ast" id="aS"><div><b>…</b><small>Started</small></div><div><b>…</b><small>Submitted</small></div><div><b>…</b><small>Writing / not submitted</small></div></div>
    <p class="small mut">${esc(x.title)} · <span class="livepill"><i></i>LIVE – updates automatically</span><br><b>Reset</b> deletes a student's attempt so they can write again (use only for genuine problems like power cut / net issue).</p>
    <div class="tbl"><table><thead><tr><th>#</th><th>Name</th><th>State</th><th>Started</th><th>Status</th><th class="n">Answered</th><th></th></tr></thead><tbody id="aT"><tr><td colspan="7" class="mut">Loading…</td></tr></tbody></table></div>`);
  let A = [];
  const draw = () => {
    if (!$('#aT')) return stopLive();
    A.sort((a, b) => ms(b.startedAt) - ms(a.startedAt));
    const sub = A.filter(a => a.submitted).length;
    $('#aS').innerHTML = `<div><b>${A.length}</b><small>Started</small></div><div><b>${sub}</b><small>Submitted</small></div><div><b>${A.length - sub}</b><small>Writing / not submitted</small></div>`;
    $('#aT').innerHTML = A.map((a, i) => `<tr><td>${A.length - i}</td><td><b>${esc(a.name)}</b></td><td>${esc(a.state || '')}</td><td>${a.startedAt ? esc(fmtDT(a.startedAt)) : '…'}</td><td>${a.submitted ? '<span class="chip c-free">Submitted</span>' : '<span class="chip c-paid">Writing / not submitted</span>'}</td><td class="n">${Object.keys(a.answers || {}).length}</td><td><button class="btn red sm" type="button" data-r="${esc(a.uid)}">Reset</button></td></tr>`).join('') || '<tr><td colspan="7" class="mut">No attempts yet. New attempts appear here automatically.</td></tr>';
    $$('[data-r]').forEach(b => b.onclick = async () => {
      const a = A.find(z => z.uid === b.dataset.r); if (!a) return;
      if (!await C.confirmBox(`<h3 style="margin:0 0 6px">Reset ${esc(a.name)}?</h3><p class="small">Their answers for this mock will be deleted and they can start again.</p>`, 'Reset')) return;
      try { await resetAttempt(id, a.uid); toast('Reset ✓', 'ok'); } catch (e) { toast(errText(e), 'err'); }
    });
  };
  const un = onSnapshot(collection(db, 'attempts', id, 'u'), sn => { A = sn.docs.map(d => ({ uid: d.id, ...d.data() })); draw(); },
    e => { if ($('#aT')) $('#aT').innerHTML = `<tr><td colspan="7"><div class="msg err">${esc(errText(e))}</div></td></tr>`; });
  UNSUB.push(un);
}
async function resetAttempt(id, uid) {
  await deleteDoc(doc(db, 'attempts', id, 'u', uid));
  try { await deleteDoc(doc(db, 'myresults', id, 'u', uid)); } catch (e) {}
}

// v7.2 · the full result list is saved in parts of 700 students (a Firestore document holds max 1 MB):
// adminresults/{id} (first 700 + parts) · adminresults/{id}__p1, __p2 … (next 700 each)
async function getAR(id) {
  const r = await getDoc(doc(db, 'adminresults', id)); if (!r.exists()) return null;
  const R = r.data(), n = R.parts || 1;
  if (n > 1) { const P = await Promise.all(Array.from({ length: n - 1 }, (_, k) => getDoc(doc(db, 'adminresults', id + '__p' + (k + 1))))); R.all = (R.all || []).concat(...P.map(d => d.exists() ? d.data().all || [] : [])); }
  return R;
}
async function saveAR(id, d) {
  const CH = 700, all = d.all || [], parts = Math.max(1, Math.ceil(all.length / CH));
  let old = 1; try { const o = await getDoc(doc(db, 'adminresults', id)); old = o.exists() ? o.data().parts || 1 : 1; } catch (e) {}
  await setDoc(doc(db, 'adminresults', id), { ...d, all: all.slice(0, CH), parts });
  for (let k = 1; k < parts; k++) await setDoc(doc(db, 'adminresults', id + '__p' + k), { all: all.slice(k * CH, (k + 1) * CH), part: k });
  for (let k = parts; k < old; k++) { try { await deleteDoc(doc(db, 'adminresults', id + '__p' + k)); } catch (e) {} }
}

// ------------------------------------------------------------------ results: calculate & publish
async function resultsPage(id) {
  mark('results', [id]);
  if (!EX.length) { try { await loadEx(); } catch (e) {} }
  const x = EX.find(e => e.id === id);
  top('Results · ' + x.title, dash); loading();
  let R = null; try { R = await getAR(id); } catch (e) {}
  const closed = Date.now() > ms(x.endAt), open = resOpen(x);
  page(`${closed ? '' : `<div class="msg info" style="margin-top:0">⏳ This mock is still open (closes ${esc(fmtDT(x.endAt))}). Calculate only after it closes, so every student is counted.</div>`}
    <div class="card"><div class="small">📅 Result date: <b>${x.resultAt ? esc(fmtDT(x.resultAt)) : 'not set'}</b> · Status: ${open && R ? '<b style="color:var(--ok)">Visible to students</b>' : open ? '<b style="color:var(--no)">Result time reached – not calculated yet</b>' : R ? '<b>Calculated – opens automatically at result time</b>' : '<b>Not calculated</b>'}${x.resultsHold ? ' · <b style="color:var(--no)">HIDDEN by you</b>' : ''}</div>
      <div class="acts" style="grid-template-columns:1fr 1fr">
        <button class="btn" id="cp" type="button">🧮 Calculate &amp; Publish now</button>
        <button class="btn gh" id="co" type="button">🧮 Calculate only (opens at result time)</button>
        ${R ? `<button class="btn ${x.resultsHold ? 'dk' : 'red'}" id="hd" type="button">${x.resultsHold ? '📢 Un-hide results' : '🙈 Hide results'}</button><button class="btn gh" id="csv" type="button">⬇ Download Excel (CSV)</button><button class="btn dk" id="t10" type="button">🏆 Top 10 image</button><button class="btn" id="wa" type="button" style="background:#25D366;color:#fff;border-color:#128C7E">💬 WhatsApp message</button>` : ''}
      </div><div id="rm"></div>
      <label class="sw"><input type="checkbox" id="aut" ${x.autoCalc ? 'checked' : ''}> ⏰ Publish on time – the server calculates &amp; publishes automatically at the result time</label>
      ${x.calcReq && !x.calcReq.done ? `<div class="tiny" style="color:var(--or);font-weight:700">⏳ ${esc(x.calcReq.by || 'Team')} asked the server to publish – within ~5 minutes.</div>` : ''}
      ${R ? '<button class="btn dk block" id="rsa" type="button" style="margin-top:8px">📄 Response sheets – view · print · download (all students)</button>' : ''}
      <div class="tiny mut" style="margin-top:8px">Fixed an answer key or cancelled a question? Just calculate again – ranks update.</div></div>
    <div class="card"><label class="sw" style="margin:0"><input type="checkbox" id="lat" ${x.late ? 'checked' : ''}> <span>📝 <b>Late attempt</b> – students who missed this mock can write it <b>once</b> after the result is out (own score + rank they would have got; not added to the merit list)</span></label>
      <button class="btn gh sm" id="lal" type="button" style="margin-top:8px">👀 See late attempts</button><div id="lab"></div></div>
    ${R ? `<p class="small mut">Calculated ${esc(fmtDT(R.calcAt))} · Participants <b>${R.n}</b> · Highest ${R.high} · Average ${R.avg}</p>
      <div class="tbl"><table><tr><th>Rank</th><th>Roll No.</th><th>Name</th>${x.sets > 1 ? '<th>Set</th>' : ''}<th>State</th><th>Mobile</th><th>Gmail</th>${(R.sections || []).map(s => `<th class="n">${esc(s)}</th>`).join('')}<th class="n">Score</th><th class="n">Acc.</th><th class="n">✓</th><th class="n">✗</th><th class="n">Min</th></tr>
      ${(R.all || []).map(t => `<tr><td>${t.rank}</td><td style="white-space:nowrap">${esc(t.roll || '')}</td><td><b>${esc(t.name)}</b>${t.submitted ? '' : ' <span class="chip c-paid">auto</span>'}</td>${x.sets > 1 ? `<td>${esc(t.set || '')}</td>` : ''}<td>${esc(t.state || '')}</td><td>${esc(t.mobile || '')}</td><td>${esc(t.email || '')}</td>
        ${(R.sections || []).map(s => `<td class="n">${t.secs && t.secs[s] ? t.secs[s].score : '–'}</td>`).join('')}<td class="n"><b>${t.score}</b></td><td class="n">${t.acc}%</td><td class="n">${t.cor}</td><td class="n">${t.wrong}</td><td class="n">${t.mins}</td></tr>`).join('')}</table></div>` : '<p class="mut">Not calculated yet.</p>'}`);
  $('#cp').onclick = () => calculate(x, true);
  $('#co').onclick = () => calculate(x, false);
  $('#aut').onchange = async e => { try { await updateDoc(doc(db, 'exams', id), { autoCalc: e.target.checked }); x.autoCalc = e.target.checked; toast(e.target.checked ? '⏰ Auto publish ON' : 'Auto publish OFF', 'ok'); } catch (er) { e.target.checked = !e.target.checked; toast(errText(er), 'err'); } };
  if ($('#rsa')) $('#rsa').onclick = () => responseSheets(x);
  $('#lat').onchange = async e => { try { await updateDoc(doc(db, 'exams', id), { late: e.target.checked }); x.late = e.target.checked; toast(e.target.checked ? '📝 Late attempt ON' : 'Late attempt OFF', 'ok'); } catch (er) { e.target.checked = !e.target.checked; toast(errText(er), 'err'); } };
  $('#lal').onclick = async () => {   // v7.4: who wrote it late + their score
    const box = $('#lab'); box.innerHTML = '<div class="tiny mut">Loading…</div>';
    try {
      const [ls, ks, ps] = await Promise.all([getDocs(collection(db, 'lattempts', id, 'u')), getDoc(doc(db, 'keys', id)), getDoc(doc(db, 'exams', id, 'paper', 'main'))]);
      if (!ls.size) { box.innerHTML = '<div class="tiny mut" style="margin-top:6px">No late attempts yet.</div>'; return; }
      const key = ks.exists() ? ks.data().ans || {} : {}, qs = ps.exists() ? ps.data().questions || [] : [];
      const atts = ls.docs.map(d => { const a = d.data(); return { uid: d.id, a: Object.assign({}, a, { startedAt: ms(a.startedAt), savedAt: ms(a.savedAt), submittedAt: a.submittedAt ? ms(a.submittedAt) : 0 }) }; });
      const { rows } = calcCore(x, key, qs, atts, {});
      box.innerHTML = `<div class="tiny mut" style="margin:8px 0 4px">${rows.length} late attempt(s)</div><div class="tbl"><table><tr><th>Name</th><th>State</th><th class="n">Score</th><th class="n">Acc.</th><th>Status</th></tr>${rows.map(r => `<tr><td><b>${esc(r.name || '')}</b></td><td>${esc(r.state || '')}</td><td class="n"><b>${r.score}</b></td><td class="n">${r.acc}%</td><td>${r.submitted ? 'Submitted' : 'Writing…'}</td></tr>`).join('')}</table></div>`;
    } catch (e) { box.innerHTML = `<div class="msg err">${esc(errText(e))}</div>`; }
  };
  if ($('#hd')) $('#hd').onclick = async () => { try { const h = !x.resultsHold; await updateDoc(doc(db, 'exams', id), h ? { resultsHold: true, resultsOut: false } : { resultsHold: false }); x.resultsHold = h; if (h) x.resultsOut = false; replace(() => resultsPage(id)); } catch (e) { toast(errText(e), 'err'); } };
  if ($('#t10')) $('#t10').onclick = () => top10Image(x, R);
  if ($('#wa')) $('#wa').onclick = () => { const t = waText(x, R); window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank'); };
  if ($('#csv')) $('#csv').onclick = () => {
    const secs = R.sections || [];
    csv((x.title.replace(/[^\w]+/g, '_') || 'results') + '.csv', [['Rank', 'Roll No.', 'Name', 'Set', 'State', 'Mobile', 'Gmail', ...secs, 'Score', 'Accuracy %', 'Correct', 'Wrong', 'Not answered', 'Minutes', 'Submitted']]
      .concat((R.all || []).map(t => [t.rank, t.roll || '', t.name, t.set || '', t.state || '', t.mobile || '', t.email || '', ...secs.map(s => t.secs && t.secs[s] ? t.secs[s].score : ''), t.score, t.acc, t.cor, t.wrong, t.skip, t.mins, t.submitted ? 'Yes' : 'Auto'])));
  };
}
// 📄 Response sheets of all students (owner only): view one, or print / save all as one PDF (one page per student)
async function responseSheets(x) {
  const o = C.sheet('<div class="center mut">Loading answer sheets…</div>');
  let L = [];
  try {
    const [rs, ps, my, at] = await Promise.all([getDoc(doc(db, 'results', x.id)), getDoc(doc(db, 'exams', x.id, 'paper', 'main')), getDocs(collection(db, 'myresults', x.id, 'u')), getDocs(collection(db, 'attempts', x.id, 'u'))]);
    if (!rs.exists()) { o.remove(); return toast('Calculate the result first.', 'info'); }
    const R = rs.data(), qs = ps.data().questions, A = Object.fromEntries(at.docs.map(d => [d.id, d.data()]));
    const ar = (await getAR(x.id)) || {}, byUid = Object.fromEntries((ar.all || []).filter(t => t.uid).map(t => [t.uid, t]));
    L = my.docs.map(d => { const M = d.data(), a = A[d.id] || {}, t = byUid[d.id] || {}; return { uid: d.id, M: Object.assign({}, M, { rank: t.rank || M.rank }), p: { name: a.name || t.name || '', state: a.state || t.state || '', roll: t.roll || '' }, date: a.startedAt }; })
      .sort((a, b) => a.M.rank - b.M.rank);
    const page1 = s => C.rsHtml({ x, P: C.setPaper(x, qs, C.examSet(x, s.uid)), R, M: s.M, p: s.p, uid: s.uid, date: s.date, rankTxt: '#' + s.M.rank });
    o.querySelector('.sheet').innerHTML = `<h3 style="margin:0 0 4px">📄 Response sheets · ${esc(x.title)}</h3><div class="small mut">${L.length} students · rank order. Print → choose <b>Save as PDF</b> to download.</div>
      <button class="btn dk block" id="pall" type="button" style="margin:10px 0">🖨 Print / PDF – all ${L.length} students</button>
      <div style="max-height:55vh;overflow:auto">${L.map((s, i) => `<div style="display:flex;align-items:center;gap:8px;border-bottom:1px solid var(--line);padding:7px 0"><b style="width:38px">#${s.M.rank}</b><div style="flex:1;min-width:0"><b>${esc(s.p.name)}</b><div class="tiny mut">${esc(s.p.roll || '')} · ${s.M.score} marks</div></div><button class="btn gh sm" type="button" data-one="${i}">📄 View / Print</button></div>`).join('') || '<div class="mut">No students.</div>'}</div>`;
    o.querySelector('#pall').onclick = () => { o.remove(); C.printSheets(L.map(page1)); };
    o.querySelectorAll('[data-one]').forEach(b => b.onclick = () => { o.remove(); C.printSheets([page1(L[+b.dataset.one])]); });
  } catch (e) { o.remove(); toast(errText(e), 'err'); }
}
function csv(name, lines) {
  const s = '﻿' + lines.map(r => r.map(v => { v = String(v ?? ''); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(',')).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([s], { type: 'text/csv' })); a.download = name; a.click();
}
// ---- result calculation core (same code runs in the Apps Script for "Publish on time")
// atts: [{ uid, a: { name, state, answers, submitted, startedAt, savedAt, submittedAt (ms numbers) } }], prof: { uid: user profile }
function calcCore(X2, key, qs, atts, prof) {
  const can = X2.cancelled || [], mark = X2.mark, neg = X2.neg, rr = v => Math.round(v * 100) / 100;
  const secs = []; qs.forEach(q => { if (!secs.includes(q.sec)) secs.push(q.sec); });
  const QS = {}; qs.forEach(q => QS[q.id] = { A: 0, B: 0, C: 0, D: 0, s: 0, c: 0 });
  const rows = atts.map(({ uid, a }) => {
    const ans = a.answers || {}; let cor = 0, wrong = 0, bonus = 0; const S = {};
    secs.forEach(s => S[s] = { c: 0, w: 0, n: 0, b: 0 });
    qs.forEach(q => {
      const s = S[q.sec], u = ans[q.id]; s.n++;
      if (u) QS[q.id][u] = (QS[q.id][u] || 0) + 1; else QS[q.id].s++;
      if (u && u === key[q.id]) QS[q.id].c++;
      if (can.includes(q.id)) { bonus += mark; s.b += mark; return; }
      if (!u) return; if (u === key[q.id]) { cor++; s.c++; } else { wrong++; s.w++; }
    });
    const SS = {}; secs.forEach(k => { const s = S[k]; SS[k] = { c: s.c, w: s.w, score: rr(s.c * mark - s.w * neg + s.b), total: rr(s.n * mark) }; });
    const end = a.submittedAt ? a.submittedAt : Math.min(a.savedAt, a.startedAt + X2.duration * 60000);
    const p = prof[uid] || {}, att = cor + wrong, secsUsed = Math.max(0, Math.round((end - a.startedAt) / 1000));
    return { uid, name: a.name, state: a.state || '', email: p.email || '', mobile: p.mobile || '', roll: p.roll || '', hide: !!p.hideName, submitted: !!a.submitted,
      cor, wrong, skip: qs.length - can.length - att, bonus: rr(bonus), score: rr(cor * mark - wrong * neg + bonus), acc: att ? Math.round(cor / att * 1000) / 10 : 0,
      secs: SS, answers: ans, mins: Math.round(secsUsed / 60), tsec: secsUsed };
  }).sort((a, b) => b.score - a.score || b.acc - a.acc || a.tsec - b.tsec);   // same score → accuracy → less time
  rows.forEach((r, i) => { const p = rows[i - 1]; r.rank = i > 0 && r.score === p.score && r.acc === p.acc && r.tsec === p.tsec ? p.rank : i + 1; });
  const n = rows.length, high = n ? rows[0].score : 0, avg = n ? rr(rows.reduce((s, r) => s + r.score, 0) / n) : 0;
  const merit = rows.slice(0, 50).map(r => ({ r: r.rank, n: r.hide ? 'IQ Student 🔒' : r.name, st: r.state, s: r.score, a: r.acc, k: r.uid.slice(0, 8) }));
  return { rows, secs, QS, n, high, avg, merit };
}
async function calculate(x, publish) {
  const m = $('#rm'); msg(m, 'Calculating… please wait, do not close this page.', 'info'); $$('#cp,#co').forEach(b => b.disabled = true);
  try {
    const [ks, ps, as, ex] = await Promise.all([getDoc(doc(db, 'keys', x.id)), getDoc(doc(db, 'exams', x.id, 'paper', 'main')), getDocs(collection(db, 'attempts', x.id, 'u')), getDoc(doc(db, 'exams', x.id))]);
    const X2 = ex.data(), key = ks.data().ans, qs = ps.data().questions, can = X2.cancelled || [], mark = X2.mark, neg = X2.neg;
    // profiles (mobile, Gmail) only for students who attempted
    const prof = {}, uids = as.docs.map(d => d.id);
    for (let i = 0; i < uids.length; i += 50) await Promise.all(uids.slice(i, i + 50).map(async u => { try { const s = await getDoc(doc(db, 'users', u)); prof[u] = s.exists() ? s.data() : {}; } catch (e) { prof[u] = {}; } }));
    const atts = as.docs.map(d => { const a = d.data(); return { uid: d.id, a: Object.assign({}, a, { startedAt: ms(a.startedAt), savedAt: ms(a.savedAt), submittedAt: a.submittedAt ? ms(a.submittedAt) : 0 }) }; });
    const { rows, secs, QS, n, high, avg, merit } = calcCore(X2, key, qs, atts, prof);
    const secAvg = Object.fromEntries(secs.map(k => [k, n ? r2(rows.reduce((t, r) => t + r.secs[k].score, 0) / n) : 0]));   // v7: class average per section (My Performance)
    // students see only the Top 50 + their own rank. Total count & ranks above 100 stay hidden unless "Show total participants" is ON.
    const showTotal = !!(await readPub()).showTotal, nPub = showTotal ? { n } : {};
    for (let i = 0; i < rows.length; i += 400) {
      const b = writeBatch(db);
      rows.slice(i, i + 400).forEach(r => b.set(doc(db, 'myresults', x.id, 'u', r.uid),
        { rank: showTotal ? r.rank : Math.min(r.rank, 101), ...nPub, score: r.score, cor: r.cor, wrong: r.wrong, skip: r.skip, bonus: r.bonus, acc: r.acc, secs: r.secs, answers: r.answers, mins: r.mins }));
      await b.commit();
      msg(m, `Calculating… ${Math.min(i + 400, rows.length)} / ${rows.length} students saved`, 'info');
    }
    await setDoc(doc(db, 'results', x.id), { title: X2.title, total: X2.total, ...nPub, high, avg, secAvg, sections: secs, key, cancelled: can, calcAt: serverTimestamp(),
      merit, top: rows.slice(0, 101).map(r => ({ s: r.score, a: r.acc })) });   // v7.5.4: objects (Firestore does not allow arrays inside arrays)   // v7.4: top 101 scores → late-attempt rank
    await saveAR(x.id, { title: X2.title, total: X2.total, n, high, avg, sections: secs, calcAt: serverTimestamp(),
      qstats: qs.map(q => Object.assign({ id: q.id }, QS[q.id])),
      all: rows.map(r => ({ uid: r.uid, roll: r.roll, set: (X2.sets || 1) > 1 ? 'ABCD'[C.examSet({ id: x.id, sets: X2.sets }, r.uid)] : '', rank: r.rank, name: r.name, state: r.state, email: r.email, mobile: r.mobile, score: r.score, acc: r.acc, cor: r.cor, wrong: r.wrong, skip: r.skip, mins: r.mins, submitted: r.submitted,
        secs: Object.fromEntries(secs.map(s => [s, { score: r.secs[s].score }])) })) });
    const sum = { rn: n, ravg: avg, rhigh: high };   // v7: summary for the 📊 Results tab
    await updateDoc(doc(db, 'exams', x.id), publish ? { calcAt: serverTimestamp(), resultsOut: true, resultsHold: false, ...sum } : { calcAt: serverTimestamp(), ...sum });
    // 🔔 "Result out" – only to students who wrote this mock; at the result time (or now when publishing)
    try {
      const when = publish || !X2.resultAt || ms(X2.resultAt) < Date.now() ? Timestamp.now() : X2.resultAt;
      const nt = { kind: 'result', title: '📊 Result out: ' + X2.title, body: 'Your score, rank, merit list and response sheet are ready. Tap to see.', aud: 'exam', exam: x.id, link: '#/results/' + x.id, at: when, pushed: false };
      if (X2.resultNote) { const r0 = await getDoc(doc(db, 'notices', X2.resultNote)); if (r0.exists() && r0.data().pushed && ms(r0.data().at) <= Date.now()) {} else await setDoc(doc(db, 'notices', X2.resultNote), nt); }
      else { const r1 = await addDoc(collection(db, 'notices'), nt); await updateDoc(doc(db, 'exams', x.id), { resultNote: r1.id }); }
    } catch (e) {}
    msg(m, `Done ✓ ${n} students. Students see the Top 50${showTotal ? '' : ' (total count hidden)'}. ${publish ? 'Results are now visible to students.' : 'Results will open automatically at the result time.'}`, 'ok');
    await loadEx(); setTimeout(() => replace(() => resultsPage(x.id)), 900);
  } catch (e) { $$('#cp,#co').forEach(b => b.disabled = false); msg(m, esc(errText(e))); }
}

// ------------------------------------------------------------------ students
// v7.4 · quick search: type 2 letters → matching students appear at once.
// A light list (name, mobile, Gmail, roll) is kept on this admin device for 12 h; only students who joined after it are read again.
const SIDX = 'iq_sidx_v1';
async function stuIndex(force) {
  let c = null; try { c = JSON.parse(localStorage.getItem(SIDX) || 'null'); } catch (e) {}
  const pick = d => { const u = d.data(); return [d.id, u.name || '', u.mobile || '', u.email || '', u.roll || '', u.state || '', ms(u.createdAt) || 0]; };
  if (!c || force || Date.now() - c.t > 12 * 3600000) {
    const L = (await getDocs(collection(db, 'users'))).docs.map(pick); c = { t: Date.now(), L };
  } else {
    const nw = (await getDocs(query(collection(db, 'users'), where('createdAt', '>', Timestamp.fromMillis(c.t - 120000))))).docs.map(pick);
    const m = new Map(c.L.map(r => [r[0], r])); nw.forEach(r => m.set(r[0], r)); c = { t: Date.now(), L: [...m.values()], full: c.full || c.t };
  }
  try { localStorage.setItem(SIDX, JSON.stringify(c)); } catch (e) {}
  return c.L;
}
async function students() {
  mark('students');
  top('Students', dash);
  page(`<div class="card"><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><div style="flex:1;min-width:180px"><b style="font-size:16px">📋 All registered students</b><div class="tiny mut" id="cnt">Counting…</div></div>
      <button class="btn dk" id="all" type="button">Show all students</button></div></div>
    <div class="card"><input class="inp" id="q" placeholder="🔍 Type 2 letters: name / mobile / Gmail / roll" autocomplete="off" autocapitalize="off" spellcheck="false">
    <div class="tiny mut" style="margin-top:6px;display:flex;gap:8px;align-items:center"><span id="sst" style="flex:1">Loading student list…</span><button class="btn gh sm" id="srf" type="button">↻ Refresh</button></div></div><div id="sr"></div>`);
  let L = null;
  const row = r => `<button class="xc" type="button" data-u="${esc(r[0])}" style="width:100%;text-align:left;display:flex;gap:10px;align-items:center"><div style="width:36px;height:36px;border-radius:50%;background:var(--y);border:1.5px solid var(--ink);display:grid;place-items:center;font-weight:900;flex:none">${esc((r[1] || '?')[0].toUpperCase())}</div><div style="min-width:0"><b>${hl(r[1], Q)}</b>${r[4] ? ` <span class="tiny mut">${hl(r[4], Q)}</span>` : ''}<div class="tiny mut">${esc(r[5])} · ${hl(r[2], Q)} · ${hl(r[3], Q)}<br>Joined ${r[6] ? esc(fmtJ(r[6])) : '—'}</div></div></button>`;
  let Q = '';
  const hl = (t, q) => { t = String(t || ''); const i = q ? t.toLowerCase().indexOf(q) : -1; return i < 0 ? esc(t) : esc(t.slice(0, i)) + '<mark>' + esc(t.slice(i, i + q.length)) + '</mark>' + esc(t.slice(i + q.length)); };
  const draw = () => {
    const out = $('#sr'); if (!out) return; Q = $('#q').value.trim().toLowerCase();
    if (Q.length < 2) { out.innerHTML = ''; return; }
    if (!L) { out.innerHTML = '<div class="card center mut">Loading student list…</div>'; return; }
    const d = Q.replace(/\D/g, ''), sc = r => { const n = r[1].toLowerCase();
      return n.startsWith(Q) ? 0 : n.split(/\s+/).some(w => w.startsWith(Q)) ? 1 : n.includes(Q) ? 2 : (d.length >= 2 && r[2].includes(d)) ? 3 : r[3].toLowerCase().includes(Q) ? 4 : r[4].toLowerCase().includes(Q) ? 5 : -1; };
    const F = L.map(r => [sc(r), r]).filter(x => x[0] >= 0).sort((a, b) => a[0] - b[0] || a[1][1].localeCompare(b[1][1])).map(x => x[1]);
    out.innerHTML = F.length ? `<div class="tiny mut" style="margin:2px 4px 6px">${F.length} found${F.length > 40 ? ' · showing 40 – type more letters' : ''}</div>` + F.slice(0, 40).map(row).join('') : '<div class="card mut center">No student found.</div>';
    $$('#sr [data-u]').forEach(b => b.onclick = () => student(b.dataset.u));
  };
  const load = async force => { const st = $('#sst'); try { L = await stuIndex(force); if (st) st.textContent = `${L.length.toLocaleString('en-IN')} students ready · type 2+ letters`; draw(); }
    catch (e) { if (st) st.textContent = errText(e); } };
  let tm; $('#q').oninput = () => { clearTimeout(tm); tm = setTimeout(draw, 120); };
  $('#q').onkeydown = e => { if (e.key === 'Enter') draw(); };
  $('#srf').onclick = () => { $('#sst').textContent = 'Refreshing…'; load(true); };
  $('#q').focus(); load(false);
  let N = 0;
  getCountFromServer(collection(db, 'users')).then(c => { N = c.data().count; if ($('#cnt')) $('#cnt').textContent = `${N.toLocaleString('en-IN')} students · opens full list with Excel & Print (uses ${N.toLocaleString('en-IN')} reads of your free 50,000/day)`; }).catch(() => {});
  $('#all').onclick = allStudents;
}
async function allStudents(per0) {
  mark('allStudents', [per0]);
  top('All students', students); loading('Loading all students…');
  let L = [];
  try { L = (await getDocs(collection(db, 'users'))).docs.map(d => ({ uid: d.id, ...d.data() })); }
  catch (e) { page(`<div class="msg err">${esc(errText(e))}</div>`); return; }
  try { const n = await assignRolls(L); if (n) toast(`🎫 Roll numbers updated for ${n} student(s)`, 'ok'); } catch (e) {}
  let F = L, st = 'All', per = per0 || 'all', sort = 'new', PG = null, pf = 'all';   // v7.1: PG = { uid: progress status } after 📈 Load
  const states = ['All', ...[...new Set(L.map(u => u.state || '—'))].sort()];
  const jt = u => u.createdAt ? fmtJ(u.createdAt) : '—';
  const t0 = dayStart().getTime(), w0 = t0 - 6 * 86400000;
  const nT = L.filter(u => ms(u.createdAt) >= t0).length, nW = L.filter(u => ms(u.createdAt) >= w0).length;
  const draw = () => {
    const q = ($('#fq') ? $('#fq').value : '').trim().toLowerCase();
    F = L.filter(u => (st === 'All' || (u.state || '—') === st) && (per === 'all' || ms(u.createdAt) >= (per === 'today' ? t0 : w0))
      && (!q || [u.name, u.mobile, u.email, u.state, u.roll].some(v => String(v || '').toLowerCase().includes(q)))
      && (pf === 'all' || !PG || (PG[u.uid] && PG[u.uid].k) === pf));
    // newest first (students who joined before the joined-time update have no time → at the end)
    F.sort(sort === 'name' ? (a, b) => String(a.name || '').localeCompare(String(b.name || '')) : (a, b) => ms(b.createdAt) - ms(a.createdAt) || ms(b.updatedAt) - ms(a.updatedAt));
    const LIM = draw.lim || 200;
    $('#tb').innerHTML = F.slice(0, LIM).map((u, i) => `<tr data-u="${esc(u.uid)}" style="cursor:pointer"><td>${i + 1}</td><td style="white-space:nowrap">${esc(u.roll || '—')}</td><td><b>${esc(u.name || '')}</b>${u.hideName ? ' 🔒' : ''}</td><td>${esc(u.state || u.district || '')}</td><td>${esc(u.mobile || '')}</td><td>${esc(u.email || '')}</td><td style="white-space:nowrap">${esc(jt(u))}</td><td title="${PG && PG[u.uid] ? esc(PG[u.uid].why) : ''}">${PG && PG[u.uid] ? pBadge(PG[u.uid].k) : '<span class="mut">·</span>'}</td></tr>`).join('') || '<tr><td colspan="8" class="mut">No students.</td></tr>';
    if (F.length > LIM) $('#tb').insertAdjacentHTML('beforeend', `<tr><td colspan="8" class="center"><button class="btn gh sm" id="more" type="button">Show ${Math.min(200, F.length - LIM)} more (${F.length - LIM} left)</button></td></tr>`);
    if ($('#more')) $('#more').onclick = () => { draw.lim = LIM + 200; draw(); };
    $('#fc').textContent = `${F.length} of ${L.length} students`;
    $$('[data-u]').forEach(r => r.onclick = () => student(r.dataset.u));
  };
  page(`<div class="ast"><div><b>${L.length.toLocaleString('en-IN')}</b><small>Total</small></div><div><b class="up">+${nT}</b><small>Joined today</small></div><div><b class="up">+${nW}</b><small>Last 7 days</small></div></div>
    <div class="card" style="margin-top:10px"><input class="inp" id="fq" placeholder="🔍 Filter by name / mobile / Gmail / roll no.">
      <div class="g3" style="margin-top:8px"><select class="inp" id="fs">${states.map(s => `<option>${esc(s)}</option>`).join('')}</select>
        <select class="inp" id="fp"><option value="all">Joined: any time</option><option value="today" ${per === 'today' ? 'selected' : ''}>Joined today</option><option value="week" ${per === 'week' ? 'selected' : ''}>Last 7 days</option></select>
        <select class="inp" id="fo"><option value="new">Newest first</option><option value="name">Name A–Z</option></select></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px"><button class="btn dk sm" id="lpg" type="button">📈 Load progress status</button>
        <select class="inp" id="fpg" style="flex:1;min-width:170px;display:none"><option value="all">Progress: all</option>${Object.entries(PST).map(([k, p]) => `<option value="${k}">${p[0]} ${p[1]}</option>`).join('')}</select>
        <span class="tiny mut" id="pgn" style="flex-basis:100%">Checks each student's last 6 live mocks + practice mocks (about ${L.length.toLocaleString('en-IN')} + attempts reads). 🟢 Improving · 🟡 Steady · 🔴 Needs attention · ⚪ Inactive 14+ days · 🆕 New</span></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px"><b id="fc" class="small" style="flex:1"></b>
      <button class="btn gh sm" id="xl" type="button">⬇ Excel (CSV)</button><button class="btn dk sm" id="pr" type="button">🖨 Print / PDF</button></div>
      <div class="tiny mut" style="margin-top:6px">🔒 This list has mobile numbers &amp; Gmails – keep the Excel / PDF private. Tap a student to Give Pass / Reset / Block. “—” = joined before join-time was recorded.</div></div>
    <div class="tbl"><table><tr><th>#</th><th>Roll No.</th><th>Name</th><th>State</th><th>Mobile</th><th>Gmail</th><th>Joined</th><th>📈 Status</th></tr><tbody id="tb"></tbody></table></div>`);
  $('#lpg').onclick = async () => {
    const b = $('#lpg'); b.disabled = true; b.textContent = 'Checking…';
    try { PG = await loadAllProgress(L); const c = {}; Object.values(PG).forEach(r => c[r.k] = (c[r.k] || 0) + 1);
      b.textContent = '🔄 Refresh status'; $('#fpg').style.display = ''; $('#fpg').innerHTML = `<option value="all">Progress: all</option>${Object.entries(PST).map(([k, p]) => `<option value="${k}">${p[0]} ${p[1]} (${c[k] || 0})</option>`).join('')}`; $('#fpg').value = pf;
      $('#pgn').innerHTML = Object.entries(PST).map(([k, p]) => `${p[0]} ${p[1]}: <b>${c[k] || 0}</b>`).join(' · ') + ' — tap a student for the full 📈 Progress.'; draw(); }
    catch (e) { toast(errText(e), 'err'); b.textContent = '📈 Load progress status'; }
    b.disabled = false;
  };
  $('#fpg').onchange = e => { pf = e.target.value; draw.lim = 200; draw(); };
  $('#fq').oninput = () => { draw.lim = 200; draw(); }; $('#fs').onchange = e => { st = e.target.value; draw(); }; $('#fp').onchange = e => { per = e.target.value; draw(); }; $('#fo').onchange = e => { sort = e.target.value; draw(); };
  draw();
  $('#xl').onclick = () => csv('IQFORU_students.csv', [['#', 'Roll No.', 'Name', 'State', 'Mobile', 'Gmail', 'Joined', 'Updated', 'Progress', 'Progress detail']].concat(F.map((u, i) => [i + 1, u.roll || '', u.name || '', u.state || u.district || '', u.mobile || '', u.email || '', jt(u), u.updatedAt ? fmtJ(u.updatedAt) : '', PG && PG[u.uid] ? PST[PG[u.uid].k][1] : '', PG && PG[u.uid] ? PG[u.uid].why : ''])));
  $('#pr').onclick = () => {
    const P = document.getElementById('print');
    P.innerHTML = `<div class="ph"><img src="logo.png" alt=""><div><div style="font-weight:900;font-size:18px">IQ FOR U</div><div style="color:#666">Registered students${st !== 'All' ? ' · ' + esc(st) : ''}${per !== 'all' ? ' · ' + (per === 'today' ? 'joined today' : 'last 7 days') : ''}</div></div><div class="tag">${F.length} STUDENTS</div></div>
      <table class="qt2" style="margin-top:10px"><tr><th style="width:30px">#</th><th>Roll No.</th><th>Name</th><th>State</th><th>Mobile</th><th>Gmail</th><th>Joined</th></tr>
      ${F.map((u, i) => `<tr><td>${i + 1}</td><td>${esc(u.roll || '')}</td><td>${esc(u.name || '')}</td><td>${esc(u.state || u.district || '')}</td><td>${esc(u.mobile || '')}</td><td>${esc(u.email || '')}</td><td>${esc(jt(u))}</td></tr>`).join('')}</table>
      <div class="ft"><span>Private – admin only</span><span>Printed ${esc(new Date().toLocaleString('en-IN'))}</span></div>`;
    window.onafterprint = () => document.body.classList.remove('printing');
    const img = P.querySelector('img'), go = () => { document.body.classList.add('printing'); setTimeout(() => window.print(), 50); };
    if (img.complete) go(); else { img.onload = go; img.onerror = go; }
  };
}
// 🎫 Roll numbers like IQ26-48213 (v6.1: jumbled, so nobody can guess how many students joined). Never changed once given.
// n = joining serial (kept secret in settings/rollctr). x⁵ mod prime 89989 mixes the numbers; every n (up to 89988 students) gives a different 5-digit code.
const rollNo = n => { const P = 89989; let b = (n + 4321) % (P - 1) + 1, r = 1; for (let i = 0; i < 5; i++) r = (r * b) % P; return String(r + 10000); };
const rollOf = (n, t) => 'IQ' + String(new Date(t || Date.now()).getFullYear()).slice(2) + '-' + rollNo(n);
const OLDROLL = /^IQ(\d\d)-(\d{4})$/;   // v5.1 style IQ26-0001 → converted once to the jumbled style (same serial)
async function assignRolls(L) {
  const old = L.filter(u => OLDROLL.test(u.roll || '')), need = L.filter(u => !u.roll && u.name);
  if (!need.length && !old.length) return 0;
  const c = await getDoc(doc(db, 'settings', 'rollctr')), C0 = c.exists() ? c.data() : {};
  let n = Math.max(C0.n || 0, ...old.map(u => parseInt(u.roll.match(OLDROLL)[2], 10)));
  need.sort((a, b) => (ms(a.createdAt) || 0) - (ms(b.createdAt) || 0) || a.uid.localeCompare(b.uid));
  const W = [];
  old.forEach(u => { const m = u.roll.match(OLDROLL); u.roll = 'IQ' + m[1] + '-' + rollNo(parseInt(m[2], 10)); W.push(u); });
  need.forEach(u => { u.roll = rollOf(++n, ms(u.createdAt) || Date.now()); W.push(u); });
  for (let i = 0; i < W.length; i += 400) { const b = writeBatch(db); W.slice(i, i + 400).forEach(u => b.update(doc(db, 'users', u.uid), { roll: u.roll })); await b.commit(); }
  await setDoc(doc(db, 'settings', 'rollctr'), { n, v: 2, lastAt: Math.max(C0.lastAt || 0, ...L.map(u => ms(u.createdAt) || 0)) });
  return W.length;
}
async function student(uid) {
  mark('student', [uid]);
  top('Student', students); loading();
  if (!EX.length) { try { await loadEx(); } catch (e) {} }
  let u, blocked = false, pass = null; const rows = [];
  try {
    const s = await getDoc(doc(db, 'users', uid)); u = s.exists() ? s.data() : {};
    blocked = (await getDoc(doc(db, 'blocked', uid))).exists();
    const ps = await getDoc(doc(db, 'passes', uid)); pass = ps.exists() ? ps.data() : null;
    try { const ph = await getDoc(doc(db, 'photos', uid)); u._ph = ph.exists() ? ph.data().d : ''; } catch (e) {}
    try { const p = await getDoc(doc(db, 'pstats', uid)); u._ps = p.exists() ? p.data() : null; } catch (e) { u._ps = null; }
    await Promise.all(EX.filter(x => Date.now() >= ms(x.startAt)).map(async x => {
      const a = await getDoc(doc(db, 'attempts', x.id, 'u', uid)); if (!a.exists()) return;
      const r = await getDoc(doc(db, 'myresults', x.id, 'u', uid));
      rows.push({ x, a: a.data(), r: r.exists() ? r.data() : null });
    }));
  } catch (e) { page(`<div class="msg err">${esc(errText(e))}</div>`); return; }
  rows.sort((p, q) => ms(q.x.startAt) - ms(p.x.startAt));
  page(`<div class="card"><div style="display:flex;gap:10px;align-items:center">${u._ph ? `<img src="${esc(u._ph)}" alt="" style="width:54px;height:54px;border-radius:50%;object-fit:cover;border:1.5px solid var(--ink)">` : `<div style="width:44px;height:44px;border-radius:50%;background:var(--y);border:1.5px solid var(--ink);display:grid;place-items:center;font-weight:900;font-size:18px">${esc((u.name || '?')[0].toUpperCase())}</div>`}
      <div><b style="font-size:16px">${esc(u.name)}</b><div class="tiny mut">${esc(u.state)} · joined ${esc(fmtJ(u.createdAt))}${u.updatedAt ? ' · updated ' + esc(fmtD(u.updatedAt)) : ''}</div></div>${blocked ? '<span class="chip c-live" style="margin-left:auto">BLOCKED</span>' : '<span class="chip c-free" style="margin-left:auto">Active</span>'}</div>
      <div class="small" style="margin-top:10px;line-height:1.7">🎫 Roll No. <b>${esc(u.roll || '—')}</b><br>📱 ${esc(u.mobile || '')}<br>✉ ${esc(u.email || '')}</div>
      <label class="sw"><input type="checkbox" id="hn" ${u.hideName ? 'checked' : ''}> 🔒 Hide name in merit lists / Top 10 (shows “IQ Student 🔒”)</label>
      ${u._ph ? '<button class="btn red sm" id="rph" type="button" style="margin-top:8px">🖼 Remove profile photo</button>' : ''}</div>
    <div class="card" style="${passOn(pass) ? 'border:1.5px solid var(--ink);background:var(--y2)' : ''}"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:180px"><b>🎟 Monthly Pass</b><div class="small">${passTxt(pass)}</div>${pass && pass.note ? `<div class="tiny mut">Note: ${esc(pass.note)}</div>` : ''}</div>
      <button class="btn dk sm" id="gp" type="button">🎁 ${passOn(pass) ? 'Extend pass' : 'Give Pass'}</button><button class="btn sm" id="gnt" type="button">📚 Give notes</button>${pass ? '<button class="btn red sm" id="rp" type="button">Remove pass</button>' : ''}</div></div>
    ${progressCard(u, rows, u._ps)}
    <div class="tbl"><table><tr><th>Mock</th><th>Status</th><th class="n">Score</th><th class="n">Rank</th><th></th></tr>
      ${rows.map(o => `<tr><td>${esc(o.x.title)}</td><td>${o.a.submitted ? 'Submitted' : 'Not submitted'}</td><td class="n">${o.r ? o.r.score : '–'}</td><td class="n">${o.r ? '#' + o.r.rank : '–'}</td><td><button class="btn red sm" type="button" data-rs="${esc(o.x.id)}">Reset</button></td></tr>`).join('') || '<tr><td colspan="5" class="mut">No attempts.</td></tr>'}</table></div>
    <button class="btn ${blocked ? 'dk' : 'red'} block" id="bl" type="button" style="margin-top:12px">${blocked ? '✅ Unblock student' : '⛔ Block student'}</button>`);
  $$('[data-rs]').forEach(b => b.onclick = async () => { if (!await C.confirmBox('<h3 style="margin:0">Reset this attempt?</h3><p class="small">The student can write this mock again.</p>', 'Reset')) return; try { await resetAttempt(b.dataset.rs, uid); toast('Reset ✓', 'ok'); replace(() => student(uid)); } catch (e) { toast(errText(e), 'err'); } });
  $('#gp').onclick = () => givePass(uid, u, pass);
  $('#gnt').onclick = () => giveNotes(uid, u, pass);
  if ($('#pmsg')) $('#pmsg').onclick = () => progMsg(uid, u, u._pk);
  if ($('#rph')) $('#rph').onclick = async () => { if (!await C.confirmBox('<h3 style="margin:0">Remove this photo?</h3><p class="small">Use it for a wrong / unsuitable photo. The student can upload another one.</p>', 'Remove')) return;
    try { await deleteDoc(doc(db, 'photos', uid)); toast('Photo removed', 'ok'); replace(() => student(uid)); } catch (e) { toast(errText(e), 'err'); } };
  $('#hn').onchange = async e => { try { await updateDoc(doc(db, 'users', uid), { hideName: e.target.checked }); toast(e.target.checked ? 'Name hidden ✓ – applies from the next Calculate' : 'Name visible ✓', 'ok'); } catch (er) { e.target.checked = !e.target.checked; toast(errText(er), 'err'); } };
  if ($('#rp')) $('#rp').onclick = async () => { if (!await C.confirmBox(`<h3 style="margin:0">Remove ${esc(u.name)}'s pass?</h3><p class="small">🎟 Pass mocks will be locked for this student again.</p>`, 'Remove')) return;
    try { await deleteDoc(doc(db, 'passes', uid)); toast('Pass removed', 'ok'); replace(() => student(uid)); } catch (e) { toast(errText(e), 'err'); } };
  $('#bl').onclick = async () => {
    try { if (blocked) await deleteDoc(doc(db, 'blocked', uid)); else { if (!await C.confirmBox(`<h3 style="margin:0">Block ${esc(u.name)}?</h3><p class="small">They cannot start any new test.</p>`, 'Block')) return; await setDoc(doc(db, 'blocked', uid), { at: serverTimestamp(), name: u.name || '' }); }
      toast(blocked ? 'Unblocked ✓' : 'Blocked ✓', 'ok'); replace(() => student(uid)); } catch (e) { toast(errText(e), 'err'); }
  };
}

// ================================================================ v7.1 · 📈 Student progress (admin)
// status from the score % list (oldest → newest): last few mocks vs the few before them
const PST = { up: ['🟢', 'Improving', '#15803D', '#DCFCE7'], st: ['🟡', 'Steady', '#A16207', '#FEF9C3'], dn: ['🔴', 'Needs attention', '#B91C1C', '#FEE2E2'], in: ['⚪', 'Inactive', '#4B5563', '#F3F4F6'], nw: ['🆕', 'New', '#1D4ED8', '#DBEAFE'] };
const avgOf = a => a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0;
function progStatus(L, P, last) {   // L: live mock %, P: practice %, last: last active (ms)
  if (!L.length && !P.length) return { k: last && Date.now() - last > 14 * 86400000 ? 'in' : 'nw', why: 'No mock written yet' };
  if (last && Date.now() - last > 14 * 86400000) return { k: 'in', why: `No test for ${Math.floor((Date.now() - last) / 86400000)} days` };
  const live = L.length >= 2 || !P.length, S = live ? L : P, w = live ? 'live mocks' : 'practice mocks';
  if (S.length < 2) return S[0] < 35 ? { k: 'dn', why: `Only 1 ${w.slice(0, -1)} · ${Math.round(S[0])}%` } : { k: 'nw', why: `Only 1 ${w.slice(0, -1)} · ${Math.round(S[0])}%` };
  const c = Math.min(3, Math.ceil(S.length / 2)), now = avgOf(S.slice(-c)), before = avgOf(S.slice(Math.max(0, S.length - 2 * c), S.length - c)), d = Math.round(now - before);
  const why = `Last ${c} ${w}: ${Math.round(now)}% · before: ${Math.round(before)}% (${d >= 0 ? '+' : ''}${d})`;
  return { k: now < 35 || d <= -5 ? 'dn' : d >= 5 ? 'up' : 'st', why, now, d };
}
const pBadge = (k, big) => { const p = PST[k] || PST.nw; return `<span style="display:inline-block;white-space:nowrap;border-radius:99px;padding:${big ? '4px 12px' : '2px 8px'};font-weight:800;font-size:${big ? 14 : 11.5}px;color:${p[2]};background:${p[3]};border:1px solid ${p[2]}33">${p[0]} ${p[1]}</span>`; };
const xTot = x => x.total || (x.count || 0) * (x.mark || 1);
function lineSvg(P) {   // P: [{ v: my %, c: class avg % | null, l: label }]
  const W = 640, H = 170, l = 34, r = 12, t = 18, b = 30, n = P.length, X = i => l + (n === 1 ? (W - l - r) / 2 : i * (W - l - r) / (n - 1)), Y = v => t + (100 - Math.max(0, Math.min(100, v))) * (H - t - b) / 100;
  const C = P.filter(p => p.c != null);
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto" role="img" aria-label="Score trend">
    ${[0, 50, 100].map(v => `<line x1="${l}" x2="${W - r}" y1="${Y(v)}" y2="${Y(v)}" stroke="#E7E8EC"/><text x="${l - 5}" y="${Y(v) + 3}" text-anchor="end" font-size="10" fill="#6B7280">${v}%</text>`).join('')}
    ${C.length > 1 ? `<polyline points="${P.map((p, i) => p.c != null ? X(i) + ',' + Y(p.c) : '').filter(Boolean).join(' ')}" fill="none" stroke="#F59E0B" stroke-width="2" stroke-dasharray="5 4"/>` : ''}
    ${n > 1 ? `<polyline points="${P.map((p, i) => X(i) + ',' + Y(p.v)).join(' ')}" fill="none" stroke="#0F172A" stroke-width="2.5" stroke-linejoin="round"/>` : ''}
    ${P.map((p, i) => `<circle cx="${X(i)}" cy="${Y(p.v)}" r="4" fill="#0F172A"/><text x="${X(i)}" y="${Y(p.v) - 7}" text-anchor="middle" font-size="10" font-weight="700" fill="#0F172A">${Math.round(p.v)}%</text><text x="${X(i)}" y="${H - 10}" text-anchor="middle" font-size="9.5" fill="#6B7280">${esc(p.l)}</text>`).join('')}</svg>`;
}
// rows: [{ x, a, r }] from student(); ps: pstats doc data
function progressCard(u, rows, ps) {
  const live = rows.filter(o => o.r && xTot(o.x)).sort((p, q) => ms(p.x.startAt) - ms(q.x.startAt))
    .map(o => ({ t: o.x.title, at: ms(o.x.startAt), p: o.r.score / xTot(o.x) * 100, c: o.x.ravg != null ? o.x.ravg / xTot(o.x) * 100 : null, rank: o.r.rank, secs: o.r.secs || {}, acc: o.r.acc || 0 }));
  const M = (ps && ps.m) || {}, prac = Object.values(M).filter(v => v && v.t).sort((a, b) => (a.at || 0) - (b.at || 0));
  const P = prac.map(v => v.s / v.t * 100);
  const last = Math.max(0, ...rows.map(o => ms(o.a.savedAt) || 0), ...prac.map(v => v.at || 0), ms(u.lastAt) || 0);
  const S = progStatus(live.map(v => v.p), P, last);
  u._pk = S.k;
  // subject-wise accuracy (live sections + practice subjects)
  const sub = {};
  const add = (k, c, w) => { if (!k) return; const s = sub[k] = sub[k] || { c: 0, w: 0 }; s.c += c || 0; s.w += w || 0; };
  live.forEach(v => Object.entries(v.secs).forEach(([k, s]) => add(k, s.c, s.w)));
  prac.forEach(v => add(v.sub, v.cor, v.wrong));
  const SB = Object.entries(sub).filter(([, s]) => s.c + s.w > 0).map(([k, s]) => ({ k, a: Math.round(s.c / (s.c + s.w) * 100), n: s.c + s.w })).sort((a, b) => b.a - a.a);
  const weak = SB.length > 1 ? SB[SB.length - 1] : null, strong = SB.length > 1 ? SB[0] : null;
  const rv = Object.values((ps && ps.rv) || {}).reduce((t, a) => t + (a ? a.length : 0), 0);
  const best = live.length ? Math.round(Math.max(...live.map(v => v.p))) : null;
  const ago = last ? Math.floor((Date.now() - last) / 86400000) : null;
  const tr = live.slice(-10).map((v, i, A) => ({ v: v.p, c: v.c, l: 'M' + (live.length - A.length + i + 1) }));
  const ptr = prac.slice(-10).map((v, i, A) => ({ v: v.s / v.t * 100, c: null, l: 'P' + (prac.length - A.length + i + 1) }));
  return `<div class="card" id="prog"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b style="font-size:16px;flex:1">📈 Progress</b>${pBadge(S.k, 1)}</div>
    <div class="tiny mut" style="margin-top:4px">${esc(S.why)}</div>
    <div class="ast" style="margin-top:10px"><div><b>${live.length}</b><small>Live mocks</small></div><div><b>${live.length ? Math.round(avgOf(live.map(v => v.p))) + '%' : '–'}</b><small>Avg score</small></div><div><b>${best != null ? best + '%' : '–'}</b><small>Best score</small></div></div>
    <div class="ast" style="margin-top:8px"><div><b>${prac.length}</b><small>Practice mocks</small></div><div><b>${prac.length ? Math.round(avgOf(prac.map(v => v.acc || 0))) + '%' : '–'}</b><small>Practice accuracy</small></div><div><b style="font-size:${ago == null ? 22 : 17}px">${ago == null ? '–' : ago === 0 ? 'Today' : ago + 'd ago'}</b><small>Last active</small></div></div>
    ${tr.length ? `<div style="margin-top:12px"><b class="small">Live mock score % (last ${tr.length})</b> <span class="tiny mut">— black: student · <span style="color:#D97706">dashed: class average</span></span>${lineSvg(tr)}</div>` : ''}
    ${ptr.length > 1 ? `<div style="margin-top:6px"><b class="small">Practice score % (last ${ptr.length})</b>${lineSvg(ptr)}</div>` : ''}
    ${SB.length ? `<div style="margin-top:10px"><b class="small">Subject-wise accuracy</b>${SB.map(s => `<div style="display:flex;align-items:center;gap:8px;margin-top:6px"><div class="small" style="width:120px;flex:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(s.k)}</div>
      <div style="flex:1;height:12px;background:#F1F2F4;border-radius:99px;overflow:hidden"><div style="height:100%;width:${s.a}%;background:${s.a < 50 ? '#F87171' : s.a < 70 ? '#FBBF24' : '#4ADE80'}"></div></div><b class="small" style="width:42px;text-align:right">${s.a}%</b><span class="tiny mut" style="width:46px">${s.n} Q</span></div>`).join('')}</div>` : ''}
    ${weak || strong || prac.length ? `<div class="note" style="margin-top:10px;line-height:1.7">${strong ? `💪 Strong: <b>${esc(strong.k)}</b> (${strong.a}%)<br>` : ''}${weak ? `⚠️ Weak: <b>${esc(weak.k)}</b> (${weak.a}%)<br>` : ''}🔁 Practice re-attempts: <b>${prac.reduce((t, v) => t + (v.tries || 0), 0)}</b> · ✅ Wrong questions revised: <b>${rv}</b></div>` : ''}
    <button class="btn dk sm" id="pmsg" type="button" style="margin-top:10px">💬 Send a message to this student</button></div>`;
}
function progMsg(uid, u, k) {
  const f = (u.name || '').split(' ')[0];
  const T = { dn: `Hi ${f}, your last mock scores went down a little. Don't worry – revise your wrong questions and write one practice mock daily. You can do it! 💪`,
    in: `Hi ${f}, we miss you on IQ FOR U! New mocks are waiting – write one today and keep your preparation going. 💪`,
    up: `Super ${f}! 🎉 Your scores are improving. Keep the same practice – all the best!`, st: `Hi ${f}, good going! Push a little more – one extra practice mock daily will raise your score. 💪`, nw: `Hi ${f}, welcome to IQ FOR U! Start with a free practice mock today. 💪` };
  const o = C.sheet(`<h3 style="margin:0 0 4px">💬 Message to ${esc(u.name || '')}</h3><div class="tiny mut">Goes to the student's 🔔 inbox (and phone notification if ON).</div>
    <label class="l" for="pm1">Title</label><input class="inp" id="pm1" maxlength="60" value="${esc(k === 'up' ? '🎉 Great progress!' : '📈 Your progress')}">
    <label class="l" for="pm2">Message</label><textarea class="inp" id="pm2" rows="4" maxlength="400">${esc(T[k] || T.st)}</textarea>
    <button class="btn dk block" id="pm3" type="button" style="margin-top:12px">Send</button>`);
  o.querySelector('#pm3').onclick = async () => {
    const t = o.querySelector('#pm1').value.trim(), b = o.querySelector('#pm2').value.trim(); if (!t || !b) return;
    o.querySelector('#pm3').disabled = true;
    try { await personal(uid, { kind: 'msg', title: t.slice(0, 60), body: b.slice(0, 400), link: '#/results' }); o.remove(); toast('Message sent ✓', 'ok'); }
    catch (e) { o.querySelector('#pm3').disabled = false; toast(errText(e), 'err'); }
  };
}
// all-students list: one read per student (pstats) + last 6 calculated live mocks
async function loadAllProgress(L) {
  if (!EX.length) { try { await loadEx(); } catch (e) {} }
  const done = EX.filter(x => x.calcAt && xTot(x)).sort((a, b) => ms(b.startAt) - ms(a.startAt)).slice(0, 6).reverse();
  const live = {}, prac = {}, last = {};
  const [pss, ...mrs] = await Promise.all([getDocs(collection(db, 'pstats')), ...done.map(x => getDocs(collection(db, 'myresults', x.id, 'u')))]);
  pss.docs.forEach(d => { const m = d.data().m || {}, v = Object.values(m).filter(r => r && r.t).sort((a, b) => (a.at || 0) - (b.at || 0)); prac[d.id] = v.map(r => r.s / r.t * 100); last[d.id] = Math.max(0, ...v.map(r => r.at || 0)); });
  mrs.forEach((s, i) => { const x = done[i]; s.docs.forEach(d => { (live[d.id] = live[d.id] || []).push(d.data().score / xTot(x) * 100); last[d.id] = Math.max(last[d.id] || 0, ms(x.startAt)); }); });
  const R = {};
  L.forEach(u => { const lt = Math.max(last[u.uid] || 0, ms(u.lastAt) || 0); R[u.uid] = progStatus(live[u.uid] || [], prac[u.uid] || [], lt || (ms(u.createdAt) || 0)); });
  return R;
}

// ------------------------------------------------------------------ 🎟 Monthly Pass (admin gives; Razorpay later)
const passOn = p => !!(p && (p.until == null || Date.now() < ms(p.until)));
const passTxt = p => !p ? 'No pass' : p.until == null ? '<b style="color:var(--ok)">Active · no expiry</b>' : passOn(p) ? `<b style="color:var(--ok)">Active</b> till <b>${esc(fmtJ(p.until))}</b>` : `<b style="color:var(--no)">Expired</b> on ${esc(fmtJ(p.until))}`;
function givePass(uid, u, cur) {
  const on = passOn(cur);
  const o = C.sheet(`<h3 style="margin:0 0 4px">🎁 ${on ? 'Extend' : 'Give'} Monthly Pass</h3><div class="small mut">${esc(u.name || '')} · ${esc(u.email || '')}</div>
    ${on && cur.until != null ? `<div class="note">Current pass is valid till <b>${esc(fmtJ(cur.until))}</b>. New days are added after that date.</div>` : ''}
    <div class="tagc one" id="gd" style="margin-top:10px">${[[1, '1 day'], [3, '3 days'], [30, '30 days'], [90, '90 days'], [365, '365 days'], [0, 'No expiry']].map(([d, l]) => `<button type="button" data-d="${d}" class="${d === 30 ? 'on' : ''}">${l}</button>`).join('')}</div>
    <label class="l" for="gn">Note (optional – only admin sees)</label><input class="inp" id="gn" maxlength="80" placeholder="Special student / paid by UPI on 24 Nov">
    <label class="l" for="gm2">Message to student (optional – added to the 🎉 congratulations)</label><input class="inp" id="gm2" maxlength="200" placeholder="Keep practising daily!">
    <div class="tiny mut" id="gw" style="margin-top:6px"></div>
    <button class="btn dk block" id="gk" type="button" style="margin-top:12px">🎁 Give Pass</button>`);
  let days = 30;
  const base = () => on && cur.until != null ? ms(cur.until) : Date.now();
  const show = () => { o.querySelector('#gw').innerHTML = days ? `Valid till <b>${esc(fmtJ(base() + days * 86400000))}</b>` : 'Valid <b>forever</b> (until you remove it).'; };
  o.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { days = +b.dataset.d; o.querySelectorAll('[data-d]').forEach(z => z.classList.toggle('on', z === b)); show(); });
  show();
  o.querySelector('#gk').onclick = async () => {
    o.querySelector('#gk').disabled = true;
    try {
      await setDoc(doc(db, 'passes', uid), { until: days ? Timestamp.fromMillis(base() + days * 86400000) : null, days, note: o.querySelector('#gn').value.trim().slice(0, 80) || (cur && cur.note) || '',
        name: u.name || '', email: u.email || '', mobile: u.mobile || '', since: cur && cur.since ? cur.since : serverTimestamp(), at: serverTimestamp(), by: 'admin' });
      const till = days ? fmtJ(base() + days * 86400000) : '';
      try { await personal(uid, { kind: 'pass', title: on ? `🎟 Your Monthly Pass is extended!` : `🎉 Congratulations ${(u.name || '').split(' ')[0]}!`,
        body: (on ? 'Your IQ FOR U Monthly Pass is extended' : 'You got the IQ FOR U Monthly Pass') + (till ? ` – valid till ${till}.` : ' – no expiry.') + ' All 🎟 PASS mocks are open for you. All the best! 💪' + (o.querySelector('#gm2').value.trim() ? '\n\n' + o.querySelector('#gm2').value.trim().slice(0, 200) : ''), link: '#/profile' }); } catch (e) {}
      o.remove(); toast('🎟 Pass given ✓ Congratulations message sent 🎉', 'ok'); replace(() => student(uid));
    } catch (e) { o.querySelector('#gk').disabled = false; toast(errText(e), 'err'); }
  };
}
async function passesView(f) {
  mark('passes', [f]);
  top(f === 'soon' ? '⏳ Pass ends in 3 days' : f === 'on' ? '🎟 Active pass students' : 'Monthly Pass students', dash); loading();
  let P = [];
  try { P = (await getDocs(collection(db, 'passes'))).docs.map(d => ({ uid: d.id, ...d.data() })); } catch (e) { page(`<div class="msg err">${esc(errText(e))}</div>`); return; }
  if (f === 'on') P = P.filter(passOn); else if (f === 'soon') P = P.filter(p => passOn(p) && p.until != null && ms(p.until) - Date.now() < 3 * 86400000);
  P.sort((a, b) => (passOn(b) - passOn(a)) || (b.until == null) - (a.until == null) || ms(a.until) - ms(b.until));
  const act = P.filter(passOn).length, soon = P.filter(p => passOn(p) && p.until != null && ms(p.until) - Date.now() < 7 * 86400000).length;
  page(`<div class="ast"><div><b>${act}</b><small>Active passes</small></div><div><b style="color:var(--or)">${soon}</b><small>Expire in 7 days</small></div><div><b>${P.length - act}</b><small>Expired</small></div></div>
    ${f ? '<div class="card small" style="margin-top:10px">Showing: <b>' + (f === 'soon' ? 'passes ending in the next 3 days – remind them on WhatsApp to renew' : 'active passes only') + '</b> · <button class="link small" id="pa" type="button">Show all passes</button></div>' : ''}
    <div class="card small" style="margin-top:10px">To give a pass: <b>Students</b> → search the student → <b>🎁 Give Pass</b>. Online pass payment (Razorpay) comes later. <button class="btn dk sm" id="ps" type="button" style="margin-left:6px">👥 Students</button></div>
    <div class="tbl"><table><tr><th>Name</th><th>Mobile</th><th>Gmail</th><th>Status</th><th>Note</th></tr>
      ${P.map(p => `<tr data-u="${esc(p.uid)}" style="cursor:pointer"><td><b>${esc(p.name || '')}</b></td><td>${esc(p.mobile || '')}</td><td>${esc(p.email || '')}</td><td style="white-space:nowrap">${passTxt(p)}</td><td>${esc(p.note || '')}</td></tr>`).join('') || '<tr><td colspan="5" class="mut">No passes given yet.</td></tr>'}</table></div>`);
  $('#ps').onclick = students; if ($('#pa')) $('#pa').onclick = () => passesView();
  $$('[data-u]').forEach(r => r.onclick = () => student(r.dataset.u));
}

// ------------------------------------------------------------------ 🔔 Notifications
// notices/{id}  → everyone (aud 'all'), Monthly Pass students ('pass') or students who wrote one mock ('exam').
//                 'at' in the future = shown (and sent to phones) only at that time.
// inbox/{uid}/m → one student's own messages (pass given …). pushq/{id} → phone alert queue for one student.
// The Apps Script sender (IQ FOR U Notify) sends phone alerts for both every 5 minutes.
async function notice2(n) { return addDoc(collection(db, 'notices'), Object.assign({ pushed: false, at: Timestamp.now(), link: '#/home' }, n)); }
async function personal(uid, m) {
  const d = Object.assign({ at: Timestamp.now() }, m);
  await addDoc(collection(db, 'inbox', uid, 'm'), d);
  try { await addDoc(collection(db, 'pushq'), { to: uid, title: d.title, body: d.body, link: d.link || '#/home', at: d.at }); } catch (e) {}
}
async function announceMock(x) {
  const aud = needsPass(x) ? 'pass' : 'all', start = ms(x.startAt), soon = start > Date.now();
  await notice2({ kind: 'mock', aud, exam: x.id, link: '#/tests', title: '📢 New mock: ' + x.title,
    body: `${soon ? 'Opens ' + fmtDT(x.startAt) : 'LIVE now'} · ${x.count} questions · ${x.duration} min · ${needsPass(x) ? '🎟 Monthly Pass' : '🆓 FREE'}` });
  let live = x.liveNote || null, soonId = x.soonNote || null;
  if (start - 30 * 60000 > Date.now()) {   // v7: ⏰ reminder 30 minutes before it opens
    const nt = { kind: 'soon', aud, exam: x.id, link: '#/tests', title: '⏰ Starts in 30 minutes: ' + x.title, body: `Opens at ${new Date(start).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true })} · ${x.count} questions · ${x.duration} min. Get ready! 📚`, at: Timestamp.fromMillis(start - 30 * 60000), pushed: false };
    if (soonId) await setDoc(doc(db, 'notices', soonId), nt); else soonId = (await addDoc(collection(db, 'notices'), nt)).id;
  }
  if (soon) {
    const nt = { kind: 'live', aud, exam: x.id, link: '#/start/' + x.id, title: '⏰ ' + x.title + ' is LIVE now', body: 'The test is open. Tap to start – all the best! 💪', at: Timestamp.fromMillis(start), pushed: false };
    if (live) await setDoc(doc(db, 'notices', live), nt); else live = (await addDoc(collection(db, 'notices'), nt)).id;
  }
  await updateDoc(doc(db, 'exams', x.id), { notifiedAt: serverTimestamp(), liveNote: live, soonNote: soonId });
  x.notifiedAt = Date.now(); x.liveNote = live; x.soonNote = soonId;
}
async function notifyView() {
  mark('notify');
  top('Send notification', dash); loading();
  if (!EX.length) { try { await loadEx(); } catch (e) {} }
  let N = [];
  try { N = (await getDocs(query(collection(db, 'notices'), orderBy('at', 'desc'), limit(40)))).docs.map(d => ({ id: d.id, ...d.data() })); } catch (e) {}
  const audTxt = n => n.aud === 'pass' ? '🎟 Pass students' : n.aud === 'exam' ? '📝 ' + esc((EX.find(e => e.id === n.exam) || {}).title || 'one mock') : '👥 All students';
  page(`<div class="card"><div style="font-weight:800">🔔 New notification</div>
      <label class="l" for="nt1">Title</label><input class="inp" id="nt1" maxlength="60" placeholder="📢 Mock 2 this Sunday!">
      <label class="l" for="nb1">Message</label><textarea class="inp" id="nb1" rows="3" maxlength="300" placeholder="History + Polity · 100 questions · 10 AM. Be ready! 💪"></textarea>
      <div class="g2"><div><label class="l" for="na1">Send to</label><select class="inp" id="na1"><option value="all">👥 All students</option><option value="pass">🎟 Monthly Pass students</option>${EX.filter(x => Date.now() >= ms(x.startAt)).map(x => `<option value="x:${esc(x.id)}">📝 Wrote: ${esc(x.title)}</option>`).join('')}</select></div>
        <div><label class="l" for="nl1">When tapped, open</label><select class="inp" id="nl1"><option value="#/home">Home</option><option value="#/tests">Mock Tests</option><option value="#/results">My Results</option><option value="#/profile">Profile</option></select></div></div>
      <button class="btn dk block" id="ns1" type="button" style="margin-top:12px">🔔 Send now</button><div id="nm1"></div>
      <div class="tiny mut" style="margin-top:6px">Students see it in the app 🔔 bell. Students who turned on phone alerts also get it on their phone (within ~5 minutes, through the Apps Script sender).</div></div>
    <div class="sec">Sent &amp; scheduled (${N.length})</div>
    ${N.map(n => `<div class="card" style="padding:10px 12px"><div style="display:flex;gap:8px;align-items:flex-start"><div style="flex:1;min-width:0"><b>${esc(n.title)}</b><div class="small" style="white-space:pre-wrap">${esc(n.body || '')}</div>
      <div class="tiny mut" style="margin-top:3px">${audTxt(n)} · ${ms(n.at) > Date.now() ? '⏳ scheduled ' + esc(fmtDT(n.at)) : esc(fmtDT(n.at))} · ${n.pushed ? '📲 sent to phones' : '📲 phone: waiting'}</div></div>
      <button class="btn red sm" type="button" data-nd="${esc(n.id)}">🗑</button></div></div>`).join('') || '<div class="card mut">Nothing sent yet.</div>'}`);
  $('#ns1').onclick = async () => {
    const t = $('#nt1').value.trim(), b = $('#nb1').value.trim(), a = $('#na1').value;
    if (!t) return msg($('#nm1'), 'Write a title.');
    if (!await C.confirmBox(`<h3 style="margin:0 0 6px">Send this notification?</h3><p class="small"><b>${esc(t)}</b><br>${esc(b)}</p><p class="small mut">To: ${a === 'all' ? 'All students' : a === 'pass' ? 'Monthly Pass students' : 'students who wrote the mock'}</p>`, '🔔 Send')) return;
    $('#ns1').disabled = true;
    try { await notice2(Object.assign({ kind: 'admin', title: t.slice(0, 60), body: b.slice(0, 300), link: $('#nl1').value }, a.startsWith('x:') ? { aud: 'exam', exam: a.slice(2) } : { aud: a }));
      toast('🔔 Sent ✓', 'ok'); replace(notifyView); } catch (e) { $('#ns1').disabled = false; msg($('#nm1'), esc(errText(e))); }
  };
  $$('[data-nd]').forEach(b => b.onclick = async () => { if (!await C.confirmBox('<h3 style="margin:0">Delete this notification?</h3><p class="small">It disappears from the students\' 🔔 bell.</p>', 'Delete')) return;
    try { await deleteDoc(doc(db, 'notices', b.dataset.nd)); toast('Deleted', 'ok'); replace(notifyView); } catch (e) { toast(errText(e), 'err'); } });
}

// ------------------------------------------------------------------ 🏆 Top 10 image + WhatsApp message (for groups / Instagram)
function waText(x, R) {
  const L = (R.all || []).slice(0, 10), md = ['🥇', '🥈', '🥉'];
  return `🏆 *${x.title}* – Result\n\n` + L.map((t, i) => `${md[t.rank - 1] || t.rank + '.'} ${t.name}${t.state ? ' (' + t.state + ')' : ''} – ${t.score}/${R.total}`).join('\n') +
    `\n\nCongratulations to all toppers! 🎉\nCheck your score, rank & response sheet 👉 ${location.origin}\n${C.IG_HANDLE ? '📷 Follow @' + C.IG_HANDLE + ' for the next mock' : ''}`;
}
async function top10Image(x, R) {
  const L = (R.all || []).slice(0, 10); if (!L.length) return toast('No students yet.', 'info');
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const g = c.getContext('2d');
  g.fillStyle = '#FFE51F'; g.fillRect(0, 0, 1080, 1350);
  const logo = new Image(); logo.src = 'logo.png'; await new Promise(r => { logo.onload = r; logo.onerror = r; });
  try { g.drawImage(logo, 60, 50, 150, 150); } catch (e) {}
  g.fillStyle = '#111318'; g.font = '900 64px Inter, sans-serif'; g.fillText('IQ FOR U', 235, 125); g.font = '700 30px Inter, sans-serif'; g.fillText('Mocks for All Competitive Exams', 237, 172);
  g.fillRect(60, 240, 960, 1000);
  g.fillStyle = '#FFE51F'; g.textAlign = 'center'; g.font = '900 54px Inter, sans-serif'; g.fillText('🏆 TOP 10 🏆', 540, 315);
  g.fillStyle = '#BFC3CC'; g.font = '600 32px Inter, sans-serif'; g.fillText(x.title.length > 46 ? x.title.slice(0, 45) + '…' : x.title, 540, 365);
  const md = ['🥇', '🥈', '🥉'];
  L.forEach((t, i) => {
    const y = 445 + i * 78; g.textAlign = 'left';
    if (i % 2 === 0) { g.fillStyle = '#1C1F26'; g.fillRect(90, y - 50, 900, 72); }
    g.fillStyle = t.rank <= 3 ? '#FFE51F' : '#fff'; g.font = '900 38px Inter, sans-serif'; g.fillText(md[t.rank - 1] || '#' + t.rank, 110, y);
    g.fillStyle = '#fff'; g.font = '800 36px Inter, sans-serif'; const nm = t.name.length > 22 ? t.name.slice(0, 21) + '…' : t.name; g.fillText(nm, 220, y);
    const w = g.measureText(nm).width; g.fillStyle = '#9CA3AF'; g.font = '600 24px Inter, sans-serif';
    if (t.state && 220 + w + 16 + g.measureText(t.state).width < 880) g.fillText(t.state, 220 + w + 16, y);
    g.textAlign = 'right'; g.fillStyle = '#FFE51F'; g.font = '900 38px Inter, sans-serif'; g.fillText(String(t.score), 965, y);
  });
  g.textAlign = 'center'; g.fillStyle = '#111318'; g.font = '900 40px Inter, sans-serif'; g.fillText('Congratulations! 🎉  Next mock: ' + location.host, 540, 1295);
  c.toBlob(async b => {
    const f = new File([b], 'IQFORU-top10.png', { type: 'image/png' });
    try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], text: waText(x, R) }); return; } } catch (e) { if (e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'IQFORU-top10.png'; a.click(); toast('Top 10 image downloaded – share it on WhatsApp / Instagram 📸', 'ok');
  }, 'image/png');
}

// ------------------------------------------------------------------ 📚 PRACTICE LIBRARY (admin)
const PG = { gs: { n: 'General Studies', e: '📚' }, sci: { n: 'General Science', e: '🔬' }, apt: { n: 'Aptitude', e: '🧮' }, ca: { n: 'Current Affairs', e: '📰' }, mix: { n: 'Combined Mocks', e: '🎯' } };
const DEF_SUBJ = { gs: ['History', 'Geography', 'Polity', 'Economics', 'Art & Culture', 'EVS'], sci: ['Physics', 'Chemistry', 'Biology'], apt: ['Maths', 'Reasoning', 'Computer'], mix: ['OSSSC Full Mock', 'SSC Full Mock', 'Railway Full Mock'] };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const pSubjects = (g, P) => g === 'ca' ? [] : ((P.psubj && P.psubj[g] && P.psubj[g].length) ? P.psubj[g] : DEF_SUBJ[g]);
const pYears = P => (P.cayears && P.cayears.length ? P.cayears : [2026]).map(Number).sort((a, b) => b - a);
const pName = (g, s) => g === 'ca' ? (MONTHS[+s.split('-')[1] - 1] || s) + ' ' + s.split('-')[0] : s;
const defMin = n => n <= 30 ? 20 : n <= 50 ? 30 : n <= 100 ? 60 : Math.round(n * 0.6);
const owner = () => ROLE === 'owner';
const pubOK = () => owner() || !!TEAMDOC.canPubMock;   // v7: owner, or team member allowed to publish mocks
const pFreeN = P => { const n = parseInt(P.pfree, 10); return n >= 0 ? n : 3; };   // ⚙️ Settings → Free mocks per subject (default 3)
const isFreeP = (x, P) => x.access === 'free' || x.no <= pFreeN(P);
// published practice mocks are listed in settings/pindex (students read the whole library with ONE read)
const pEntry = (id, d) => Object.assign({ id, g: d.g, s: d.s, no: d.no, ch: d.ch || '', c: d.count, d: d.duration, m: d.mark, n: d.neg, a: d.access, t: d.title }, d.arch ? { x: 1 } : {});   // x = old set (after ✂️ Re-split)
async function pIndexPatch(changes) {   // changes: { id: data | null }
  const s = await getDoc(doc(db, 'settings', 'pindex')); let L = s.exists() ? (s.data().list || []) : [];
  Object.entries(changes).forEach(([id, d]) => { const old = L.find(e => e.id === id); L = L.filter(e => e.id !== id); if (d && d.published) L.push(Object.assign(pEntry(id, d), { at: (old && old.at) || Date.now() })); });   // v7.5.4: at = first published (🆕 on Home)
  L.sort((a, b) => (a.g + a.s).localeCompare(b.g + b.s) || a.no - b.no);
  await setDoc(doc(db, 'settings', 'pindex'), { list: L, updatedAt: serverTimestamp() });
}
async function pIndexRebuild() {
  const [s, o] = await Promise.all([getDocs(query(collection(db, 'pexams'), where('published', '==', true))), getDoc(doc(db, 'settings', 'pindex'))]);
  const AT = Object.fromEntries(((o.exists() && o.data().list) || []).map(e => [e.id, e.at]));
  const L = s.docs.map(d => Object.assign(pEntry(d.id, d.data()), AT[d.id] ? { at: AT[d.id] } : {})).sort((a, b) => (a.g + a.s).localeCompare(b.g + b.s) || a.no - b.no);
  await setDoc(doc(db, 'settings', 'pindex'), { list: L, updatedAt: serverTimestamp() });
  return L.length;
}
async function practiceAdmin(g) {
  mark('practice', [g || null]);
  top('📚 Practice Library', dash); loading();
  const P = await readPub(); g = g || 'gs';
  let L = [];
  try { L = (await getDocs(query(collection(db, 'pexams'), where('g', '==', g)))).docs.map(d => ({ id: d.id, ...d.data() })); } catch (e) { page(`<div class="msg err">${esc(errText(e))}</div>`); return; }
  const subs = g === 'ca' ? pYears(P).flatMap(y => MONTHS.map((m, i) => y + '-' + String(i + 1).padStart(2, '0'))) : pSubjects(g, P);
  page(`<div class="tabs">${Object.keys(PG).map(k => `<button type="button" data-g="${k}" class="${k === g ? 'on' : ''}">${PG[k].e} ${PG[k].n}</button>`).join('')}</div>
    <div class="card small">Each subject: <b>${pFreeN(P) === 1 ? 'Mock 1' : 'first ' + pFreeN(P) + ' mocks'} = FREE</b> (change in ⚙️ Settings), others need the Monthly Pass. ${pubOK() ? 'Drafts from your team wait here (and in 📝 Drafts) until you <b>Publish</b>.' : 'You save mocks as <b>Draft</b>; the owner checks and publishes.'}
      ${owner() ? '<button class="link tiny" id="rbi" type="button" style="margin-left:6px">🔄 Repair student list</button>' : ''}</div>
    ${subs.map(s => { const M = L.filter(x => x.s === s && !x.arch), pub = M.filter(x => x.published).length, dr = M.length - pub;
      return `<button type="button" class="xc" data-s="${esc(s)}" style="width:100%;text-align:left;display:flex;align-items:center;gap:10px"><b style="flex:1">${esc(pName(g, s))}</b><span class="tiny mut">${pub} published${dr ? ` · <b style="color:var(--or)">${dr} draft</b>` : ''}</span><span>›</span></button>`; }).join('')}
    ${g !== 'ca' && owner() ? '<div class="tiny mut" style="margin-top:6px">＋ Add subjects in ⚙️ Settings → 📚 Practice subjects.</div>' : ''}`);
  $$('[data-g]').forEach(b => b.onclick = () => replace(() => practiceAdmin(b.dataset.g)));
  $$('[data-s]').forEach(b => b.onclick = () => practiceSubject(g, b.dataset.s));
  if ($('#rbi')) $('#rbi').onclick = async () => { try { const n = await pIndexRebuild(); toast(`✓ Student list rebuilt – ${n} published mocks`, 'ok'); } catch (e) { toast(errText(e), 'err'); } };
}
async function practiceSubject(g, s) {
  mark('psubj', [g, s]);
  top(pName(g, s), () => practiceAdmin(g)); loading();
  let L = [];
  let OLD = [];
  try { L = (await getDocs(query(collection(db, 'pexams'), where('g', '==', g), where('s', '==', s)))).docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => a.no - b.no); }
  catch (e) { page(`<div class="msg err">${esc(errText(e))}</div>`); return; }
  OLD = L.filter(x => x.arch); L = L.filter(x => !x.arch);   // ✂️ old set after a re-split (kept as backup)
  const next = (L.reduce((m, x) => Math.max(m, x.no), 0) || 0) + 1, P = await readPub();
  page(`<div class="impb" style="grid-template-columns:repeat(${owner() ? 4 : 3},1fr)"><button class="btn dk sm" id="pn" type="button">＋ New mock</button><button class="btn gh sm" id="pbx" type="button">📊 Bulk Excel</button><button class="btn gh sm" id="pqb" type="button">🗂 Question Bank</button>${owner() ? '<button class="btn gh sm" id="prs" type="button">✂️ Re-split</button>' : ''}</div>
    ${OLD.length && owner() ? `<div class="msg info" style="margin-top:0">🗄 Old set: <b>${OLD.length}</b> mocks kept as backup (students still see their old scores). <button class="btn gh sm" id="pro" type="button">↩ Restore old set</button></div>` : ''}
    ${L.map(x => `<div class="xc"><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><b>Mock ${x.no}</b>${x.ch ? `<span class="tiny mut">${esc(x.ch)}</span>` : ''}
        ${isFreeP(x, P) ? '<span class="chip c-free">FREE</span>' : '<span class="chip c-pass">🎟 PASS</span>'}${x.published ? '<span class="chip c-free">Published</span>' : '<span class="chip c-paid">Draft</span>'}</div>
      <div class="meta"><span>${x.count} Q · ${x.duration} min · +${x.mark} / −${x.neg}</span>${x.createdBy ? `<span>✏️ ${esc(x.createdBy)}</span>` : ''}</div>
      <div class="acts"><button class="btn gh sm" type="button" data-pe="${esc(x.id)}">✏️ Edit</button><button class="btn gh sm" type="button" data-pv="${esc(x.id)}">👁 Preview</button>${owner() && x.published ? `<button class="btn gh sm" type="button" data-pa="${esc(x.id)}">👥 <span data-pac="${esc(x.id)}">…</span></button>` : ''}
        ${pubOK() ? `<button class="btn ${x.published ? 'gh' : ''} sm" type="button" data-pp="${esc(x.id)}">${x.published ? 'Hide' : '✅ Publish'}</button>` : ''}${owner() ? `<button class="btn red sm" type="button" data-pd="${esc(x.id)}">🗑</button>` : ''}</div></div>`).join('') || '<div class="card mut">No mocks yet. Tap <b>＋ New mock</b>, <b>📊 Bulk Excel</b> or <b>🗂 Question Bank</b>.</div>'}
    ${pubOK() && L.some(x => !x.published) ? '<button class="btn block" id="pall" type="button" style="margin-top:8px">✅ Publish all drafts</button>' : ''}`);
  if ($('#prs')) $('#prs').onclick = () => reSplit(g, s, L);
  if ($('#pro')) $('#pro').onclick = () => reSplitRestore(g, s, L, OLD);
  $('#pn').onclick = () => pEdit(null, { g, s, no: next });
  $('#pbx').onclick = () => pBulk(g, s, L);
  $('#pqb').onclick = () => pBank(g, s, L);
  $$('[data-pe]').forEach(b => b.onclick = () => { const x = L.find(z => z.id === b.dataset.pe); if (!pubOK() && x.published) return toast('Only the owner (or a team member with 🚀 Publish rights) can edit a published mock.', 'info'); pEdit(x.id, x); });
  $$('[data-pv]').forEach(b => b.onclick = () => pPreview(b.dataset.pv, L.find(z => z.id === b.dataset.pv)));
  // v7.5.4 · 👥 how many students wrote each practice mock (1 count read per mock) → tap for the list
  $$('[data-pa]').forEach(b => b.onclick = () => pAttempts(L.find(z => z.id === b.dataset.pa)));
  $$('[data-pac]').forEach(el => getCountFromServer(collection(db, 'pattempts', el.dataset.pac, 'u')).then(c => { el.textContent = c.data().count + ' wrote'; }).catch(() => { el.textContent = 'Attempts'; }));
  $$('[data-pp]').forEach(b => b.onclick = async () => { const x = L.find(z => z.id === b.dataset.pp);
    try { await updateDoc(doc(db, 'pexams', x.id), { published: !x.published, updatedAt: serverTimestamp() }); x.published = !x.published; await pIndexPatch({ [x.id]: x }); toast(x.published ? 'Published ✓ Students can see it' : 'Hidden ✓', 'ok'); replace(() => practiceSubject(g, s)); }
    catch (e) { toast(errText(e), 'err'); } });
  $$('[data-pd]').forEach(b => b.onclick = async () => { const x = L.find(z => z.id === b.dataset.pd);
    if (!await C.confirmBox(`<h3 style="margin:0 0 6px">Delete Mock ${x.no}?</h3><p class="small">Questions and answers of this practice mock will be deleted.</p>`, 'Delete')) return;
    try { const bt = writeBatch(db); bt.delete(doc(db, 'pexams', x.id, 'paper', 'main')); bt.delete(doc(db, 'pexams', x.id, 'akey', 'main')); bt.delete(doc(db, 'pexams', x.id)); await bt.commit(); await pIndexPatch({ [x.id]: null }); try { await qhForget(g, s, x.id); } catch (e2) {} toast('Deleted', 'ok'); replace(() => practiceSubject(g, s)); }
    catch (e) { toast(errText(e), 'err'); } });
  if ($('#pall')) $('#pall').onclick = async () => {
    const D = L.filter(x => !x.published); if (!await C.confirmBox(`<h3 style="margin:0 0 6px">Publish ${D.length} drafts?</h3><p class="small">Check the questions first (👁 Preview).</p>`, 'Publish')) return;
    try { const bt = writeBatch(db); D.forEach(x => { bt.update(doc(db, 'pexams', x.id), { published: true, updatedAt: serverTimestamp(), pubBy: auth.currentUser.email }); x.published = true; }); await bt.commit();
      await pIndexPatch(Object.fromEntries(D.map(x => [x.id, x]))); toast(`✓ ${D.length} mocks published`, 'ok'); replace(() => practiceSubject(g, s)); } catch (e) { toast(errText(e), 'err'); }
  };
}
// v7.5.4 · 👥 practice mock → who wrote it (first attempts) + score, Excel
async function pAttempts(x) {
  const o = C.sheet('<div class="center mut">Loading…</div>');
  try {
    const [as, ks] = await Promise.all([getDocs(collection(db, 'pattempts', x.id, 'u')), getDoc(doc(db, 'pexams', x.id, 'akey', 'main'))]);
    const key = ks.exists() ? ks.data().ans || {} : {}, m = Number(x.mark) || 1, n = Number(x.neg) || 0;
    const R = as.docs.map(d => { const a = d.data(), an = a.answers || {}; let c = 0, w = 0; Object.entries(an).forEach(([q, v]) => { if (!v) return; if (v === key[q]) c++; else w++; });
      return { name: a.name || '', state: a.state || '', at: a.startedAt, sub: !!a.submitted, c, w, sc: r2(c * m - w * n) }; })
      .sort((a, b) => (b.sub - a.sub) || b.sc - a.sc);
    const done = R.filter(r => r.sub).length, avg = done ? r2(R.filter(r => r.sub).reduce((t, r) => t + r.sc, 0) / done) : 0;
    o.querySelector('.sheet').innerHTML = `<h3 style="margin:0 0 4px">👥 ${esc(x.title || ('Mock ' + x.no))}</h3>
      <div class="ast"><div><b>${R.length}</b><small>Wrote</small></div><div><b>${done}</b><small>Submitted</small></div><div><b>${avg}</b><small>Avg / ${r2(x.count * m)}</small></div></div>
      <div class="tiny mut" style="margin:6px 0">First attempts only (re-attempts not counted) · highest score first</div>
      <button class="btn gh sm" id="pax" type="button" style="margin-bottom:8px">⬇ Excel (CSV)</button>
      <div style="max-height:55vh;overflow:auto"><div class="tbl"><table><tr><th>#</th><th>Name</th><th>State</th><th>Date</th><th class="n">Score</th><th class="n">✓ / ✗</th></tr>
      ${R.map((r, i) => `<tr><td>${i + 1}</td><td><b>${esc(r.name)}</b></td><td>${esc(r.state)}</td><td class="tiny">${r.at ? esc(fmtDT(r.at)) : '–'}</td><td class="n">${r.sub ? '<b>' + r.sc + '</b>' : '<span class="chip c-paid">not submitted</span>'}</td><td class="n tiny">${r.c} / ${r.w}</td></tr>`).join('') || '<tr><td colspan="6" class="mut">Nobody wrote this mock yet.</td></tr>'}</table></div></div>`;
    o.querySelector('#pax').onclick = () => csv(String(x.title || 'practice').replace(/[^\w]+/g, '_') + '_attempts.csv', [['#', 'Name', 'State', 'Date', 'Submitted', 'Score', 'Correct', 'Wrong']].concat(R.map((r, i) => [i + 1, r.name, r.state, r.at ? fmtDT(r.at) : '', r.sub ? 'Yes' : 'No', r.sc, r.c, r.w])));
  } catch (e) { o.remove(); toast(errText(e), 'err'); }
}
const pid = (g, s, no) => ('p-' + g + '-' + s.toLowerCase().replace(/[^a-z0-9]+/g, '') + '-' + no + '-' + Math.random().toString(36).slice(2, 5));
// write one practice mock (doc + paper + answer key) in a batch
function pWrite(b, id, meta, qs) {
  const paper = qs.map((q, i) => ({ id: 'q' + (i + 1), sec: q.sec || meta.s, topic: q.topic || '', q: q.q, o: q.o }));
  const ans = {}, exp = {}; qs.forEach((q, i) => { ans['q' + (i + 1)] = q.ans; if (q.exp) exp['q' + (i + 1)] = q.exp; });
  const d = Object.assign({ count: qs.length, total: r2(qs.length * meta.mark), updatedAt: serverTimestamp(), updatedBy: auth.currentUser.email }, meta);
  b.set(doc(db, 'pexams', id), d); b.set(doc(db, 'pexams', id, 'paper', 'main'), { questions: paper }); b.set(doc(db, 'pexams', id, 'akey', 'main'), { ans, exp });
  return d;
}
async function pEdit(id, x) {
  mark('pedit', [id, x]);
  top(id ? `Edit · ${pName(x.g, x.s)} Mock ${x.no}` : `New · ${pName(x.g, x.s)}`, () => practiceSubject(x.g, x.s)); loading();
  let tsv = '';
  if (id) { try { const [p, k] = await Promise.all([getDoc(doc(db, 'pexams', id, 'paper', 'main')), getDoc(doc(db, 'pexams', id, 'akey', 'main'))]);
    tsv = toTSV(p.exists() ? p.data().questions : [], k.exists() ? k.data().ans : {}, k.exists() ? k.data().exp || {} : {}); } catch (e) { toast(errText(e), 'err'); } }
  page(`<div class="card"><div class="g3"><div><label class="l" for="pno">Mock No.</label><input class="inp" id="pno" type="number" min="1" value="${x.no || 1}"></div><div style="grid-column:span 2"><label class="l" for="pch">Chapter (optional)</label><input class="inp" id="pch" maxlength="40" value="${esc(x.ch || '')}" placeholder="Ancient India"></div></div>
    <div class="g3"><div><label class="l" for="du">Minutes</label><input class="inp" id="du" type="number" min="5" max="300" value="${x.duration || ''}" placeholder="auto"></div><div><label class="l" for="mk">+ Mark</label><input class="inp" id="mk" type="number" step="0.25" min="0.25" value="${x.mark || 1}"></div><div><label class="l" for="ng">− Neg</label><input class="inp" id="ng" type="number" step="0.05" min="0" value="${x.neg ?? 0.25}"></div></div>
    <label class="l" for="ac">Access</label><select class="inp" id="ac"><option value="pass" ${x.access !== 'free' ? 'selected' : ''}>Automatic – first mocks free, others 🎟 Pass (⚙️ Settings)</option><option value="free" ${x.access === 'free' ? 'selected' : ''}>🆓 Always FREE (any mock number)</option></select>
    <label class="l">Add questions (30 / 50 / 100 – any number)</label>
    <div class="impb"><button class="btn gh sm" type="button" id="ipdf">📄 Import PDF</button><button class="btn gh sm" type="button" id="ixl">📊 Import Excel</button><button class="btn gh sm" type="button" id="itx">📋 Paste text</button><button class="btn sm" type="button" id="ied">👁 Preview &amp; edit</button></div>
    <input type="file" id="fpdf" accept="application/pdf,.pdf" class="hide"><input type="file" id="fxl" accept=".xlsx,.xls,.csv" class="hide">
    <label class="l" for="qs">Questions (Section | Topic | Question | A | B | C | D | Answer | Explanation – last column optional)</label>
    <textarea class="inp tsv" id="qs" spellcheck="false">${esc(tsv)}</textarea><div id="pv"></div>
    ${pubOK() ? `<label class="sw"><input type="checkbox" id="pb" ${x.published ? 'checked' : ''}> Published (students can see it)</label>` : '<div class="tiny mut" style="margin-top:8px">💾 Saved as <b>Draft</b> – the owner will check and publish.</div>'}
    <div class="tiny mut" style="margin-top:6px">🔁 Questions already in another mock of this subject go to the <b>Repeated</b> folder (you can still add them from there).</div>
    <button class="btn dk block" id="sv" type="button" style="margin-top:14px">💾 ${pubOK() ? 'Save' : 'Save Draft'}</button><div id="sm"></div></div>`);
  const preview = () => { const { qs, errs } = toQuestions($('#qs').value), ans = { A: 0, B: 0, C: 0, D: 0 }; qs.forEach(q => ans[q.ans]++);
    $('#pv').innerHTML = `<div class="msg ${errs.length ? 'err' : (qs.length ? 'ok' : 'info')}"><b>${qs.length}</b> questions · ${qs.filter(q => q.exp).length} explanations · Answers A${ans.A} B${ans.B} C${ans.C} D${ans.D}${qs.length && !$('#du').value ? ` · ⏱ ${defMin(qs.length)} min (auto)` : ''}${errs.length ? '<br>' + errs.slice(0, 8).map(esc).join('<br>') : ''}</div>`; return { qs, errs }; };
  $('#qs').oninput = preview; $('#du').oninput = preview; preview(); importButtons(preview);
  $('#sv').onclick = async () => {
    const { qs, errs } = preview(), m = $('#sm'), no = parseInt($('#pno').value, 10), mark2 = Number($('#mk').value), neg = Number($('#ng').value);
    if (!(no >= 1)) return msg(m, 'Mock No. must be 1 or more.');
    if (!qs.length || errs.length) return msg(m, 'Fix the questions first (see the red box).');
    if (qs.length > 100) return msg(m, `A practice mock can have at most <b>100</b> questions (now ${qs.length}). To split many questions into mocks, go back and use <b>🗂 Question Bank</b>.`);
    if (!(mark2 > 0) || neg < 0) return msg(m, 'Check + Mark and − Neg.');
    const duration = parseInt($('#du').value, 10) || defMin(qs.length), pubd = pubOK() ? $('#pb').checked : false, nid = id || pid(x.g, x.s, no);
    $('#sv').disabled = true;
    try {
      // 🔁 repeated questions (already in another mock of this subject) → Repeated folder
      const H = await qhGet(x.g, x.s), keep = [], dup = [], seen = new Set();
      qs.forEach(q => { const h = qh(q.q), at = H.m[h]; if ((at && !at.startsWith(nid + '#')) || seen.has(h)) dup.push({ q, at: seen.has(h) ? 'same list' : at }); else { seen.add(h); keep.push(q); } });
      if (!keep.length) { $('#sv').disabled = false; return msg(m, `All ${qs.length} questions are already in other mocks of this subject. Nothing saved – see 🔁 Repeated folder.`); }
      if (dup.length && !await C.confirmBox(`<h3 style="margin:0 0 6px">🔁 ${dup.length} repeated question${dup.length > 1 ? 's' : ''}</h3><p class="small">They are already in other mocks of ${esc(pName(x.g, x.s))}. They will go to the <b>Repeated</b> folder and this mock is saved with <b>${keep.length}</b> questions.</p>`, 'Continue')) { $('#sv').disabled = false; return; }
      const meta = { title: pName(x.g, x.s) + ' · Mock ' + no, g: x.g, s: x.s, no, ch: $('#pch').value.trim(), duration: parseInt($('#du').value, 10) || defMin(keep.length), mark: mark2, neg, access: $('#ac').value, published: pubd, createdBy: x.createdBy || auth.currentUser.email,
        ...(pubd && !x.published ? { pubBy: auth.currentUser.email } : {}) };
      const b = writeBatch(db); const d = pWrite(b, nid, meta, keep); repAdd(b, x.g, x.s, dup, 'Mock ' + no); await b.commit();
      if (pubOK()) await pIndexPatch({ [nid]: d });
      try { await qhSet(x.g, x.s, { [nid]: { no, qs: keep } }, true); } catch (e2) {}
      msg(m, 'Saved ✓' + (dup.length ? ` · ${dup.length} repeated → 🔁 Repeated folder` : ''), 'ok'); setTimeout(() => replace(() => practiceSubject(x.g, x.s)), 900); }
    catch (e) { $('#sv').disabled = false; msg(m, esc(errText(e))); }
  };
}
async function pPreview(id, x) {
  try { const [p, k] = await Promise.all([getDoc(doc(db, 'pexams', id, 'paper', 'main')), getDoc(doc(db, 'pexams', id, 'akey', 'main'))]);
    const qs = p.exists() ? p.data().questions : []; if (!qs.length) return toast('No questions.', 'info');
    $('#top').classList.add('hide'); C.runExam({ x: { id, title: x.title + ' (preview)', mark: x.mark, neg: x.neg, duration: x.duration }, qs, ans: {}, marked: new Set(), visited: new Set(), end: Date.now() + 3600000, preview: true, key: k.exists() ? k.data().ans : {}, back: () => { $('#top').classList.remove('hide'); practiceSubject(x.g, x.s); } });
  } catch (e) { toast(errText(e), 'err'); }
}
// 📊 Bulk Excel: Mock No | Chapter | Question | A | B | C | D | Answer | Explanation  → many mocks at once
function bulkRows(rows) {
  rows = rows.map(r => (r || []).map(v => String(v ?? '').trim())).filter(r => r.some(Boolean));
  if (rows.length && /mock/i.test(rows[0][0] || '') && !/^\d+$/.test(rows[0][0])) rows = rows.slice(1);
  const out = [], errs = [];
  rows.forEach((c, i) => { const no = parseInt(c[0], 10), o = c.slice(3, 7), ans = ansOf(c[7], o);
    if (!(no >= 1)) return errs.push(`Row ${i + 1}: Mock No missing`);
    if (!c[2] || o.some(v => !v) || !ans) return errs.push(`Row ${i + 1}: question / option / answer missing`);
    out.push({ no, ch: c[1] || '', q: c[2], o, ans, exp: c[8] || '' }); });
  return { out, errs };
}
function pBulk(g, s, L) {
  const o = C.sheet(`<h3 style="margin:0 0 4px">📊 Bulk Excel – many mocks</h3><div class="small mut">Columns: <b>Mock No | Chapter | Question | A | B | C | D | Answer | Explanation</b> (explanation optional). Choose the .xlsx file or copy all rows from Excel and paste.</div>
    <button class="btn gh block" id="bxf" type="button" style="margin-top:8px">📁 Choose Excel file</button><input type="file" id="bxi" accept=".xlsx,.xls,.csv" class="hide">
    <textarea class="inp tsv" id="bxt" rows="6" placeholder="Mock No\tChapter\tQuestion\tA\tB\tC\tD\tAnswer\tExplanation" style="margin-top:8px"></textarea>
    <div class="g3"><div><label class="l">− Neg</label><input class="inp" id="bxn" type="number" step="0.05" value="0.25"></div><div><label class="l">Minutes</label><input class="inp" id="bxd" type="number" placeholder="auto"></div><div><label class="l">&nbsp;</label>${pubOK() ? '<label class="sw" style="margin:0"><input type="checkbox" id="bxp"> Publish</label>' : '<div class="tiny mut">Draft</div>'}</div></div>
    <div id="bxm"></div><button class="btn dk block" id="bxg" type="button" style="margin-top:10px">🔍 Check</button>`);
  let rows = null;
  o.querySelector('#bxf').onclick = () => o.querySelector('#bxi').click();
  o.querySelector('#bxi').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { rows = await excelRows(f); o.querySelector('#bxt').value = ''; o.querySelector('#bxm').innerHTML = `<div class="msg ok">${esc(f.name)} – ${rows.length} rows read</div>`; } catch (er) { toast(er.message || String(er), 'err'); } };
  o.querySelector('#bxg').onclick = async () => {
    const R0 = rows || parseTSV(o.querySelector('#bxt').value), { out: out0, errs } = bulkRows(R0), by = {};
    // 🔁 repeated questions (already in this subject / twice in the file) → Repeated folder
    let H = { m: {} }; try { H = await qhGet(g, s); } catch (e) {}
    const seenB = new Set(), dupB = [], out = [];
    out0.forEach(q => { const h = qh(q.q); if (H.m[h] || seenB.has(h)) dupB.push({ q, at: H.m[h] || 'same list' }); else { seenB.add(h); out.push(q); } });
    out.forEach(q => (by[q.no] = by[q.no] || []).push(q));
    const nos = Object.keys(by).map(Number).sort((a, b) => a - b), clash = nos.filter(n => L.some(x => x.no === n));
    const box = o.querySelector('#bxm');
    if (!out.length) return box.innerHTML = `<div class="msg err">No questions found.${errs.length ? '<br>' + errs.slice(0, 6).map(esc).join('<br>') : ''}</div>`;
    box.innerHTML = `<div class="msg ${errs.length ? 'err' : 'ok'}">✓ ${out.length} questions → <b>${nos.length} mocks</b> (${nos.map(n => 'Mock ' + n + ': ' + by[n].length + 'Q').join(', ')})${errs.length ? '<br>⚠ ' + errs.length + ' rows skipped: ' + errs.slice(0, 4).map(esc).join(' · ') : ''}${clash.length ? `<br>⚠ Mock ${clash.join(', ')} already exist – they will be <b>skipped</b>.` : ''}${dupB.length ? `<br>🔁 <b>${dupB.length}</b> repeated questions → Repeated folder` : ''}</div>`;
    const bt = o.querySelector('#bxg'); bt.textContent = `✨ Create ${nos.length - clash.length} mocks`;
    bt.onclick = async () => {
      bt.disabled = true; const neg = Number(o.querySelector('#bxn').value) || 0, dm = parseInt(o.querySelector('#bxd').value, 10), pub = pubOK() && o.querySelector('#bxp') && o.querySelector('#bxp').checked, idx = {}, made = {};
      try { let b = writeBatch(db), n = 0;
        for (const no of nos) { if (clash.includes(no)) continue; const qs = by[no], id = pid(g, s, no);
          idx[id] = pWrite(b, id, { title: pName(g, s) + ' · Mock ' + no, g, s, no, ch: qs[0].ch, duration: dm || defMin(qs.length), mark: 1, neg, access: 'pass', published: pub, createdBy: auth.currentUser.email }, qs); made[id] = { no, qs };
          if (++n % 120 === 0) { await b.commit(); b = writeBatch(db); } }
        await b.commit(); await repSave(g, s, dupB, 'Bulk Excel'); if (pub) await pIndexPatch(idx);
        try { await qhSet(g, s, made); } catch (e2) {}
        o.remove(); toast(`✓ ${Object.keys(idx).length} mocks created${pub ? ' & published' : ' as drafts'}`, 'ok'); replace(() => practiceSubject(g, s)); }
      catch (e) { bt.disabled = false; toast(errText(e), 'err'); }
    };
  };
}
// 🗂 Question Bank: all questions of a subject once → app makes 30 / 50 / 100 Q mocks (duplicates removed)
const normQ = t => String(t || '').toLowerCase().replace(/[^a-z0-9ऀ-෿]+/g, ' ').trim();
// read questions → Excel (Section | Topic | Question | A–D | Answer | Explanation) so the admin can fix answers and upload again
async function bankXlsx(list, name) {
  try { const X = await loadLib(LIBS.xlsx);
    const aoa = [['Section', 'Topic', 'Question', 'A', 'B', 'C', 'D', 'Answer', 'Explanation', 'Problem']].concat(list.map(q => { const o = fix4(q.o); return [q.sec || name, q.topic || '', q.q || '', o[0], o[1], o[2], o[3], q.ans || '', q.exp || '', problems(q).join(', ')]; }));
    const wb = X.utils.book_new(), ws = X.utils.aoa_to_sheet(aoa); ws['!cols'] = [{ wch: 12 }, { wch: 14 }, { wch: 60 }, { wch: 22 }, { wch: 22 }, { wch: 22 }, { wch: 22 }, { wch: 8 }, { wch: 30 }, { wch: 28 }];
    X.utils.book_append_sheet(wb, ws, 'Questions'); X.writeFile(wb, 'IQFORU_' + String(name).replace(/\W+/g, '_') + '_questions.xlsx');
    toast('Excel downloaded ✓ Fill the empty Answer cells, delete the Problem column if you like, then choose it with 📊 Excel file.', 'ok'); }
  catch (e) { toast(e.message || String(e), 'err'); }
}
function pBank(g, s, L) {
  const nextNo = (L.reduce((m, x) => Math.max(m, x.no), 0) || 0) + 1;
  const o = C.sheet(`<h3 style="margin:0 0 4px">🗂 Question Bank · ${esc(pName(g, s))}</h3><div class="small mut">Give all questions of this subject – <b>Excel</b>, <b>PDF</b> (text PDF, not scanned) or <b>paste</b> text. The app makes mocks automatically.</div>
    <div class="g2" style="margin-top:8px"><button class="btn gh" id="qbf" type="button">📊 Excel file</button><button class="btn gh" id="qbpdf" type="button">📄 PDF file</button></div>
    <input type="file" id="qbi" accept=".xlsx,.xls,.csv" class="hide"><input type="file" id="qbpi" accept="application/pdf,.pdf" class="hide">
    <textarea class="inp tsv" id="qbt" rows="6" style="margin-top:8px" placeholder="Or paste here: copied from Excel, or questions like&#10;1. Question…&#10;(a) … (b) … (c) … (d) …&#10;Ans: b"></textarea>
    <label class="l">Make mocks of</label><div class="tagc one" id="qbs">${[15, 20, 25, 30, 50, 100].map(n => `<button type="button" data-n="${n}" class="${n === 20 ? 'on' : ''}">${n} Q</button>`).join('')}</div>
    <div class="g3"><div><label class="l">Start at Mock No.</label><input class="inp" id="qbno" type="number" value="${nextNo}"></div><div><label class="l">− Neg</label><input class="inp" id="qbn" type="number" step="0.05" value="0.25"></div><div><label class="l">&nbsp;</label>${pubOK() ? '<label class="sw" style="margin:0"><input type="checkbox" id="qbp"> Publish</label>' : '<div class="tiny mut">Draft</div>'}</div></div>
    <label class="sw"><input type="checkbox" id="qbc" checked> Chapter name = Topic column</label>
    <div id="qbm"></div><button class="btn dk block" id="qbg" type="button" style="margin-top:10px">🔍 Check questions</button>`);
  let size = 20, rows = null;
  o.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { size = +b.dataset.n; o.querySelectorAll('[data-n]').forEach(z => z.classList.toggle('on', z === b)); o.querySelector('#qbg').textContent = '🔍 Check questions'; o.querySelector('#qbg').onclick = check; });
  o.querySelector('#qbf').onclick = () => o.querySelector('#qbi').click();
  const got = (f, from) => { const bad = rows.filter(q => problems(q).length).length; o.querySelector('#qbt').value = '';
    o.querySelector('#qbm').innerHTML = `<div class="msg ${rows.length ? (bad ? 'info' : 'ok') : 'err'}">${esc(f)} – <b>${rows.length}</b> questions read from ${from}${bad ? `<br>⚠ <b>${bad}</b> have a problem (answer / option missing) – they will be skipped. <button class="btn gh sm" type="button" id="qbx">⬇ Download Excel to fix</button>` : ''}${!rows.length ? '<br>Questions should look like <b>1. Question…</b> with options <b>(a) (b) (c) (d)</b> and answers <b>Ans: b</b> or an answer key <b>1-b, 2-c</b>.' : ''}</div>`;
    const x = o.querySelector('#qbx'); if (x) x.onclick = () => bankXlsx(rows, pName(g, s)); };
  o.querySelector('#qbi').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { rows = fromRows(await excelRows(f)); got(f.name, 'Excel'); } catch (er) { toast(er.message || String(er), 'err'); } };
  o.querySelector('#qbpdf').onclick = () => o.querySelector('#qbpi').click();
  o.querySelector('#qbpi').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const b = o.querySelector('#qbpdf'), t0 = b.innerHTML; b.disabled = true; b.innerHTML = '⏳ Reading PDF…';
    try { const t = await pdfText(f); b.disabled = false; b.innerHTML = t0;
      if (t.replace(/\s/g, '').length < 30) { rows = null; o.querySelector('#qbm').innerHTML = '<div class="msg err">This PDF has no text (scanned / photo PDF). Only PDFs where you can select and copy text can be read.</div>'; return; }
      rows = parseText(t); got(f.name, 'PDF'); }
    catch (er) { b.disabled = false; b.innerHTML = t0; toast(er.message || String(er), 'err'); } };
  o.querySelector('#qbt').oninput = () => { rows = null; };
  const check = async () => {
    const tx = o.querySelector('#qbt').value; if (!rows && tx.trim() && !tx.includes('\t')) rows = parseText(tx);
    const box = o.querySelector('#qbm'), list = rows || toQuestions(tx).qs, bad = rows ? rows.filter(q => problems(q).length) : toQuestions(tx).errs;
    const good = (rows ? list.filter(q => !problems(q).length) : list);
    box.innerHTML = '<div class="msg info">Checking duplicates with existing mocks…</div>';
    let H = { m: {} }; try { H = await qhGet(g, s); } catch (e) {}
    const seen = new Set(), dupL = []; let dupOld = 0, dupNew = 0; const fin = [];
    good.forEach(q => { const k = qh(q.q); if (H.m[k]) { dupOld++; dupL.push({ q, at: H.m[k] }); return; } if (seen.has(k)) { dupNew++; dupL.push({ q, at: 'same list' }); return; } seen.add(k); fin.push(q); });
    const n = Math.floor(fin.length / size), left = fin.length - n * size, start = parseInt(o.querySelector('#qbno').value, 10) || nextNo;
    box.innerHTML = `<div class="msg ${n ? 'ok' : 'err'}"><b>${fin.length}</b> questions ready · 🔁 ${dupNew} repeated in this list · 🔁 ${dupOld} already in old mocks (→ Repeated folder) · ${bad.length} with errors (skipped)<br>→ <b>${n} mocks</b> of ${size} Q (Mock ${start}–${start + n - 1})${left ? ` · ${left} questions left for the next time` : ''}</div>`;
    const bt = o.querySelector('#qbg'); if (!n) return; bt.textContent = `✨ Create ${n} mocks`;
    bt.onclick = async () => {
      bt.disabled = true; const neg = Number(o.querySelector('#qbn').value) || 0, pub = pubOK() && o.querySelector('#qbp') && o.querySelector('#qbp').checked, idx = {}, made = {}, useCh = o.querySelector('#qbc').checked;
      try { let b = writeBatch(db);
        for (let i = 0; i < n; i++) { const no = start + i, qs = fin.slice(i * size, (i + 1) * size).map(q => Object.assign({}, q, { sec: s })), id = pid(g, s, no);
          idx[id] = pWrite(b, id, { title: pName(g, s) + ' · Mock ' + no, g, s, no, ch: useCh ? (qs[0].topic || '') : '', duration: defMin(size), mark: 1, neg, access: 'pass', published: pub, createdBy: auth.currentUser.email }, qs); made[id] = { no, qs };
          if ((i + 1) % 120 === 0) { await b.commit(); b = writeBatch(db); } }
        await b.commit(); await repSave(g, s, dupL, 'Question Bank'); if (pub) await pIndexPatch(idx);
        try { await qhSet(g, s, made); } catch (e2) {}
        o.remove(); toast(`✓ ${n} mocks created${pub ? ' & published' : ' as drafts'}`, 'ok'); replace(() => practiceSubject(g, s)); }
      catch (e) { bt.disabled = false; toast(errText(e), 'err'); }
    };
  };
  o.querySelector('#qbg').onclick = check;
}

// ------------------------------------------------------------------ 👥 TEAM (owner adds editors by Gmail)
async function teamView() {
  mark('team');
  top('👥 Team', dash); loading();
  let T = [];
  try { T = (await getDocs(collection(db, 'team'))).docs.map(d => ({ id: d.id, ...d.data() })); } catch (e) { page(`<div class="msg err">${esc(errText(e))}</div>`); return; }
  page(`<div class="card"><b>✏️ Editors</b><div class="small mut" style="margin:2px 0 8px">Editors log in at <b>${esc(location.host)}/#/admin</b> with their <b>own Gmail</b> (Google) and set their <b>own 8-digit code</b>. They can add &amp; edit <b>draft</b> mocks only. You check and publish.</div>
      <div class="tbl"><table><tr><th>Gmail</th><th>Name</th><th>Code set</th><th>🚀 Mocks</th><th>✅ Results</th><th>📗 Free notes</th><th></th></tr>${T.map(t => `<tr><td>${esc(t.id)}</td><td>${esc(t.name || '')}</td><td>${t.hash ? '✓' : '—'}</td><td><label class="sw" style="margin:0"><input type="checkbox" data-cm="${esc(t.id)}" ${t.canPubMock ? 'checked' : ''}> can publish</label></td><td><label class="sw" style="margin:0"><input type="checkbox" data-cp="${esc(t.id)}" ${t.canPublish ? 'checked' : ''}> can publish</label></td><td><label class="sw" style="margin:0"><input type="checkbox" data-cn="${esc(t.id)}" ${t.canNotes ? 'checked' : ''}> can upload</label><label class="sw" style="margin:4px 0 0"><input type="checkbox" data-cnp="${esc(t.id)}" ${t.canNotePub ? 'checked' : ''} ${t.canNotes ? '' : 'disabled'}> direct publish</label></td><td><button class="btn red sm" type="button" data-rm="${esc(t.id)}">Remove</button></td></tr>`).join('') || '<tr><td colspan="7" class="mut">No editors yet.</td></tr>'}</table></div>
      <div class="tiny mut" style="margin-top:6px">🚀 <b>Mocks · can publish</b> = this editor can publish live &amp; practice mocks (and send the “new mock” notification). Untick any time – it stops immediately. Only you can delete a published mock.</div>
      <div class="tiny mut" style="margin-top:4px">✅ <b>Results · can publish</b> = this editor can press <b>Calculate &amp; Publish now</b> and turn on <b>Publish on time</b> for live mocks. The server calculates – the editor never sees students' mobile / Gmail.</div>
      <div class="tiny mut" style="margin-top:4px">📗 <b>Free notes · can upload</b> = this editor can upload <b>FREE</b> notes only (never paid notes, prices or coupons). Their uploads wait for your <b>✅ Approve</b> in 📚 Notes. <b>Direct publish</b> = their free notes go live without your approval.</div>
      <div class="g2" style="margin-top:10px"><div><label class="l" for="te">Friend's Gmail</label><input class="inp" id="te" type="email" placeholder="friend@gmail.com"></div><div><label class="l" for="tn">Name</label><input class="inp" id="tn" maxlength="40" placeholder="Ravi"></div></div>
      <button class="btn dk block" id="ta" type="button" style="margin-top:10px">＋ Add editor</button><div id="tm"></div></div>
    <div class="card small"><b>Editor can:</b> ✅ create / edit draft mocks (live &amp; practice), import Excel / PDF, preview<br><b>Editor can also (if you tick 📗):</b> upload FREE notes (with the PDF compressor)<br><b>Editor cannot:</b> ❌ publish (unless you tick 🚀) · delete published mocks · students data · passes · results · notifications · settings · payments · team</div>`);
  $('#ta').onclick = async () => { const e = $('#te').value.trim().toLowerCase(), n = $('#tn').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return msg($('#tm'), 'Enter a valid Gmail.');
    if (e === (auth.currentUser.email || '').toLowerCase()) return msg($('#tm'), 'That is your own owner Gmail.');
    try { await setDoc(doc(db, 'team', e), { name: n, addedAt: serverTimestamp(), hash: '' }); toast('Editor added ✓ Ask them to open ' + location.host + '/#/admin', 'ok'); replace(teamView); } catch (er) { msg($('#tm'), esc(errText(er))); } };
  $$('[data-cp]').forEach(c => c.onchange = async () => { try { await updateDoc(doc(db, 'team', c.dataset.cp), { canPublish: c.checked }); toast(c.checked ? '✓ Can publish results' : 'Result permission removed', 'ok'); } catch (e) { c.checked = !c.checked; toast(errText(e), 'err'); } });
  $$('[data-cm]').forEach(c => c.onchange = async () => { try { await updateDoc(doc(db, 'team', c.dataset.cm), { canPubMock: c.checked }); toast(c.checked ? '🚀 Can publish mocks' : 'Mock publish permission removed', 'ok'); } catch (e) { c.checked = !c.checked; toast(errText(e), 'err'); } });
  $$('[data-cn]').forEach(c => c.onchange = async () => { try { await updateDoc(doc(db, 'team', c.dataset.cn), c.checked ? { canNotes: true } : { canNotes: false, canNotePub: false }); toast(c.checked ? '📗 Can upload free notes (with your approval)' : 'Free notes permission removed', 'ok'); replace(teamView); } catch (e) { c.checked = !c.checked; toast(errText(e), 'err'); } });
  $$('[data-cnp]').forEach(c => c.onchange = async () => { try { await updateDoc(doc(db, 'team', c.dataset.cnp), { canNotePub: c.checked }); toast(c.checked ? '🚀 Free notes go live without approval' : '⏳ Free notes need your approval again', 'ok'); } catch (e) { c.checked = !c.checked; toast(errText(e), 'err'); } });
  $$('[data-rm]').forEach(b => b.onclick = async () => { if (!await C.confirmBox(`<h3 style="margin:0">Remove ${esc(b.dataset.rm)}?</h3><p class="small">Their access stops immediately.</p>`, 'Remove')) return;
    try { await deleteDoc(doc(db, 'team', b.dataset.rm)); toast('Removed', 'ok'); replace(teamView); } catch (e) { toast(errText(e), 'err'); } });
}

// ------------------------------------------------------------------ feedback
async function feedbackView(id) {
  mark('feedbackView', [id]);
  const x = EX.find(e => e.id === id);
  top('Feedback · ' + x.title, true); loading();
  let F = [];
  try { F = (await getDocs(collection(db, 'feedback', id, 'u'))).docs.map(d => d.data()); } catch (e) { page(`<div class="msg err">${esc(errText(e))}</div>`); return; }
  if (!F.length) { page('<div class="card center mut">No feedback yet.</div>'); return; }
  F.sort((a, b) => ms(b.at) - ms(a.at));
  const n = F.length, avg = r2(F.reduce((s, f) => s + f.stars, 0) / n), st = [5, 4, 3, 2, 1].map(k => F.filter(f => f.stars === k).length);
  const D = { Easy: 0, Moderate: 0, Hard: 0 }; F.forEach(f => { if (f.diff in D) D[f.diff]++; }); const dn = D.Easy + D.Moderate + D.Hard || 1;
  const T = {}; F.forEach(f => (f.tags || []).forEach(t => T[t] = (T[t] || 0) + 1));
  const star = k => '★'.repeat(k) + '☆'.repeat(5 - k);
  page(`<div class="card" style="display:flex;gap:16px;align-items:center"><div class="center"><div style="font-size:34px;font-weight:900">${avg}</div><div style="color:#F5B400">${star(Math.round(avg))}</div><div class="tiny mut">${n} feedbacks</div></div>
      <div style="flex:1">${st.map((c, i) => `<div style="display:flex;gap:6px;align-items:center;font-size:12px">${5 - i}★<div class="bar2" style="flex:1;margin:3px 0"><i style="width:${c / n * 100}%;background:#F5B400"></i></div>${c}</div>`).join('')}</div></div>
    <div class="sec">Difficulty votes</div>
    <div class="bar2" style="height:22px;font-size:11px;font-weight:800;color:#fff;text-align:center;line-height:22px"><i style="width:${D.Easy / dn * 100}%;background:#22C55E">${D.Easy ? Math.round(D.Easy / dn * 100) + '% Easy' : ''}</i><i style="width:${D.Moderate / dn * 100}%;background:var(--ink);color:var(--y)">${D.Moderate ? Math.round(D.Moderate / dn * 100) + '% Moderate' : ''}</i><i style="width:${D.Hard / dn * 100}%;background:var(--no)">${D.Hard ? Math.round(D.Hard / dn * 100) + '% Hard' : ''}</i></div>
    <div class="sec">Top tags</div><div style="display:flex;gap:6px;flex-wrap:wrap">${Object.keys(T).sort((a, b) => T[b] - T[a]).map(t => `<span class="chip ${t === 'App problem' || t === 'Wrong question' ? 'c-live' : ''}">${esc(t)} ${T[t]}</span>`).join('') || '<span class="tiny mut">No tags</span>'}</div>
    <div class="sec">Comments <button type="button" id="fc">⬇ CSV</button></div>
    ${F.filter(f => f.comment).map(f => `<div class="card" style="padding:10px 12px"><b>${esc(f.name)}</b> <span class="tiny mut">· ${esc(f.state)} · ${f.at ? esc(fmtDT(f.at)) : ''}</span> <span style="color:#F5B400">${star(f.stars)}</span><div class="small" style="margin-top:3px">${esc(f.comment)}</div></div>`).join('') || '<div class="tiny mut">No comments.</div>'}`);
  $('#fc').onclick = () => csv('feedback_' + id + '.csv', [['Name', 'State', 'Stars', 'Difficulty', 'Tags', 'Comment', 'Time']].concat(F.map(f => [f.name, f.state, f.stars, f.diff, (f.tags || []).join('; '), f.comment, f.at ? fmtDT(f.at) : ''])));
}

// ------------------------------------------------------------------ question analysis
async function analysisView(id) {
  mark('analysisView', [id]);
  const x = EX.find(e => e.id === id);
  top('Analysis · ' + x.title, true); loading();
  let R, P;
  try { const [r, p] = await Promise.all([getAR(id), getDoc(doc(db, 'exams', id, 'paper', 'main'))]); R = r; P = p.exists() ? p.data().questions : []; }
  catch (e) { page(`<div class="msg err">${esc(errText(e))}</div>`); return; }
  if (!R || !R.qstats) { page('<div class="card center mut">Calculate the result first (Results → Calculate). Analysis comes from that.</div>'); return; }
  const N = R.n || 1, Q = R.qstats.map((s, i) => { const q = P.find(z => z.id === s.id) || {}; const ans = s.A + s.B + s.C + s.D, wr = ans - s.c;
    return { i: i + 1, q, s, wrongP: Math.round(wr / N * 100), skipP: Math.round(s.s / N * 100), corP: Math.round(s.c / N * 100) }; });
  let tab = 'w';
  const draw = () => {
    let body = '';
    if (tab === 's2') {
      const secs = R.sections || []; body = `<div class="card">${secs.map(k => { const vals = (R.all || []).map(t => t.secs && t.secs[k] ? t.secs[k].score : 0), av = vals.length ? r2(vals.reduce((a, b) => a + b, 0) / vals.length) : 0, tot = P.filter(q => q.sec === k).length * x.mark;
        return `<div class="sbar"><div class="t"><b>${esc(k)}</b><span>avg ${av} / ${tot}</span></div><div class="tr"><i style="width:${tot ? Math.max(0, av / tot * 100) : 0}%"></i></div></div>`; }).join('')}</div>`;
    } else {
      const L = [...Q].sort((a, b) => tab === 'w' ? b.wrongP - a.wrongP : b.skipP - a.skipP).slice(0, 30);
      body = L.map(o => `<div class="card" style="padding:10px 12px"><div style="display:flex;justify-content:space-between"><b>Q${o.i} · ${esc(o.q.sec || '')}</b><b style="color:var(--no)">${tab === 'w' ? o.wrongP + '% wrong' : o.skipP + '% skipped'}</b></div>
        <div class="small" style="margin:3px 0">${esc((o.q.q || '').slice(0, 140))}${(o.q.q || '').length > 140 ? '…' : ''}</div>
        <div class="bar2"><i style="width:${o.corP}%;background:var(--ok)"></i><i style="width:${o.wrongP}%;background:var(--no)"></i><i style="width:${o.skipP}%;background:#C9CDD4"></i></div>
        <div class="tiny mut" style="margin-top:4px">✓ ${o.corP}% · ✗ ${o.wrongP}% · – ${o.skipP}% · Options chosen: A ${o.s.A || 0}, B ${o.s.B || 0}, C ${o.s.C || 0}, D ${o.s.D || 0}</div></div>`).join('');
    }
    page(`<div class="tabs">${[['w', 'Most wrong'], ['s', 'Most skipped'], ['s2', 'Section-wise']].map(([k, l]) => `<button type="button" data-tb="${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <div class="banner n" style="margin-bottom:10px">🎬 <b>Reel idea:</b> “${Q.length ? [...Q].sort((a, b) => b.wrongP - a.wrongP)[0].wrongP : 0}% students got this wrong — can you solve it?” Use the top questions for Instagram.</div>${body}`);
    $$('[data-tb]').forEach(b => b.onclick = () => { tab = b.dataset.tb; draw(); });
  };
  draw();
}

// ------------------------------------------------------------------ reported questions
async function reportsView(id) {
  mark('reportsView', [id]);
  const x = EX.find(e => e.id === id);
  top('Reports · ' + x.title, true); loading();
  let RP = [], P = [], K = {};
  try {
    const [r, p, k] = await Promise.all([getDocs(collection(db, 'reports', id, 'r')), getDoc(doc(db, 'exams', id, 'paper', 'main')), getDoc(doc(db, 'keys', id))]);
    RP = r.docs.map(d => ({ _id: d.id, ...d.data() })); P = p.exists() ? p.data().questions : []; K = k.exists() ? k.data().ans : {};
  } catch (e) { page(`<div class="msg err">${esc(errText(e))}</div>`); return; }
  const G = {}; RP.forEach(r => { (G[r.qid] = G[r.qid] || []).push(r); });
  const can = x.cancelled || [];
  const ids = Object.keys(G).sort((a, b) => G[b].length - G[a].length);
  page(`<div class="card small">Students' 🚩 reports. Fix the answer key or cancel a question, then <b>Results → Calculate</b> again.<div class="acts" style="grid-template-columns:1fr"><button class="btn" id="rc" type="button">🧮 Go to Results / Re-calculate</button></div></div>
    ${ids.map(qid => { const q = P.find(z => z.id === qid) || { q: '(question not found)', o: [] }, no = P.findIndex(z => z.id === qid) + 1, L = G[qid];
      return `<div class="card"><div style="display:flex;justify-content:space-between;gap:8px"><b>Q${no} · ${esc(q.sec || '')}</b><span class="chip c-live">${L.length} report${L.length > 1 ? 's' : ''}</span></div>
        <div class="small" style="margin:6px 0;white-space:pre-wrap">${esc(q.q)}</div>
        <div class="small">${(q.o || []).map((o, j) => `<div ${'ABCD'[j] === K[qid] ? 'style="color:var(--ok);font-weight:800"' : ''}>(${'ABCD'[j]}) ${esc(o)}${'ABCD'[j] === K[qid] ? ' ✓ current key' : ''}</div>`).join('')}</div>
        <div style="margin:8px 0">${L.map(r => `<div class="tiny" style="border-left:3px solid var(--line);padding-left:8px;margin:4px 0"><b>${esc(r.reason)}</b>${r.text ? ' – “' + esc(r.text) + '”' : ''} <span class="mut">· ${esc(r.name)}</span></div>`).join('')}</div>
        <div class="acts"><select class="inp" data-k="${qid}" style="padding:7px">${['A', 'B', 'C', 'D'].map(L2 => `<option ${L2 === K[qid] ? 'selected' : ''}>${L2}</option>`).join('')}</select>
          <button class="btn sm" type="button" data-fix="${qid}">✏️ Save answer key</button>
          <button class="btn gh sm" type="button" data-can="${qid}">${can.includes(qid) ? '↩ Un-cancel question' : '🎁 Cancel Q (+' + x.mark + ' all)'}</button>
          <button class="btn red sm" type="button" data-dr="${qid}">🗑 Clear reports</button></div></div>`; }).join('') || '<div class="card center mut">No reports. 👍</div>'}`);
  $('#rc').onclick = () => resultsPage(id);
  $$('[data-fix]').forEach(b => b.onclick = async () => { const q = b.dataset.fix, v = document.querySelector(`[data-k="${q}"]`).value; try { K[q] = v; await setDoc(doc(db, 'keys', id), { ans: K }); toast('Answer key saved ✓ Now re-calculate.', 'ok'); replace(() => reportsView(id)); } catch (e) { toast(errText(e), 'err'); } });
  $$('[data-can]').forEach(b => b.onclick = async () => { const q = b.dataset.can, c = new Set(x.cancelled || []); c.has(q) ? c.delete(q) : c.add(q); try { await updateDoc(doc(db, 'exams', id), { cancelled: [...c] }); x.cancelled = [...c]; toast('Saved ✓ Now re-calculate.', 'ok'); replace(() => reportsView(id)); } catch (e) { toast(errText(e), 'err'); } });
  $$('[data-dr]').forEach(b => b.onclick = async () => { try { for (const r of G[b.dataset.dr]) await deleteDoc(doc(db, 'reports', id, 'r', r._id)); toast('Cleared', 'ok'); replace(() => reportsView(id)); } catch (e) { toast(errText(e), 'err'); } });
}

// ------------------------------------------------------------------ notice + settings + payments
function regLabel(n) { n = Math.floor(n || 0); if (n >= 1000) { const k = Math.floor(n / 100) / 10; return (k % 1 ? k.toFixed(1) : String(k)) + 'K+'; } return (n >= 20 ? Math.floor(n / 10) * 10 : n) + '+'; }
async function readPub() { try { const s = await getDoc(doc(db, 'settings', 'public')); return s.exists() ? s.data() : {}; } catch (e) { return {}; } }
async function savePub(patch) { const p = Object.assign(await readPub(), patch, { updatedAt: serverTimestamp() }); await setDoc(doc(db, 'settings', 'public'), p); C.setPub(p); }
async function notice() {
  mark('notice');
  top('Notice & moving strip', dash); loading();
  const p = await readPub();
  page(`<div class="card"><label class="l" for="nt">Announcement text (shows on top of the student Home)</label><textarea class="inp" id="nt" rows="3" maxlength="200" placeholder="Mock 2 this Sunday 10 AM – free for all! 🔥">${esc(p.notice || '')}</textarea>
    <label class="sw"><input type="checkbox" id="no" ${p.noticeOn ? 'checked' : ''}> Show on Home</label>
    <div class="tiny mut">The notice runs first (in red) in the moving strip on Home. Students tap the strip to read it fully.</div></div>
    <div class="card"><b>✨ Moving strip – highlight lines</b><div class="tiny mut">One line each. Leave empty to use the automatic lines (live mocks, subjects, free mocks, PYQs, instant notes, free Pass). Only write things that are true.</div>
    <textarea class="inp" id="sl" rows="6" maxlength="600" placeholder="🔴 Live mocks every Sunday&#10;📚 16 subjects · notes + one-liners&#10;🎁 Mega Combo + 3 months Pass FREE">${esc(p.strip || '')}</textarea></div>
    <button class="btn dk block" id="ns" type="button" style="margin-top:4px">💾 Save</button><div id="nm"></div>`);
  $('#ns').onclick = async () => { try { await savePub({ notice: $('#nt').value.trim().slice(0, 200), noticeOn: $('#no').checked, strip: $('#sl').value.split('\n').map(x => x.trim().slice(0, 70)).filter(Boolean).slice(0, 10).join('\n') }); msg($('#nm'), 'Saved ✓ – Home strip updated', 'ok'); } catch (e) { msg($('#nm'), esc(errText(e))); } };
}
async function settings() {
  mark('settings');
  top('Settings', dash); loading();
  const p = await readPub();
  page(`<div class="card"><div style="font-weight:800">📞 Business &amp; contact details (shown on About, Contact, Terms, Refund &amp; Privacy pages – the payment gateway checks these)</div>
      <label class="l" for="so">Business owner name (must match the payment-gateway KYC / PAN name)</label><input class="inp" id="so" maxlength="80" value="${esc(p.ownerName || '')}" placeholder="Name as on PAN">
      <label class="l" for="se">Contact email</label><input class="inp" id="se" type="email" maxlength="120" value="${esc(p.contactEmail || '')}" placeholder="support email">
      <label class="l" for="sp">Phone / WhatsApp</label><input class="inp" id="sp" maxlength="20" value="${esc(p.contactPhone || '')}">
      <label class="l" for="sa">Address (city, state)</label><input class="inp" id="sa" maxlength="160" value="${esc(p.contactAddress || '')}" placeholder="City, District, State, PIN">
      <label class="l" for="sd">Policy “Last updated” date</label><input class="inp" id="sd" maxlength="40" value="${esc(p.policyDate || '')}" placeholder="e.g. 25 Nov 2026">
      <button class="btn dk block" id="ss" type="button" style="margin-top:12px">💾 Save contact details</button><div id="sm"></div></div>
    <div class="card"><div style="font-weight:800">🏠 Home badge &amp; 🏆 results</div>
      <label class="sw"><input type="checkbox" id="hr" ${p.showRegCount ? 'checked' : ''}> Show “👥 students registered” badge on Home</label>
      <label class="l" for="hm">Show the badge only when students are at least</label><input class="inp" id="hm" type="number" min="0" max="1000000" value="${p.regMin ?? 100}">
      <div class="tiny mut" id="hn" style="margin-top:4px">Now: ${p.regCount != null ? `<b>${p.regCount}</b> students → badge shows “${regLabel(p.regCount)} students registered”` : 'open the Dashboard once to count'} (real count, rounded down – never a fake number).</div>
      <label class="sw"><input type="checkbox" id="ht" ${p.showTotal ? 'checked' : ''}> Show total participants to students</label>
      <div class="tiny mut">OFF (recommended): students see only the Top 50 merit list, their own rank (1–100 as “#56”, above 100 as “100+”) – nobody knows how many wrote. You always see everything here. After changing this, press <b>Calculate</b> again for old mocks.</div>
      <button class="btn dk block" id="hs" type="button" style="margin-top:12px">💾 Save</button><div id="hmm"></div></div>
    <div class="card"><div style="font-weight:800">📲 Phone notifications (Firebase Cloud Messaging)</div>
      <label class="l" for="vk">Web Push key (Firebase → ⚙️ Project settings → Cloud Messaging → Web Push certificates → Key pair)</label><input class="inp" id="vk" maxlength="200" value="${esc(p.vapidKey || '')}" placeholder="BExxxxxxxx…" style="font-family:ui-monospace,monospace;font-size:12.5px">
      <div class="tiny mut" id="vkn" style="margin-top:4px">This key is public (safe). Without it, students still get notifications inside the app 🔔 – phone alerts need this key + the Apps Script sender (see the v4 guide).</div>
      <button class="btn dk block" id="vks" type="button" style="margin-top:10px">💾 Save key</button><div id="vkm"></div></div>
    <div class="card"><div style="font-weight:800">🔗 Home links</div><div class="tiny mut">Empty → the tile shows SOON. Changing a link needs no code update.</div>
      ${[['pyq', '📄 PYQs (Google Drive link)', 'https://drive.google.com/…'], ['notes', '🛒 Buy Notes (store link)', 'https://…'], ['tg', '🆓 Free Notes (Telegram link)', 'https://t.me/…'], ['wa', '🎁 Buy Combo (WhatsApp Business link or number)', 'https://wa.me/91XXXXXXXXXX or 91XXXXXXXXXX'], ['ig', '📷 Instagram', 'https://instagram.com/…'], ['combo', '🎁 Combo Pack link (empty = uses WhatsApp above)', 'https://…'], ['tgc', '✈️ Telegram channel (empty = uses Free Notes link)', 'https://t.me/…'], ['yt', '▶️ YouTube', 'https://youtube.com/@…']].map(([k, l, ph]) => `<label class="l" for="lk_${k}">${l}</label><input class="inp" id="lk_${k}" value="${esc((p.links || {})[k] || '')}" placeholder="${esc(ph)}">`).join('')}
      <button class="btn dk block" id="lks" type="button" style="margin-top:10px">💾 Save links</button><div id="lkm"></div></div>
    <div class="card"><div style="font-weight:800">📚 Practice subjects</div><div class="tiny mut">＋ Add a subject, then add mocks to it. A subject can be removed (✕) only while it has no mocks.</div>
      <div id="psx"></div>
      <label class="l" for="pfn">🆓 Free mocks per subject</label><input class="inp" id="pfn" type="number" min="0" max="50" value="${pFreeN(p)}" style="max-width:120px">
      <label class="sw" style="margin-top:10px"><input type="checkbox" id="pton" ${p.ptopOn ? 'checked' : ''}> 🏆 Show <b>Top 10</b> in practice mocks (turn ON when more students are writing)</label>
      <div class="tiny mut">Mock 1 … this number are FREE in every subject; the rest need the Monthly Pass. Applies to old mocks too.</div>
      <label class="l" for="ps_ca">Current Affairs years</label><input class="inp" id="ps_ca" value="${esc(pYears(p).join(', '))}" placeholder="2026, 2027">
      <button class="btn dk block" id="pss" type="button" style="margin-top:10px">💾 Save subjects</button><div id="psm"></div></div>
    <div class="card"><div style="font-weight:800">💳 Online payments</div>
      <div class="tiny mut">Only the public <b>ID</b> goes here. Secrets go ONLY into Apps Script → Project settings → Script properties: <b>CF_SECRET</b> (Cashfree) · <b>RZP_SECRET</b> (Razorpay).</div>
      <label class="l" for="gws">Payment gateway for new payments</label><select class="inp" id="gws"><option value="cashfree" ${p.gw === 'cashfree' ? 'selected' : ''}>Cashfree</option><option value="razorpay" ${p.gw !== 'cashfree' ? 'selected' : ''}>Razorpay</option></select>
      <div class="tiny mut">Old payments of the other gateway are still checked (keep its ID saved).</div>
      <label class="l" for="cfa">Cashfree App ID (x-client-id)</label><input class="inp" id="cfa" value="${esc(p.cfApp || p.cfAppSaved || '')}" placeholder="TEST… (test) or the production App ID" autocomplete="off">
      <label class="l" for="rk">Razorpay Key ID</label><input class="inp" id="rk" value="${esc(p.rzpKey || '')}" placeholder="rzp_test_… or rzp_live_…" autocomplete="off">
      <label class="l" for="ru">Payment web app URL (Apps Script → Deploy → Web app)</label><input class="inp" id="ru" value="${esc(p.payUrl || '')}" placeholder="https://script.google.com/macros/s/…/exec">
      <label class="l">Plans <span class="tiny mut">(name · days · ₹ price · ON)</span></label><div id="plx"></div>
      <button class="btn gh sm" type="button" id="pla" style="margin-top:6px">＋ Add plan</button>
      <label class="sw"><input type="checkbox" id="pon" ${p.payOff ? '' : 'checked'}> Show “Get Pass” to students (payments ON)</label>
      <div class="tiny mut" id="pmode"></div>
      <button class="btn dk block" id="pys" type="button" style="margin-top:10px">💾 Save payments</button><div id="pym"></div></div>
    <div class="card"><div style="font-weight:800">🔐 Change 8-digit security code</div>
      <label class="l" for="k0">Current code</label><input class="inp code" id="k0" type="password" inputmode="numeric" maxlength="8">
      <label class="l" for="k1">New code</label><input class="inp code" id="k1" type="password" inputmode="numeric" maxlength="8">
      <label class="l" for="k2">Re-enter new code</label><input class="inp code" id="k2" type="password" inputmode="numeric" maxlength="8">
      <button class="btn block" id="ks" type="button" style="margin-top:12px">Change code</button><div id="km"></div></div>`);
  $('#hs').onclick = async () => { try { await savePub({ showRegCount: $('#hr').checked, regMin: Math.max(0, Math.round(+$('#hm').value || 0)), showTotal: $('#ht').checked }); msg($('#hmm'), 'Saved ✓', 'ok'); } catch (e) { msg($('#hmm'), esc(errText(e))); } };
  $('#lks').onclick = async () => { const L = {}; ['pyq', 'notes', 'tg', 'wa', 'ig', 'combo', 'tgc', 'yt'].forEach(k => L[k] = $('#lk_' + k).value.trim().slice(0, 300));
    const bad = Object.entries(L).filter(([k, v]) => v && !/^https?:\/\//i.test(v) && !(k === 'wa' && /^\+?\d[\d\s-]{8,}$/.test(v)));
    if (bad.length) return msg($('#lkm'), 'Links must start with https:// (WhatsApp can also be a number like 919876543210).');
    try { await savePub({ links: L }); msg($('#lkm'), 'Saved ✓', 'ok'); } catch (e) { msg($('#lkm'), esc(errText(e))); } };
  // subject chips: ＋ Add · ✕ remove (only when the subject has no mocks)
  const SUB = Object.fromEntries(['gs', 'sci', 'apt', 'mix'].map(k => [k, pSubjects(k, p).slice()]));
  const drawSub = () => { $('#psx').innerHTML = ['gs', 'sci', 'apt', 'mix'].map(k => `<label class="l">${PG[k].e} ${PG[k].n}</label><div style="display:flex;flex-wrap:wrap;gap:6px">${SUB[k].map((n, i) => `<span class="chip" style="font-size:13px;padding:5px 6px 5px 10px">${esc(n)} <button type="button" class="link" data-rm="${k}|${i}" aria-label="Remove" style="margin-left:4px;font-weight:900;text-decoration:none">✕</button></span>`).join('')}</div>
      <div style="display:flex;gap:6px;margin-top:6px"><input class="inp" id="na_${k}" maxlength="30" placeholder="New subject name" style="flex:1"><button class="btn gh sm" type="button" data-add="${k}">＋ Add</button></div>`).join('');
    $$('[data-add]').forEach(b => b.onclick = () => { const k = b.dataset.add, v = $('#na_' + k).value.trim().replace(/\s+/g, ' ');
      if (!v) return; if (SUB[k].some(z => z.toLowerCase() === v.toLowerCase())) return toast('Already in the list', 'info'); if (SUB[k].length >= 20) return toast('Max 20 subjects', 'info');
      SUB[k].push(v); drawSub(); msg($('#psm'), 'Added – press 💾 Save subjects', 'info'); });
    $$('[data-rm]').forEach(b => b.onclick = async () => { const [k, i] = b.dataset.rm.split('|'), n = SUB[k][+i];
      try { const q = await getDocs(query(collection(db, 'pexams'), where('g', '==', k), where('s', '==', n), limit(1)));
        if (!q.empty) return toast(`“${n}” has mocks – delete its mocks first.`, 'err'); } catch (e) { return toast(errText(e), 'err'); }
      SUB[k].splice(+i, 1); drawSub(); msg($('#psm'), 'Removed – press 💾 Save subjects', 'info'); }); };
  drawSub();
  // 💳 plans editor
  const PL = (p.plans || [{ id: 'd1', name: '1 Day Pass', days: 1, price: 4 }, { id: 'm1', name: '1 Month Pass', days: 30, price: 49 }, { id: 'm3', name: '3 Months Pass', days: 90, price: 99 }, { id: 'm6', name: '6 Months Pass', days: 180, price: 149 }]).map(x => Object.assign({ on: true }, x));
  const drawPl = () => { $('#plx').innerHTML = PL.map((x, i) => `<div style="display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,.7fr) minmax(0,.8fr) auto;gap:6px;margin-top:6px;align-items:center">
      <input class="inp" data-pf="name|${i}" value="${esc(x.name)}" maxlength="30" aria-label="Plan name"><input class="inp" data-pf="days|${i}" type="number" min="1" max="3650" value="${x.days}" aria-label="Days"><input class="inp" data-pf="price|${i}" type="number" min="1" max="100000" value="${x.price}" aria-label="Price ₹">
      <label class="sw" style="margin:0"><input type="checkbox" data-pf="on|${i}" ${x.on !== false ? 'checked' : ''}> ON</label></div>`).join('');
    $$('[data-pf]').forEach(el => el.oninput = el.onchange = () => { const [k, i] = el.dataset.pf.split('|'); PL[+i][k] = k === 'on' ? el.checked : k === 'name' ? el.value : +el.value; }); };
  drawPl();
  const mode = () => { const g = $('#gws').value, k = g === 'cashfree' ? $('#cfa').value.trim() : $('#rk').value.trim();
    $('#pmode').innerHTML = !k ? `⚠️ Add the ${g === 'cashfree' ? 'Cashfree App ID' : 'Razorpay Key ID'}` : g === 'cashfree' ? (/^TEST/i.test(k) ? '🟠 <b>Cashfree TEST mode</b> – no real money. Put the production App ID (and its secret in CF_SECRET) to go live.' : '🟢 <b>Cashfree LIVE</b> – real money')
      : k.startsWith('rzp_live_') ? '🟢 <b>Razorpay LIVE</b> – real money' : k.startsWith('rzp_test_') ? '🟠 <b>Razorpay TEST mode</b> – no real money.' : ''; };
  $('#rk').oninput = $('#cfa').oninput = $('#gws').onchange = mode; mode();
  $('#pla').onclick = () => { PL.push({ id: 'p' + Date.now().toString(36), name: 'New plan', days: 7, price: 19, on: true }); drawPl(); };
  $('#pys').onclick = async () => { const k = $('#rk').value.trim(), u = $('#ru').value.trim(), m = $('#pym');
    const g = $('#gws').value, cf = $('#cfa').value.trim(), on = $('#pon').checked;
    if (k && !/^rzp_(test|live)_[A-Za-z0-9]+$/.test(k)) return msg(m, 'Key ID should look like rzp_test_XXXX (not the Secret!).');
    if (cf && (/^cfsk_|secret/i.test(cf) || !/^[A-Za-z0-9_]{6,80}$/.test(cf))) return msg(m, 'That does not look like the Cashfree App ID. Do NOT paste the Secret Key here – it goes only into Apps Script (CF_SECRET).');
    if (on && g === 'cashfree' && !cf) return msg(m, 'Add the Cashfree App ID first.');
    if (u && !/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/.test(u)) return msg(m, 'Web app URL should start with https://script.google.com/macros/s/ and end with /exec');
    const bad = PL.find(x => !x.name.trim() || !(x.days >= 1) || !(x.price >= 1)); if (bad) return msg(m, 'Every plan needs a name, days ≥ 1 and price ≥ ₹1.');
    try { await savePub({ gw: g, cfApp: on && g === 'cashfree' ? cf : '', cfAppSaved: cf, rzpKey: on && g === 'razorpay' ? k : '', rzpKeySaved: k, payUrl: u, payOff: !$('#pon').checked, plans: PL.map(x => ({ id: x.id, name: x.name.trim(), days: Math.round(x.days), price: Math.round(x.price), on: x.on !== false })) }); msg(m, 'Saved ✓', 'ok'); }
    catch (e) { msg(m, esc(errText(e))); } };
  if (!p.rzpKey && p.rzpKeySaved) $('#rk').value = p.rzpKeySaved;
  $('#pss').onclick = async () => { const sp = v => [...new Set(v.split(',').map(z => z.trim()).filter(Boolean))].slice(0, 20);
    const yrs = sp($('#ps_ca').value).map(Number).filter(y => y >= 2020 && y <= 2100), fn = Math.max(0, Math.min(50, parseInt($('#pfn').value, 10) || 0));
    try { await savePub({ psubj: SUB, cayears: yrs.length ? yrs : [2026], pfree: fn, ptopOn: $('#pton').checked }); msg($('#psm'), 'Saved ✓', 'ok'); } catch (e) { msg($('#psm'), esc(errText(e))); } };
  $('#vks').onclick = async () => { const v = $('#vk').value.trim(); if (v && !/^[A-Za-z0-9_-]{60,120}$/.test(v)) return msg($('#vkm'), 'This does not look like a Web Push key (long text starting with B…).');
    try { await savePub({ vapidKey: v }); msg($('#vkm'), 'Saved ✓', 'ok'); } catch (e) { msg($('#vkm'), esc(errText(e))); } };
  getCountFromServer(collection(db, 'tokens')).then(c => { if ($('#vkn')) $('#vkn').innerHTML += ` <b>${c.data().count}</b> students have turned on phone alerts.`; }).catch(() => {});
  ['#k0', '#k1', '#k2'].forEach(s => $(s).oninput = e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 8); });
  $('#ss').onclick = async () => { try { await savePub({ ownerName: $('#so').value.trim(), contactEmail: $('#se').value.trim(), contactPhone: $('#sp').value.trim(), contactAddress: $('#sa').value.trim(), policyDate: $('#sd').value.trim() }); msg($('#sm'), 'Saved ✓', 'ok'); } catch (e) { msg($('#sm'), esc(errText(e))); } };
  $('#ks').onclick = async () => {
    const a = $('#k0').value, b = $('#k1').value, c = $('#k2').value, m = $('#km');
    try {
      const s = await getDoc(doc(db, 'settings', 'admin'));
      if (!s.exists() || await sha(a) !== s.data().hash) return msg(m, 'Current code is wrong.');
      if (!/^\d{8}$/.test(b)) return msg(m, 'New code must be 8 digits.');
      if (/^(\d)\1{7}$/.test(b) || b === '12345678' || b === '87654321') return msg(m, 'Too easy to guess.');
      if (b !== c) return msg(m, 'New codes do not match.');
      const h = await sha(b); await setDoc(doc(db, 'settings', 'admin'), { hash: h, setAt: serverTimestamp() }); sessionStorage.setItem(SESS, h.slice(0, 16) + auth.currentUser.uid); msg(m, 'Code changed ✓', 'ok');
    } catch (e) { msg(m, esc(errText(e))); }
  };
}
// v7.2 · payments that need a human check (amount mismatch, partial refund …) – "checked" ones are remembered in settings/payack
async function payReview() {
  const [q, a] = await Promise.all([getDocs(query(collection(db, 'payments'), where('status', '==', 'review'))), getDoc(doc(db, 'settings', 'payack')).catch(() => null)]);
  const ack = a && a.exists() ? a.data().ids || {} : {};
  return q.docs.map(d => ({ id: d.id, ...d.data() })).filter(x => !ack[x.id]);
}
const payChip = x => x.status === 'paid' ? '<span class="chip c-free">PAID</span>' : x.status === 'created' ? '<span class="chip c-paid">started</span>' : x.status === 'review' ? '<span class="chip" style="background:#FEE2E2;color:#B91C1C">⚠️ REVIEW</span>'
  : x.status === 'refunded' ? '<span class="chip" style="background:#E0E7FF;color:#3730A3">💸 REFUNDED</span>' : x.status === 'granting' ? '<span class="chip c-paid">giving…</span>' : '<span class="chip">' + esc(x.status) + '</span>';
async function payments() {
  mark('payments');
  top('💳 Payments', dash); loading();
  let L = [];
  try { L = (await getDocs(query(collection(db, 'payments'), orderBy('at', 'desc'), limit(1000)))).docs.map(d => ({ id: d.id, ...d.data() })); }
  catch (e) { page(`<div class="msg err">${esc(errText(e))}</div>`); return; }
  const paid = L.filter(x => x.status === 'paid'), live = paid.filter(x => x.mode !== 'test'), d0 = new Date(); d0.setHours(0, 0, 0, 0);
  const m0 = new Date(d0.getFullYear(), d0.getMonth(), 1), sum = a => a.reduce((t, x) => t + (x.amount || 0), 0);
  let F = 'paid';
  const draw = () => {
    const S = F === 'all' ? L : F === 'paid' ? paid : F === 'review' ? L.filter(x => x.status === 'review' || x.status === 'refunded') : L.filter(x => x.status !== 'paid');
    $('#ptb').innerHTML = S.map(x => `<tr data-u="${esc(x.uid)}" style="cursor:pointer"><td style="white-space:nowrap">${esc(fmtDT(x.paidAt || x.at))}</td><td><b>${esc(x.name || '')}</b><div class="tiny mut">${esc(x.roll || '')}</div></td><td>${esc(x.planName || '')}</td><td><b>₹${x.amount}</b></td>
      <td>${payChip(x)}${x.mode === 'test' ? ' <span class="chip">TEST</span>' : ''}${x.reason ? `<div class="tiny" style="color:var(--no)">${esc(x.reason)}</div>` : ''}</td>
      <td class="tiny">${esc(x.pid || x.id)}</td><td class="tiny">${esc(x.mobile || '')}<br>${esc(x.email || '')}</td></tr>`).join('') || '<tr><td colspan="7" class="mut">Nothing here.</td></tr>';
    $$('#ptb [data-u]').forEach(r => r.onclick = () => student(r.dataset.u));
  };
  let RV = []; try { RV = await payReview(); } catch (e) {}
  page(`${RV.length ? `<div class="msg err" style="margin-top:0">⚠️ <b>${RV.length}</b> payment(s) need your check – money may be taken but something did not match.<br>${RV.map(x => `• <b>${esc(x.name || '')}</b> ${esc(x.planName || '')} ₹${x.amount} – ${esc(x.reason || '')} <span class="tiny">(${esc(x.pid || x.id)})</span>`).join('<br>')}
      <div class="tiny" style="margin-top:6px">Check it in the Razorpay dashboard. If money was taken: tap the student → 🎟 Give pass (or refund in Razorpay). Then press:</div><button class="btn dk sm" id="pack" type="button" style="margin-top:6px">✓ I have checked these</button></div>` : ''}
    <div class="ast six"><div><b>₹${sum(live.filter(x => ms(x.paidAt) >= d0))}</b><small>Today</small></div><div><b>₹${sum(live.filter(x => ms(x.paidAt) >= m0))}</b><small>This month</small></div><div><b>₹${sum(live)}</b><small>All time (${live.length})</small></div></div>
    ${paid.length > live.length ? `<div class="tiny mut" style="margin-top:4px">+ ${paid.length - live.length} TEST payments (not counted – no real money)</div>` : ''}
    <div class="tagc one" id="pf" style="margin-top:10px"><button type="button" data-f="paid" class="on">✅ Paid</button><button type="button" data-f="review">⚠️ Review / refunds</button><button type="button" data-f="other">⏳ Started / not paid</button><button type="button" data-f="all">All</button></div>
    <button class="btn gh sm" type="button" id="pcsv" style="margin:8px 0">⬇ CSV</button>
    <div class="tbl"><table><tr><th>Date</th><th>Student</th><th>Plan</th><th>₹</th><th>Status</th><th>Payment ID</th><th>Contact</th></tr><tbody id="ptb"></tbody></table></div>
    <div class="card small" style="margin-top:10px">Paid but pass not given? The server checks again and gives it automatically (10 min, then less often for up to 7 days – late UPI). Students can also tap “Check my payment”. Refunds made in Razorpay remove the pass / notes automatically (checked once a day). “Started / not paid” = student opened the payment window but did not pay. Money settles to the bank account in Razorpay → Settlements.</div>`);
  draw();
  if ($('#pack')) $('#pack').onclick = async () => { try { const a = await getDoc(doc(db, 'settings', 'payack')), ids = a.exists() ? a.data().ids || {} : {}; RV.forEach(x => ids[x.id] = Date.now()); await setDoc(doc(db, 'settings', 'payack'), { ids }); toast('Marked as checked ✓', 'ok'); payments(); } catch (e) { toast(errText(e), 'err'); } };
  $$('#pf [data-f]').forEach(b => b.onclick = () => { F = b.dataset.f; $$('#pf [data-f]').forEach(z => z.classList.toggle('on', z === b)); draw(); });
  $('#pcsv').onclick = () => csv('IQFORU_payments.csv', [['Date', 'Name', 'Roll No.', 'Mobile', 'Gmail', 'Plan', 'Days', 'Amount', 'Status', 'Mode', 'Payment ID', 'Order ID', 'Valid till']].concat(L.map(x => [fmtDT(x.paidAt || x.at), x.name || '', x.roll || '', x.mobile || '', x.email || '', x.planName || '', x.days || '', x.amount, x.status, x.mode || '', x.pid || '', x.id, x.until ? fmtJ(x.until) : ''])));
}


// ================================================================ v7 · 🔁 question fingerprints per subject (repeated-question check)
// qhash/{g_s}: { m: { fingerprint: 'pid#mockNo#qNo' } } – built once from the subject's mocks, then kept up to date.
const qh = t => { const s = normQ(t); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return 'h' + (h >>> 0).toString(36) + s.length.toString(36); };
const qhId = (g, s) => (g + '_' + s).replace(/[^\w-]+/g, '_').slice(0, 120);
async function qhGet(g, s, rebuild) {
  const ref = doc(db, 'qhash', qhId(g, s));
  if (!rebuild) { const d = await getDoc(ref); if (d.exists()) return { ref, m: d.data().m || {} }; }
  const L = (await getDocs(query(collection(db, 'pexams'), where('g', '==', g), where('s', '==', s)))).docs.filter(d => !d.data().arch), m = {};
  for (let i = 0; i < L.length; i += 10) await Promise.all(L.slice(i, i + 10).map(async d => {
    const p = await getDoc(doc(db, 'pexams', d.id, 'paper', 'main'));
    (p.exists() ? p.data().questions : []).forEach((q, j) => { const h = qh(q.q); if (!m[h]) m[h] = d.id + '#' + d.data().no + '#' + (j + 1); });
  }));
  await setDoc(ref, { m, g, s, at: serverTimestamp() });
  return { ref, m };
}
// made: { pid: { no, qs } } · replaceOld: forget the old questions of these mocks first (edit)
async function qhSet(g, s, made, replaceOld) {
  const H = await qhGet(g, s), upd = {};
  if (replaceOld) Object.keys(made).forEach(id => Object.entries(H.m).forEach(([h, v]) => { if (String(v).startsWith(id + '#')) upd['m.' + h] = deleteField(); }));
  Object.entries(made).forEach(([id, o]) => o.qs.forEach((q, j) => { const h = qh(q.q); if (!H.m[h] || String(H.m[h]).startsWith(id + '#')) upd['m.' + h] = id + '#' + o.no + '#' + (j + 1); }));
  if (Object.keys(upd).length) await updateDoc(H.ref, upd);
}
async function qhForget(g, s, id) {
  const H = await qhGet(g, s), upd = {};
  Object.entries(H.m).forEach(([h, v]) => { if (String(v).startsWith(id + '#')) upd['m.' + h] = deleteField(); });
  if (Object.keys(upd).length) await updateDoc(H.ref, upd);
}
const repDoc = (g, s, d, src) => ({ g, s, q: { sec: d.q.sec || s, topic: d.q.topic || '', q: d.q.q, o: d.q.o, ans: d.q.ans || '', exp: d.q.exp || '' }, dupOf: d.at || '', src: src || '', by: auth.currentUser.email, at: serverTimestamp() });
function repAdd(b, g, s, dup, src) { dup.forEach(d => b.set(doc(collection(db, 'repq')), repDoc(g, s, d, src))); }
async function repSave(g, s, dup, src) { for (let i = 0; i < dup.length; i += 400) { const b = writeBatch(db); dup.slice(i, i + 400).forEach(d => b.set(doc(collection(db, 'repq')), repDoc(g, s, d, src))); await b.commit(); } }
const dupTxt = v => !v ? '' : v === 'same list' ? 'twice in the same list' : (([, no, qn]) => `Mock ${no} · Q${qn}`)(String(v).split('#'));

// ================================================================ v7 · 📝 DRAFTS (live + practice, one place)
async function draftsView() {
  mark('drafts');
  top('📝 Drafts', dash); loading('Loading drafts…');
  let D = [];
  try {
    await loadEx();
    const P = (await getDocs(query(collection(db, 'pexams'), where('published', '==', false)))).docs.map(d => ({ id: d.id, kind: 'p', ...d.data() })).filter(x => !x.arch);
    D = EX.filter(x => !x.published).map(x => Object.assign({ kind: 'l' }, x)).concat(P);
    await Promise.all(D.map(async x => { try {
      const k = await getDoc(x.kind === 'l' ? doc(db, 'keys', x.id) : doc(db, 'pexams', x.id, 'akey', 'main')), a = k.exists() ? k.data().ans || {} : {};
      x.miss = Math.max(0, (x.count || 0) - Object.values(a).filter(v => /^[ABCD]$/.test(v)).length); } catch (e) { x.miss = null; } }));
  } catch (e) { page(`<div class="msg err">${esc(errText(e))}</div>`); return; }
  D.sort((a, b) => (ms(b.updatedAt) || 0) - (ms(a.updatedAt) || 0));
  const name = x => x.kind === 'l' ? x.title : pName(x.g, x.s) + ' · Mock ' + x.no;
  page(`<div class="card small">All mocks that students can <b>not</b> see yet – live and practice. ${pubOK() ? 'Check (👁 Preview) and press <b>🚀 Publish</b>.' : 'The owner (or a team member with 🚀 rights) publishes them.'}</div>
    ${D.length && pubOK() ? `<div style="display:flex;gap:8px;align-items:center;margin:4px 0 8px"><label class="sw" style="margin:0;flex:1"><input type="checkbox" id="dall"> Select all</label><button class="btn sm" id="dpub" type="button">🚀 Publish selected</button></div>` : ''}
    ${D.map((x, i) => `<div class="xc"><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">${pubOK() ? `<input type="checkbox" data-sel="${i}" style="width:20px;height:20px">` : ''}${x.kind === 'l' ? '<span class="chip c-live">🔴 LIVE MOCK</span>' : `<span class="chip c-cat">📚 Practice · ${esc(PG[x.g] ? PG[x.g].n : x.g)}</span>`}
        ${x.miss === 0 ? '<span class="chip c-free">✓ All answers</span>' : x.miss ? `<span class="chip c-paid">⚠ ${x.miss} answer${x.miss > 1 ? 's' : ''} missing</span>` : ''}</div>
      <h3>${esc(name(x))}</h3><div class="meta"><span>${x.count || 0} Q · ${x.duration || '–'} min</span>${x.kind === 'l' ? `<span>🗓 ${esc(fmtDT(x.startAt))}</span>` : ''}<span>✏️ ${esc(x.createdBy || 'Owner')}</span>${x.updatedAt ? `<span>🕘 ${esc(fmtJ(x.updatedAt))}</span>` : ''}</div>
      <div class="acts"><button class="btn gh sm" type="button" data-dv="${i}">👁 Preview</button><button class="btn gh sm" type="button" data-de="${i}">✏️ Edit</button>
        ${pubOK() ? `<button class="btn sm" type="button" data-dp="${i}">🚀 Publish</button>` : ''}${owner() ? `<button class="btn red sm" type="button" data-dd="${i}">🗑 Delete</button>` : ''}</div></div>`).join('') || '<div class="card center mut">No drafts. Everything is published 👍</div>'}`);
  const pubOne = async (x, tell) => {
    if (x.kind === 'l') {
      await updateDoc(doc(db, 'exams', x.id), { published: true, pubBy: auth.currentUser.email, pubAt: serverTimestamp(), updatedAt: serverTimestamp() });
      if (tell && Date.now() < ms(x.endAt)) { try { await announceMock(x); } catch (e) { toast('Published, but the notification failed: ' + errText(e), 'err'); } }
    } else {
      await updateDoc(doc(db, 'pexams', x.id), { published: true, pubBy: auth.currentUser.email, updatedAt: serverTimestamp() }); x.published = true;
    }
  };
  const ask = async L => {
    const miss = L.filter(x => x.miss), lives = L.filter(x => x.kind === 'l');
    const o = C.sheet(`<h3 style="margin:0 0 6px">🚀 Publish ${L.length} mock${L.length > 1 ? 's' : ''}?</h3><div class="small">${L.map(x => '• ' + esc(name(x))).slice(0, 8).join('<br>')}${L.length > 8 ? '<br>…' : ''}</div>
      ${miss.length ? `<div class="msg err">⚠ ${miss.length} mock(s) have questions without an answer. Students will see them, but those questions cannot be marked correctly.</div>` : ''}
      ${lives.some(x => Date.now() > ms(x.endAt)) ? '<div class="msg info">One live mock is already closed – students will only see it in Results.</div>' : ''}
      ${lives.length ? '<label class="sw"><input type="checkbox" id="dtl" checked> 🔔 Tell students (new mock now + 30-min reminder + “LIVE now”)</label>' : ''}
      <div class="g2" style="margin-top:12px"><button class="btn gh" id="dno" type="button">Cancel</button><button class="btn dk" id="dyes" type="button">🚀 Publish</button></div>`);
    return new Promise(res => { o.querySelector('#dno').onclick = () => { o.remove(); res(null); }; o.querySelector('#dyes').onclick = () => { const t = o.querySelector('#dtl'); o.remove(); res({ tell: t ? t.checked : false }); }; });
  };
  const publish = async L => {
    const a = await ask(L); if (!a) return;
    try { for (const x of L) await pubOne(x, a.tell);
      const P = L.filter(x => x.kind === 'p'); if (P.length) await pIndexPatch(Object.fromEntries(P.map(x => [x.id, x])));
      toast(`🚀 ${L.length} published ✓`, 'ok'); await loadEx(); replace(draftsView); }
    catch (e) { toast(errText(e), 'err'); }
  };
  $$('[data-dv]').forEach(b => b.onclick = () => { const x = D[+b.dataset.dv]; x.kind === 'l' ? previewMock(x.id) : pPreview(x.id, x); });
  $$('[data-de]').forEach(b => b.onclick = () => { const x = D[+b.dataset.de]; x.kind === 'l' ? editMock(x.id) : pEdit(x.id, x); });
  $$('[data-dp]').forEach(b => b.onclick = () => publish([D[+b.dataset.dp]]));
  if ($('#dall')) $('#dall').onchange = e => $$('[data-sel]').forEach(c => c.checked = e.target.checked);
  if ($('#dpub')) $('#dpub').onclick = () => { const L = $$('[data-sel]').filter(c => c.checked).map(c => D[+c.dataset.sel]); if (!L.length) return toast('Tick the drafts to publish.', 'info'); publish(L); };
  $$('[data-dd]').forEach(b => b.onclick = async () => { const x = D[+b.dataset.dd];
    if (!await C.confirmBox(`<h3 style="margin:0 0 6px">Delete draft?</h3><p class="small">${esc(name(x))} – questions and answers will be deleted.</p>`, 'Delete')) return;
    try { const bt = writeBatch(db);
      if (x.kind === 'l') { bt.delete(doc(db, 'exams', x.id, 'paper', 'main')); bt.delete(doc(db, 'keys', x.id)); bt.delete(doc(db, 'exams', x.id)); }
      else { bt.delete(doc(db, 'pexams', x.id, 'paper', 'main')); bt.delete(doc(db, 'pexams', x.id, 'akey', 'main')); bt.delete(doc(db, 'pexams', x.id)); }
      await bt.commit(); if (x.kind === 'p') { try { await qhForget(x.g, x.s, x.id); } catch (e2) {} }
      toast('Deleted', 'ok'); await loadEx(); replace(draftsView); } catch (e) { toast(errText(e), 'err'); } });
}

// ================================================================ v7 · ✂️ RE-SPLIT a subject's practice mocks (emergency tool, owner only)
async function reSplit(g, s, L) {
  if (!L.length) return toast('No mocks to re-split.', 'info');
  const o = C.sheet(`<h3 style="margin:0 0 4px">✂️ Re-split · ${esc(pName(g, s))}</h3>
    <div class="small mut">Use only when really needed. The questions of all <b>${L.length}</b> mocks are joined (Mock 1 → last) and cut again into new mocks. The old set is kept as a <b>backup</b>: students keep their old scores, and you can <b>restore</b> it.</div>
    <div id="rsl" class="msg info">Reading ${L.length} mocks…</div>
    <label class="l">New mock size</label><div class="tagc one" id="rsz">${[15, 20, 25, 30, 50].map(n => `<button type="button" data-n="${n}" class="${n === 20 ? 'on' : ''}">${n} Q</button>`).join('')}</div>
    <input class="inp" id="rsc" type="number" min="5" max="100" placeholder="or type any size (5–100)" style="margin-top:6px">
    <label class="sw"><input type="checkbox" id="rsh"> 🔀 Shuffle the questions (otherwise the same order)</label>
    <label class="sw"><input type="checkbox" id="rpb" checked> Publish the new mocks now</label>
    <div id="rsm"></div><button class="btn dk block" id="rsg" type="button" style="margin-top:10px" disabled>🔍 Preview</button>`);
  let Q = [], size = 20, dupN = 0;
  try {
    const all = [];
    for (let i = 0; i < L.length; i += 10) await Promise.all(L.slice(i, i + 10).map(async x => {
      const [p, k] = await Promise.all([getDoc(doc(db, 'pexams', x.id, 'paper', 'main')), getDoc(doc(db, 'pexams', x.id, 'akey', 'main'))]);
      const qs = p.exists() ? p.data().questions : [], K = k.exists() ? k.data() : {};
      all.push({ no: x.no, qs: qs.map(q => ({ sec: q.sec, topic: q.topic || '', q: q.q, o: q.o, ans: (K.ans || {})[q.id] || '', exp: (K.exp || {})[q.id] || '' })) });
    }));
    all.sort((a, b) => a.no - b.no); const seen = new Set();
    all.forEach(m => m.qs.forEach(q => { const h = qh(q.q); if (seen.has(h)) { dupN++; return; } seen.add(h); Q.push(q); }));
    o.querySelector('#rsl').className = 'msg ok'; o.querySelector('#rsl').innerHTML = `✓ <b>${Q.length}</b> questions from ${L.length} mocks${dupN ? ` · ${dupN} repeated ones left out` : ''}`;
    o.querySelector('#rsg').disabled = false;
  } catch (e) { o.querySelector('#rsl').className = 'msg err'; o.querySelector('#rsl').textContent = errText(e); return; }
  const sz = () => { const c = parseInt(o.querySelector('#rsc').value, 10); return c >= 5 && c <= 100 ? c : size; };
  o.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { size = +b.dataset.n; o.querySelector('#rsc').value = ''; o.querySelectorAll('[data-n]').forEach(z => z.classList.toggle('on', z === b)); prev(); });
  const prev = () => { const n = sz(), m = Math.ceil(Q.length / n), last = Q.length - (m - 1) * n;
    o.querySelector('#rsm').innerHTML = `<div class="msg ok">${Q.length} questions → <b>${m} mocks</b> × ${n} Q${last !== n ? ` (last mock: ${last} Q)` : ''}<br>Now: ${L.length} mocks. Mock 1–${Math.min(3, m)} will be the free ones.</div>`;
    const bt = o.querySelector('#rsg'); bt.textContent = `✂️ Re-split into ${m} mocks`; bt.onclick = go; };
  o.querySelector('#rsc').oninput = prev; o.querySelector('#rsg').onclick = prev;
  const go = async () => {
    const n = sz(), m = Math.ceil(Q.length / n), pub = o.querySelector('#rpb').checked;
    if (!await C.confirmBox(`<h3 style="margin:0 0 6px">Re-split ${esc(pName(g, s))}?</h3><p class="small">${L.length} mocks → <b>${m} new mocks</b> of ${n} Q. Students start the new mocks fresh; their old scores stay under “old set”. You can restore later.</p>`, 'Re-split')) return;
    const bt = o.querySelector('#rsg'); bt.disabled = true; bt.textContent = '⏳ Working… do not close';
    try {
      const list = o.querySelector('#rsh').checked ? Q.slice().sort(() => Math.random() - 0.5) : Q, set = 'rs' + Date.now(), f = L[0], idx = {};
      let b = writeBatch(db), w = 0; const flush = async () => { if (w) { await b.commit(); b = writeBatch(db); w = 0; } };
      for (const x of L) { b.update(doc(db, 'pexams', x.id), { arch: true, archSet: set, updatedAt: serverTimestamp() }); if (x.published) idx[x.id] = Object.assign({}, x, { arch: true }); else idx[x.id] = null; if (++w >= 400) await flush(); }
      await flush();
      for (let i = 0; i < m; i++) { const qs = list.slice(i * n, (i + 1) * n), no = i + 1, id = pid(g, s, no);
        const d = pWrite(b, id, { title: pName(g, s) + ' · Mock ' + no, g, s, no, ch: '', duration: defMin(qs.length), mark: f.mark || 1, neg: f.neg ?? 0.25, access: 'pass', published: pub, createdBy: auth.currentUser.email, split: set }, qs);
        idx[id] = d; w += 3; if (w >= 390) await flush(); }
      await flush();
      await pIndexPatch(idx);
      try { await qhGet(g, s, true); } catch (e) {}
      o.remove(); toast(`✂️ Done – ${m} new mocks${pub ? ' published' : ' as drafts'}. Old set kept as backup.`, 'ok'); replace(() => practiceSubject(g, s));
    } catch (e) { bt.disabled = false; bt.textContent = 'Try again'; toast(errText(e), 'err'); }
  };
}
async function reSplitRestore(g, s, L, OLD) {
  const set = (L.find(x => x.split) || {}).split, back = set ? OLD.filter(x => x.archSet === set) : OLD;
  if (!back.length) return toast('Nothing to restore.', 'info');
  if (!await C.confirmBox(`<h3 style="margin:0 0 6px">Restore the old set?</h3><p class="small"><b>${back.length}</b> old mocks come back. The current <b>${L.length}</b> mocks go to the backup (students' scores are kept).</p>`, 'Restore')) return;
  try { let b = writeBatch(db), w = 0; const idx = {}, rset = 'rb' + Date.now();
    for (const x of L) { b.update(doc(db, 'pexams', x.id), { arch: true, archSet: rset }); idx[x.id] = x.published ? Object.assign({}, x, { arch: true }) : null; if (++w >= 400) { await b.commit(); b = writeBatch(db); w = 0; } }
    for (const x of back) { b.update(doc(db, 'pexams', x.id), { arch: false, split: rset }); idx[x.id] = x.published ? Object.assign({}, x, { arch: false }) : null; if (++w >= 400) { await b.commit(); b = writeBatch(db); w = 0; } }
    await b.commit(); await pIndexPatch(idx); try { await qhGet(g, s, true); } catch (e) {}
    toast('↩ Old set restored ✓', 'ok'); replace(() => practiceSubject(g, s)); }
  catch (e) { toast(errText(e), 'err'); }
}

// ================================================================ v7 · 🔁 REPEATED QUESTIONS folder (subject-wise)
async function repView(key) {
  mark('rep', [key || null]);
  top('🔁 Repeated questions', key ? () => repView() : dash); loading();
  let R = [];
  try { R = (await getDocs(collection(db, 'repq'))).docs.map(d => ({ id: d.id, ...d.data() })); } catch (e) { page(`<div class="msg err">${esc(errText(e))}</div>`); return; }
  const by = {}; R.forEach(r => { (by[r.g + '|' + r.s] = by[r.g + '|' + r.s] || []).push(r); });
  if (!key) {
    page(`<div class="card small">When you add questions that are <b>already in another mock</b> of the same subject, the app keeps them here instead of repeating them. Open a subject, tick questions and <b>➕ Make a mock</b> if you still want them (or delete).</div>
      ${Object.entries(by).sort((a, b) => b[1].length - a[1].length).map(([k, L]) => { const [g, s] = k.split('|'); return `<button type="button" class="xc" data-k="${esc(k)}" style="width:100%;text-align:left;display:flex;align-items:center;gap:10px"><b style="flex:1">${esc(pName(g, s))} <span class="tiny mut">· ${esc(PG[g] ? PG[g].n : g)}</span></b><span class="chip c-paid">${L.length}</span><span>›</span></button>`; }).join('') || '<div class="card center mut">No repeated questions. 👍</div>'}`);
    $$('[data-k]').forEach(b => b.onclick = () => repView(b.dataset.k));
    return;
  }
  const [g, s] = key.split('|'), L = (by[key] || []).sort((a, b) => (ms(b.at) || 0) - (ms(a.at) || 0));
  page(`<div class="card small"><b>${esc(pName(g, s))}</b> · ${L.length} repeated question${L.length === 1 ? '' : 's'}. “Already in” shows where the same question is.</div>
    ${L.length ? `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:4px 0 8px"><label class="sw" style="margin:0;flex:1"><input type="checkbox" id="rall"> Select all</label>
      <button class="btn sm" id="rmk" type="button">➕ Make a mock</button><button class="btn red sm" id="rdl" type="button">🗑 Delete</button></div>` : ''}
    ${L.map((r, i) => `<div class="card" style="padding:10px 12px"><div style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" data-r="${i}" style="width:20px;height:20px;margin-top:2px"><div style="flex:1;min-width:0">
      <div class="tiny" style="color:var(--or);font-weight:800">🔁 Already in: ${esc(dupTxt(r.dupOf) || '–')}</div>
      <div class="small" style="font-weight:700;margin:3px 0;white-space:pre-wrap">${esc(r.q.q)}</div>
      <div class="tiny">${(r.q.o || []).map((t, j) => `<span style="${'ABCD'[j] === r.q.ans ? 'color:var(--ok);font-weight:800' : ''}">(${'ABCD'[j]}) ${esc(t)}${'ABCD'[j] === r.q.ans ? ' ✓' : ''}</span>`).join(' &nbsp; ')}</div>
      <div class="tiny mut" style="margin-top:3px">${esc(r.src || '')} · ${esc(r.by || '')}${r.at ? ' · ' + esc(fmtJ(r.at)) : ''}</div></div></div></div>`).join('') || '<div class="card center mut">Empty.</div>'}`);
  const sel = () => $$('[data-r]').filter(c => c.checked).map(c => L[+c.dataset.r]);
  if ($('#rall')) $('#rall').onchange = e => $$('[data-r]').forEach(c => c.checked = e.target.checked);
  if ($('#rdl')) $('#rdl').onclick = async () => { const S = sel(); if (!S.length) return toast('Tick the questions first.', 'info');
    if (!await C.confirmBox(`<h3 style="margin:0">Delete ${S.length} question(s)?</h3>`, 'Delete')) return;
    try { for (let i = 0; i < S.length; i += 400) { const b = writeBatch(db); S.slice(i, i + 400).forEach(r => b.delete(doc(db, 'repq', r.id))); await b.commit(); } toast('Deleted', 'ok'); replace(() => repView(key)); } catch (e) { toast(errText(e), 'err'); } };
  if ($('#rmk')) $('#rmk').onclick = async () => { const S = sel(); if (!S.length) return toast('Tick the questions first.', 'info');
    if (S.length > 100) return toast('A practice mock can have at most 100 questions. Tick 100 or less.', 'err');
    const bad = S.filter(r => !/^[ABCD]$/.test(r.q.ans || '')).length;
    let next = 1; try { const M = (await getDocs(query(collection(db, 'pexams'), where('g', '==', g), where('s', '==', s)))).docs.map(d => d.data()).filter(x => !x.arch); next = (M.reduce((m, x) => Math.max(m, x.no || 0), 0) || 0) + 1; } catch (e) {}
    const o = C.sheet(`<h3 style="margin:0 0 6px">➕ New mock from ${S.length} question${S.length > 1 ? 's' : ''}</h3><div class="small">${esc(pName(g, s))} · <b>Mock ${next}</b> · ${defMin(S.length)} min</div>
      ${bad ? `<div class="msg err">⚠ ${bad} question(s) have no answer.</div>` : ''}
      ${pubOK() ? '<label class="sw"><input type="checkbox" id="mkp" checked> 🚀 Publish now</label>' : '<div class="tiny mut" style="margin-top:8px">Saved as a draft – the owner publishes it.</div>'}
      <div class="g2" style="margin-top:12px"><button class="btn gh" id="mkn" type="button">Cancel</button><button class="btn dk" id="mky" type="button">➕ Create mock</button></div>`);
    o.querySelector('#mkn').onclick = () => o.remove();
    o.querySelector('#mky').onclick = async () => { const pub = pubOK() && o.querySelector('#mkp') && o.querySelector('#mkp').checked, id = pid(g, s, next);
      try { const b = writeBatch(db), qs = S.map(r => r.q);
        const d = pWrite(b, id, { title: pName(g, s) + ' · Mock ' + next, g, s, no: next, ch: '', duration: defMin(qs.length), mark: 1, neg: 0.25, access: 'pass', published: pub, createdBy: auth.currentUser.email, ...(pub ? { pubBy: auth.currentUser.email } : {}) }, qs);
        S.forEach(r => b.delete(doc(db, 'repq', r.id))); await b.commit();
        if (pub) await pIndexPatch({ [id]: d }); try { await qhSet(g, s, { [id]: { no: next, qs } }); } catch (e2) {}
        o.remove(); toast(`✓ Mock ${next} created${pub ? ' & published' : ' as draft'}`, 'ok'); replace(() => repView(key)); }
      catch (e) { toast(errText(e), 'err'); } };
  };
}

// ================================================================ v7 · 📊 RESULTS tab – all mocks + analysis in one place (owner)
function trendSvg(P) {   // P: [{ v: avg %, n: attempted, l: label }]
  const W = 640, H = 170, l = 34, r = 12, t = 16, b = 34, n = P.length, X = i => l + (n === 1 ? (W - l - r) / 2 : i * (W - l - r) / (n - 1)), Y = v => t + (100 - Math.max(0, Math.min(100, v))) * (H - t - b) / 100;
  const mx = Math.max(1, ...P.map(p => p.n)), bw = Math.min(26, (W - l - r) / Math.max(1, n) * 0.5);
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto" role="img" aria-label="Average score trend">
    ${[0, 50, 100].map(v => `<line x1="${l}" x2="${W - r}" y1="${Y(v)}" y2="${Y(v)}" stroke="#E7E8EC"/><text x="${l - 5}" y="${Y(v) + 3}" text-anchor="end" font-size="10" fill="#6B7280">${v}%</text>`).join('')}
    ${P.map((p, i) => `<rect x="${X(i) - bw / 2}" y="${H - b - p.n / mx * (H - t - b) * 0.55}" width="${bw}" height="${p.n / mx * (H - t - b) * 0.55}" fill="#FDE68A" rx="3"/><text x="${X(i)}" y="${H - b - p.n / mx * (H - t - b) * 0.55 - 3}" text-anchor="middle" font-size="9" fill="#92400E">${p.n}</text>`).join('')}
    ${n > 1 ? `<polyline points="${P.map((p, i) => X(i) + ',' + Y(p.v)).join(' ')}" fill="none" stroke="#0F172A" stroke-width="2.5" stroke-linejoin="round"/>` : ''}
    ${P.map((p, i) => `<circle cx="${X(i)}" cy="${Y(p.v)}" r="4" fill="#0F172A"/><text x="${X(i)}" y="${Y(p.v) - 7}" text-anchor="middle" font-size="10" font-weight="700" fill="#0F172A">${Math.round(p.v)}%</text><text x="${X(i)}" y="${H - 12}" text-anchor="middle" font-size="9.5" fill="#6B7280">${esc(p.l)}</text>`).join('')}</svg>`;
}
function barsSvg(B) {   // B: [{ l, v }]
  const W = 640, H = 150, l = 8, r = 8, t = 16, b = 26, n = B.length, mx = Math.max(1, ...B.map(x => x.v)), w = (W - l - r) / n;
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto" role="img" aria-label="Marks distribution">${B.map((x, i) => { const h = x.v / mx * (H - t - b);
    return `<rect x="${l + i * w + 3}" y="${H - b - h}" width="${w - 6}" height="${h}" rx="3" fill="${i < 3 ? '#FCA5A5' : i < 6 ? '#FDE68A' : '#86EFAC'}"/><text x="${l + i * w + w / 2}" y="${H - b - h - 3}" text-anchor="middle" font-size="10" font-weight="700" fill="#0F172A">${x.v || ''}</text><text x="${l + i * w + w / 2}" y="${H - 9}" text-anchor="middle" font-size="9.5" fill="#6B7280">${x.l}</text>`; }).join('')}</svg>`;
}
async function resultsTab(id) {
  mark('rtab', [id || null]);
  top('📊 Results', dash); loading('Loading results…');
  try { await loadEx(); } catch (e) { page(`<div class="msg err">${esc(errText(e))}</div>`); return; }
  const done = EX.filter(x => x.calcAt).sort((a, b) => ms(b.startAt) - ms(a.startAt));
  if (!done.length) { page('<div class="card center mut">No results yet. After a mock closes, press <b>🧮 Calculate</b> (or turn on ⏰ Publish on time).</div>'); return; }
  // old results (before v7) have no summary on the mock → read once and save it
  await Promise.all(done.filter(x => x.rn == null).slice(0, 40).map(async x => { try { const r = await getDoc(doc(db, 'adminresults', x.id)); if (!r.exists()) return; const R = r.data();
    x.rn = R.n || 0; x.ravg = R.avg || 0; x.rhigh = R.high || 0; await updateDoc(doc(db, 'exams', x.id), { rn: x.rn, ravg: x.ravg, rhigh: x.rhigh }); } catch (e) {} }));
  if (!id || !done.find(x => x.id === id)) id = done[0].id;
  const x = EX.find(e => e.id === id);
  let R = null, P = [], K = {};
  try { const [r, p, k] = await Promise.all([getAR(id), getDoc(doc(db, 'exams', id, 'paper', 'main')), getDoc(doc(db, 'keys', id))]);
    R = r; P = p.exists() ? p.data().questions : []; K = k.exists() ? k.data().ans || {} : {}; }
  catch (e) { page(`<div class="msg err">${esc(errText(e))}</div>`); return; }
  const pct = (v, t) => t ? Math.round(v / t * 100) : 0, tot = x2 => x2.total || x2.count * (x2.mark || 1);
  const trend = done.slice(0, 12).reverse().map((e, i) => ({ v: pct(e.ravg || 0, tot(e)), n: e.rn || 0, l: 'M' + (done.length - Math.min(12, done.length) + i + 1) }));
  let body = '<div class="card center mut">This mock has no calculated result.</div>';
  if (R) {
    const all = R.all || [], N = all.length, T = R.total || tot(x), reg = (C.getPub() || {}).regCount || 0;
    const low = N ? Math.min(...all.map(t => t.score)) : 0, avgMin = N ? Math.round(all.reduce((s, t) => s + (t.mins || 0), 0) / N) : 0, avgAcc = N ? Math.round(all.reduce((s, t) => s + (t.acc || 0), 0) / N) : 0;
    const B = Array.from({ length: 10 }, (_, i) => ({ l: i * 10 + '–' + (i * 10 + 10), v: 0 })); all.forEach(t => { const p = Math.max(0, Math.min(99.99, t.score / T * 100)); B[Math.floor(p / 10)].v++; });
    const secs = R.sections || [], secRow = k => { const vals = all.map(t => t.secs && t.secs[k] ? t.secs[k].score : 0), av = vals.length ? r2(vals.reduce((a, b) => a + b, 0) / vals.length) : 0, st = P.filter(q => q.sec === k).length * (x.mark || 1);
      return `<div class="sbar"><div class="t"><b>${esc(k)}</b><span>avg ${av} / ${st} · <b>${pct(av, st)}%</b></span></div><div class="tr"><i style="width:${Math.max(0, Math.min(100, pct(av, st)))}%"></i></div></div>`; };
    const Q = (R.qstats || []).map((s2, i) => { const q = P.find(z => z.id === s2.id) || {}, ans = (s2.A || 0) + (s2.B || 0) + (s2.C || 0) + (s2.D || 0), k = K[s2.id];
      const top = ['A', 'B', 'C', 'D'].sort((a, b) => (s2[b] || 0) - (s2[a] || 0))[0];
      const alert = k && top !== k && (s2[top] || 0) >= Math.max(3, ans * 0.3) && (s2[top] || 0) > (s2[k] || 0) * 1.5;
      return { no: i + 1, q, s: s2, k, top, alert, cor: pct(s2.c || 0, N || 1), wr: pct(ans - (s2.c || 0), N || 1), sk: pct(s2.s || 0, N || 1) }; });
    const AL = Q.filter(o => o.alert), HARD = Q.slice().sort((a, b) => a.cor - b.cor).slice(0, 10);
    const qCard = o => `<div class="card" style="padding:10px 12px"><div style="display:flex;justify-content:space-between;gap:8px"><b>Q${o.no} · ${esc(o.q.sec || '')}</b><b style="color:${o.cor < 30 ? 'var(--no)' : 'var(--ok)'}">${o.cor}% correct</b></div>
      <div class="small" style="margin:3px 0">${esc((o.q.q || '').slice(0, 160))}${(o.q.q || '').length > 160 ? '…' : ''}</div>
      <div class="bar2"><i style="width:${o.cor}%;background:var(--ok)"></i><i style="width:${o.wr}%;background:var(--no)"></i><i style="width:${o.sk}%;background:#C9CDD4"></i></div>
      <div class="tiny mut" style="margin-top:4px">Key <b>${o.k || '?'}</b> · chosen: A ${o.s.A || 0} · B ${o.s.B || 0} · C ${o.s.C || 0} · D ${o.s.D || 0} · skipped ${o.s.s || 0}</div></div>`;
    body = `<div class="ast six" style="margin-top:4px"><div><b>${N}</b><small>Attempted${reg ? ' · ' + pct(N, reg) + '% of ' + reg : ''}</small></div><div><b>${R.avg}</b><small>Average / ${T}</small></div><div><b>${R.high}</b><small>Highest</small></div></div>
      <div class="ast six" style="margin-top:8px"><div><b>${low}</b><small>Lowest</small></div><div><b>${avgAcc}%</b><small>Avg accuracy</small></div><div><b>${avgMin}m</b><small>Avg time</small></div></div>
      ${AL.length ? `<div class="sec" style="color:var(--no)">⚠ Check the answer key (${AL.length})</div><div class="msg err" style="margin-top:0">Most students chose a <b>different</b> answer for these questions. The key may be wrong – fix it in <b>Reports</b> / <b>Edit</b> and Calculate again.</div>${AL.map(o => qCard(o).replace('% correct</b>', `% correct · most chose <b>${o.top}</b></b>`)).join('')}` : ''}
      <div class="sec">📊 Marks distribution (% of ${T})</div><div class="card">${barsSvg(B)}</div>
      ${secs.length ? `<div class="sec">📚 Section-wise average</div><div class="card">${secs.map(secRow).join('')}</div>` : ''}
      <div class="sec">🧠 10 hardest questions</div>${HARD.map(qCard).join('')}
      <div class="sec">🏆 Top 10</div><div class="tbl"><table><tr><th>Rank</th><th>Roll</th><th>Name</th><th>State</th><th class="n">Score</th><th class="n">Acc.</th><th class="n">Min</th></tr>
        ${all.slice().sort((a, b) => a.rank - b.rank).slice(0, 10).map(t => `<tr><td>${t.rank}</td><td>${esc(t.roll || '')}</td><td><b>${esc(t.name)}</b></td><td>${esc(t.state || '')}</td><td class="n"><b>${t.score}</b></td><td class="n">${t.acc}%</td><td class="n">${t.mins}</td></tr>`).join('')}</table></div>
      <div class="acts" style="margin-top:10px"><button class="btn dk sm" id="rfull" type="button">📋 Full result · CSV · Publish</button><button class="btn gh sm" id="rrs" type="button">📄 Response sheets</button><button class="btn gh sm" id="rt10" type="button">🏆 Top 10 image</button><button class="btn gh sm" id="ran" type="button">🔎 All questions</button></div>`;
  }
  page(`<div class="card"><b class="small">📈 Average score (line) &amp; students (bars) – last ${trend.length} mocks</b>${trendSvg(trend)}</div>
    <div class="tbl"><table><tr><th>Mock</th><th>Date</th><th class="n">Students</th><th class="n">Avg</th><th class="n">Top</th><th>Status</th></tr>
      ${done.map(e => `<tr data-x="${esc(e.id)}" style="cursor:pointer;${e.id === id ? 'background:var(--y2)' : ''}"><td><b>${esc(e.title)}</b></td><td style="white-space:nowrap">${esc(fmtD(e.startAt))}</td><td class="n">${e.rn ?? '–'}</td><td class="n">${e.ravg != null ? pct(e.ravg, tot(e)) + '%' : '–'}</td><td class="n">${e.rhigh ?? '–'}</td><td>${resOpen(e) ? '<span class="chip c-free">Published</span>' : '<span class="chip c-paid">Not yet</span>'}</td></tr>`).join('')}</table></div>
    <label class="l" for="rsel2">Analysis of</label><select class="inp" id="rsel2" style="font-weight:700">${done.map(e => `<option value="${esc(e.id)}" ${e.id === id ? 'selected' : ''}>${esc(e.title)} · ${esc(fmtD(e.startAt))}</option>`).join('')}</select>
    ${body}`);
  $$('[data-x]').forEach(r => r.onclick = () => replace(() => resultsTab(r.dataset.x)));
  $('#rsel2').onchange = e => replace(() => resultsTab(e.target.value));
  if ($('#rfull')) $('#rfull').onclick = () => resultsPage(id);
  if ($('#rrs')) $('#rrs').onclick = () => responseSheets(x);
  if ($('#rt10')) $('#rt10').onclick = () => top10Image(x, R);
  if ($('#ran')) $('#ran').onclick = () => analysisView(id);
}

// ================================================================ v7 · 📚 NOTES STORE (owner) – PDFs in Firebase Storage
let STOR = null;
async function storage() {
  if (STOR) return STOR;
  const m = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js'), P = C.getPub() || {};
  STOR = { m, s: P.bucket ? m.getStorage(db.app, P.bucket) : m.getStorage(db.app) };
  return STOR;
}
async function pdfPages(file) {
  try { const lib = await loadLib(LIBS.pdf); lib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const d = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise; return d.numPages; } catch (e) { return 0; }
}
// v7.4.8 · 📝 PYQ upload: exam + year instead of subject; always FREE
const PYQ_EX = ['OSSSC', 'OSSC', 'OPSC', 'Odisha Police', 'OTET', 'CTET', 'SSC', 'Railway (RRB)', 'Banking', 'Other'];
const pyqBox = (ex, yr) => `<div id="npq" class="hide"><div class="g2"><div><label class="l" for="nex">Exam</label><input class="inp" id="nex" list="nexl" maxlength="40" value="${esc(ex || '')}" placeholder="OSSSC"><datalist id="nexl">${PYQ_EX.map(e => `<option value="${esc(e)}">`).join('')}</datalist></div>
  <div><label class="l" for="nyr">Year</label><input class="inp" id="nyr" type="number" min="1990" max="2100" inputmode="numeric" value="${esc(yr || '')}" placeholder="2024"></div></div><div class="tiny mut" style="margin-top:4px">📝 PYQs are always <b>FREE</b> – students find them in the 📝 PYQs page (Home).</div></div>`;
function pyqToggle(R0) {   // R0 = the form box; shows Exam + Year and hides Subject / Type for PYQ
  const k = R0.querySelector('[data-kind]'), on = k && k.value === 'pyq';
  R0.querySelector('#npq').classList.toggle('hide', !on);
  R0.querySelectorAll('[data-nsub]').forEach(e => e.classList.toggle('hide', on));
  const t = R0.querySelector('[data-ntype]'); if (t) { if (on) t.value = 'free'; t.disabled = on; }
}
const pyqRead = (R0, title) => { const ex = R0.querySelector('#nex').value.trim(), yr = Math.round(+R0.querySelector('#nyr').value || 0);
  if (!ex) return { err: 'Enter the exam name (e.g. OSSSC).' }; if (!(yr >= 1990 && yr <= 2100)) return { err: 'Enter the year (e.g. 2024).' };
  return { sub: ex, year: yr, title: title || ex + ' ' + yr + ' – Question Paper' }; };
const NSUBS = () => { const P = C.getPub() || {}; return [...new Set(['gs', 'sci', 'apt'].flatMap(g => pSubjects(g, P)).concat(['Current Affairs', 'Previous Papers', 'Other']))]; };
// v7.4.3 · ⚡ PDF compressor – runs on this phone / laptop only (the file never goes to any other website)
// every page → JPG at the chosen DPI & quality → a new, much smaller PDF (best for image notes: GPT / scanned pages)
const CMP = { dpi: 150, q: 75 };
const mb = b => (b / 1048576).toFixed(1) + ' MB';
async function compressPdf(file, o, prog) {
  const lib = await loadLib(LIBS.pdf); if (!lib.GlobalWorkerOptions.workerSrc) lib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  const PL = await pdfLibW(), src = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise, out = await PL.PDFDocument.create();
  const scale = Math.max(0.5, Math.min(4, (+o.dpi || 150) / 72)), q = Math.max(0.3, Math.min(0.95, (+o.q || 75) / 100));
  let first = ''; const urls = [];
  for (let i = 1; i <= src.numPages; i++) {
    if (o.stop && o.stop()) throw new Error('Stopped');
    prog && prog(i, src.numPages);
    const pg = await src.getPage(i), v1 = pg.getViewport({ scale: 1 }), v = pg.getViewport({ scale });
    const cv = document.createElement('canvas'); cv.width = Math.round(v.width); cv.height = Math.round(v.height);
    const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
    await pg.render({ canvasContext: cx, viewport: v }).promise;
    const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', q));
    urls.push(URL.createObjectURL(blob)); if (i === 1) first = urls[0];
    const img = await out.embedJpg(new Uint8Array(await blob.arrayBuffer())), page = out.addPage([v1.width, v1.height]);
    page.drawImage(img, { x: 0, y: 0, width: v1.width, height: v1.height });
    cv.width = cv.height = 0; pg.cleanup();
  }
  out.setTitle(file.name.replace(/\.pdf$/i, '')); out.setCreator('IQ FOR U');
  const bytes = await out.save({ useObjectStreams: true });
  try { src.destroy(); } catch (e) {}
  return { blob: new File([bytes], file.name.replace(/\.pdf$/i, '') + '.pdf', { type: 'application/pdf' }), pages: out.getPageCount(), first, urls };
}
// a file input + a box: when a PDF is chosen it is compressed at once; the input then carries ._out (the file to upload)
function attachCompressor(inp, box) {
  let run = 0, URLS = [];
  const show = h => { box.innerHTML = h; };
  const go = async () => {
    const f = inp.files[0]; inp._out = f || null; if (!f) return show('');
    if (!/pdf$/i.test(f.type) && !/\.pdf$/i.test(f.name)) return show('');
    if (f.size < 1.5 * 1048576) return show(`<div class="cmpb"><div class="tiny mut">📄 ${esc(mb(f.size))} – small already, no need to compress.</div></div>`);
    const me = ++run; URLS.forEach(u => URL.revokeObjectURL(u)); URLS = [];
    show(`<div class="cmpb"><b>⚡ Making it smaller…</b> <span class="tiny mut">${esc(mb(f.size))} · DPI ${CMP.dpi} · quality ${CMP.q}%</span><div class="dlbar"><i id="cmpbar"></i></div><div class="tiny mut" id="cmpt">Reading the PDF…</div><button class="btn gh sm" type="button" id="cmpx" style="margin-top:6px">Stop – upload the original</button></div>`);
    let stop = false; box.querySelector('#cmpx').onclick = () => { stop = true; };
    try {
      const r = await compressPdf(f, { dpi: CMP.dpi, q: CMP.q, stop: () => stop || me !== run }, (i, n) => { if (me !== run) return; const b = box.querySelector('#cmpbar'), t = box.querySelector('#cmpt'); if (b) b.style.width = Math.round(i / n * 100) + '%'; if (t) t.textContent = `Page ${i} / ${n}…`; });
      if (me !== run) return;
      URLS = r.urls || [];
      const save = Math.round((1 - r.blob.size / f.size) * 100), better = r.blob.size < f.size * 0.95;
      inp._out = better ? r.blob : f;
      show(`<div class="cmpb ok"><div style="display:flex;gap:10px;align-items:center">${r.first ? `<img src="${r.first}" alt="Page 1" class="cmpi">` : ''}<div style="flex:1">
        ${better ? `<b>✅ ${esc(mb(f.size))} → ${esc(mb(r.blob.size))}</b><div class="small" style="color:#16A34A;font-weight:800">${save}% smaller · ${r.pages} pages</div>` : `<b>📄 ${esc(mb(f.size))}</b><div class="small mut">Could not make it smaller – the original will be uploaded.</div>`}
        <div class="tiny mut" style="margin-top:4px">Tap the page to zoom and check the small letters.</div></div></div>
        ${better ? `<div class="g2" style="margin-top:8px"><label class="sw" style="margin:0"><input type="radio" name="cmpu_${inp.id}" value="c" checked> Upload small (${esc(mb(r.blob.size))})</label><label class="sw" style="margin:0"><input type="radio" name="cmpu_${inp.id}" value="o"> Upload original</label></div>` : ''}
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${better ? `<button class="btn sm" type="button" id="cmpv">👁 Check all ${r.pages} pages</button>` : ''}<button class="btn gh sm" type="button" id="cmpre">⚙️ Quality: DPI ${CMP.dpi} · ${CMP.q}% – change</button></div></div>`);
      const im = box.querySelector('.cmpi'); if (im) im.onclick = () => pageViewer(URLS, 0, f, r);
      const cv = box.querySelector('#cmpv'); if (cv) cv.onclick = () => pageViewer(URLS, 0, f, r);
      box.querySelectorAll(`[name="cmpu_${inp.id}"]`).forEach(x => x.onchange = () => { inp._out = x.value === 'c' ? r.blob : f; });
      box.querySelector('#cmpre').onclick = () => cmpSettings(go);
    } catch (e) {
      if (me !== run) return;
      inp._out = f; show(`<div class="cmpb"><div class="tiny mut">${stop ? 'Stopped' : '⚠️ Could not compress (' + esc(e.message || e) + ')'} – the original (${esc(mb(f.size))}) will be uploaded.</div></div>`);
    }
  };
  inp.addEventListener('change', go);
  return go;
}
// 👁 look at every compressed page before uploading (zoom to check small letters)
function pageViewer(urls, at, f, r) {
  if (!urls.length) return;
  const o = document.createElement('div'); o.className = 'pgv';
  o.innerHTML = `<div class="pgvh"><b>👁 ${urls.length} pages · ${esc(mb(f.size))} → ${esc(mb(r.blob.size))}</b><button class="btn sm" type="button" id="pgz">🔍 Zoom</button><button class="btn gh sm" type="button" id="pgx">✕ Close</button></div>
    <div class="pgvb" id="pgb">${urls.map((u, i) => `<div class="pgvp"><img loading="lazy" src="${u}" alt="Page ${i + 1}"><span>Page ${i + 1}</span></div>`).join('')}</div>`;
  document.body.appendChild(o);
  o.querySelector('#pgx').onclick = () => o.remove();
  o.querySelector('#pgz').onclick = e => { const z = o.querySelector('#pgb').classList.toggle('z2'); e.target.textContent = z ? '🔍 Normal' : '🔍 Zoom'; };
  history.pushState({ pgv: 1 }, ''); const back = () => { o.remove(); window.removeEventListener('popstate', back); }; window.addEventListener('popstate', back);
}
function cmpSettings(after) {
  const o = C.sheet(`<h3 style="margin:0 0 6px">⚙️ Compress quality</h3><div class="small mut">Higher = clearer but bigger. Best for notes: <b>DPI 150 · 75%</b>. Small letters blurred? Use 180 · 80%.</div>
    <div class="g2" style="margin-top:8px"><div><label class="l">DPI</label><select class="inp" id="csd">${[100, 120, 150, 180, 200].map(v => `<option ${v === CMP.dpi ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
    <div><label class="l">Image quality</label><select class="inp" id="csq">${[60, 70, 75, 80, 85, 90].map(v => `<option value="${v}" ${v === CMP.q ? 'selected' : ''}>${v}%</option>`).join('')}</select></div></div>
    <button class="btn dk block" id="csgo" type="button" style="margin-top:12px">⚡ Compress again</button>`);
  o.querySelector('#csgo').onclick = () => { CMP.dpi = +o.querySelector('#csd').value; CMP.q = +o.querySelector('#csq').value; try { localStorage.setItem('iq_cmp', JSON.stringify(CMP)); } catch (e) {} o.remove(); after(); };
}
try { Object.assign(CMP, JSON.parse(localStorage.getItem('iq_cmp') || '{}')); } catch (e) {}
// 🗜 the same compressor as a tool – compress & download (for Telegram / WhatsApp PDFs)
async function pdfTool() {
  mark('pdfTool');
  top('🗜 PDF Compressor', ROLE === 'owner' ? notesAdmin : dash);
  page(`<div class="note">Makes PDFs smaller <b>on this device</b> – your notes are not sent to any website. Best for image / handwritten-style notes.</div>
    <div class="card"><label class="l" for="ptf">Choose PDF</label><input class="inp" id="ptf" type="file" accept="application/pdf,.pdf"><div id="ptb"></div>
    <button class="btn dk block" id="ptd" type="button" style="margin-top:10px" disabled>⬇ Download small PDF</button></div>`);
  const inp = $('#ptf'), box = $('#ptb'); attachCompressor(inp, box);
  const chk = () => { $('#ptd').disabled = !(inp._out && inp.files[0] && inp._out !== inp.files[0]); };
  new MutationObserver(chk).observe(box, { childList: true, subtree: true }); box.addEventListener('change', chk);
  $('#ptd').onclick = () => { const f = inp._out; if (!f) return; const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name.replace(/\.pdf$/i, '') + '_small.pdf'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 8000); toast('⬇ Saved ' + mb(f.size), 'ok'); };
}
// v7.3 · 👁 free preview of a paid note = its first 5 pages, made here in the browser (pdf-lib) → notes/{id}/preview.pdf
const PREV_N = 5;
function pdfLibW() {
  if (window.PDFLib) return Promise.resolve(window.PDFLib);
  return new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js'; sc.onload = () => ok(window.PDFLib); sc.onerror = () => no(new Error('Could not load the PDF tool – check internet.')); document.head.appendChild(sc); });
}
async function makePreview(bytes, path) {   // → number of preview pages
  const PL = await pdfLibW(), src = await PL.PDFDocument.load(bytes, { ignoreEncryption: true }), n = Math.min(PREV_N, src.getPageCount());
  const out = await PL.PDFDocument.create(); (await out.copyPages(src, Array.from({ length: n }, (_, i) => i))).forEach(pg => out.addPage(pg));
  const b = await out.save(), { m, s } = await storage();
  await m.uploadBytes(m.ref(s, path.replace(/[^/]+$/, 'preview.pdf')), new Blob([b], { type: 'application/pdf' }), { contentType: 'application/pdf' });
  return n;
}
let NATAB = 'paid', NATAB_SET = false;
const NTABS = [['pend', '⏳ Approve'], ['paid', 'Paid'], ['free', 'Free'], ['pyq', 'PYQs']];
const ncat = n => n.kind === 'pyq' ? 'pyq' : n.free ? 'free' : 'paid';
// v7.5 · 📇 NOTES INDEX – settings/nindex.list = every PUBLISHED note (students read ONE document, not one per PDF).
// Rebuilt whenever the owner opens 📚 Notes (every upload / edit / approve / hide / delete comes back here).
const NIDX_KEYS = ['title', 'sub', 'kind', 'free', 'price', 'size', 'pages', 'path', 'prev', 'main', 'year', 'v'];
async function syncNIndex(L) {
  if (ROLE !== 'owner') return false;
  const list = L.filter(n => n.published === true).map(n => { const o = { id: n.id }; NIDX_KEYS.forEach(k => { if (n[k] !== undefined && n[k] !== null && n[k] !== '') o[k] = n[k]; }); o.at = ms(n.at) || 0; return o; })
    .sort((a, b) => a.id < b.id ? -1 : 1);
  try { const cur = await getDoc(doc(db, 'settings', 'nindex')); const old = cur.exists() ? cur.data().list || [] : null;
    if (old && JSON.stringify(old) === JSON.stringify(list)) return false;
    await setDoc(doc(db, 'settings', 'nindex'), { list, n: list.length, updatedAt: serverTimestamp() }); return true; } catch (e) { console.warn('nindex', e); return false; }
}
async function notesAdmin() {
  mark('notesAdmin');
  top('📚 Notes Store', dash); loading();
  const P = await readPub();
  let L = [];
  try { L = (await getDocs(collection(db, 'notes'))).docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (a.sub || '').localeCompare(b.sub || '') || (ms(b.at) || 0) - (ms(a.at) || 0)).sort((a, b) => (b.pend ? 1 : 0) - (a.pend ? 1 : 0)); } catch (e) { page(`<div class="msg err">${esc(errText(e))}</div>`); return; }
  const on = !!P.notesOn;
  syncNIndex(L).catch(() => {});   // v7.5 keep the students' one-read catalogue in step
  const SUBS = [...new Set(npCfg(P).subs.concat(NSUBS()))];
  // v7.4.9 · list in tabs: ⏳ Waiting approval · 🔒 Paid · 🆓 Free · 📝 PYQs
  const ncnt = k => k === 'pend' ? L.filter(n => n.pend).length : L.filter(n => ncat(n) === k).length;
  if (NATAB === 'pend' && !ncnt('pend')) NATAB = 'paid';
  if (!NATAB_SET && ncnt('pend')) NATAB = 'pend'; NATAB_SET = true;
  page(`<div class="g2" style="margin-bottom:10px"><button class="btn dk" id="npr0" type="button">💰 Notes Prices</button><button class="btn" id="ncp0" type="button">🎟 Coupons</button></div>
    <button class="btn gh block" id="npt0" type="button" style="margin-bottom:10px">🗜 PDF Compressor (make a PDF smaller &amp; download)</button>
    <div class="card" style="${on ? '' : 'border:1.5px solid var(--or)'}"><div style="display:flex;align-items:center;gap:8px"><b style="flex:1">${on ? '✅ Notes Store is ON' : '⏳ Notes Store is OFF'}</b><label class="sw" style="margin:0"><input type="checkbox" id="non" ${on ? 'checked' : ''}> ON</label></div>
      <div class="small mut" style="margin-top:4px">${on ? 'Students see the notes below in the 📚 Notes tab.' : 'Students see “Notes coming soon”. Turn ON after the one-time setup: <b>Blaze plan + budget alert → Storage (US-CENTRAL1) → Storage rules → CORS</b> (see the v7 guide).'}</div>
      <label class="l" for="nbk">Storage bucket (Firebase console → Storage → top: gs://…)</label><input class="inp" id="nbk" value="${esc(P.bucket || '')}" placeholder="gs://iqforu-mock.firebasestorage.app">
      <button class="btn gh sm" id="nbs" type="button" style="margin-top:6px">💾 Save bucket</button></div>
    <div class="card"><b>➕ Upload notes (PDF)</b>
      <label class="l" for="nti">Title</label><input class="inp" id="nti" maxlength="80" placeholder="History – Ancient India (Part 1) · PYQ: empty = OSSSC 2024 – Question Paper">
      <div class="g2"><div data-nsub><label class="l" for="nsu">Subject</label><select class="inp" id="nsu">${SUBS.map(s => `<option>${esc(s)}</option>`).join('')}</select></div>
        <div><label class="l" for="nkd">PDF is</label><select class="inp" id="nkd" data-kind><option value="notes">📄 Notes</option><option value="ol">⚡ One-liners</option><option value="pyq">📝 PYQ (Previous Year Paper)</option></select></div></div>
      ${pyqBox()}
      <div class="g2"><div><label class="l" for="nty">Type</label><select class="inp" id="nty" data-ntype><option value="paid">🔒 Paid (students who buy this subject)</option><option value="free">🆓 Free (all logged-in students)</option></select></div><div><label class="l">&nbsp;</label><label class="sw" style="margin:0"><input type="checkbox" id="npb" checked> Publish now</label></div></div>
      <div class="tiny mut" style="margin-top:4px">Paid PDFs are sold by <b>subject</b> and in combos – prices in 💰 Notes Prices.</div>
      <label class="l" for="nfi">PDF file – big files are made smaller here automatically ⚡</label><input class="inp" id="nfi" type="file" accept="application/pdf,.pdf">
      <div id="ncb"></div><div id="nup"></div><button class="btn dk block" id="ngo" type="button" style="margin-top:10px">⬆ Upload</button></div>
    <div class="mtabs" style="margin-top:14px">${NTABS.filter(([k]) => k !== 'pend' || ncnt('pend')).map(([k, t]) => `<button type="button" data-nat="${k}" class="${NATAB === k ? 'on' : ''}" style="font-size:13px;padding:10px 2px;white-space:nowrap">${t} <span style="display:inline-block;min-width:18px;padding:1px 5px;border-radius:9px;background:${k === 'pend' ? '#FDE68A' : '#E2E8F0'};font-size:11px">${ncnt(k)}</span></button>`).join('')}</div>
    ${L.map((n, i) => ncat(n) !== NATAB && !(NATAB === 'pend' && n.pend) ? '' : `<div class="xc"><div style="display:flex;gap:6px;flex-wrap:wrap">${n.free ? '<span class="chip c-free">FREE</span>' : '<span class="chip c-pass">🔒 Paid</span>'}${n.kind === 'ol' ? '<span class="chip c-cat">⚡ One-liners</span>' : n.kind === 'pyq' ? `<span class="chip c-cat">📝 PYQ${n.year ? ' ' + n.year : ''}</span>` : ''}${n.published ? '<span class="chip c-free">Published</span>' : n.pend ? '<span class="chip c-paid">⏳ Waiting approval</span>' : '<span class="chip c-paid">Hidden</span>'}<span class="chip c-cat">${esc(n.sub || '')}</span>${n.by && n.by !== auth.currentUser.email ? `<span class="chip c-cat">✏️ ${esc(n.byName || n.by)}</span>` : ''}</div>
      <h3>${esc(n.title)}</h3><div class="meta"><span>${n.pages ? n.pages + ' pages · ' : ''}${(n.size / 1048576).toFixed(1)} MB</span><span>🕘 ${esc(fmtJ(n.at))}</span><span id="nb${i}">${n.free ? '' : '🛒 …'}</span>${n.free ? '' : `<span>${n.prev ? '👁 Preview ' + n.prev + ' pages' : '⚠️ No preview'}</span>`}${!n.free && n.main ? '<span style="color:#B45309;font-weight:800">⭐ Shown in Free Preview</span>' : ''}</div>
      <div class="acts"><button class="btn gh sm" type="button" data-no="${i}">👁 Open</button><button class="btn gh sm" type="button" data-ne="${i}">✏️ Edit</button>${n.free ? '' : `<button class="btn gh sm" type="button" data-nv="${i}">👁 ${n.prev ? 'Remake' : 'Make'} preview</button>${n.prev && !n.main ? `<button class="btn gh sm" type="button" data-nm="${i}">⭐ Use in Free Preview</button>` : ''}${n.prev ? `<button class="btn gh sm" type="button" data-nx="${i}">🚫 Remove preview</button>` : ''}`}<button class="btn ${n.pend ? 'dk' : 'gh'} sm" type="button" data-np="${i}">${n.published ? 'Hide' : n.pend ? '✅ Approve' : '✅ Publish'}</button><button class="btn red sm" type="button" data-nd="${i}">🗑</button></div></div>`).join('') || ''}${ncnt(NATAB) ? '' : '<div class="card center mut">Nothing here yet.</div>'}`);
  $$('[data-nat]').forEach(b => b.onclick = () => { NATAB = b.dataset.nat; replace(notesAdmin); });
  L.forEach((n, i) => { if (n.free || NATAB !== 'paid') return; getCountFromServer(collection(db, 'nbuys', n.id, 'u')).then(c => { const el = $('#nb' + i); if (el) el.textContent = '🛒 ' + c.data().count + ' bought'; }).catch(() => { const el = $('#nb' + i); if (el) el.textContent = ''; }); });
  $('#non').onchange = async e => { try { await savePub({ notesOn: e.target.checked }); toast(e.target.checked ? '✅ Notes Store ON – students can see the notes' : 'Notes Store OFF', 'ok'); replace(notesAdmin); } catch (er) { e.target.checked = !e.target.checked; toast(errText(er), 'err'); } };
  $('#nbs').onclick = async () => { const v = $('#nbk').value.trim(); if (v && !/^gs:\/\/[a-z0-9._-]+$/i.test(v)) return toast('Bucket looks like gs://name.firebasestorage.app', 'err'); try { await savePub({ bucket: v }); STOR = null; toast('Saved ✓', 'ok'); } catch (e) { toast(errText(e), 'err'); } };
  $('#npr0').onclick = notesPrices; $('#ncp0').onclick = couponsView; $('#npt0').onclick = pdfTool;
  attachCompressor($('#nfi'), $('#ncb'));
  const FB = $('#nkd').closest('.card'); $('#nkd').onchange = () => pyqToggle(FB);
  $('#ngo').onclick = async () => {
    const f = $('#nfi')._out || $('#nfi').files[0], isP = $('#nkd').value === 'pyq', pq = isP ? pyqRead(FB, $('#nti').value.trim()) : null, title = isP ? (pq.title || '') : $('#nti').value.trim(), free = isP || $('#nty').value === 'free', price = 0, box = $('#nup');
    if (pq && pq.err) return msg(box, pq.err);
    if (!title) return msg(box, 'Enter a title.'); if (!f) return msg(box, 'Choose the PDF file.');
    if (!/pdf$/i.test(f.type) && !/\.pdf$/i.test(f.name)) return msg(box, 'Only PDF files.');
    if ($('#ncb .dlbar')) return msg(box, '⚡ Wait – the PDF is still being made smaller.');
    if (f.size > 40 * 1048576) return msg(box, `File is ${(f.size / 1048576).toFixed(1)} MB. Max 40 MB – use ⚙️ Quality (lower DPI) to make it smaller.`);
    $('#ngo').disabled = true;
    try {
      const { m, s } = await storage(), id = 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), path = 'notes/' + id + '/notes.pdf', pages = await pdfPages(f);
      const task = m.uploadBytesResumable(m.ref(s, path), f, { contentType: 'application/pdf' });
      await new Promise((res, rej) => task.on('state_changed', sn => { box.innerHTML = `<div class="msg info">⬆ Uploading… <b>${Math.round(sn.bytesTransferred / sn.totalBytes * 100)}%</b> (${(sn.bytesTransferred / 1048576).toFixed(1)} / ${(sn.totalBytes / 1048576).toFixed(1)} MB) – keep this page open</div>`; }, rej, res));
      let prev = 0; if (!free) { box.innerHTML = '<div class="msg info">👁 Making the free 5-page preview…</div>'; try { prev = await makePreview(await f.arrayBuffer(), path); } catch (e) { toast('Preview not made: ' + (e.message || e) + ' – use 👁 Make preview later', 'err'); } }
      await setDoc(doc(db, 'notes', id), { title, sub: isP ? pq.sub : $('#nsu').value, kind: $('#nkd').value, free, price: 0, size: f.size, pages, path, prev, published: $('#npb').checked, at: serverTimestamp(), v: Date.now(), by: auth.currentUser.email, ...(isP ? { year: pq.year } : {}) });
      NATAB = isP ? 'pyq' : free ? 'free' : 'paid'; toast(`✓ Notes uploaded · ${mb(f.size)}`, 'ok'); replace(notesAdmin);
    } catch (e) { $('#ngo').disabled = false; msg(box, esc(/storage\/|bucket|CORS|unauthorized/i.test(String(e.code || e.message)) ? 'Upload failed – finish the Storage setup (Blaze, Storage, rules, bucket name). ' + (e.code || e.message) : errText(e))); }
  };
  $$('[data-no]').forEach(b => b.onclick = () => C.openNote(L[+b.dataset.no]));
  $$('[data-nv]').forEach(b => b.onclick = async () => { const n = L[+b.dataset.nv]; b.disabled = true; b.textContent = '⏳ Making…';
    try { const { m, s } = await storage(), buf = await m.getBytes(m.ref(s, n.path), 60 * 1048576), k = await makePreview(buf, n.path); await updateDoc(doc(db, 'notes', n.id), { prev: k, v: Date.now() }); toast('👁 Preview ready – first ' + k + ' pages', 'ok'); replace(notesAdmin); }
    catch (e) { b.disabled = false; b.textContent = '👁 Make preview'; toast(errText(e), 'err'); } });
  // v7.4.11 · 🚫 take a PDF out of 👁 Free Preview (Make preview puts it back)
  $$('[data-nx]').forEach(b => b.onclick = async () => { const n = L[+b.dataset.nx]; b.disabled = true;
    try { await updateDoc(doc(db, 'notes', n.id), { prev: 0, main: false }); toast(`🚫 “${n.title}” is no longer in Free Preview`, 'ok'); replace(notesAdmin); } catch (e) { b.disabled = false; toast(errText(e), 'err'); } });
  // v7.4.10 · ⭐ choose which PDF of a subject students see in 👁 Free Preview (one per subject)
  $$('[data-nm]').forEach(b => b.onclick = async () => { const n = L[+b.dataset.nm]; b.disabled = true;
    try { for (const x of L.filter(x => !x.free && x.kind !== 'pyq' && x.sub === n.sub && x.main && x.id !== n.id)) await updateDoc(doc(db, 'notes', x.id), { main: false });
      await updateDoc(doc(db, 'notes', n.id), { main: true }); toast(`⭐ ${n.sub}: “${n.title}” is now shown in Free Preview`, 'ok'); replace(notesAdmin); } catch (e) { b.disabled = false; toast(errText(e), 'err'); } });
  $$('[data-np]').forEach(b => b.onclick = async () => { const n = L[+b.dataset.np]; try { await updateDoc(doc(db, 'notes', n.id), { published: !n.published, pend: false }); if (n.pend) toast('✅ Approved – students can see it now', 'ok'); replace(notesAdmin); } catch (e) { toast(errText(e), 'err'); } });
  $$('[data-ne]').forEach(b => b.onclick = () => { const n = L[+b.dataset.ne];
    const o = C.sheet(`<h3 style="margin:0 0 6px">✏️ Edit notes</h3><label class="l">Title</label><input class="inp" id="eti" maxlength="80" value="${esc(n.title)}">
      <div class="g2"><div data-nsub><label class="l">Subject</label><select class="inp" id="esu">${[...new Set([n.sub].concat(SUBS))].map(s => `<option ${s === n.sub ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></div>
      <div><label class="l">PDF is</label><select class="inp" id="ekd" data-kind><option value="notes">📄 Notes</option><option value="ol" ${n.kind === 'ol' ? 'selected' : ''}>⚡ One-liners</option><option value="pyq" ${n.kind === 'pyq' ? 'selected' : ''}>📝 PYQ (Previous Year Paper)</option></select></div></div>
      ${pyqBox(n.kind === 'pyq' ? n.sub : '', n.year)}
      <label class="l" data-nsub>Type</label><select class="inp" id="ety" data-ntype data-nsub><option value="free" ${n.free ? 'selected' : ''}>🆓 Free</option><option value="paid" ${n.free ? '' : 'selected'}>🔒 Paid (bought subject)</option></select>
      <label class="l">Replace PDF (optional) – made smaller automatically ⚡</label><input class="inp" id="efi" type="file" accept="application/pdf,.pdf"><div id="ecb"></div><div id="emsg"></div>
      <button class="btn dk block" id="esv" type="button" style="margin-top:12px">💾 Save</button>`);
    attachCompressor(o.querySelector('#efi'), o.querySelector('#ecb'));
    o.querySelector('#ekd').onchange = () => pyqToggle(o); pyqToggle(o);
    o.querySelector('#esv').onclick = async () => { const isP = o.querySelector('#ekd').value === 'pyq', pq = isP ? pyqRead(o, o.querySelector('#eti').value.trim()) : null, free = isP || o.querySelector('#ety').value === 'free', f = o.querySelector('#efi')._out || o.querySelector('#efi').files[0];
      if (pq && pq.err) return msg(o.querySelector('#emsg'), pq.err);
      if (o.querySelector('#ecb .dlbar')) return msg(o.querySelector('#emsg'), '⚡ Wait – the PDF is still being made smaller.');
      try { const upd = { title: (isP ? pq.title : o.querySelector('#eti').value.trim()) || n.title, sub: isP ? pq.sub : o.querySelector('#esu').value, kind: o.querySelector('#ekd').value, free, ...(isP ? { year: pq.year } : {}) };
        if (f) { if (f.size > 40 * 1048576) return msg(o.querySelector('#emsg'), 'Max 40 MB.'); const { m, s } = await storage(); msg(o.querySelector('#emsg'), '⬆ Uploading…', 'info');
          await m.uploadBytes(m.ref(s, n.path), f, { contentType: 'application/pdf' }); Object.assign(upd, { size: f.size, pages: await pdfPages(f), v: Date.now() }); }
        if (!free && (f || !n.prev)) { msg(o.querySelector('#emsg'), '👁 Making the 5-page preview…', 'info'); try { const { m, s } = await storage(); upd.prev = await makePreview(f ? await f.arrayBuffer() : await m.getBytes(m.ref(s, n.path), 60 * 1048576), n.path); upd.v = Date.now(); } catch (e2) { toast('Preview not made – use 👁 Make preview', 'err'); } }
        await updateDoc(doc(db, 'notes', n.id), upd); o.remove(); toast('Saved ✓', 'ok'); replace(notesAdmin); } catch (e) { msg(o.querySelector('#emsg'), esc(errText(e))); } };
  });
  $$('[data-nd]').forEach(b => b.onclick = async () => { const n = L[+b.dataset.nd];
    if (!await C.confirmBox(`<h3 style="margin:0 0 6px">Delete “${esc(n.title)}”?</h3><p class="small">The PDF is deleted. Students who bought it lose access.</p>`, 'Delete')) return;
    try { try { const { m, s } = await storage(); await m.deleteObject(m.ref(s, n.path)); if (n.prev) await m.deleteObject(m.ref(s, n.path.replace(/[^/]+$/, 'preview.pdf'))).catch(() => {}); } catch (e2) {} await deleteDoc(doc(db, 'notes', n.id)); toast('Deleted', 'ok'); replace(notesAdmin); } catch (e) { toast(errText(e), 'err'); } });
}

// ============================================================ v7.4.8 · 📗 TEAM – FREE NOTES (editor with “can upload”)
// FREE notes only. Without “direct publish” every upload / change waits for the owner's ✅ Approve.
async function teamNotes() {
  mark('teamNotes');
  top('📗 Free Notes', dash); loading();
  const me = (auth.currentUser.email || '').toLowerCase();
  try { const t = await getDoc(doc(db, 'team', me)); TEAMDOC = t.exists() ? t.data() : {}; } catch (e) {}
  if (!TEAMDOC.canNotes) { page('<div class="msg err">The owner has not allowed you to upload notes.</div>'); return; }
  const direct = !!TEAMDOC.canNotePub, SUBS = [...new Set(npCfg().subs.concat(NSUBS()))];
  let L = [];
  try { L = (await getDocs(query(collection(db, 'notes'), where('by', '==', me)))).docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (ms(b.at) || 0) - (ms(a.at) || 0)); } catch (e) { page(`<div class="msg err">${esc(errText(e))}</div>`); return; }
  const st = n => n.published ? '<span class="chip c-free">✅ Live</span>' : n.pend ? '<span class="chip c-paid">⏳ Waiting approval</span>' : '<span class="chip c-paid">Hidden</span>';
  page(`<div class="card small">👋 You can upload <b>FREE notes</b> only (all logged-in students read &amp; download them, with the IQ FOR U brand line).<br>${direct ? '🚀 <b>Direct publish</b> is ON – your notes go live at once.' : '⏳ Your notes go live after the owner checks and taps <b>✅ Approve</b>.'}</div>
    <button class="btn gh block" id="tpt" type="button" style="margin-bottom:10px">🗜 PDF Compressor (make a PDF smaller &amp; download)</button>
    <div class="card"><b>➕ Upload free notes (PDF)</b>
      <label class="l" for="nti">Title</label><input class="inp" id="nti" maxlength="80" placeholder="Polity – One-liners (Part 1)">
      <div class="g2"><div data-nsub><label class="l" for="nsu">Subject</label><select class="inp" id="nsu">${SUBS.map(s => `<option>${esc(s)}</option>`).join('')}</select></div>
        <div><label class="l" for="nkd">PDF is</label><select class="inp" id="nkd" data-kind><option value="notes">📄 Notes</option><option value="ol">⚡ One-liners</option><option value="pyq">📝 PYQ (Previous Year Paper)</option></select></div></div>
      ${pyqBox()}
      ${direct ? '<label class="sw" style="margin-top:8px"><input type="checkbox" id="npb" checked> Publish now</label>' : ''}
      <label class="l" for="nfi">PDF file – big files are made smaller here automatically ⚡</label><input class="inp" id="nfi" type="file" accept="application/pdf,.pdf">
      <div id="ncb"></div><div id="nup"></div><button class="btn dk block" id="ngo" type="button" style="margin-top:10px">⬆ ${direct ? 'Upload' : 'Upload for approval'}</button></div>
    <div class="sec">My uploads (${L.length})</div>
    ${L.map((n, i) => `<div class="xc"><div style="display:flex;gap:6px;flex-wrap:wrap">${st(n)}<span class="chip c-free">FREE</span>${n.kind === 'ol' ? '<span class="chip c-cat">⚡ One-liners</span>' : n.kind === 'pyq' ? `<span class="chip c-cat">📝 PYQ${n.year ? ' ' + n.year : ''}</span>` : ''}<span class="chip c-cat">${esc(n.sub || '')}</span></div>
      <h3>${esc(n.title)}</h3><div class="meta"><span>${n.pages ? n.pages + ' pages · ' : ''}${((n.size || 0) / 1048576).toFixed(1)} MB</span><span>🕘 ${esc(fmtJ(n.at))}</span></div>
      <div class="acts"><button class="btn gh sm" type="button" data-no="${i}">👁 Open</button><button class="btn gh sm" type="button" data-ne="${i}">✏️ Edit</button>${direct ? `<button class="btn gh sm" type="button" data-np="${i}">${n.published ? 'Hide' : '✅ Publish'}</button>` : ''}${!n.published || direct ? `<button class="btn red sm" type="button" data-nd="${i}">🗑</button>` : ''}</div></div>`).join('') || '<div class="card center mut">No uploads yet.</div>'}`);
  $('#tpt').onclick = pdfTool;
  attachCompressor($('#nfi'), $('#ncb'));
  const FB = $('#nkd').closest('.card'); $('#nkd').onchange = () => pyqToggle(FB);
  $('#ngo').onclick = async () => {
    const f = $('#nfi')._out || $('#nfi').files[0], isP = $('#nkd').value === 'pyq', pq = isP ? pyqRead(FB, $('#nti').value.trim()) : null, title = isP ? (pq.title || '') : $('#nti').value.trim(), box = $('#nup');
    if (pq && pq.err) return msg(box, pq.err);
    if (!title) return msg(box, 'Enter a title.'); if (!f) return msg(box, 'Choose the PDF file.');
    if (!/pdf$/i.test(f.type) && !/\.pdf$/i.test(f.name)) return msg(box, 'Only PDF files.');
    if ($('#ncb .dlbar')) return msg(box, '⚡ Wait – the PDF is still being made smaller.');
    if (f.size > 40 * 1048576) return msg(box, `File is ${(f.size / 1048576).toFixed(1)} MB. Max 40 MB – use ⚙️ Quality (lower DPI) to make it smaller.`);
    $('#ngo').disabled = true;
    try {
      const { m, s } = await storage(), id = 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), path = 'notes/' + id + '/notes.pdf', pages = await pdfPages(f);
      const task = m.uploadBytesResumable(m.ref(s, path), f, { contentType: 'application/pdf' });
      await new Promise((res, rej) => task.on('state_changed', sn => { box.innerHTML = `<div class="msg info">⬆ Uploading… <b>${Math.round(sn.bytesTransferred / sn.totalBytes * 100)}%</b> (${(sn.bytesTransferred / 1048576).toFixed(1)} / ${(sn.totalBytes / 1048576).toFixed(1)} MB) – keep this page open</div>`; }, rej, res));
      const pub = direct && $('#npb') && $('#npb').checked;
      await setDoc(doc(db, 'notes', id), { title, sub: isP ? pq.sub : $('#nsu').value, kind: $('#nkd').value, ...(isP ? { year: pq.year } : {}), free: true, price: 0, size: f.size, pages, path, prev: 0, published: pub, pend: !direct, at: serverTimestamp(), v: Date.now(), by: me, byName: TEAMDOC.name || '' });
      toast(pub ? `✓ Uploaded & live · ${mb(f.size)}` : direct ? `✓ Uploaded (hidden) · ${mb(f.size)}` : `✓ Uploaded · ⏳ waiting for the owner's approval`, 'ok'); replace(teamNotes);
    } catch (e) { $('#ngo').disabled = false; msg(box, esc(/storage\/|unauthorized/i.test(String(e.code || e.message)) ? 'Upload not allowed – ask the owner to turn on 📗 Free notes for you (and publish the new Storage rules). ' + (e.code || e.message) : errText(e))); }
  };
  $$('[data-no]').forEach(b => b.onclick = () => C.openNote(L[+b.dataset.no]));
  $$('[data-np]').forEach(b => b.onclick = async () => { const n = L[+b.dataset.np]; try { await updateDoc(doc(db, 'notes', n.id), { published: !n.published, pend: false }); replace(teamNotes); } catch (e) { toast(errText(e), 'err'); } });
  $$('[data-ne]').forEach(b => b.onclick = () => { const n = L[+b.dataset.ne];
    const o = C.sheet(`<h3 style="margin:0 0 6px">✏️ Edit notes</h3>${direct ? '' : '<div class="note small">After saving, the notes are hidden again until the owner approves.</div>'}<label class="l">Title</label><input class="inp" id="eti" maxlength="80" value="${esc(n.title)}">
      <div class="g2"><div data-nsub><label class="l">Subject</label><select class="inp" id="esu">${[...new Set([n.sub].concat(SUBS))].map(s => `<option ${s === n.sub ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></div>
      <div><label class="l">PDF is</label><select class="inp" id="ekd" data-kind><option value="notes">📄 Notes</option><option value="ol" ${n.kind === 'ol' ? 'selected' : ''}>⚡ One-liners</option><option value="pyq" ${n.kind === 'pyq' ? 'selected' : ''}>📝 PYQ (Previous Year Paper)</option></select></div></div>
      ${pyqBox(n.kind === 'pyq' ? n.sub : '', n.year)}
      <label class="l">Replace PDF (optional) – made smaller automatically ⚡</label><input class="inp" id="efi" type="file" accept="application/pdf,.pdf"><div id="ecb"></div><div id="emsg"></div>
      <button class="btn dk block" id="esv" type="button" style="margin-top:12px">💾 Save${direct ? '' : ' & send for approval'}</button>`);
    attachCompressor(o.querySelector('#efi'), o.querySelector('#ecb'));
    o.querySelector('#ekd').onchange = () => pyqToggle(o); pyqToggle(o);
    o.querySelector('#esv').onclick = async () => { const f = o.querySelector('#efi')._out || o.querySelector('#efi').files[0], isP = o.querySelector('#ekd').value === 'pyq', pq = isP ? pyqRead(o, o.querySelector('#eti').value.trim()) : null;
      if (pq && pq.err) return msg(o.querySelector('#emsg'), pq.err);
      if (o.querySelector('#ecb .dlbar')) return msg(o.querySelector('#emsg'), '⚡ Wait – the PDF is still being made smaller.');
      try { const upd = { title: (isP ? pq.title : o.querySelector('#eti').value.trim()) || n.title, sub: isP ? pq.sub : o.querySelector('#esu').value, kind: o.querySelector('#ekd').value, ...(isP ? { year: pq.year } : {}) };
        if (!direct) Object.assign(upd, { published: false, pend: true });
        if (f) { if (f.size > 40 * 1048576) return msg(o.querySelector('#emsg'), 'Max 40 MB.'); const { m, s } = await storage(); msg(o.querySelector('#emsg'), '⬆ Uploading…', 'info');
          await m.uploadBytes(m.ref(s, n.path), f, { contentType: 'application/pdf' }); Object.assign(upd, { size: f.size, pages: await pdfPages(f), v: Date.now() }); }
        await updateDoc(doc(db, 'notes', n.id), upd); o.remove(); toast(direct ? 'Saved ✓' : 'Saved ✓ · ⏳ waiting for approval', 'ok'); replace(teamNotes); } catch (e) { msg(o.querySelector('#emsg'), esc(errText(e))); } };
  });
  $$('[data-nd]').forEach(b => b.onclick = async () => { const n = L[+b.dataset.nd];
    if (!await C.confirmBox(`<h3 style="margin:0 0 6px">Delete “${esc(n.title)}”?</h3><p class="small">The PDF is deleted.</p>`, 'Delete')) return;
    try { try { const { m, s } = await storage(); await m.deleteObject(m.ref(s, n.path)); } catch (e2) {} await deleteDoc(doc(db, 'notes', n.id)); toast('Deleted', 'ok'); replace(teamNotes); } catch (e) { toast(errText(e), 'err'); } });
}

// ============================================================ v7.5 · ⭐ REVIEWS (settings/reviews.list – students read ONE doc)
async function reviewsView() {
  mark('reviewsView');
  top('⭐ Student reviews', dash); loading();
  let L = [];
  try { const x = await getDoc(doc(db, 'settings', 'reviews')); L = x.exists() ? (x.data().list || []) : []; } catch (e) { page(`<div class="msg err">${esc(errText(e))}</div>`); return; }
  const save = async () => { await setDoc(doc(db, 'settings', 'reviews'), { list: L, updatedAt: serverTimestamp() }); };
  const form = (r, i) => { const o = C.sheet(`<h3 style="margin:0 0 6px">${i == null ? '➕ Add review' : '✏️ Edit review'}</h3>
      <div class="note small">Ask the student first and write only what they really said. Use their first name or initials if they prefer.</div>
      <label class="l">Student name</label><input class="inp" id="rn" maxlength="40" value="${esc(r.name || '')}" placeholder="Pranith G.">
      <label class="l">Line under the name (exam / place)</label><input class="inp" id="ri" maxlength="50" value="${esc(r.info || '')}" placeholder="OSSSC aspirant · Gajapati">
      <label class="l">Review</label><textarea class="inp" id="rt" rows="4" maxlength="300" placeholder="Live mocks with rank helped me…">${esc(r.text || '')}</textarea>
      <label class="l">Stars</label><select class="inp" id="rs">${[5, 4, 3].map(n => `<option value="${n}" ${(+r.stars || 5) === n ? 'selected' : ''}>${'★'.repeat(n)} ${n}</option>`).join('')}</select>
      <label class="sw"><input type="checkbox" id="ro" ${r.on !== false ? 'checked' : ''}> Show on Home</label>
      <button class="btn dk block" id="rv" type="button" style="margin-top:10px">💾 Save</button><div id="rm"></div>`);
    o.querySelector('#rv').onclick = async () => { const v = { name: o.querySelector('#rn').value.trim(), info: o.querySelector('#ri').value.trim(), text: o.querySelector('#rt').value.trim(), stars: +o.querySelector('#rs').value || 5, on: o.querySelector('#ro').checked };
      if (!v.name || !v.text) return msg(o.querySelector('#rm'), 'Enter the name and the review.');
      if (i == null) L.push(v); else L[i] = v;
      try { await save(); o.remove(); toast('Saved ✓ – shows on Home', 'ok'); replace(reviewsView); } catch (e) { msg(o.querySelector('#rm'), esc(errText(e))); } }; };
  page(`<div class="card small">Reviews show on the student Home in <b>⭐ What students say</b> (only the ones with “Show” on). Students' permission first 🙏</div>
    <button class="btn dk block" id="radd" type="button" style="margin-bottom:10px">➕ Add review</button>
    ${L.map((r, i) => `<div class="xc"><div style="display:flex;gap:6px;flex-wrap:wrap">${r.on !== false ? '<span class="chip c-free">Shown</span>' : '<span class="chip c-paid">Hidden</span>'}<span class="chip c-cat">${'★'.repeat(+r.stars || 5)}</span></div>
      <h3>${esc(r.name)}</h3><div class="meta"><span>${esc(r.info || '')}</span></div><p class="small" style="margin:6px 0">“${esc(r.text)}”</p>
      <div class="acts"><button class="btn gh sm" type="button" data-re="${i}">✏️ Edit</button>${i > 0 ? `<button class="btn gh sm" type="button" data-ru="${i}">⬆ Up</button>` : ''}<button class="btn gh sm" type="button" data-rh="${i}">${r.on !== false ? 'Hide' : 'Show'}</button><button class="btn red sm" type="button" data-rd="${i}">🗑</button></div></div>`).join('') || '<div class="card center mut">No reviews yet. When students send good feedback on WhatsApp, add it here.</div>'}`);
  $('#radd').onclick = () => form({}, null);
  $$('[data-re]').forEach(b => b.onclick = () => form(L[+b.dataset.re], +b.dataset.re));
  const act = async f => { try { f(); await save(); replace(reviewsView); } catch (e) { toast(errText(e), 'err'); } };
  $$('[data-ru]').forEach(b => b.onclick = () => act(() => { const i = +b.dataset.ru; [L[i - 1], L[i]] = [L[i], L[i - 1]]; }));
  $$('[data-rh]').forEach(b => b.onclick = () => act(() => { const r = L[+b.dataset.rh]; r.on = r.on === false; }));
  $$('[data-rd]').forEach(b => b.onclick = async () => { if (await C.confirmBox('<h3 style="margin:0">Delete this review?</h3>', 'Delete')) act(() => L.splice(+b.dataset.rd, 1)); });
}

// ============================================================ v7.5 · 💾 BACKUP – download the data to keep a copy (Google Drive / laptop)
const bkVal = v => v && typeof v.toDate === 'function' ? v.toDate().toISOString() : Array.isArray(v) ? v.map(bkVal) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, bkVal(x)])) : v;
async function bkCol(path, set) { const q = await getDocs(collection(db, ...path)); return q.docs.map(d => ({ id: d.id, ...bkVal(d.data()) })); }
const bkDay = () => new Date().toISOString().slice(0, 10);
function bkFile(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 8000); }
function bkCsv(rows) { const cols = [...new Set(rows.flatMap(r => Object.keys(r)))], cell = v => { const t = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); return /[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
  return '﻿' + [cols.join(',')].concat(rows.map(r => cols.map(c => cell(r[c])).join(','))).join('\n'); }
async function backupView() {
  mark('backupView');
  top('💾 Backup', dash);
  page(`<div class="card small">Keep a copy of your data outside Firebase. <b>Once a week</b> download and keep the files in Google Drive (a private folder) or on your laptop. ⚠️ These files have students' mobile numbers and Gmails – never share them or put them on GitHub.</div>
    <div class="card"><b>👥 Students &amp; 💳 payments (quick)</b><div class="tiny mut">Excel-ready CSV files: students, payments, passes, notes owners, coupons.</div>
      <button class="btn dk block" id="bk1" type="button" style="margin-top:8px">⬇ Download CSV files</button></div>
    <div class="card"><b>🗄 Full backup (JSON)</b><div class="tiny mut">Everything above + all mocks with their questions &amp; answer keys, practice mocks, notes list, results, settings, team. One file – takes a minute.</div>
      <button class="btn gh block" id="bk2" type="button" style="margin-top:8px">⬇ Download full backup</button></div><div id="bkm"></div>`);
  const say = (t, k) => msg($('#bkm'), t, k || 'info');
  $('#bk1').onclick = async () => { const b = $('#bk1'); b.disabled = true;
    try { const day = bkDay();
      for (const [col, nm] of [['users', 'students'], ['payments', 'payments'], ['passes', 'passes'], ['nown', 'notes_owners'], ['coupons', 'coupons']]) {
        say(`⬇ ${nm}…`); const rows = await bkCol([col]); bkFile(`IQFORU_${nm}_${day}.csv`, bkCsv(rows), 'text/csv'); await new Promise(r => setTimeout(r, 900)); }
      say('✓ 5 CSV files downloaded – keep them in Google Drive.', 'ok'); } catch (e) { say(esc(errText(e)), 'err'); } b.disabled = false; };
  $('#bk2').onclick = async () => { const b = $('#bk2'); b.disabled = true;
    try { const out = { app: 'IQ FOR U', version: C.APPV || '', at: new Date().toISOString(), data: {} };
      for (const col of ['users', 'payments', 'passes', 'nown', 'coupons', 'notes', 'team', 'results', 'notices', 'blocked']) { say(`⬇ ${col}…`); try { out.data[col] = await bkCol([col]); } catch (e) { out.data[col] = { error: String(e.code || e.message) }; } }
      out.data.settings = []; for (const k of ['public', 'pindex', 'nindex', 'reviews']) { try { const x = await getDoc(doc(db, 'settings', k)); if (x.exists()) out.data.settings.push({ id: k, ...bkVal(x.data()) }); } catch (e) {} }
      say('⬇ live mocks + questions…'); out.data.exams = await bkCol(['exams']);
      for (const x of out.data.exams) { try { x._paper = await bkCol(['exams', x.id, 'paper']); } catch (e) {} try { const k = await getDoc(doc(db, 'keys', x.id)); if (k.exists()) x._key = bkVal(k.data()); } catch (e) {} }
      say('⬇ practice mocks + questions…'); out.data.pexams = await bkCol(['pexams']);
      for (const x of out.data.pexams) { try { x._paper = await bkCol(['pexams', x.id, 'paper']); } catch (e) {} try { x._akey = await bkCol(['pexams', x.id, 'akey']); } catch (e) {} }
      bkFile(`IQFORU_FULL_backup_${bkDay()}.json`, JSON.stringify(out), 'application/json');
      say(`✓ Full backup downloaded (${out.data.users.length || 0} students, ${out.data.exams.length} live mocks, ${out.data.pexams.length} practice mocks).`, 'ok'); } catch (e) { say(esc(errText(e)), 'err'); } b.disabled = false; };
}

// ============================================================ v7.4.1 · 💰 NOTES PRICES · 🎟 COUPONS · 🎁 GIVE NOTES
const NP_DEF = { slab: [0, 59, 99, 129, 149, 169], extra: 25, cap: 349, floor: 29, upgrade: true,
  subs: ['History', 'Geography', 'Polity', 'Economics', 'Art & Culture', 'EVS', 'Physics', 'Chemistry', 'Biology', 'Maths', 'Computer', 'Geometry', 'Reasoning', 'English Grammar', 'Current Affairs', 'CDP'],
  combos: {
    gs: { n: 'General Studies Combo', p: 199, m: 0, on: true, days: 30, ol: '5,000 One-liners', subs: ['History', 'Geography', 'Polity', 'Economics', 'EVS', 'Art & Culture'] },
    sc: { n: 'General Science Combo', p: 199, m: 0, on: true, days: 30, ol: '4,000 One-liners', subs: ['Biology', 'Chemistry', 'Physics', 'EVS', 'Maths', 'Computer'] },
    ap: { n: 'Aptitude Combo', p: 199, m: 0, on: true, days: 30, ol: '', subs: ['Maths', 'Geometry', 'Reasoning', 'English Grammar', 'Computer', 'Current Affairs'] },
    mg: { n: 'Mega Combo', p: 349, m: 0, on: true, days: 90, ol: '9,000 One-liners', subs: ['History', 'Geography', 'Polity', 'Economics', 'Art & Culture', 'EVS', 'Physics', 'Chemistry', 'Biology', 'Maths', 'Computer', 'Geometry', 'Reasoning', 'English Grammar', 'Current Affairs', 'CDP'] } } };
const npCfg = P => { const c = (P || C.getPub() || {}).nprice || {}, o = {}; Object.keys(NP_DEF).forEach(k => o[k] = JSON.parse(JSON.stringify(c[k] != null ? c[k] : NP_DEF[k]))); return o; };
const CB_IDS = ['gs', 'sc', 'ap', 'mg'];
async function notesPrices() {
  mark('notesPrices');
  top('💰 Notes Prices', notesAdmin); loading();
  const P = await readPub(), cf = npCfg(P);
  let extraSubs = []; try { extraSubs = [...new Set((await getDocs(collection(db, 'notes'))).docs.map(d => d.data().sub).filter(Boolean))]; } catch (e) {}
  const allSubs = () => [...new Set((cf.subs || []).concat(extraSubs))];
  const num = (id, v, w) => `<input class="inp" id="${id}" type="number" min="0" inputmode="numeric" value="${esc(v)}" style="max-width:${w || 110}px;text-align:right;font-weight:800">`;
  const draw = () => {
    const S = allSubs();
    page(`<div class="note">These prices are for <b>notes only</b>. Monthly Pass prices stay in ⚙️ Settings. The payment server always works the price out again, so students cannot change it.</div>
    <div class="card"><b>☑️ Pick-your-subjects price (slab)</b><div class="tiny mut">Price for 1, 2, 3 … subjects together. Add a row for more.</div>
      <div id="slab">${cf.slab.slice(1).map((v, i) => `<div class="pr"><span>${i + 1} subject${i ? 's' : ''}</span>${num('sl' + (i + 1), v)}</div>`).join('')}</div>
      <div style="display:flex;gap:6px;margin-top:6px"><button class="btn gh sm" id="sla" type="button">➕ Add row</button>${cf.slab.length > 2 ? '<button class="btn gh sm" id="slr" type="button">➖ Remove last</button>' : ''}</div>
      <div class="pr"><span>Each extra subject after that (₹)</span>${num('npx', cf.extra)}</div>
      <div class="pr"><span>Maximum price (cap, ₹)</span>${num('npc', cf.cap)}</div>
      <div class="pr"><span>Lowest upgrade price for a combo (₹)</span>${num('npf', cf.floor)}</div>
      <label class="sw" style="margin-top:8px"><input type="checkbox" id="npu" ${cf.upgrade ? 'checked' : ''}> Upgrade price – what a student already paid for a subject is taken off the combo price</label></div>
    ${CB_IDS.map(id => { const c = cf.combos[id] || { n: id, p: 0, subs: [] }; return `<div class="card"><div style="display:flex;align-items:center;gap:8px"><b style="flex:1">${esc(c.n)}</b><label class="sw" style="margin:0"><input type="checkbox" id="con_${id}" ${c.on !== false ? 'checked' : ''}> ON</label></div>
      <label class="l">Name</label><input class="inp" id="cn_${id}" maxlength="40" value="${esc(c.n)}">
      <div class="pr"><span>Price (₹)</span>${num('cp_' + id, c.p)}</div>
      <div class="pr"><span>MRP – shown cut (₹, 0 = none)</span>${num('cm_' + id, c.m || 0)}</div>
      <div class="pr"><span>🎁 Free Pass days (0 = none)</span>${num('cd_' + id, c.days || 0)}</div>
      <label class="l">One-liners text (shown on the card)</label><input class="inp" id="co_${id}" maxlength="40" value="${esc(c.ol || '')}" placeholder="5,000 One-liners">
      <label class="l">Badge on the card (empty = no badge)</label><input class="inp" id="cbg_${id}" maxlength="18" value="${esc(c.badge !== undefined ? c.badge : id === 'mg' ? '⭐ BEST VALUE' : id === 'gs' ? '🔥 POPULAR' : '')}" placeholder="⭐ BEST VALUE / 🔥 POPULAR">
      <div class="tiny mut" style="margin:8px 0 4px">Subjects in this combo:</div><div class="cbt">${S.map(s => `<label><input type="checkbox" data-cs="${id}" value="${esc(s)}" ${(c.subs || []).includes(s) ? 'checked' : ''}> ${esc(s)}</label>`).join('')}</div></div>`; }).join('')}
    <div class="card"><b>📚 Subjects students can pick</b><div class="tiny mut">One per line. The notes PDFs use the same subject names (📚 Notes → Upload).</div>
      <textarea class="inp" id="nps" rows="8" style="font-family:inherit">${esc((cf.subs || []).join('\n'))}</textarea></div>
    <div class="card"><b>💬 WhatsApp number for help</b><div class="tiny mut">Shown in My Notes as “Download problem? WhatsApp us”. 10-digit mobile.</div><input class="inp" id="npw" inputmode="numeric" maxlength="13" value="${esc(P.waHelp || '')}" placeholder="9XXXXXXXXX"></div>
    <button class="btn dk block" id="nps0" type="button">💾 Save prices</button><div style="height:20px"></div>`);
    const keep = () => { cf.slab = [0].concat($$('#slab input').map(i => Math.max(0, Math.round(+i.value || 0)))); };
    $('#sla').onclick = () => { keep(); cf.slab.push(cf.slab[cf.slab.length - 1] + 20); draw(); };
    if ($('#slr')) $('#slr').onclick = () => { keep(); cf.slab.pop(); draw(); };
    $('#nps0').onclick = async () => {
      keep();
      const subs = [...new Set($('#nps').value.split(/\n|,/).map(s => s.trim()).filter(Boolean))];
      const out = { slab: cf.slab, extra: Math.max(0, +$('#npx').value || 0), cap: Math.max(0, +$('#npc').value || 0), floor: Math.max(1, +$('#npf').value || 1), upgrade: $('#npu').checked, subs, combos: {} };
      for (let i = 2; i < out.slab.length; i++) if (out.slab[i] < out.slab[i - 1]) return toast(`${i} subjects price must not be less than ${i - 1} subject${i > 2 ? 's' : ''}.`, 'err');
      if (!(out.slab[1] >= 1)) return toast('Enter the price for 1 subject.', 'err');
      for (const id of CB_IDS) {
        const c = { n: $('#cn_' + id).value.trim() || NP_DEF.combos[id].n, p: Math.round(+$('#cp_' + id).value || 0), m: Math.round(+$('#cm_' + id).value || 0), days: Math.round(+$('#cd_' + id).value || 0),
          on: $('#con_' + id).checked, ol: $('#co_' + id).value.trim(), badge: $('#cbg_' + id).value.trim().slice(0, 18), subs: $$(`[data-cs="${id}"]`).filter(x => x.checked).map(x => x.value) };
        if (c.on && !(c.p >= 1)) return toast(c.n + ': enter the price.', 'err');
        if (c.on && !c.subs.length) return toast(c.n + ': tick its subjects.', 'err');
        out.combos[id] = c;
      }
      const wa = $('#npw').value.replace(/\D/g, ''); if (wa && !/^(91)?[6-9]\d{9}$/.test(wa)) return toast('WhatsApp number: 10 digits.', 'err');
      try { await savePub({ nprice: out, waHelp: wa }); toast('💾 Notes prices saved – the app shows them now', 'ok'); replace(notesPrices); } catch (e) { toast(errText(e), 'err'); }
    };
  };
  draw();
}
// 🎟 coupon codes – one use each; the payment server checks and uses them
const CPA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const cpCode = pre => { const a = new Uint32Array(6); crypto.getRandomValues(a); return 'IQ-' + pre + '-' + Array.from(a, v => CPA[v % CPA.length]).join(''); };
async function couponsView() {
  mark('couponsView');
  top('🎟 Coupons', notesAdmin); loading();
  const P = await readPub(), cf = npCfg(P);
  let L = []; try { L = (await getDocs(query(collection(db, 'coupons'), orderBy('at', 'desc'), limit(300)))).docs.map(d => ({ id: d.id, ...d.data() })); } catch (e) { page(`<div class="msg err">${esc(errText(e))}</div>`); return; }
  const used = L.filter(c => c.used).length, batches = [...new Set(L.map(c => c.batch).filter(Boolean))];
  page(`<div class="card"><b>➕ Make coupon codes</b><div class="tiny mut">For students who already paid on WhatsApp, prizes, etc. Each code works <b>once</b> and opens the notes (+ the free Pass days).</div>
      <label class="l" for="cpk">Gives</label><select class="inp" id="cpk">${CB_IDS.filter(id => cf.combos[id]).map(id => `<option value="${id}">${esc(cf.combos[id].n)} (${(cf.combos[id].subs || []).length} subjects)</option>`).join('')}<option value="">Choose subjects…</option><option value="-">Only Pass days (no notes)</option></select>
      <div id="cps" class="cbt hide" style="margin-top:8px">${(cf.subs || []).map(s => `<label><input type="checkbox" data-cps value="${esc(s)}"> ${esc(s)}</label>`).join('')}</div>
      <div class="g2"><div><label class="l" for="cpd">🎁 Free Pass days</label><input class="inp" id="cpd" type="number" min="0" value="30"></div><div><label class="l" for="cpn">How many codes</label><input class="inp" id="cpn" type="number" min="1" max="1000" value="10"></div></div>
      <label class="l" for="cpt">Label (only admin sees)</label><input class="inp" id="cpt" maxlength="60" placeholder="WhatsApp buyers – Nov 2026">
      <button class="btn dk block" id="cpgo" type="button" style="margin-top:10px">🎟 Make codes</button><div id="cpout"></div></div>
    <div class="sec">Codes (${L.length}${L.length >= 300 ? '+' : ''}) · ✅ used ${used} · 🆕 free ${L.length - used}</div>
    ${batches.length ? `<div class="chips" style="margin-bottom:8px"><button type="button" data-cb="" class="on">All</button>${batches.slice(0, 12).map(b => `<button type="button" data-cb="${esc(b)}">${esc((L.find(c => c.batch === b) || {}).label || b)}</button>`).join('')}</div>` : ''}
    <div style="display:flex;gap:6px;margin-bottom:8px"><button class="btn gh sm" id="cpc" type="button">📋 Copy unused codes</button><button class="btn gh sm" id="cpx" type="button">⬇ Excel (CSV)</button></div>
    <div class="tbl"><table id="cpl"><tr><th>Code</th><th>Gives</th><th>Status</th></tr>${L.map(c => `<tr data-b="${esc(c.batch || '')}"><td><b style="font-family:monospace">${esc(c.id)}</b><div class="tiny mut">${esc(c.label || '')}</div></td><td>${esc(c.title || '')}${c.days ? ' · 🎁 ' + c.days + 'd' : ''}</td><td>${c.used ? `✅ ${esc(c.usedName || '')}<div class="tiny mut">${esc(c.usedEmail || '')} · ${esc(fmtJ(c.usedAt))}</div>` : '🆕 Not used'}</td></tr>`).join('')}</table></div>`);
  let BT = '';
  const shown = () => L.filter(c => !BT || c.batch === BT);
  $$('[data-cb]').forEach(b => b.onclick = () => { BT = b.dataset.cb; $$('[data-cb]').forEach(z => z.classList.toggle('on', z === b)); $$('#cpl tr[data-b]').forEach(r => r.classList.toggle('hide', !!BT && r.dataset.b !== BT)); });
  const copy = t => { try { navigator.clipboard.writeText(t).then(() => toast('📋 Copied', 'ok'), () => toast('Copy failed', 'err')); } catch (e) { toast('Copy failed', 'err'); } };
  $('#cpc').onclick = () => { const U = shown().filter(c => !c.used); if (!U.length) return toast('No unused codes', 'info'); copy(U.map(c => c.id).join('\n')); };
  $('#cpx').onclick = () => { const R = [['Code', 'Gives', 'Pass days', 'Label', 'Used', 'Student', 'Gmail', 'Used at']].concat(shown().map(c => [c.id, c.title || '', c.days || 0, c.label || '', c.used ? 'Yes' : 'No', c.usedName || '', c.usedEmail || '', c.usedAt ? fmtJ(c.usedAt) : '']));
    const csv = '﻿' + R.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\n'), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'IQFORU_coupons.csv'; a.click(); };
  const kind = () => $('#cpk').value;
  $('#cpk').onchange = () => { const k = kind(); $('#cps').classList.toggle('hide', k !== ''); if (k && k !== '-') $('#cpd').value = cf.combos[k].days || 0; };
  $('#cpk').onchange();
  $('#cpgo').onclick = async () => {
    const k = kind(), n = Math.round(+$('#cpn').value || 0), days = Math.max(0, Math.round(+$('#cpd').value || 0)), label = $('#cpt').value.trim().slice(0, 60);
    const subs = k === '' ? $$('[data-cps]').filter(x => x.checked).map(x => x.value) : [];
    if (!(n >= 1 && n <= 1000)) return toast('How many codes: 1 to 1000', 'err');
    if (k === '' && !subs.length) return toast('Tick the subjects', 'err');
    if (k === '-' && !days) return toast('Enter the Pass days', 'err');
    const title = k && k !== '-' ? cf.combos[k].n : k === '-' ? passDaysTxt(days) : (subs.length === 1 ? subs[0] + ' notes' : subs.length + ' subjects notes');
    const pre = k && k !== '-' ? k.toUpperCase() : k === '-' ? 'PS' : 'NT', batch = 'b' + Date.now().toString(36), codes = new Set();
    while (codes.size < n) codes.add(cpCode(pre));
    $('#cpgo').disabled = true; $('#cpout').innerHTML = '<div class="msg info">Making codes…</div>';
    try {
      const A = [...codes];
      for (let i = 0; i < A.length; i += 400) { const wb = writeBatch(db);
        A.slice(i, i + 400).forEach(c => wb.set(doc(db, 'coupons', c), { combo: k && k !== '-' ? k : '', subs, days, title, label, batch, used: false, at: serverTimestamp(), by: auth.currentUser.email }));
        await wb.commit(); }
      $('#cpout').innerHTML = `<div class="msg ok" style="margin-top:10px">✅ ${A.length} codes ready – <b>${esc(title)}</b>${days ? ' + 🎁 ' + passDaysTxt(days) : ''}</div><textarea class="inp" rows="6" readonly style="font-family:monospace">${A.join('\n')}</textarea>
        <button class="btn block" id="cpcp" type="button" style="margin-top:6px">📋 Copy all ${A.length} codes</button><div class="tiny mut" style="margin-top:6px">Send one code to each student on WhatsApp. They open 📚 Notes → “Have a coupon code?”.</div>`;
      $('#cpcp').onclick = () => copy(A.join('\n'));
      $('#cpgo').disabled = false; toast('🎟 ' + A.length + ' codes made', 'ok');
    } catch (e) { $('#cpgo').disabled = false; $('#cpout').innerHTML = `<div class="msg err">${esc(errText(e))}</div>`; }
  };
}
const passDaysTxt = d => d >= 30 && d % 30 === 0 ? (d / 30) + ' month Pass' : d + ' days Pass';
// 🎁 give notes (+ Pass days) to one student by hand – e.g. paid on WhatsApp
async function giveNotes(uid, u, curPass) {
  const cf = npCfg();
  let own = {}; try { const s = await getDoc(doc(db, 'nown', uid)); own = s.exists() ? s.data() : {}; } catch (e) {}
  const have = own.subs || [];
  const o = C.sheet(`<h3 style="margin:0 0 4px">🎁 Give notes</h3><div class="small mut">${esc(u.name || '')} · ${esc(u.email || '')}</div>
    ${have.length ? `<div class="note" style="margin-top:8px">Already has: ${have.map(esc).join(', ')}</div>` : ''}
    <label class="l" for="gnk">Give</label><select class="inp" id="gnk">${CB_IDS.filter(id => cf.combos[id]).map(id => `<option value="${id}">${esc(cf.combos[id].n)}</option>`).join('')}<option value="">Choose subjects…</option></select>
    <div id="gns" class="cbt hide" style="margin-top:8px">${(cf.subs || []).map(s => `<label><input type="checkbox" data-gs value="${esc(s)}" ${have.includes(s) ? 'checked disabled' : ''}> ${esc(s)}</label>`).join('')}</div>
    <div class="g2"><div><label class="l" for="gnd">🎁 Free Pass days</label><input class="inp" id="gnd" type="number" min="0" value="30"></div><div><label class="l" for="gna">Money received (₹)</label><input class="inp" id="gna" type="number" min="0" value="0"></div></div>
    <label class="l" for="gnn">Note (only admin sees)</label><input class="inp" id="gnn" maxlength="80" placeholder="Paid on WhatsApp UPI, 20 Nov">
    <button class="btn dk block" id="gngo" type="button" style="margin-top:12px">🎁 Give</button>`);
  const k = () => o.querySelector('#gnk').value;
  o.querySelector('#gnk').onchange = () => { o.querySelector('#gns').classList.toggle('hide', k() !== ''); o.querySelector('#gnd').value = k() ? cf.combos[k()].days || 0 : 0; };
  o.querySelector('#gnk').onchange();
  o.querySelector('#gngo').onclick = async () => {
    const id = k(), subs = id ? (cf.combos[id].subs || []) : [...o.querySelectorAll('[data-gs]')].filter(x => x.checked && !x.disabled).map(x => x.value);
    const days = Math.max(0, Math.round(+o.querySelector('#gnd').value || 0)), amount = Math.max(0, Math.round(+o.querySelector('#gna').value || 0)), note = o.querySelector('#gnn').value.trim().slice(0, 80);
    if (!subs.length && !days) return toast('Choose subjects or Pass days', 'err');
    const title = id ? cf.combos[id].n : subs.length === 1 ? subs[0] + ' notes' : subs.length + ' subjects notes', ref = 'MAN-' + Date.now().toString(36);
    o.querySelector('#gngo').disabled = true;
    try {
      const s0 = await getDoc(doc(db, 'nown', uid)), d = s0.exists() ? s0.data() : {}, S = (d.subs || []).slice(), fresh = subs.filter(s => !S.includes(s)), pay = d.pay || {}, ord = d.ord || {}, combos = (d.combos || []).slice();
      fresh.forEach(s => { S.push(s); pay[s] = Math.round(((+pay[s] || 0) + (fresh.length ? amount / fresh.length : 0)) * 100) / 100; });
      if (id && !combos.includes(id)) combos.push(id); ord[ref] = subs.slice();
      await setDoc(doc(db, 'nown', uid), { subs: S, pay, ord, combos, at: serverTimestamp() }, { merge: true });
      let till = null;
      if (days) { const on = passOn(curPass), base = on && curPass.until != null ? ms(curPass.until) : Date.now();
        if (!(on && curPass.until == null)) { till = base + days * 86400000;
          await setDoc(doc(db, 'passes', uid), { until: Timestamp.fromMillis(till), days, note: '🎁 Free with ' + title + (note ? ' · ' + note : ''), name: u.name || '', email: u.email || '', mobile: u.mobile || '', since: curPass && curPass.since ? curPass.since : serverTimestamp(), at: serverTimestamp(), by: 'admin' }); } }
      await setDoc(doc(db, 'payments', ref), { uid, name: u.name || '', roll: u.roll || '', email: u.email || '', mobile: u.mobile || '', kind: 'nshop', gw: 'manual', mode: 'live', status: 'paid', planName: '📚 ' + title, plan: id ? 'ncombo:' + id : 'nsub:' + subs.join('|'),
        subs, fresh, combo: id, days, amount, note, at: serverTimestamp(), paidAt: serverTimestamp(), until: till ? Timestamp.fromMillis(till) : null, by: auth.currentUser.email });
      try { await personal(uid, { kind: 'pass', title: '🎁 Notes unlocked: ' + title, body: title + ' is open for you in 📂 My Notes.' + (till ? ' 🎁 Your Pass is valid till ' + fmtJ(till) + '.' : '') + ' All the best! 💪', link: '#/notes/my' }); } catch (e) {}
      o.remove(); toast('🎁 Given ✓', 'ok'); replace(() => student(uid));
    } catch (e) { o.querySelector('#gngo').disabled = false; toast(errText(e), 'err'); }
  };
}

Object.assign(VIEWS, { notesPrices, couponsView, pdfTool, teamNotes, reviewsView, backupView });
Object.assign(VIEWS, { drafts: draftsView, rep: repView, rtab: resultsTab, notesAdmin, practice: g => practiceAdmin(g), psubj: practiceSubject, pedit: pEdit, team: teamView, notify: notifyView, dash, pick, edit: editMock, tools, preview: previewMock, attempts, results: resultsPage, students, allStudents, student,
  feedbackView, analysisView, reportsView, notice, settings, payments, passes: passesView });
