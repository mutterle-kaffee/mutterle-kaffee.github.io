// mutterle-App: erst Netz, bei fehlender Verbindung die gemerkte Kopie. So sind Änderungen sofort da.
const C='mut-app-v1',VOR=['app.html','manifest.webmanifest','img/logo.png','img/app-192.png','img/paul-vorschau.jpg','js/qrcode.js','js/frisch.js','js/vorschau.js','fonts/archivo-latin-standard-normal.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(VOR)).catch(()=>{}));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(K=>Promise.all(K.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET')return;const u=new URL(q.url);if(u.origin!==location.origin)return;
 // Seiten und Skripte immer beim Server nachfragen (kein alter Stand aus dem Browser-Zwischenspeicher); Bilder und Schriften dürfen gemerkt bleiben.
 const frisch=q.mode==='navigate'||q.destination==='document'||q.destination==='iframe'||q.destination==='script'||/\.(html|js|webmanifest)$/.test(u.pathname);
 e.respondWith(fetch(frisch?new Request(q,{cache:'no-cache'}):q).then(r=>{if(r&&r.ok){const k=r.clone();caches.open(C).then(c=>c.put(q,k)).catch(()=>{})}return r}).catch(()=>caches.match(q,{ignoreSearch:true}).then(r=>r||Response.error())))});
