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
  if (o.sfx) {
    if (!o.first) play(f.sweep, 0, .3); if (!o.last) play(f.sweep, T.q - .4, .4);
    f.pop.forEach((b, i) => play(b, .72 + i * .14, .12));
    for (let s = 0; s < T.think; s++) { const hot = T.think - s <= 3; play(hot ? f.hot : f.tick, T.intro + s, hot ? .3 : .18); play(hot ? f.tockHot : f.tock, T.intro + s + .5, hot ? .17 : .07) }
    f.win.forEach((b, i) => play(b, r + i * .085, .16));
    if (o.more) { play(f.move, r + .75, .35); const d1 = Math.min(4.4, T.reveal * .37), d2 = o.trap ? Math.min(6.4, T.reveal * .53) : d1;
      if (o.ex) play(f.ex, r + 1.9, .12); if (o.trap) play(f.trap, r + (o.ex ? d1 : 1.9), .13); if (o.trick) { const t = r + (o.ex || o.trap ? d2 : 1.9); play(f.trick, t, .13); play(f.trick2, t + .1, .1) } }
    play(f.d1, T.q - 1.45, .13); play(f.d2, T.q - 1.35, .13);
  }
  const spans = []; if (o.vq) { play(o.vq, .5, o.vvol); spans.push([.5, .5 + o.vq.duration]) } if (o.ve) { play(o.ve, r + 1.9, o.vvol); spans.push([r + 1.9, r + 1.9 + o.ve.duration]) }
  if (o.music) {
    const s = c.createBufferSource(), v = c.createGain(); s.buffer = o.music; s.loop = true; v.gain.value = o.mvol;
    for (const [a, b] of spans) { v.gain.setValueAtTime(o.mvol, Math.max(0, a - .25)); v.gain.linearRampToValueAtTime(o.mvol * .3, a); v.gain.setValueAtTime(o.mvol * .3, b); v.gain.linearRampToValueAtTime(o.mvol, b + .3) }
    if (o.first) { const g = c.createGain(); g.gain.setValueAtTime(0, 0); g.gain.linearRampToValueAtTime(1, .5); v.connect(g).connect(c.destination) }
    else if (o.last) { const g = c.createGain(); g.gain.setValueAtTime(1, Math.max(0, T.q - 1)); g.gain.linearRampToValueAtTime(0, T.q); v.connect(g).connect(c.destination) } else v.connect(c.destination);
    s.connect(v); s.start(0, T.t0 % o.music.duration);
  }
  const b = await c.startRendering(); for (let k = 0; k < 2; k++) { const x = b.getChannelData(k); for (let i = 0; i < x.length; i++) if (x[i] > .98) x[i] = .98; else if (x[i] < -.98) x[i] = -.98 } return b;
}
// Decode a recording or a file, cut the silence at both ends, bring it to a steady loudness
async function decodeVoice(blob) {
  const b = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await blob.arrayBuffer()), x = b.getChannelData(0); let peak = 0; for (const v of x) peak = Math.max(peak, Math.abs(v));
  if (peak < .004) throw Error('silent'); const th = Math.max(.012, peak * .06); let a = 0, z = x.length - 1; while (a < z && Math.abs(x[a]) < th) a++; while (z > a && Math.abs(x[z]) < th) z--;
  a = Math.max(0, a - RATE * .08 | 0); z = Math.min(x.length, z + RATE * .15 | 0); const o = new AudioBuffer({ length: z - a, numberOfChannels: 1, sampleRate: RATE }), y = o.getChannelData(0), g = .85 / peak; for (let i = a; i < z; i++) y[i - a] = x[i] * g; return o;
}
