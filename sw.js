const V='filmbench-1',FILES=['./','index.html','app.js','engine.js','manifest.webmanifest','icon-192.png','icon-512.png','libraw/index.js','libraw/worker.js','libraw/libraw.js','libraw/libraw.wasm'];
self.oninstall=e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>skipWaiting()));
self.onactivate=e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('filmbench-')&&n!==V).map(n=>caches.delete(n)))).then(()=>clients.claim()));
self.onfetch=e=>e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)));
