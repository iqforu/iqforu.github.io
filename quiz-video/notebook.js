// The class format: one question explained on notebook pages, over a photo of the topic.
// A slide: ty (kind), q (heading), pts ("a | b | c"), its photo and the words that are spoken.
const NBTYPES = [['open', 'Opening question'], ['points', 'Points'], ['table', 'Table'], ['steps', 'Steps / timeline'], ['formula', 'Formula'], ['trap', 'Exam trap, trick'], ['mcq', 'MCQ test']];
const nbSplit = s => (s || '').split('|').map(x => x.trim()).filter(Boolean);
const nbPair = s => { const m = s.match(/^([^:]{1,40}):\s*(.+)$/); return m ? [m[1].trim(), m[2].trim()] : ['', s] };
// Everything on a slide that comes up by itself, in order
function nbItems(q) {
  const p = nbSplit(q.pts);
  if (q.ty === 'open') return [q.q, ...p];
  if (q.ty === 'table') return p.flatMap(x => { const [h, b] = nbPair(x); return [h, ...b.split(';').map(y => y.trim()).filter(Boolean)] });
  if (q.ty === 'formula') { const f = nbFormula(p[0] || ''); return [...(f.b ? [f.n + ' ' + f.a, f.b] : [f.a]), ...p.slice(1)] }
  return p;
}
function nbFormula(s) { let n = '', r = s; const e = s.match(/^([^=/]{1,40})=\s*(.+\s\/\s.+)$/); if (e) { n = e[1].trim(); r = e[2] } const k = r.split(/\s\/\s/); return k.length === 2 ? { n, a: k[0].trim(), b: k[1].trim() } : { n: '', a: s.trim(), b: '' } }
// When each thing comes up, 0 to 1 along the voice: where its own words are said, or else evenly between its neighbours
function nbTimes(items, text) {
  const n = items.length; if (!n) return []; const norm = s => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim(), W = []; let at = 0; for (const w of norm(text || '').split(' ')) { W.push([w, at]); at += w.length + 1 }
  const skip = /^(the|and|are|for|not|who|how|one|all|has|was|than|with|from|this|that|hai|hain|aur|kya|toh|nahi|more)$/, out = Array(n).fill(null); let from = 0;
  if (text && at > 8) items.forEach((it, i) => { const tk = norm(it).split(' ').filter(w => (w.length > 2 || /\d/.test(w)) && !skip.test(w)); if (!tk.length) return; let best = -1, bs = 0;
    for (let k = from; k < W.length; k++) { if (!tk.some(t => t === W[k][0] || (t.length > 4 && W[k][0].startsWith(t.slice(0, -1))))) continue; const near = new Set(W.slice(k, k + tk.length + 5).map(x => x[0])), s = tk.filter(t => near.has(t)).length / tk.length - (k - from) / W.length * .5; if (s > bs + .01) { bs = s; best = k } }
    if (best >= 0 && bs > .2) { out[i] = W[best][1] / at; from = best + 1 } });
  if (out[0] === null) out[0] = 0; for (let i = 1; i < n; i++) if (out[i] === null) { let j = i; while (j < n && out[j] === null) j++; const a = out[i - 1], b = j < n ? out[j] : .92; for (let k = i; k < j; k++) out[k] = a + (b - a) * (k - i + 1) / (j - i + 1) }
  return out.map(x => Math.min(.92, x));
}
const NB = { ink: '#1d3a8a', dark: '#141414', red: '#cf2020', green: '#0b7a42', hi: '#ffe45c', cols: ['#0b7a42', '#cf2020', '#1d3a8a'] };
const KF = (c, z) => c.font = `700 ${z}px Kalam,"Noto Sans Devanagari","Noto Sans Telugu","Noto Sans Oriya",cursive`, HF = (c, z) => c.font = `400 ${z}px "Patrick Hand",Kalam,"Noto Sans Devanagari","Noto Sans Telugu","Noto Sans Oriya",cursive`;
// The paper is drawn once for each size and kept
const PAPER = new Map();
function paper(w, h) { const k = w + 'x' + h; let p = PAPER.get(k); if (p) return p; const m = 40, c = (p = document.createElement('canvas')).getContext('2d'); p.width = w + 2 * m; p.height = h + 2 * m; c.translate(m, m);
  c.save(); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 30; c.shadowOffsetY = 10; c.fillStyle = '#fffdf4'; rr(c, 0, 0, w, h, 14); c.fill(); c.restore(); c.save(); rr(c, 0, 0, w, h, 14); c.clip();
  c.fillStyle = '#bcd3ea'; for (let y = 62; y < h; y += 62) c.fillRect(0, y, w, 2.5); c.fillStyle = '#ee8f8f'; c.fillRect(108, 0, 3.5, h); c.restore();
  for (let y = 46; y < h - 20; y += 62) { c.fillStyle = 'rgba(40,40,40,.8)'; c.beginPath(); c.arc(38, y, 11, 0, 7); c.fill(); c.strokeStyle = '#8d8d8d'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(38, y); c.bezierCurveTo(16, y - 22, -12, y - 20, -16, y - 2); c.stroke(); c.strokeStyle = '#e9e9e9'; c.lineWidth = 2; c.stroke() }
  PAPER.set(k, p); return p }
