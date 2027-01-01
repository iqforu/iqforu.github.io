// Sound effects, the built-in music loop, and the mix for one question.
const RATE = 44100;
const mono = d => { const b = new AudioBuffer({ length: Math.ceil(d * RATE), numberOfChannels: 1, sampleRate: RATE }); return [b, b.getChannelData(0)] };
function tone(f, d, k, h = [1, .3, .1]) { const [b, x] = mono(d); for (let i = 0; i < x.length; i++) { const t = i / RATE; let v = 0; h.forEach((m, j) => v += m * Math.sin(6.28318 * f * (j + 1) * t)); x[i] = v * Math.exp(-k * t) * Math.min(1, t / .004) } return b }
function whoosh(d) { const [b, x] = mono(d); let a = 0; for (let i = 0; i < x.length; i++) { a += ((Math.random() * 2 - 1) - a) * .13; x[i] = a * 1.6 * Math.sin(Math.PI * i / x.length) ** 2 } return b }
let FX = null;
function fx() {
  if (FX) return FX;
  FX = { sweep: whoosh(.7), move: whoosh(.5), tick: tone(900, .09, 55, [1, .5, .3]), hot: tone(1250, .09, 55, [1, .5, .3]), tock: tone(700, .06, 65), tockHot: tone(1250, .06, 65),
    pop: [0, 1, 2, 3].map(i => tone(620 * 1.12 ** i, .12, 30)), win: [523.3, 659.3, 784, 1046.5].map(f => tone(f, 1.3, 3.5)), ex: tone(587, .35, 12), trap: tone(330, .35, 12), trick: tone(880, .35, 12), trick2: tone(1174, .5, 8), d1: tone(988, .5, 9), d2: tone(1318, .6, 8) };
  // music: 4 plucked chords, 9.6 seconds, tails wrap round so it loops cleanly
  const [m, x] = mono(9.6), ch = [[220, 261.6, 329.6], [174.6, 220, 261.6], [261.6, 329.6, 392], [196, 246.9, 293.7]];
  const add = (t, b, g) => { const s = b.getChannelData(0), o = Math.round(t * RATE); for (let i = 0; i < s.length; i++) x[(o + i) % x.length] += s[i] * g };
  for (let i = 0; i < 32; i++) { const c = ch[i >> 3]; add(i * .3, tone(c[[0, 1, 2, 1][i % 4]] * (i % 8 > 3 ? 2 : 1), .7, 6), .22); if (i % 8 === 0) add(i * .3, tone(c[0] / 2, 2.2, 1.6), .4) }
  FX.music = m; return FX;
}
// T: timing of the question. o: {sfx, music, mvol, vvol, vq, ve, more, trap, trick, ex, last, first}
async function mix(T, o) {
  const n = Math.round((T.t0 + T.q) * RATE) - Math.round(T.t0 * RATE), c = new OfflineAudioContext(2, n, RATE), f = fx();
  const play = (b, t, g, dst = c.destination) => { if (t >= T.q || t < 0) return; const s = c.createBufferSource(), v = c.createGain(); s.buffer = b; v.gain.value = g; s.connect(v).connect(dst); s.start(t) };
  const r = T.intro + T.think;
  if (o.sfx && o.line) { if (o.page && !o.first) play(f.sweep, 0, .2); for (let s = 0; s < T.think - .2; s++) play(f.tick, T.intro + s, .1); if (T.reveal) { play(f.win[2], r, .1); play(f.win[3], r + .09, .1) } }
  else if (o.sfx && T.its) { if (T.pm) play(f.move, T.pm, .3); else if (!o.first) play(f.move, 0, .3); if (!T.think) T.its.forEach(t => play(f.pop[0], t, .05)); else { for (let s = 0; s < T.think; s++) { const hot = T.think - s <= 3; play(hot ? f.hot : f.tick, T.intro + s, hot ? .22 : .1) } f.win.forEach((b, i) => play(b, r + i * .085, .1)) } }
  else if (o.sfx) {
    if (!o.calm) { if (!o.first) play(f.sweep, 0, .3); if (!o.last) play(f.sweep, T.q - .4, .4) }
    f.pop.forEach((b, i) => play(b, .72 + i * .14, .12));
    for (let s = 0; s < T.think; s++) { const hot = T.think - s <= 3; if (o.calm && !hot) continue; play(hot ? f.hot : f.tick, T.intro + s, hot ? .3 : .18); play(hot ? f.tockHot : f.tock, T.intro + s + .5, hot ? .17 : .07) }
    f.win.forEach((b, i) => play(b, r + i * .085, o.calm ? .1 : .16));
    if (o.more) { play(f.move, r + .75, .35); const d1 = Math.min(4.4, T.reveal * .37), d2 = o.trap ? Math.min(6.4, T.reveal * .53) : d1;
      if (o.ex) play(f.ex, r + 1.9, .12); if (o.trap) play(f.trap, r + (o.ex ? d1 : 1.9), .13); if (o.trick) { const t = r + (o.ex || o.trap ? d2 : 1.9); play(f.trick, t, .13); play(f.trick2, t + .1, .1) } }
    play(f.d1, T.q - 1.45, .13); play(f.d2, T.q - 1.35, .13);
  }
  const a0 = T.a0 ?? .5, e0 = r + (T.e0 ?? 1.9), spans = []; if (o.vq) { play(o.vq, a0, o.vvol); spans.push([a0, a0 + o.vq.duration]) } if (o.ve) { play(o.ve, e0, o.vvol); spans.push([e0, e0 + o.ve.duration]) }
  if (o.music) {
    const s = c.createBufferSource(), v = c.createGain(); s.buffer = o.music; s.loop = true; v.gain.value = o.mvol;
    for (const [a, b] of spans) { v.gain.setValueAtTime(o.mvol, Math.max(0, a - .25)); v.gain.linearRampToValueAtTime(o.mvol * .3, a); v.gain.setValueAtTime(o.mvol * .3, b); v.gain.linearRampToValueAtTime(o.mvol, b + .3) }
    if (o.first) { const g = c.createGain(); g.gain.setValueAtTime(0, 0); g.gain.linearRampToValueAtTime(1, .5); v.connect(g).connect(c.destination) }
    else if (o.last) { const g = c.createGain(); g.gain.setValueAtTime(1, Math.max(0, T.q - 1)); g.gain.linearRampToValueAtTime(0, T.q); v.connect(g).connect(c.destination) } else v.connect(c.destination);
    s.connect(v); s.start(0, T.t0 % o.music.duration);
  }
  const b = await c.startRendering(); for (let k = 0; k < 2; k++) { const x = b.getChannelData(k); for (let i = 0; i < x.length; i++) if (x[i] > .98) x[i] = .98; else if (x[i] < -.98) x[i] = -.98 } return b;
}
// ---- voice: decode, clean, effects
async function decodeRaw(blob) {
  const b = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await blob.arrayBuffer()), x = b.getChannelData(0); let peak = 0; for (const v of x) peak = Math.max(peak, Math.abs(v));
  if (peak < .004) throw Error('silent'); const th = Math.max(.012, peak * .06); let a = 0, z = x.length - 1; while (a < z && Math.abs(x[a]) < th) a++; while (z > a && Math.abs(x[z]) < th) z--;
  a = Math.max(0, a - RATE * .08 | 0); z = Math.min(x.length, z + RATE * .15 | 0); return buf1(x.slice(a, z));
}
const buf1 = x => { const b = new AudioBuffer({ length: Math.max(1, x.length), numberOfChannels: 1, sampleRate: RATE }); b.copyToChannel(x, 0); return b };
// Turn down the parts that are only fan or room noise
function denoise(x) {
  const n = 441, m = Math.ceil(x.length / n), e = new Float32Array(m); for (let i = 0; i < m; i++) { let s = 0, k = 0; for (let j = i * n; j < Math.min(x.length, i * n + n); j++, k++) s += x[j] * x[j]; e[i] = Math.sqrt(s / k) }
  const o = Float32Array.from(e).sort(), floor = o[m * .1 | 0], loud = o[m * .9 | 0]; if (loud < floor * 3) return x; const open = Math.min(floor * 2, loud * .1), y = new Float32Array(x.length); let g = 1, hold = 0;
  for (let i = 0; i < m; i++) { if (e[i] > open) hold = 28; else hold--; const want = hold > 0 || e[i + 3] > open || e[i + 2] > open || e[i + 1] > open ? 1 : .4; const g0 = g; g += (want - g) * (want > g ? .7 : .06); for (let j = i * n; j < Math.min(x.length, i * n + n); j++) y[j] = x[j] * (g0 + (g - g0) * (j - i * n) / n) } return y;
}
// True when the recording has no sound above 4 kHz: a Bluetooth earphone mic or a phone call
async function narrow(buf) {
  const part = async (type, f) => { const c = new OfflineAudioContext(1, buf.length, RATE), s = c.createBufferSource(); s.buffer = buf; let n = s; for (let i = 0; i < 4; i++) { const q = c.createBiquadFilter(); q.type = type; q.frequency.value = f; n.connect(q); n = q } n.connect(c.destination); s.start(); const x = (await c.startRendering()).getChannelData(0), e = []; for (let i = 0; i + 882 < x.length; i += 882) { let t = 0; for (let j = i; j < i + 882; j++) t += x[j] * x[j]; e.push(t) } e.sort((a, b) => a - b); return e[e.length * .97 | 0] || 0 };
  if (buf.duration < 1.5) return false; const hi = await part('highpass', 4800), lo = await part('lowpass', 3400); return 10 * Math.log10((hi + 1e-12) / (lo + 1e-12)) < -38;
}
// Change the speed without changing the pitch (overlap-add with best match)
function stretch(x, rate) {
  if (Math.abs(rate - 1) < .01 || x.length < 5000) return x; const N = 1764, H = 882, R = 400, out = new Float32Array(Math.ceil(x.length / rate) + N), win = new Float32Array(N); for (let i = 0; i < N; i++) win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / N);
  let prev = 0; for (let k = 0; ; k++) { const o = k * H; let p = Math.round(o * rate); if (p + N + R >= x.length || o + N >= out.length) break;
    if (k) { let best = -Infinity, bp = p; const q = prev + H; for (let d = -R; d <= R; d += 4) { const c = p + d; if (c < 0) continue; let s = 0; for (let i = 0; i < H; i += 6) s += x[q + i] * x[c + i]; if (s > best) { best = s; bp = c } } p = bp }
    for (let i = 0; i < N; i++) out[o + i] += x[p + i] * win[i]; prev = p } return out.slice(0, Math.floor(x.length / rate));
}
const PRESET = { studio: { hp: 90, eq: [['lowshelf', 180, 1.5], ['peaking', 320, -2.5], ['peaking', 3200, 3], ['highshelf', 8500, 2]], rate: 1 }, deep: { hp: 65, eq: [['lowshelf', 190, 6], ['peaking', 400, -2], ['peaking', 2800, 2]], rate: 1 }, energetic: { hp: 110, eq: [['peaking', 300, -3], ['peaking', 3600, 5], ['highshelf', 9000, 4]], rate: 1.05 } };
// m: {a, z: seconds cut from the start and end, vol: percent}
async function voiceFx(raw, preset, speed, m = {}) {
  let x = raw.getChannelData(0); const a = Math.round((m.a || 0) * RATE), z = Math.round((m.z || 0) * RATE); x = x.slice(a, Math.max(a + RATE * .1, x.length - z)); const f = PRESET[preset];
  if (f) { x = denoise(x); const c = new OfflineAudioContext(1, x.length, RATE), s = c.createBufferSource(); s.buffer = buf1(x); let n = s; const add = t => { n.connect(t); n = t }; const h = c.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = f.hp; add(h);
    for (const [t, q, g] of f.eq) { const e = c.createBiquadFilter(); e.type = t; e.frequency.value = q; e.gain.value = g; add(e) } const d = c.createDynamicsCompressor(); d.threshold.value = -26; d.ratio.value = 3; d.knee.value = 12; d.attack.value = .005; d.release.value = .16; add(d); n.connect(c.destination); s.start(); x = (await c.startRendering()).getChannelData(0) }
  x = stretch(x, speed * (f ? f.rate : 1)); let s = 0, k = 0, pk = 0; for (const v of x) { const w = Math.abs(v); pk = Math.max(pk, w); if (w > .01) { s += v * v; k++ } } const rms = Math.sqrt(s / Math.max(1, k)) || 1, g = Math.min(.17 / rms, 1.6 / pk) * (m.vol ?? 100) / 100;
  const y = new Float32Array(x.length); for (let i = 0; i < x.length; i++) { const v = x[i] * g; y[i] = Math.abs(v) < .7 ? v : Math.sign(v) * (.7 + .28 * Math.tanh((Math.abs(v) - .7) / .28)) } const fd = Math.min(400, y.length >> 1); for (let i = 0; i < fd; i++) { y[i] *= i / fd; y[y.length - 1 - i] *= i / fd } return buf1(y);
}
