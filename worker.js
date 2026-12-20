const CACHE='las-pailas-guide-atlas-v6';
const urls=['./','./index.html','./terrain.js','./satellite.jpg','./animals/howler.jpg','./animals/cap.jpg','./animals/spider.jpg','./animals/coati.jpg','./animals/agouti.jpg','./animals/deer.jpg','./animals/motmot.jpg','./animals/thrush.jpg','./animals/parakeet.jpg','./animals/iguana.jpg','./animals/ant.jpg','./animals/toucan.jpg','./animals/morpho.jpg','./animals/croc.jpg','./animals/turtle.jpg','./field.js','./icon-192.png','./icon-512.png','./manifest.webmanifest','./mapa-volcan.pdf','./animales-de-guanacaste-atlas-visual.pdf'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(urls)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('las-pailas-guide-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data?.type==='ready'&&e.ports[0])e.waitUntil(caches.open(CACHE).then(async c=>e.ports[0].postMessage({ok:(await Promise.all(urls.map(u=>c.match(u)))).every(Boolean)})).catch(()=>e.ports[0].postMessage({ok:false})));});
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==location.origin)return;
 if(e.request.mode==='navigate'&&u.pathname===new URL('./',self.registration.scope).pathname){
   e.respondWith(fetch(e.request,{cache:'no-store'}).catch(async()=>await caches.match('./index.html')));return;
 }
 const paths=new Set(urls.map(x=>new URL(x,self.registration.scope).pathname));
 if(paths.has(u.pathname))e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(v=>v||fetch(e.request)));
});