// A circle as drawn by hand
function blob(c, x, y, r, s) { c.beginPath(); for (let i = 0; i <= 28; i++) { const a = i / 28 * 6.45 - 1.5, k = r * (1 + .035 * Math.sin(a * 2 + s) + .02 * Math.sin(a * 5 + s * 2)); c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * k, y + Math.sin(a) * k) } }
// Text that is written from left to right; y is the first line's baseline. hi: how far the highlighter has gone
function pen(c, l, x, y, lh, z, p, hi = 0, mid = 0) { if (p <= 0) return; const tot = l.reduce((s, v) => s + v.length, 0) || 1; let d = p * tot, g = hi * tot;
  l.forEach((v, i) => { const w = c.measureText(v).width, X = mid ? x - w / 2 : x, Y = y + i * lh, f = cl(g / v.length), k = cl(d / v.length); g -= v.length; d -= v.length;
    if (f > 0) { const e = X - 12 + (w + 24) * f, ink = c.fillStyle; c.fillStyle = NB.hi; c.beginPath(); c.moveTo(X - 12, Y - z * .78); c.lineTo(e, Y - z * .84); c.lineTo(e - 5, Y + z * .2); c.lineTo(X - 9, Y + z * .26); c.closePath(); c.fill(); c.fillStyle = ink }
    if (k >= 1) c.fillText(v, X, Y); else if (k > 0) { c.save(); c.beginPath(); c.rect(X - 10, Y - z * 1.3, (w + 20) * k, z * 2); c.clip(); c.fillText(v, X, Y); c.restore() } }) }
