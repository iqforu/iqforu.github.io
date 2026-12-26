// =====================================================================
//  IQ FOR U – service worker (phone notifications + "Install app")
//  Upload this file to GitHub next to index.html. Do not rename it.
// =====================================================================
let cfg = null;
try { cfg = JSON.parse(atob(new URL(self.location.href).searchParams.get('c') || '')); } catch (e) {}
if (cfg && cfg.apiKey && cfg.messagingSenderId) {
  importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js',
                'https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');
  firebase.initializeApp(cfg);
  firebase.messaging();   // shows the notification when the app is closed
}
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
// ⚡ v7 speed: the app page opens from the phone cache instantly; the new version downloads in the background
//    (the app then shows "New version ready – Update now"). Logo, icons and libraries are kept on the phone.
const CV = 'iq-v7';
const OFFLINE = () => new Response(
  '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>IQ FOR U</title>' +
  '<body style="font-family:system-ui,sans-serif;background:#0F172A;color:#fff;text-align:center;padding:70px 20px">' +
  '<h2 style="color:#FACC15;margin:0 0 8px">IQ FOR U</h2><p>No internet connection.<br>Please check your data / Wi-Fi and try again.</p>' +
  '<button onclick="location.reload()" style="margin-top:12px;padding:11px 20px;border-radius:12px;border:0;background:#FACC15;font-weight:800;font-size:15px">↻ Retry</button></body>',
  { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
const tell = async () => { (await self.clients.matchAll({ type: 'window' })).forEach(c => c.postMessage({ t: 'iq-updated' })); };
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (req.mode === 'navigate' && url.origin === self.location.origin) {
    const key = url.origin + url.pathname;
    e.respondWith((async () => {
      const c = await caches.open(CV), old = await c.match(key), oldText = old ? old.clone().text() : null;   // copy it first: the page uses up 'old'
      const net = fetch(url.origin + url.pathname + url.search, { cache: 'no-cache', credentials: 'same-origin' }).then(async r => {
        if (r && r.ok && r.type === 'basic') { const t = await r.clone().text(); const o = await oldText;
          await c.put(key, new Response(t, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })); if (o !== null && o !== t) await tell(); }
        return r; }).catch(() => null);
      if (old) { e.waitUntil(net); return old; }
      return (await net) || OFFLINE();
    })());
    return;
  }
  // same-site files (logo, icons, admin.js?v=…) and versioned libraries (Firebase SDK, pdf.js): phone cache first
  const lib = /^(www\.gstatic\.com|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net)$/.test(url.hostname) && /\d+\.\d+\.\d+/.test(url.pathname);
  const own = url.origin === self.location.origin && /\.(png|jpg|svg|webp|ico|json|js)$/.test(url.pathname) && !/firebase-messaging-sw|config\.js/.test(url.pathname);
  if (!lib && !own) return;
  e.respondWith((async () => {
    const c = await caches.open(CV), hit = await c.match(req);
    const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => null);
    if (hit) { if (own) e.waitUntil(net); return hit; }   // own files refresh in the background; libraries never change (version in the URL)
    return (await net) || Response.error();
  })());
});
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(K => Promise.all(K.filter(k => k.startsWith('iq-v') && k !== CV).map(k => caches.delete(k))))));
