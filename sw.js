// Zapisuje całą grę w telefonie. Nowa wersja włącza się przy następnym otwarciu.
const C='lamiglowki-51d6ae08d17d',F=["./","index.html","gry5.css","engine.js","slownik.js","poziomy.js","engine2.js","poziomy2.js","engine3.js","slowa3.js","poziomy3.js","engine4.js","poziomy4.js","engine5.js","poziomy5.js","gry5.js","figtree-latin.woff2","figtree-latin-ext.woff2","ikona-180.png","ikona-512.png","manifest.webmanifest"];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('lamiglowki-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method==='GET'&&new URL(e.request.url).origin===location.origin)e.respondWith(caches.open(C).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