function drawClass(c, W, H, t, o) {
  let k = o.qs.length - 1; while (k > 0 && o.tl[k].t0 > t + 1e-6) k--; const T = o.tl[k], q = o.qs[k], u = t - T.t0, left = T.q - u, last = k === o.qs.length - 1, M = o.fc = o.fc || new Map();
  const ft = (f, s, max, min, w, h, lh) => { const key = [f === KF, s, max, w | 0, h | 0, lh].join('|'); let v = M.get(key); if (!v) { for (let z = max; ; z -= 2) { f(c, z); const l = wrap(c, s, w); if ((l.length * lh <= h && l.every(x => c.measureText(x).width <= w)) || z <= min) { v = { z, l }; break } } M.set(key, v) } return v };
  c.globalAlpha = 1; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.lineCap = c.lineJoin = 'round';
  // behind the page: this slide's photo, or the one before it
  const bgOf = i => { for (let j = i; j >= 0; j--) if (o.qs[j].img) return j; return o.qs.findIndex(x => x.img) }, B = bgOf(k), own = !!q.img;
  const bg = (i, a, t1) => { c.save(); c.globalAlpha = a; if (i < 0) { c.fillStyle = (o.C || TH[o.theme]).m; c.fillRect(0, 0, W, H) } else cover(c, o.qs[i].img, 0, 0, W, H, 1.04 + .08 * (.5 - .5 * Math.cos(t1 * .12)), .5, .35); c.restore() };
  const pv = k ? bgOf(k - 1) : B; if (pv !== B && u < .6) bg(pv, 1, t); bg(B, pv !== B ? cl(u / .6) : 1, t); const lay = own && q.ty === 'points' ? k % 3 === 2 ? 'photo' : k % 2 ? 'left' : 'right' : q.ty === 'open' ? 'open' : 'full';
  if (B >= 0) { c.fillStyle = `rgba(10,10,20,${lay === 'full' || lay === 'photo' ? .16 : .06})`; c.fillRect(0, 0, W, H) }
  // the page
  const [X, Y, w, h] = { open: [90, 168, B < 0 ? 1740 : 1150, 744], left: [70, 76, 1130, 928], right: [720, 76, 1130, 928], full: [72, 66, 1520, 944], photo: [72, 66, 1520, 944] }[lay], inn = eo(u / .55), out = last ? 0 : cl((.32 - left) / .32) ** 2;
  c.save(); c.translate(X + w / 2 + (1 - inn) * (lay === 'left' || lay === 'open' ? -1 : 1) * 1700 - out * 1900, Y + h / 2 + (1 - inn) * 60); c.rotate((1 - inn) * .09 - out * .07 + (lay === 'left' ? -.008 : lay === 'right' ? .008 : 0)); c.translate(-w / 2, -h / 2); c.drawImage(paper(w, h), -40, -40);
  const L = 150, line = n => n * 62 - 8, R = w - 60; // text sits on the ruled lines
  if (o.logo) { c.save(); c.beginPath(); c.arc(w - 74, 72, 46, 0, 7); c.clip(); c.drawImage(o.logo, w - 120, 26, 92, 92); c.restore() }
  c.fillStyle = '#6d6d6d'; HF(c, 32); c.textAlign = 'right'; c.fillText('www.iqforu.in', w - 34, h - 16); c.textAlign = 'left'; c.fillText(`${k + 1} / ${o.total}`, L - 20, h - 16);
  const its = T.its, now = i => (u - its[i]), wr = (i, s) => cl(now(i) / Math.max(.25, s.length / 42)), on = i => now(i) > 0 && (i === its.length - 1 || u < its[i + 1]), hl = i => on(i) ? cl((now(i) - .15) / .5) : 0;
  const head = s => { const f = ft(KF, s, 70, 40, R - L - 110, 70, 62); KF(c, f.z); c.fillStyle = NB.dark; const p = cl((u - .35) / .5), x = Math.max(...f.l.map(v => c.measureText(v).width)); pen(c, f.l.slice(0, 1), L, line(2) - 6, 62, f.z, p); const g = cl((u - .7) / .35); if (g > 0) { c.strokeStyle = NB.red; c.lineWidth = 6; c.beginPath(); c.moveTo(L, line(2) + 18); for (let i = 1; i <= 20 * g; i++) c.lineTo(L + x * i / 20, line(2) + 18 + Math.sin(i * .7) * 3); c.stroke() } };
  const pts = nbSplit(q.pts), rows = Math.floor((h - 40) / 62);
  const note = (x, y, nw, nh, col, rot, p, f) => { if (p <= 0) return; const e = back(p); c.save(); c.globalAlpha = cl(p * 2.5); c.translate(x + nw / 2, y + nh / 2 - (1 - e) * 130); c.rotate(rot); c.translate(-nw / 2, -nh / 2); c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(7, 10, nw, nh); c.fillStyle = col; c.fillRect(0, 0, nw, nh); c.fillStyle = 'rgba(196,222,190,.9)'; c.save(); c.translate(nw / 2, 2); c.rotate(-.04); c.fillRect(-78, -24, 156, 44); c.restore(); f(); c.restore() };
  if (q.ty === 'open') {
    const ls = [q.q, ...pts]; let z = 96, f; for (; ; z -= 4) { KF(c, z); f = ls.map(s => wrap(c, s, R - L)); if (f.flat().length * 2 <= rows - 3 || z <= 44) break } const lh = f.flat().length * 2 <= rows - 3 ? 124 : 62; if (lh === 62 && z > 54) z = 54; KF(c, 46); c.fillStyle = NB.red; pen(c, [o.raw], L, line(2), 62, 46, cl((u - .35) / .5)); KF(c, z);
    let n = lh === 124 ? 4 + Math.max(0, Math.floor((rows - 4 - f.flat().length * 2) / 2)) : 4; f.forEach((l, i) => { KF(c, z); c.fillStyle = i && i === f.length - 1 ? NB.dark : NB.ink; pen(c, l, L, line(n), lh, z, wr(i, ls[i]), i === f.length - 1 && f.length > 1 ? cl((now(i) - .5) / .6) : 0); n += l.length * lh / 62 })
  } else if (q.ty === 'mcq') {
    head(`Test yourself  ${q.mn} / ${o.mt}`); const ans = u - T.intro - T.think, f = ft(KF, q.q, 62, 36, R - L, 62 * 3, 62); KF(c, f.z); c.fillStyle = NB.ink; pen(c, f.l, L, line(4), 62, f.z, cl((u - .6) / 1.1));
    const ow = (R - L - 50) / 2, oh = 150, oy = line(4 + f.l.length) + 6, oz = Math.min(...q.o.map(v => ft(HF, v, 54, 30, ow - 130, 124, 56).z));
    q.o.forEach((v, i) => { const p = eo((u - 1.2 - i * .18) / .35); if (p <= 0) return; const ok = ans >= 0 && i === q.a, x = L + (i % 2) * (ow + 50), y = oy + (i >> 1) * (oh + 36); c.save(); c.globalAlpha = p * (ans >= 0 && !ok ? .45 : 1); c.beginPath(); c.roundRect(x, y, ow, oh, [34, 14, 30, 16]); c.fillStyle = ok ? '#bfeccb' : '#fffdf4'; c.fill(); c.strokeStyle = ok ? NB.green : NB.ink; c.lineWidth = ok ? 8 : 5; c.stroke(); c.fillStyle = ok ? '#0b5a32' : NB.ink; KF(c, 58); c.fillText('ABCD'[i], x + 32, y + oh / 2 + 20); HF(c, oz); const l = wrap(c, v, ow - 130); l.forEach((s, j) => c.fillText(s, x + 98, y + oh / 2 + 17 + (j - (l.length - 1) / 2) * oz * 1.05)); c.restore() });
    const by = oy + 2 * oh + 36 + 62; if (ans < 0 && u > T.intro - .2) { const s = Math.ceil(-ans), x = L + 60; c.fillStyle = s <= 3 ? '#ffc9c4' : NB.hi; blob(c, x, by + 30, 54, 1); c.fill(); c.strokeStyle = NB.ink; c.lineWidth = 5; c.stroke(); c.fillStyle = NB.dark; KF(c, 58); c.textAlign = 'center'; c.fillText(Math.max(1, s), x, by + 52); c.textAlign = 'left' }
    else if (ans >= 0 && q.ex) { const e = ft(HF, q.ex, 50, 32, R - L, Math.max(62, h - by - 10), 62); HF(c, e.z); c.fillStyle = NB.dark; pen(c, e.l, L, Math.ceil((by + 8) / 62) * 62 - 8, 62, e.z, cl((ans - .5) / 1.2)) }
  } else {
    head(q.q); const free = rows - 3;
    if (q.ty === 'points') {
      const pw = lay === 'photo' ? 560 : 0, tw = R - L - 50 - (pw ? pw + 50 : 0); let z = 78, f; for (; ; z -= 2) { HF(c, z); f = pts.map(s => wrap(c, s, tw)); if (z <= 60 ? f.flat().length <= free || z <= 36 : f.every(l => l.length === 1) && pts.length * 2 - 1 <= free) break } const gap = f.flat().length + pts.length - 1 <= free ? 1 : 0; let n = 4;
      if (!gap && f.flat().length < free) n = 4; f.forEach((l, i) => { const p = wr(i, pts[i]); if (p > 0) { c.fillStyle = NB.red; blob(c, L + 12, line(n) - z * .3, 9, i); c.fill(); HF(c, z); c.fillStyle = NB.ink; pen(c, l, L + 50, line(n), 62, z, p, hl(i)) } n += l.length + gap });
      if (pw) { const ih = Math.min(560, pw * q.img.height / q.img.width), e = back((u - .5) / .5); if (u > .5) { c.save(); c.translate(R - pw / 2, 190 + ih / 2 + 30); c.rotate(.03); c.scale(e, e); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(-pw / 2 + 4, -ih / 2 + 8, pw + 12, ih + 12); c.fillStyle = '#fff'; c.fillRect(-pw / 2 - 12, -ih / 2 - 12, pw + 24, ih + 24); c.save(); c.beginPath(); c.rect(-pw / 2, -ih / 2, pw, ih); c.clip(); cover(c, q.img, -pw / 2, -ih / 2, pw, ih, 1, .5, .2); c.restore(); c.fillStyle = 'rgba(196,222,190,.92)'; c.save(); c.translate(0, -ih / 2 - 10); c.rotate(-.05); c.fillRect(-85, -22, 170, 44); c.restore(); c.restore() } }
    } else if (q.ty === 'table') {
      const cs = pts.map(s => { const [a, b] = nbPair(s); return [a, b.split(';').map(x => x.trim()).filter(Boolean)] }), cw = (R - L) / cs.length; let z = 74, f; for (; ; z -= 2) { HF(c, z); f = cs.map(x => x[1].map(s => wrap(c, s, cw - 50))); if (z <= 58 ? f.every(x => x.flat().length <= free - 2) || z <= 32 : f.every(x => x.every(l => l.length === 1) && x.length * 2 <= free - 1)) break }
      const gap = f.every(x => x.flat().length + x.length <= free - 1) ? 1 : 0; let id = 0; cs.forEach(([a], j) => { const x = L + j * cw, i0 = id++; if (j) { const g = eo((u - .5) / .6); c.strokeStyle = '#8aa0c8'; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 28, line(3) + 4); c.lineTo(x - 28, line(3) + 4 + (h - line(3) - 90) * g); c.stroke() } const hf = ft(KF, a || ' ', 62, 34, cw - 50, 62, 62); KF(c, hf.z); c.fillStyle = NB.cols[j % 3]; pen(c, hf.l, x, line(4), 62, hf.z, wr(i0, a)); let n = 5 + gap; f[j].forEach((l, m) => { const i = id++; HF(c, z); c.fillStyle = NB.ink; pen(c, l, x, line(n), 62, z, wr(i, cs[j][1][m]), hl(i)); n += l.length + gap }) })
    } else if (q.ty === 'steps') {
      const n = pts.length, sw = (R - L) / n, cy = 62 * 7, r = Math.min(74, sw * .34), ls = pts.map(nbPair), lab = ls.map(([a, b], i) => a && a.length <= 9 ? [a, b] : [String(i + 1), pts[i]]); let z = 56, f; for (; ; z -= 2) { HF(c, z); f = lab.map(x => wrap(c, x[1], sw - 26)); if (f.every(l => l.length <= 5 && l.every(s => c.measureText(s).width <= sw - 20)) || z <= 28) break }
      lab.forEach(([a], i) => { const p = cl(now(i) / .4), x = L + sw * (i + .5); if (p <= 0) return; if (i) { c.strokeStyle = NB.ink; c.lineWidth = 6; c.setLineDash([18, 16]); c.beginPath(); c.moveTo(x - sw + r + 12, cy); c.lineTo(x - sw + r + 12 + (sw - 2 * r - 24) * eo(p), cy + Math.sin(i) * 4); c.stroke(); c.setLineDash([]) } const e = back(p); c.save(); c.translate(x, cy); c.scale(e, e); blob(c, 0, 0, r, i); c.fillStyle = on(i) ? NB.hi : '#fff'; c.fill(); c.strokeStyle = NB.ink; c.lineWidth = 6; c.stroke(); const af = ft(KF, a, 70, 24, r * 1.6, 90, 62); KF(c, af.z); c.fillStyle = NB.ink; c.textAlign = 'center'; c.fillText(a, 0, af.z * .38); c.restore(); HF(c, z); c.fillStyle = NB.ink; pen(c, f[i], x, line(10), 62, z, wr(i, lab[i][1]), hl(i), 1) })
    } else if (q.ty === 'formula') {
      const F0 = nbFormula(pts[0] || ''), ex = pts.slice(1), fw = ex.length ? 820 : R - L, nz = F0.n ? ft(KF, F0.n + ' =', 62, 34, fw * .4, 62, 62) : null; KF(c, nz ? nz.z : 62); const nw = nz ? c.measureText(nz.l.join(' ')).width + 36 : 0, a = ft(KF, F0.a, 66, 34, fw - nw - 20, 62, 62), b = F0.b && ft(KF, F0.b, 66, 34, fw - nw - 20, 62, 62), mx = L + nw + (fw - nw) / 2, mid = 62 * 8; c.fillStyle = NB.ink;
      if (nz) { KF(c, nz.z); pen(c, [nz.l.join(' ')], L, mid + 20, 62, nz.z, wr(0, F0.n)) } KF(c, a.z); pen(c, a.l, mx, b ? mid - 30 - (a.l.length - 1) * 62 : mid + 20, 62, a.z, wr(0, F0.a), hl(0), 1);
      if (b) { KF(c, b.z); const g = eo(now(0) / .9), bw = Math.min(fw - nw, Math.max(...[...a.l, ...b.l].map(s => c.measureText(s).width)) + 60); c.strokeStyle = NB.ink; c.lineWidth = 7; c.beginPath(); c.moveTo(mx - bw / 2, mid); c.quadraticCurveTo(mx, mid - 6, mx - bw / 2 + bw * g, mid + 3); c.stroke(); pen(c, b.l, mx, mid + 70, 62, b.z, wr(1, F0.b), hl(1), 1) }
      const o0 = b ? 2 : 1, nh = Math.min(190, 640 / Math.max(1, ex.length) - 26); ex.forEach((s, i) => note(L + fw + 60, mid - 20 - (ex.length * (nh + 30)) / 2 + i * (nh + 30) + 30, R - L - fw - 70, nh, i % 2 ? '#bfe3ff' : NB.hi, i % 2 ? -.02 : .025, cl(now(o0 + i) / .45), () => { const nw = R - L - fw - 70, m = s.match(/^(.+?)\s*=\s*(.+)$/); c.fillStyle = NB.dark; if (m && m[2].length < 9) { const vf = ft(KF, m[2], 88, 40, nw * .45, 90, 62); KF(c, vf.z); c.fillStyle = NB.green; c.textAlign = 'right'; c.fillText(m[2], nw - 28, nh / 2 + vf.z * .36); const vw = c.measureText(m[2]).width; c.textAlign = 'left'; c.fillStyle = NB.dark; const lf = ft(HF, m[1], 50, 28, nw - vw - 76, nh - 30, 50); HF(c, lf.z); lf.l.forEach((v, j) => c.fillText(v, 28, nh / 2 + 16 + (j - (lf.l.length - 1) / 2) * 50)) } else { const lf = ft(HF, s, 48, 28, nw - 56, nh - 30, 50); HF(c, lf.z); lf.l.forEach((v, j) => c.fillText(v, 28, nh / 2 + 16 + (j - (lf.l.length - 1) / 2) * 50)) } }))
    } else if (q.ty === 'trap') {
      const n = Math.min(3, pts.length), g = 60, nw = Math.min(700, (R - L - (n - 1) * g) / n), x0 = L + (R - L - n * nw - (n - 1) * g) / 2; pts.slice(0, 3).forEach((s, i) => { const [a, b] = nbPair(s), red = /trap|mistake|galti|wrong/i.test(a); note(x0 + i * (nw + g), 232, nw, 590, red ? '#ffc9c4' : ['#ffe45c', '#ffe45c', '#bfe3ff'][i], [-.025, .025, -.015][i], cl(now(i) / .5), () => { const hf = a ? ft(KF, a, 62, 34, nw - 70, 70, 62) : null; if (hf) { KF(c, hf.z); c.fillStyle = red ? '#b01212' : NB.dark; c.fillText(hf.l[0], 36, 100) } const ps = b.split(';').map(x => x.trim()).filter(Boolean); let z = 72, l; for (; ; z -= 2) { HF(c, z); l = ps.flatMap(x => wrap(c, x, nw - 72)); if (l.length <= 6 && l.every(x => c.measureText(x).width <= nw - 60) || z <= 32) break } c.fillStyle = NB.dark; l.forEach((v, j) => c.fillText(v, 36, 185 + j * 66)) }) })
    }
  }
  c.restore();
  if (B >= 0 && o.qs[B].credit) { c.save(); HF(c, 24); const s = o.qs[B].credit.slice(0, 90), sw = c.measureText(s).width + 24, x = lay === 'right' ? 20 : W - sw - 20; c.fillStyle = 'rgba(10,10,10,.6)'; rr(c, x, H - 46, sw, 34, 8); c.fill(); c.fillStyle = '#fff'; c.fillText(s, x + 12, H - 21); c.restore() }
}
// Excel: one row is one slide. Type, Heading, Points, Answer, Image, Voice, Voice Answer
const NBHEAD = [['ty', /^(slide )?type$/], ['q', /^(heading|title|question|hook)/], ['pts', /^(points?|content|options?|text)/], ['a', /^(answer|correct)/], ['ex', /^explanation/], ['photo', /^(image|photo|picture|background)/], ['ve', /^voice.*answer/], ['vq', /^(voice|script|narration)/], ['topic', /^topic/]];
const nbKind = s => { s = s.toLowerCase(); return /^(open|hook|intro|question|end|next|close)/.test(s) ? 'open' : /^(point|photo|list|text|summary)/.test(s) ? 'points' : /^(table|compare|vs|difference)/.test(s) ? 'table' : /^(step|time|flow|process)/.test(s) ? 'steps' : /^(form|calc|big|number)/.test(s) ? 'formula' : /^(trap|trick|exam|note|sticky)/.test(s) ? 'trap' : /^(mcq|quiz|test)/.test(s) ? 'mcq' : '' };
function parseClass(rows) {
  rows = rows.map(r => Array.from(r, x => String(x ?? '').replace(/\r?\n/g, ' | ').replace(/\s+/g, ' ').trim())); let m, at = 0;
  for (let i = 0; i < Math.min(8, rows.length); i++) { const n = {}; rows[i].forEach((c, k) => { const h = NBHEAD.find(x => x[1].test(c.toLowerCase().replace(/[:*]/g, '').trim()) && n[x[0]] === undefined); if (h) n[h[0]] = k }); if (n.ty !== undefined && n.q !== undefined && n.pts !== undefined) { m = n; at = i + 1; break } }
  if (!m) return []; const g = (r, k) => m[k] === undefined ? '' : r[m[k]] || '';
  return rows.slice(at).filter(r => g(r, 'q')).map(r => { const ty = nbKind(g(r, 'ty')) || 'points', p = nbSplit(g(r, 'pts')), x = { cls: true, ty, q: g(r, 'q'), pts: '', o: ['', '', '', ''], a: -1, ex: ty === 'mcq' ? g(r, 'ex') : '', photo: g(r, 'photo'), topic: g(r, 'topic'), vq: g(r, 'vq'), ve: ty === 'mcq' ? g(r, 've') : '' };
    if (ty === 'mcq') { const own = p.length > 1 && p.every((v, i) => v.match(LINEOPT)?.[1].toLowerCase() === 'abcd'[i]); x.o = [0, 1, 2, 3].map(i => own ? (p[i] || '').replace(LINEOPT, '') : p[i] || ''); x.a = answerIndex(g(r, 'a'), x.o) } else x.pts = p.join(' | '); return x });
}
